<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Carbon\Carbon;
use App\Models\AttendanceRecord;
use App\Models\User;

class AttendanceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        $isUpdate = $this->route('attendance') !== null;
        $attendanceId = $isUpdate ? $this->route('attendance')->id : null;

        return [
            'user_id' => [
                'required',
                'exists:users,id',
                function ($attribute, $value, $fail) use ($isUpdate, $attendanceId) {
                    // Check if user is active
                    $user = User::find($value);
                    if (!$user || $user->account_status !== 'Active') {
                        $fail('Selected employee is not active.');
                    }

                    // Check for duplicate attendance on the same date (only for create or different record)
                    if (!$isUpdate || ($isUpdate && $this->input('date'))) {
                        $date = $this->input('date');
                        $existingQuery = AttendanceRecord::where('user_id', $value)
                            ->where('date', $date);
                        
                        if ($isUpdate) {
                            $existingQuery->where('id', '!=', $attendanceId);
                        }

                        if ($existingQuery->exists()) {
                            $fail('Attendance record already exists for this employee on the selected date.');
                        }
                    }
                }
            ],
            'date' => [
                'required',
                'date',
                'before_or_equal:today',
                function ($attribute, $value, $fail) {
                    // Prevent future dates beyond today
                    if (Carbon::parse($value)->gt(Carbon::today())) {
                        $fail('Attendance date cannot be in the future.');
                    }

                    // Prevent dates older than 6 months
                    if (Carbon::parse($value)->lt(Carbon::today()->subMonths(6))) {
                        $fail('Attendance date cannot be older than 6 months.');
                    }

                    // Check if it's a weekend (optional rule - can be disabled)
                    $dayOfWeek = Carbon::parse($value)->dayOfWeek;
                    if (in_array($dayOfWeek, [Carbon::SATURDAY, Carbon::SUNDAY])) {
                        // This is just a warning, not a hard failure
                        // $fail('Attendance cannot be recorded for weekends.');
                    }
                }
            ],
            'am_in' => [
                'nullable',
                'date_format:H:i',
                function ($attribute, $value, $fail) {
                    if ($value && !$this->isValidTimeFormat($value)) {
                        $fail('AM In time format is invalid.');
                    }
                    if ($value && !$this->isReasonableWorkTime($value)) {
                        $fail('AM In time is outside reasonable work hours (6:00 AM - 10:00 AM).');
                    }
                }
            ],
            'am_out' => [
                'nullable',
                'date_format:H:i',
                function ($attribute, $value, $fail) {
                    if ($value && !$this->isValidTimeFormat($value)) {
                        $fail('AM Out time format is invalid.');
                    }
                    if ($value && $this->input('am_in')) {
                        if (!$this->isValidTimeSequence($this->input('am_in'), $value)) {
                            $fail('AM Out time must be after AM In time.');
                        }
                        if (!$this->isReasonableSessionDuration($this->input('am_in'), $value, 'morning')) {
                            $fail('Morning session duration is unreasonable (should be 2-6 hours).');
                        }
                    }
                }
            ],
            'pm_in' => [
                'nullable',
                'date_format:H:i',
                function ($attribute, $value, $fail) {
                    if ($value && !$this->isValidTimeFormat($value)) {
                        $fail('PM In time format is invalid.');
                    }
                    if ($value && $this->input('am_out')) {
                        if (!$this->isValidTimeSequence($this->input('am_out'), $value)) {
                            $fail('PM In time must be after AM Out time.');
                        }
                        if (!$this->isReasonableLunchBreak($this->input('am_out'), $value)) {
                            $fail('Lunch break duration is unreasonable (should be 30 minutes to 3 hours).');
                        }
                    }
                }
            ],
            'pm_out' => [
                'nullable',
                'date_format:H:i',
                function ($attribute, $value, $fail) {
                    if ($value && !$this->isValidTimeFormat($value)) {
                        $fail('PM Out time format is invalid.');
                    }
                    if ($value && $this->input('pm_in')) {
                        if (!$this->isValidTimeSequence($this->input('pm_in'), $value)) {
                            $fail('PM Out time must be after PM In time.');
                        }
                        if (!$this->isReasonableSessionDuration($this->input('pm_in'), $value, 'afternoon')) {
                            $fail('Afternoon session duration is unreasonable (should be 2-6 hours).');
                        }
                    }
                    if ($value && !$this->isReasonableEndTime($value)) {
                        $fail('PM Out time is outside reasonable work hours (3:00 PM - 8:00 PM).');
                    }
                }
            ],
            'status' => [
                'required',
                Rule::in(['Present', 'Absent', 'Late', 'Half-day', 'On Leave', 'Holiday']),
                function ($attribute, $value, $fail) {
                    // Validate status consistency with time entries
                    $hasAnyTime = $this->input('am_in') || $this->input('am_out') || 
                                 $this->input('pm_in') || $this->input('pm_out');
                    
                    if ($value === 'Absent' && $hasAnyTime) {
                        $fail('Absent status cannot have time entries.');
                    }
                    
                    if ($value === 'Present' && !$hasAnyTime) {
                        $fail('Present status requires at least one time entry.');
                    }

                    // Auto-detect late status
                    if ($value === 'Present' && $this->input('am_in')) {
                        $amInTime = Carbon::createFromFormat('H:i', $this->input('am_in'));
                        $scheduledStart = Carbon::createFromFormat('H:i', '08:00');
                        if ($amInTime->gt($scheduledStart)) {
                            // Auto-suggest late status but don't force it
                        }
                    }
                }
            ],
            'remarks' => [
                'nullable',
                'string',
                'max:500',
                function ($attribute, $value, $fail) {
                    // Require remarks for certain statuses
                    $status = $this->input('status');
                    if (in_array($status, ['Absent', 'On Leave', 'Half-day']) && empty($value)) {
                        $fail("Remarks are required for {$status} status.");
                    }
                }
            ]
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'user_id.required' => 'Please select an employee.',
            'user_id.exists' => 'Selected employee does not exist.',
            'date.required' => 'Attendance date is required.',
            'date.date' => 'Please provide a valid date.',
            'date.before_or_equal' => 'Attendance date cannot be in the future.',
            'am_in.date_format' => 'AM In time must be in HH:MM format.',
            'am_out.date_format' => 'AM Out time must be in HH:MM format.',
            'pm_in.date_format' => 'PM In time must be in HH:MM format.',
            'pm_out.date_format' => 'PM Out time must be in HH:MM format.',
            'status.required' => 'Attendance status is required.',
            'status.in' => 'Invalid attendance status selected.',
            'remarks.max' => 'Remarks cannot exceed 500 characters.',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Auto-detect status based on time entries if not provided
        if (!$this->has('status') || empty($this->input('status'))) {
            $status = $this->detectStatus();
            $this->merge(['status' => $status]);
        }

        // Normalize time formats
        foreach (['am_in', 'am_out', 'pm_in', 'pm_out'] as $timeField) {
            if ($this->has($timeField) && !empty($this->input($timeField))) {
                $normalizedTime = $this->normalizeTimeFormat($this->input($timeField));
                $this->merge([$timeField => $normalizedTime]);
            }
        }
    }

    /**
     * Custom validation methods
     */
    private function isValidTimeFormat(string $time): bool
    {
        return preg_match('/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/', $time);
    }

    private function isReasonableWorkTime(string $time): bool
    {
        $timeCarbon = Carbon::createFromFormat('H:i', $time);
        $earliestStart = Carbon::createFromFormat('H:i', '06:00');
        $latestStart = Carbon::createFromFormat('H:i', '10:00');
        
        return $timeCarbon->between($earliestStart, $latestStart);
    }

    private function isReasonableEndTime(string $time): bool
    {
        $timeCarbon = Carbon::createFromFormat('H:i', $time);
        $earliestEnd = Carbon::createFromFormat('H:i', '15:00');
        $latestEnd = Carbon::createFromFormat('H:i', '20:00');
        
        return $timeCarbon->between($earliestEnd, $latestEnd);
    }

    private function isValidTimeSequence(string $startTime, string $endTime): bool
    {
        $start = Carbon::createFromFormat('H:i', $startTime);
        $end = Carbon::createFromFormat('H:i', $endTime);
        
        return $end->gt($start);
    }

    private function isReasonableSessionDuration(string $startTime, string $endTime, string $session): bool
    {
        $start = Carbon::createFromFormat('H:i', $startTime);
        $end = Carbon::createFromFormat('H:i', $endTime);
        $durationMinutes = $end->diffInMinutes($start);
        
        // Minimum 2 hours (120 minutes), maximum 6 hours (360 minutes)
        return $durationMinutes >= 120 && $durationMinutes <= 360;
    }

    private function isReasonableLunchBreak(string $amOut, string $pmIn): bool
    {
        $amOutTime = Carbon::createFromFormat('H:i', $amOut);
        $pmInTime = Carbon::createFromFormat('H:i', $pmIn);
        $breakMinutes = $pmInTime->diffInMinutes($amOutTime);
        
        // Minimum 30 minutes, maximum 3 hours (180 minutes)
        return $breakMinutes >= 30 && $breakMinutes <= 180;
    }

    private function detectStatus(): string
    {
        $hasAnyTime = $this->input('am_in') || $this->input('am_out') || 
                     $this->input('pm_in') || $this->input('pm_out');
        
        if (!$hasAnyTime) {
            return 'Absent';
        }

        // Check if late
        if ($this->input('am_in')) {
            $amInTime = Carbon::createFromFormat('H:i', $this->input('am_in'));
            $scheduledStart = Carbon::createFromFormat('H:i', '08:00');
            if ($amInTime->gt($scheduledStart)) {
                return 'Late';
            }
        }

        return 'Present';
    }

    private function normalizeTimeFormat(string $time): string
    {
        // Handle various time formats and normalize to HH:MM
        $time = trim($time);
        
        // Remove AM/PM and convert to 24-hour format if needed
        $time = preg_replace('/\s*(AM|PM)\s*$/i', '', $time);
        
        // Ensure HH:MM format
        if (preg_match('/^(\d{1,2}):(\d{2})$/', $time, $matches)) {
            $hours = str_pad($matches[1], 2, '0', STR_PAD_LEFT);
            $minutes = $matches[2];
            return "{$hours}:{$minutes}";
        }
        
        return $time;
    }
}