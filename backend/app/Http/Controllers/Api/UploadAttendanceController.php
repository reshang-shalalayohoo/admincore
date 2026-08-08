<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceUpload;
use App\Models\AttendanceRawLog;
use App\Models\AttendanceRecord;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class UploadAttendanceController extends Controller
{
    public function upload(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls,csv|max:10240',
            'records' => 'required|string',
        ]);

        $records = json_decode($request->records, true);
        
        if (!is_array($records) || empty($records)) {
            return response()->json(['message' => 'No valid records to upload.'], 422);
        }

        // Store the original file
        $file = $request->file('file');
        $filename = time() . '_' . $file->getClientOriginalName();
        $path = $file->storeAs('attendance_uploads', $filename, 'public');

        DB::beginTransaction();

        try {
            $upload = AttendanceUpload::create([
                'filename' => $filename,
                'file_path' => $path,
                'uploaded_by' => $request->user()->id ?? null,
                'total_rows' => count($records),
            ]);

            $employeesAdded = 0;
            $employeesUpdated = 0;
            $duplicateRows = 0;
            $importedRows = 0;
            $invalidRows = 0;
            $skippedRows = 0;
            $processedUserDates = [];

            foreach ($records as $index => $rec) {
                // Ensure required fields
                if (empty($rec['person_id']) || empty($rec['date']) || empty($rec['time'])) {
                    $invalidRows++;
                    continue;
                }

                // 1. Identify or Create User
                $user = User::where('employee_id', $rec['person_id'])->first();

                if (!$user) {
                    // Create new employee
                    $nameParts = explode(' ', $rec['name'] ?? 'Unknown User');
                    $firstName = $nameParts[0];
                    $lastName = isset($nameParts[1]) ? implode(' ', array_slice($nameParts, 1)) : $firstName;
                    
                    $user = User::create([
                        'first_name' => $firstName,
                        'last_name' => $lastName,
                        'email' => strtolower($rec['person_id']) . '@domain.com', // temporary email
                        'employee_id' => $rec['person_id'],
                        'department' => $rec['department'] ?? 'General',
                        'role' => 'Teacher',
                        'account_status' => 'Active',
                        'password' => Hash::make('password123'),
                    ]);
                    $employeesAdded++;
                } else {
                    $employeesUpdated++;
                }

                // 2. Duplicate Detection
                $exists = AttendanceRawLog::where('user_id', $user->id)
                    ->where('date', $rec['date'])
                    ->where('time', $rec['time'])
                    ->where('status', $rec['status'] ?? null)
                    ->exists();

                if ($exists) {
                    $duplicateRows++;
                    $skippedRows++;
                    continue;
                }

                // 3. Save Clean Log
                AttendanceRawLog::create([
                    'upload_id' => $upload->id,
                    'user_id' => $user->id,
                    'person_id' => $rec['person_id'],
                    'name' => $rec['name'] ?? null,
                    'department' => $rec['department'] ?? null,
                    'date' => $rec['date'],
                    'time' => $rec['time'],
                    'status' => $rec['status'] ?? null,
                    'check_point' => $rec['check_point'] ?? null,
                    'custom_name' => $rec['custom_name'] ?? null,
                    'data_source' => $rec['data_source'] ?? null,
                ]);

                $importedRows++;

                // Track unique user-dates modified to re-synthesize later
                $processedUserDates[$user->id . '_' . $rec['date']] = [
                    'user_id' => $user->id,
                    'date' => $rec['date'],
                ];
            }

            // Update upload stats
            $upload->update([
                'valid_rows' => $importedRows + $duplicateRows,
                'invalid_rows' => $invalidRows,
                'duplicate_rows' => $duplicateRows,
                'imported_rows' => $importedRows,
                'skipped_rows' => $skippedRows,
            ]);

            // 4. Update Attendance Monitoring (Synthesize DTR Summaries)
            foreach ($processedUserDates as $ud) {
                $this->synthesizeDailySummary($ud['user_id'], $ud['date']);
            }

            DB::commit();

            ActivityLog::log('bulk_import', 'Attendance', "Uploaded file {$filename}: {$importedRows} logs imported.");

            return response()->json([
                'message' => 'Upload processed successfully',
                'summary' => [
                    'employees_added' => $employeesAdded,
                    'employees_updated' => $employeesUpdated,
                    'attendance_records_detected' => count($records),
                    'attendance_records_imported' => $importedRows,
                    'duplicate_records_removed' => $duplicateRows,
                    'existing_database_records_skipped' => $skippedRows,
                    'invalid_records' => $invalidRows,
                    'total_records_saved' => $importedRows,
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollback();
            // Clean up the uploaded file on error
            Storage::disk('public')->delete('attendance_uploads/' . $filename);
            return response()->json([
                'message' => 'Failed to process upload',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    private function synthesizeDailySummary($userId, $date)
    {
        // Get all raw logs for this user on this date, ordered by time
        $logs = AttendanceRawLog::where('user_id', $userId)
            ->where('date', $date)
            ->orderBy('time', 'asc')
            ->get();

        if ($logs->isEmpty()) {
            AttendanceRecord::where('user_id', $userId)->where('date', $date)->delete();
            return;
        }

        $amIn = null;
        $amOut = null;
        $pmIn = null;
        $pmOut = null;

        // Simple heuristic: map chronological logs to standard punches
        // Assuming up to 4 events per day (Check-in, Break-out, Break-in, Check-out)
        $punches = [];
        foreach ($logs as $log) {
            // Deduplicate exact times just in case
            $timeStr = substr($log->time, 0, 5); // 'HH:MM'
            if (!in_array($timeStr, $punches)) {
                $punches[] = $timeStr;
            }
        }

        sort($punches);

        if (count($punches) >= 1) $amIn = $punches[0];
        if (count($punches) >= 2) $amOut = $punches[1];
        if (count($punches) >= 3) $pmIn = $punches[2];
        if (count($punches) >= 4) $pmOut = $punches[3];

        // Compute hours
        $data = [
            'user_id' => $userId,
            'date' => $date,
            'am_in' => $amIn,
            'am_out' => $amOut,
            'pm_in' => $pmIn,
            'pm_out' => $pmOut,
            'status' => 'Present', // default to Present if they have logs
        ];

        $totalMins = 0;
        if (!empty($data['am_in']) && !empty($data['am_out'])) {
            $totalMins += max(0, (strtotime($data['am_out']) - strtotime($data['am_in'])) / 60);
        }
        if (!empty($data['pm_in']) && !empty($data['pm_out'])) {
            $totalMins += max(0, (strtotime($data['pm_out']) - strtotime($data['pm_in'])) / 60);
        }
        $data['total_hours'] = round($totalMins / 60, 2);

        $data['late_minutes'] = 0;
        if (!empty($data['am_in'])) {
            $data['late_minutes'] = max(0, round((strtotime($data['am_in']) - strtotime('08:00')) / 60));
        }

        $data['undertime_minutes'] = 0;
        if (!empty($data['pm_out'])) {
            $data['undertime_minutes'] = max(0, round((strtotime('17:00') - strtotime($data['pm_out'])) / 60));
        }

        $data['overtime_hours'] = 0;
        if (!empty($data['pm_out'])) {
            $data['overtime_hours'] = round(max(0, (strtotime($data['pm_out']) - strtotime('17:00'))) / 3600, 2);
        }

        // Upsert into AttendanceRecord
        AttendanceRecord::updateOrCreate(
            ['user_id' => $userId, 'date' => $date],
            $data
        );
    }
}
