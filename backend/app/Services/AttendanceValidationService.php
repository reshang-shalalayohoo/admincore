<?php

namespace App\Services;

use Carbon\Carbon;
use App\Models\AttendanceRecord;
use App\Models\User;
use App\Models\LeaveRequest;
use Illuminate\Support\Collection;

class AttendanceValidationService
{
    /**
     * Validate attendance record for business rules
     */
    public function validateAttendanceRecord(array $data, ?int $recordId = null): array
    {
        $errors = [];
        $warnings = [];

        // Basic time validation
        $timeValidation = $this->validateTimeEntries($data);
        $errors = array_merge($errors, $timeValidation['errors']);
        $warnings = array_merge($warnings, $timeValidation['warnings']);

        // Date validation
        $dateValidation = $this->validateDate($data['date'], $data['user_id']);
        $errors = array_merge($errors, $dateValidation['errors']);
        $warnings = array_merge($warnings, $dateValidation['warnings']);

        // Duplicate validation
        if (!$recordId) {
            $duplicateCheck = $this->checkDuplicateAttendance($data['user_id'], $data['date']);
            if ($duplicateCheck) {
                $errors[] = 'Attendance record already exists for this employee on the selected date.';
            }
        }

        // Leave conflict validation
        $leaveConflict = $this->checkLeaveConflict($data['user_id'], $data['date']);
        if ($leaveConflict) {
            $warnings[] = "Employee has an approved leave on this date: {$leaveConflict['type']}";
        }

        // Status consistency validation
        $statusValidation = $this->validateStatusConsistency($data);
        $errors = array_merge($errors, $statusValidation['errors']);
        $warnings = array_merge($warnings, $statusValidation['warnings']);

        return [
            'valid' => empty($errors),
            'errors' => $errors,
            'warnings' => $warnings,
            'suggestions' => $this->generateSuggestions($data)
        ];
    }

    /**
     * Validate multiple records for bulk import
     */
    public function validateBulkRecords(array $records): array
    {
        $results = [];
        $duplicatesInBatch = [];

        foreach ($records as $index => $record) {
            $recordValidation = $this->validateAttendanceRecord($record);
            
            // Check for duplicates within the batch
            $batchKey = $record['user_id'] . '_' . $record['date'];
            if (isset($duplicatesInBatch[$batchKey])) {
                $recordValidation['errors'][] = "Duplicate record in batch (row {$duplicatesInBatch[$batchKey]})";
            } else {
                $duplicatesInBatch[$batchKey] = $index + 1;
            }

            $results[] = [
                'index' => $index,
                'valid' => $recordValidation['valid'] && empty($recordValidation['errors']),
                'errors' => $recordValidation['errors'],
                'warnings' => $recordValidation['warnings'],
                'suggestions' => $recordValidation['suggestions']
            ];
        }

        return $results;
    }

    /**
     * Validate time entries
     */
    private function validateTimeEntries(array $data): array
    {
        $errors = [];
        $warnings = [];

        $times = [
            'am_in' => $data['am_in'] ?? null,
            'am_out' => $data['am_out'] ?? null,
            'pm_in' => $data['pm_in'] ?? null,
            'pm_out' => $data['pm_out'] ?? null
        ];

        // Remove empty times
        $times = array_filter($times);

        if (empty($times)) {
            return ['errors' => [], 'warnings' => []];
        }

        // Convert to Carbon objects for comparison
        $carbonTimes = [];
        foreach ($times as $key => $time) {
            try {
                $carbonTimes[$key] = Carbon::createFromFormat('H:i', $time);
            } catch (\Exception $e) {
                $errors[] = "Invalid time format for {$key}: {$time}";
            }
        }

        // Validate time sequence
        $sequence = ['am_in', 'am_out', 'pm_in', 'pm_out'];
        for ($i = 0; $i < count($sequence) - 1; $i++) {
            $current = $sequence[$i];
            $next = $sequence[$i + 1];
            
            if (isset($carbonTimes[$current]) && isset($carbonTimes[$next])) {
                if ($carbonTimes[$current]->gte($carbonTimes[$next])) {
                    $errors[] = "Time sequence error: {$next} must be after {$current}";
                }
            }
        }

        // Validate session durations
        if (isset($carbonTimes['am_in']) && isset($carbonTimes['am_out'])) {
            $morningDuration = $carbonTimes['am_out']->diffInMinutes($carbonTimes['am_in']);
            if ($morningDuration < 60) {
                $warnings[] = 'Morning session is less than 1 hour';
            } elseif ($morningDuration > 360) {
                $warnings[] = 'Morning session is longer than 6 hours';
            }
        }

        if (isset($carbonTimes['pm_in']) && isset($carbonTimes['pm_out'])) {
            $afternoonDuration = $carbonTimes['pm_out']->diffInMinutes($carbonTimes['pm_in']);
            if ($afternoonDuration < 60) {
                $warnings[] = 'Afternoon session is less than 1 hour';
            } elseif ($afternoonDuration > 360) {
                $warnings[] = 'Afternoon session is longer than 6 hours';
            }
        }

        // Validate lunch break
        if (isset($carbonTimes['am_out']) && isset($carbonTimes['pm_in'])) {
            $lunchBreak = $carbonTimes['pm_in']->diffInMinutes($carbonTimes['am_out']);
            if ($lunchBreak < 30) {
                $warnings[] = 'Lunch break is less than 30 minutes';
            } elseif ($lunchBreak > 180) {
                $warnings[] = 'Lunch break is longer than 3 hours';
            }
        }

        // Validate reasonable work hours
        if (isset($carbonTimes['am_in'])) {
            if ($carbonTimes['am_in']->hour < 6 || $carbonTimes['am_in']->hour > 10) {
                $warnings[] = 'AM start time is outside typical work hours (6:00-10:00 AM)';
            }
        }

        if (isset($carbonTimes['pm_out'])) {
            if ($carbonTimes['pm_out']->hour < 15 || $carbonTimes['pm_out']->hour > 20) {
                $warnings[] = 'PM end time is outside typical work hours (3:00-8:00 PM)';
            }
        }

        return ['errors' => $errors, 'warnings' => $warnings];
    }

    /**
     * Validate date
     */
    private function validateDate(string $date, int $userId): array
    {
        $errors = [];
        $warnings = [];
        $dateCarbon = Carbon::parse($date);

        // Check if date is in the future
        if ($dateCarbon->isFuture()) {
            $errors[] = 'Attendance date cannot be in the future';
        }

        // Check if date is too old (more than 6 months)
        if ($dateCarbon->lt(Carbon::now()->subMonths(6))) {
            $warnings[] = 'Attendance date is older than 6 months';
        }

        // Check if it's a weekend
        if ($dateCarbon->isWeekend()) {
            $warnings[] = 'Attendance date falls on a weekend';
        }

        // Check if it's a holiday (if you have a holidays table/system)
        if ($this->isHoliday($dateCarbon)) {
            $warnings[] = 'Attendance date is a declared holiday';
        }

        return ['errors' => $errors, 'warnings' => $warnings];
    }

    /**
     * Check for duplicate attendance
     */
    private function checkDuplicateAttendance(int $userId, string $date): bool
    {
        return AttendanceRecord::where('user_id', $userId)
            ->where('date', $date)
            ->exists();
    }

    /**
     * Check for leave conflicts
     */
    private function checkLeaveConflict(int $userId, string $date): ?array
    {
        $leaveRequest = LeaveRequest::where('user_id', $userId)
            ->where('status', 'Approved')
            ->where('start_date', '<=', $date)
            ->where('end_date', '>=', $date)
            ->with('leaveType')
            ->first();

        if ($leaveRequest) {
            return [
                'type' => $leaveRequest->leaveType->name ?? 'Leave',
                'start_date' => $leaveRequest->start_date,
                'end_date' => $leaveRequest->end_date
            ];
        }

        return null;
    }

    /**
     * Validate status consistency
     */
    private function validateStatusConsistency(array $data): array
    {
        $errors = [];
        $warnings = [];
        $status = $data['status'] ?? 'Present';

        $hasTimeEntries = !empty($data['am_in']) || !empty($data['am_out']) || 
                         !empty($data['pm_in']) || !empty($data['pm_out']);

        switch ($status) {
            case 'Absent':
                if ($hasTimeEntries) {
                    $errors[] = 'Absent status should not have time entries';
                }
                break;

            case 'Present':
                if (!$hasTimeEntries) {
                    $errors[] = 'Present status requires time entries';
                }
                
                // Check if should be marked as late
                if (!empty($data['am_in'])) {
                    $amIn = Carbon::createFromFormat('H:i', $data['am_in']);
                    $scheduledStart = Carbon::createFromFormat('H:i', '08:00');
                    if ($amIn->gt($scheduledStart)) {
                        $warnings[] = 'Employee arrived late, consider changing status to "Late"';
                    }
                }
                break;

            case 'Late':
                if (!$hasTimeEntries) {
                    $errors[] = 'Late status requires time entries';
                }
                break;

            case 'Half-day':
                if (!$hasTimeEntries) {
                    $errors[] = 'Half-day status requires time entries';
                } else {
                    // Validate that it's actually a half day (less than 4 hours)
                    $totalMinutes = $this->calculateTotalMinutes($data);
                    if ($totalMinutes >= 240) { // 4 hours
                        $warnings[] = 'Total hours suggest full day attendance, not half-day';
                    }
                }
                break;

            case 'On Leave':
                if ($hasTimeEntries) {
                    $warnings[] = 'On Leave status typically should not have time entries';
                }
                break;
        }

        return ['errors' => $errors, 'warnings' => $warnings];
    }

    /**
     * Generate helpful suggestions
     */
    private function generateSuggestions(array $data): array
    {
        $suggestions = [];

        // Suggest status based on time entries
        if (!empty($data['am_in'])) {
            $amIn = Carbon::createFromFormat('H:i', $data['am_in']);
            $scheduledStart = Carbon::createFromFormat('H:i', '08:00');
            
            if ($amIn->gt($scheduledStart) && ($data['status'] ?? '') !== 'Late') {
                $lateMinutes = $amIn->diffInMinutes($scheduledStart);
                $suggestions[] = "Employee is {$lateMinutes} minutes late. Consider marking as 'Late'.";
            }
        }

        // Suggest remarks for certain statuses
        $status = $data['status'] ?? '';
        $remarks = $data['remarks'] ?? '';
        if (in_array($status, ['Absent', 'On Leave', 'Half-day']) && empty($remarks)) {
            $suggestions[] = "Consider adding remarks to explain the {$status} status.";
        }

        return $suggestions;
    }

    /**
     * Calculate total minutes worked
     */
    private function calculateTotalMinutes(array $data): int
    {
        $totalMinutes = 0;

        // Morning session
        if (!empty($data['am_in']) && !empty($data['am_out'])) {
            $amIn = Carbon::createFromFormat('H:i', $data['am_in']);
            $amOut = Carbon::createFromFormat('H:i', $data['am_out']);
            $totalMinutes += $amOut->diffInMinutes($amIn);
        }

        // Afternoon session
        if (!empty($data['pm_in']) && !empty($data['pm_out'])) {
            $pmIn = Carbon::createFromFormat('H:i', $data['pm_in']);
            $pmOut = Carbon::createFromFormat('H:i', $data['pm_out']);
            $totalMinutes += $pmOut->diffInMinutes($pmIn);
        }

        return $totalMinutes;
    }

    /**
     * Check if date is a holiday
     */
    private function isHoliday(Carbon $date): bool
    {
        // This is a placeholder. You would implement this based on your holiday system
        // For example, checking against a holidays table or using a holiday API
        
        // Sample Philippine holidays for 2026
        $holidays = [
            '2026-01-01', // New Year
            '2026-04-09', // Araw ng Kagitingan
            '2026-05-01', // Labor Day
            '2026-06-12', // Independence Day
            '2026-08-31', // National Heroes Day
            '2026-11-30', // Bonifacio Day
            '2026-12-25', // Christmas
            '2026-12-30', // Rizal Day
            '2026-12-31', // New Year's Eve
        ];

        return in_array($date->format('Y-m-d'), $holidays);
    }

    /**
     * Get attendance statistics for validation insights
     */
    public function getAttendanceStats(int $userId, Carbon $startDate, Carbon $endDate): array
    {
        $records = AttendanceRecord::where('user_id', $userId)
            ->whereBetween('date', [$startDate, $endDate])
            ->get();

        $stats = [
            'total_records' => $records->count(),
            'present_days' => $records->where('status', 'Present')->count(),
            'absent_days' => $records->where('status', 'Absent')->count(),
            'late_days' => $records->where('status', 'Late')->count(),
            'average_hours' => $records->avg('total_hours'),
            'total_late_minutes' => $records->sum('late_minutes'),
            'total_undertime_minutes' => $records->sum('undertime_minutes'),
        ];

        return $stats;
    }
}