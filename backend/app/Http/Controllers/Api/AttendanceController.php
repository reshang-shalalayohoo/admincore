<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\User;
use App\Models\ActivityLog;
use App\Http\Requests\AttendanceRequest;
use App\Services\AttendanceValidationService;
use App\Services\DatabaseOptimizationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    protected $validationService;
    protected $optimizationService;

    public function __construct(
        AttendanceValidationService $validationService,
        DatabaseOptimizationService $optimizationService
    ) {
        $this->validationService = $validationService;
        $this->optimizationService = $optimizationService;
    }

    public function index(Request $request)
    {
        // Use optimized service for better performance
        $filters = [
            'user_id' => $request->user_id,
            'date' => $request->date,
            'month' => $request->month,
            'status' => $request->status,
            'search' => $request->search,
            'per_page' => $request->get('per_page', 50),
        ];

        return response()->json($this->optimizationService->getAttendanceRecords($filters));
    }

    public function store(AttendanceRequest $request)
    {
        $validationService = new AttendanceValidationService();
        $validation = $validationService->validateAttendanceRecord($request->validated());
        
        if (!$validation['valid']) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validation['errors'],
                'warnings' => $validation['warnings'] ?? [],
            ], 422);
        }

        $data = $this->computeHours($request->validated());
        
        DB::beginTransaction();
        try {
            $record = AttendanceRecord::create($data);
            
            ActivityLog::log('create', 'Attendance', "Logged attendance for user #{$data['user_id']} on {$data['date']}");
            
            DB::commit();
            
            $response = $record->load('user:id,first_name,last_name,employee_id,department');
            
            // Include warnings if any
            if (!empty($validation['warnings'])) {
                $response->warnings = $validation['warnings'];
            }
            
            return response()->json($response, 201);
            
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'message' => 'Failed to create attendance record',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function update(AttendanceRequest $request, AttendanceRecord $attendance)
    {
        $validationService = new AttendanceValidationService();
        $validation = $validationService->validateAttendanceRecord($request->validated(), $attendance->id);
        
        if (!$validation['valid']) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validation['errors'],
                'warnings' => $validation['warnings'] ?? [],
            ], 422);
        }

        $data = $request->validated();
        $data['user_id'] = $attendance->user_id; // Preserve original user
        $data = $this->computeHours($data);
        
        DB::beginTransaction();
        try {
            $attendance->update($data);
            
            ActivityLog::log('update', 'Attendance', "Updated attendance #{$attendance->id}");
            
            DB::commit();
            
            $response = $attendance->load('user:id,first_name,last_name,employee_id,department');
            
            // Include warnings if any
            if (!empty($validation['warnings'])) {
                $response->warnings = $validation['warnings'];
            }
            
            return response()->json($response);
            
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'message' => 'Failed to update attendance record',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function bulkStore(Request $request)
    {
        $request->validate([
            'records' => 'required|array|min:1',
            'records.*.user_id' => 'required|exists:users,id',
            'records.*.date' => 'required|date',
            'records.*.am_in' => 'nullable|date_format:H:i',
            'records.*.am_out' => 'nullable|date_format:H:i',
            'records.*.pm_in' => 'nullable|date_format:H:i',
            'records.*.pm_out' => 'nullable|date_format:H:i',
            'records.*.status' => 'nullable|in:Present,Absent,Late,Half-day,On Leave,Holiday',
            'records.*.remarks' => 'nullable|string|max:500',
        ]);

        $validationService = new AttendanceValidationService();
        $validationResults = $validationService->validateBulkRecords($request->records);
        
        $successCount = 0;
        $duplicateCount = 0;
        $errorCount = 0;
        $warningCount = 0;
        $errors = [];
        $warnings = [];

        // Check validation results
        foreach ($validationResults as $result) {
            if (!$result['valid']) {
                $errorCount++;
                $errors[] = "Row " . ($result['index'] + 1) . ": " . implode(', ', $result['errors']);
                continue;
            }
            
            if (!empty($result['warnings'])) {
                $warningCount++;
                $warnings[] = "Row " . ($result['index'] + 1) . ": " . implode(', ', $result['warnings']);
            }
        }

        // If there are validation errors, return them without processing
        if ($errorCount > 0) {
            return response()->json([
                'message' => 'Validation failed for some records',
                'summary' => [
                    'total_processed' => count($request->records),
                    'successful' => 0,
                    'duplicates' => 0,
                    'errors' => $errorCount,
                    'warnings' => $warningCount,
                    'error_details' => $errors,
                    'warning_details' => $warnings
                ]
            ], 422);
        }

        DB::beginTransaction();
        
        try {
            foreach ($request->records as $index => $rec) {
                try {
                    // Check for existing record (skip if exists)
                    $existing = AttendanceRecord::where('user_id', $rec['user_id'])
                        ->where('date', $rec['date'])
                        ->first();
                    
                    if ($existing) {
                        $duplicateCount++;
                        continue;
                    }
                    
                    // Compute hours and create record
                    $rec = $this->computeHours($rec);
                    AttendanceRecord::create($rec);
                    $successCount++;
                    
                } catch (\Exception $e) {
                    $errorCount++;
                    $errors[] = "Row " . ($index + 1) . ": " . $e->getMessage();
                }
            }
            
            if ($errorCount === 0) {
                DB::commit();
                
                ActivityLog::log('bulk_import', 'Attendance', 
                    "Bulk import completed: {$successCount} created, {$duplicateCount} duplicates");
                
                return response()->json([
                    'message' => "Import completed successfully",
                    'summary' => [
                        'total_processed' => count($request->records),
                        'successful' => $successCount,
                        'duplicates' => $duplicateCount,
                        'errors' => 0,
                        'warnings' => $warningCount,
                        'warning_details' => $warnings
                    ]
                ]);
            } else {
                DB::rollback();
                return response()->json([
                    'message' => 'Some records failed to import',
                    'summary' => [
                        'total_processed' => count($request->records),
                        'successful' => $successCount,
                        'duplicates' => $duplicateCount,
                        'errors' => $errorCount,
                        'warnings' => $warningCount,
                        'error_details' => $errors,
                        'warning_details' => $warnings
                    ]
                ], 422);
            }
            
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'message' => 'Bulk import failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function checkDuplicates(Request $request)
    {
        $request->validate([
            'records' => 'required|array',
            'records.*.user_id' => 'required|exists:users,id',
            'records.*.date' => 'required|date'
        ]);

        $duplicates = [];
        
        foreach ($request->records as $index => $record) {
            $exists = AttendanceRecord::where('user_id', $record['user_id'])
                ->where('date', $record['date'])
                ->exists();
            
            if ($exists) {
                $duplicates[] = [
                    'index' => $index,
                    'user_id' => $record['user_id'],
                    'date' => $record['date']
                ];
            }
        }
        
        return response()->json([
            'duplicates' => $duplicates,
            'has_duplicates' => count($duplicates) > 0
        ]);
    }

    public function summary(Request $request)
    {
        $month = $request->get('month', now()->format('Y-m'));
        $query = AttendanceRecord::whereMonth('date', substr($month, 5, 2))
            ->whereYear('date', substr($month, 0, 4));

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }

        $records = $query->selectRaw('user_id, COUNT(*) as total_days, SUM(total_hours) as total_hours, SUM(late_minutes) as total_late, SUM(undertime_minutes) as total_undertime, SUM(overtime_hours) as total_overtime, SUM(CASE WHEN status = "Absent" THEN 1 ELSE 0 END) as absences')
            ->groupBy('user_id')
            ->with('user:id,first_name,last_name,employee_id,department')
            ->get();
        return response()->json($records);
    }

    public function dtr(Request $request)
    {
        $request->validate(['user_id' => 'required|exists:users,id', 'month' => 'required']);
        $month = $request->month;
        $user = User::find($request->user_id);
        $records = AttendanceRecord::where('user_id', $request->user_id)
            ->whereMonth('date', substr($month, 5, 2))
            ->whereYear('date', substr($month, 0, 4))
            ->orderBy('date')
            ->get();

        $totalHours = $records->sum('total_hours');
        $totalUndertime = $records->sum('undertime_minutes');

        return response()->json([
            'user' => $user,
            'month' => $month,
            'records' => $records,
            'total_hours' => $totalHours,
            'total_undertime' => $totalUndertime,
        ]);
    }

    public function validateRecord(Request $request)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'date' => 'required|date',
            'am_in' => 'nullable',
            'am_out' => 'nullable',
            'pm_in' => 'nullable',
            'pm_out' => 'nullable',
            'status' => 'nullable|string',
            'remarks' => 'nullable|string',
            'record_id' => 'nullable|exists:attendance_records,id'
        ]);

        $validationService = new AttendanceValidationService();
        $validation = $validationService->validateAttendanceRecord(
            $request->only(['user_id', 'date', 'am_in', 'am_out', 'pm_in', 'pm_out', 'status', 'remarks']),
            $request->input('record_id')
        );

        return response()->json([
            'valid' => $validation['valid'],
            'errors' => $validation['errors'],
            'warnings' => $validation['warnings'],
            'suggestions' => $validation['suggestions']
        ]);
    }

    public function employees()
    {
        return response()->json(User::where('account_status', 'Active')->where('role', '!=', 'Administrator Officer')->select('id', 'first_name', 'last_name', 'employee_id', 'department')->orderBy('last_name')->get());
    }

    public function destroy(AttendanceRecord $attendance)
    {
        $attendance->delete();
        return response()->json(['message' => 'Record deleted.']);
    }

    private function computeHours(array $data): array
    {
        $totalMins = 0;
        // AM session
        if (!empty($data['am_in']) && !empty($data['am_out'])) {
            $amIn = strtotime($data['am_in']);
            $amOut = strtotime($data['am_out']);
            $totalMins += max(0, ($amOut - $amIn) / 60);
        }
        // PM session
        if (!empty($data['pm_in']) && !empty($data['pm_out'])) {
            $pmIn = strtotime($data['pm_in']);
            $pmOut = strtotime($data['pm_out']);
            $totalMins += max(0, ($pmOut - $pmIn) / 60);
        }
        $data['total_hours'] = round($totalMins / 60, 2);

        // Late: AM arrival after 8:00
        $data['late_minutes'] = 0;
        if (!empty($data['am_in'])) {
            $amIn = strtotime($data['am_in']);
            $scheduleAmIn = strtotime('08:00');
            $data['late_minutes'] = max(0, round(($amIn - $scheduleAmIn) / 60));
        }

        // Undertime: PM departure before 17:00
        $data['undertime_minutes'] = 0;
        if (!empty($data['pm_out'])) {
            $pmOut = strtotime($data['pm_out']);
            $schedulePmOut = strtotime('17:00');
            $data['undertime_minutes'] = max(0, round(($schedulePmOut - $pmOut) / 60));
        }

        // Overtime: PM departure after 17:00
        $data['overtime_hours'] = 0;
        if (!empty($data['pm_out'])) {
            $pmOut = strtotime($data['pm_out']);
            $schedulePmOut = strtotime('17:00');
            $data['overtime_hours'] = round(max(0, ($pmOut - $schedulePmOut)) / 3600, 2);
        }

        return $data;
    }
}
