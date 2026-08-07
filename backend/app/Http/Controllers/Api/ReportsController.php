<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\User;
use App\Models\LeaveRequest;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportsController extends Controller
{
    /**
     * Generate monthly attendance report
     */
    public function monthlyAttendanceReport(Request $request)
    {
        $request->validate([
            'month' => 'required|date_format:Y-m',
            'user_id' => 'nullable|exists:users,id',
            'department' => 'nullable|string',
            'format' => 'nullable|in:json,csv,pdf'
        ]);

        $month = $request->input('month');
        $userId = $request->input('user_id');
        $department = $request->input('department');
        $format = $request->input('format', 'json');

        $query = AttendanceRecord::with('user:id,first_name,last_name,employee_id,department')
            ->whereMonth('date', substr($month, 5, 2))
            ->whereYear('date', substr($month, 0, 4));

        if ($userId) {
            $query->where('user_id', $userId);
        }

        if ($department) {
            $query->whereHas('user', function($q) use ($department) {
                $q->where('department', $department);
            });
        }

        $records = $query->orderBy('date')->orderBy('user_id')->get();

        // Group by user and calculate statistics
        $reportData = $records->groupBy('user_id')->map(function ($userRecords, $userId) use ($month) {
            $user = $userRecords->first()->user;
            
            return [
                'user' => [
                    'id' => $user->id,
                    'name' => "{$user->first_name} {$user->last_name}",
                    'employee_id' => $user->employee_id,
                    'department' => $user->department
                ],
                'statistics' => [
                    'total_days_recorded' => $userRecords->count(),
                    'present_days' => $userRecords->where('status', 'Present')->count(),
                    'absent_days' => $userRecords->where('status', 'Absent')->count(),
                    'late_days' => $userRecords->where('status', 'Late')->count(),
                    'half_days' => $userRecords->where('status', 'Half-day')->count(),
                    'leave_days' => $userRecords->where('status', 'On Leave')->count(),
                    'total_hours_worked' => round($userRecords->sum('total_hours'), 2),
                    'total_late_minutes' => $userRecords->sum('late_minutes'),
                    'total_undertime_minutes' => $userRecords->sum('undertime_minutes'),
                    'average_hours_per_day' => round($userRecords->avg('total_hours'), 2),
                    'attendance_rate' => $userRecords->count() > 0 ? 
                        round(($userRecords->whereIn('status', ['Present', 'Late'])->count() / $userRecords->count()) * 100, 1) : 0
                ],
                'records' => $userRecords->map(function ($record) {
                    return [
                        'date' => $record->date,
                        'am_in' => $record->am_in,
                        'am_out' => $record->am_out,
                        'pm_in' => $record->pm_in,
                        'pm_out' => $record->pm_out,
                        'total_hours' => $record->total_hours,
                        'late_minutes' => $record->late_minutes,
                        'undertime_minutes' => $record->undertime_minutes,
                        'status' => $record->status,
                        'remarks' => $record->remarks
                    ];
                })
            ];
        });

        $summary = [
            'month' => Carbon::createFromFormat('Y-m', $month)->format('F Y'),
            'total_employees' => $reportData->count(),
            'total_records' => $records->count(),
            'department_filter' => $department,
            'generated_at' => now()->toISOString()
        ];

        if ($format === 'csv') {
            return $this->exportCSV($reportData, $summary, 'monthly_attendance_report');
        }

        return response()->json([
            'summary' => $summary,
            'data' => $reportData->values()
        ]);
    }

    /**
     * Generate teacher attendance summary
     */
    public function teacherAttendanceSummary(Request $request)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'format' => 'nullable|in:json,csv,pdf'
        ]);

        $userId = $request->input('user_id');
        $startDate = $request->input('start_date');
        $endDate = $request->input('end_date');
        $format = $request->input('format', 'json');

        $user = User::findOrFail($userId);
        
        $records = AttendanceRecord::where('user_id', $userId)
            ->whereBetween('date', [$startDate, $endDate])
            ->orderBy('date')
            ->get();

        // Calculate detailed statistics
        $statistics = [
            'period' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'total_days' => Carbon::parse($startDate)->diffInDays(Carbon::parse($endDate)) + 1,
                'working_days' => $this->calculateWorkingDays($startDate, $endDate)
            ],
            'attendance' => [
                'total_records' => $records->count(),
                'present_days' => $records->where('status', 'Present')->count(),
                'absent_days' => $records->where('status', 'Absent')->count(),
                'late_days' => $records->where('status', 'Late')->count(),
                'half_days' => $records->where('status', 'Half-day')->count(),
                'leave_days' => $records->where('status', 'On Leave')->count(),
                'holiday_days' => $records->where('status', 'Holiday')->count()
            ],
            'time_analysis' => [
                'total_hours_worked' => round($records->sum('total_hours'), 2),
                'average_hours_per_day' => round($records->avg('total_hours'), 2),
                'total_late_minutes' => $records->sum('late_minutes'),
                'total_undertime_minutes' => $records->sum('undertime_minutes'),
                'most_common_arrival_time' => $this->getMostCommonTime($records, 'am_in'),
                'most_common_departure_time' => $this->getMostCommonTime($records, 'pm_out')
            ],
            'rates' => [
                'attendance_rate' => $records->count() > 0 ? 
                    round(($records->whereIn('status', ['Present', 'Late'])->count() / $records->count()) * 100, 1) : 0,
                'punctuality_rate' => $records->count() > 0 ? 
                    round(($records->where('status', 'Present')->count() / $records->count()) * 100, 1) : 0,
                'absenteeism_rate' => $records->count() > 0 ? 
                    round(($records->where('status', 'Absent')->count() / $records->count()) * 100, 1) : 0
            ]
        ];

        // Monthly breakdown
        $monthlyBreakdown = $records->groupBy(function ($record) {
            return Carbon::parse($record->date)->format('Y-m');
        })->map(function ($monthRecords, $month) {
            return [
                'month' => Carbon::createFromFormat('Y-m', $month)->format('F Y'),
                'total_records' => $monthRecords->count(),
                'present_days' => $monthRecords->where('status', 'Present')->count(),
                'late_days' => $monthRecords->where('status', 'Late')->count(),
                'absent_days' => $monthRecords->where('status', 'Absent')->count(),
                'total_hours' => round($monthRecords->sum('total_hours'), 2),
                'attendance_rate' => $monthRecords->count() > 0 ? 
                    round(($monthRecords->whereIn('status', ['Present', 'Late'])->count() / $monthRecords->count()) * 100, 1) : 0
            ];
        });

        $reportData = [
            'employee' => [
                'id' => $user->id,
                'name' => "{$user->first_name} {$user->last_name}",
                'employee_id' => $user->employee_id,
                'department' => $user->department,
                'position' => $user->position ?? 'Teacher'
            ],
            'statistics' => $statistics,
            'monthly_breakdown' => $monthlyBreakdown->values(),
            'records' => $records->map(function ($record) {
                return [
                    'date' => $record->date,
                    'day_of_week' => Carbon::parse($record->date)->format('l'),
                    'am_in' => $record->am_in,
                    'am_out' => $record->am_out,
                    'pm_in' => $record->pm_in,
                    'pm_out' => $record->pm_out,
                    'total_hours' => $record->total_hours,
                    'late_minutes' => $record->late_minutes,
                    'undertime_minutes' => $record->undertime_minutes,
                    'status' => $record->status,
                    'remarks' => $record->remarks
                ];
            }),
            'generated_at' => now()->toISOString()
        ];

        if ($format === 'csv') {
            return $this->exportTeacherCSV($reportData, 'teacher_attendance_summary');
        }

        return response()->json($reportData);
    }

    /**
     * Generate late arrivals report
     */
    public function lateArrivalsReport(Request $request)
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'department' => 'nullable|string',
            'min_late_minutes' => 'nullable|integer|min:1',
            'format' => 'nullable|in:json,csv'
        ]);

        $startDate = $request->input('start_date');
        $endDate = $request->input('end_date');
        $department = $request->input('department');
        $minLateMinutes = $request->input('min_late_minutes', 1);
        $format = $request->input('format', 'json');

        $query = AttendanceRecord::with('user:id,first_name,last_name,employee_id,department')
            ->whereBetween('date', [$startDate, $endDate])
            ->where('late_minutes', '>=', $minLateMinutes)
            ->whereIn('status', ['Late', 'Present']);

        if ($department) {
            $query->whereHas('user', function($q) use ($department) {
                $q->where('department', $department);
            });
        }

        $records = $query->orderByDesc('late_minutes')->orderBy('date')->get();

        $reportData = [
            'summary' => [
                'period' => "{$startDate} to {$endDate}",
                'total_late_instances' => $records->count(),
                'unique_employees' => $records->pluck('user_id')->unique()->count(),
                'average_late_minutes' => round($records->avg('late_minutes'), 1),
                'total_late_minutes' => $records->sum('late_minutes'),
                'department_filter' => $department,
                'min_late_minutes_filter' => $minLateMinutes
            ],
            'top_offenders' => $records->groupBy('user_id')->map(function ($userRecords) {
                $user = $userRecords->first()->user;
                return [
                    'employee' => [
                        'name' => "{$user->first_name} {$user->last_name}",
                        'employee_id' => $user->employee_id,
                        'department' => $user->department
                    ],
                    'late_count' => $userRecords->count(),
                    'total_late_minutes' => $userRecords->sum('late_minutes'),
                    'average_late_minutes' => round($userRecords->avg('late_minutes'), 1),
                    'worst_late_minutes' => $userRecords->max('late_minutes')
                ];
            })->sortByDesc('late_count')->take(10)->values(),
            'records' => $records->map(function ($record) {
                return [
                    'date' => $record->date,
                    'employee_name' => "{$record->user->first_name} {$record->user->last_name}",
                    'employee_id' => $record->user->employee_id,
                    'department' => $record->user->department,
                    'am_in' => $record->am_in,
                    'late_minutes' => $record->late_minutes,
                    'status' => $record->status,
                    'remarks' => $record->remarks
                ];
            }),
            'generated_at' => now()->toISOString()
        ];

        if ($format === 'csv') {
            return $this->exportLateArrivalsCSV($reportData, 'late_arrivals_report');
        }

        return response()->json($reportData);
    }

    /**
     * Generate undertime report
     */
    public function undertimeReport(Request $request)
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'department' => 'nullable|string',
            'min_undertime_minutes' => 'nullable|integer|min:1',
            'format' => 'nullable|in:json,csv'
        ]);

        $startDate = $request->input('start_date');
        $endDate = $request->input('end_date');
        $department = $request->input('department');
        $minUndertimeMinutes = $request->input('min_undertime_minutes', 1);
        $format = $request->input('format', 'json');

        $query = AttendanceRecord::with('user:id,first_name,last_name,employee_id,department')
            ->whereBetween('date', [$startDate, $endDate])
            ->where('undertime_minutes', '>=', $minUndertimeMinutes);

        if ($department) {
            $query->whereHas('user', function($q) use ($department) {
                $q->where('department', $department);
            });
        }

        $records = $query->orderByDesc('undertime_minutes')->orderBy('date')->get();

        $reportData = [
            'summary' => [
                'period' => "{$startDate} to {$endDate}",
                'total_undertime_instances' => $records->count(),
                'unique_employees' => $records->pluck('user_id')->unique()->count(),
                'average_undertime_minutes' => round($records->avg('undertime_minutes'), 1),
                'total_undertime_minutes' => $records->sum('undertime_minutes'),
                'total_undertime_hours' => round($records->sum('undertime_minutes') / 60, 2),
                'department_filter' => $department
            ],
            'top_undertime_employees' => $records->groupBy('user_id')->map(function ($userRecords) {
                $user = $userRecords->first()->user;
                return [
                    'employee' => [
                        'name' => "{$user->first_name} {$user->last_name}",
                        'employee_id' => $user->employee_id,
                        'department' => $user->department
                    ],
                    'undertime_count' => $userRecords->count(),
                    'total_undertime_minutes' => $userRecords->sum('undertime_minutes'),
                    'total_undertime_hours' => round($userRecords->sum('undertime_minutes') / 60, 2),
                    'average_undertime_minutes' => round($userRecords->avg('undertime_minutes'), 1)
                ];
            })->sortByDesc('total_undertime_minutes')->take(10)->values(),
            'records' => $records->map(function ($record) {
                return [
                    'date' => $record->date,
                    'employee_name' => "{$record->user->first_name} {$record->user->last_name}",
                    'employee_id' => $record->user->employee_id,
                    'department' => $record->user->department,
                    'pm_out' => $record->pm_out,
                    'undertime_minutes' => $record->undertime_minutes,
                    'undertime_hours' => round($record->undertime_minutes / 60, 2),
                    'total_hours_worked' => $record->total_hours,
                    'remarks' => $record->remarks
                ];
            }),
            'generated_at' => now()->toISOString()
        ];

        if ($format === 'csv') {
            return $this->exportUndertimeCSV($reportData, 'undertime_report');
        }

        return response()->json($reportData);
    }

    /**
     * Generate attendance statistics report
     */
    public function attendanceStatistics(Request $request)
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'department' => 'nullable|string'
        ]);

        $startDate = $request->input('start_date');
        $endDate = $request->input('end_date');
        $department = $request->input('department');

        $query = AttendanceRecord::with('user:id,first_name,last_name,employee_id,department')
            ->whereBetween('date', [$startDate, $endDate]);

        if ($department) {
            $query->whereHas('user', function($q) use ($department) {
                $q->where('department', $department);
            });
        }

        $records = $query->get();

        // Overall statistics
        $overallStats = [
            'total_records' => $records->count(),
            'unique_employees' => $records->pluck('user_id')->unique()->count(),
            'status_breakdown' => [
                'present' => $records->where('status', 'Present')->count(),
                'late' => $records->where('status', 'Late')->count(),
                'absent' => $records->where('status', 'Absent')->count(),
                'half_day' => $records->where('status', 'Half-day')->count(),
                'on_leave' => $records->where('status', 'On Leave')->count(),
                'holiday' => $records->where('status', 'Holiday')->count()
            ],
            'time_statistics' => [
                'total_hours_worked' => round($records->sum('total_hours'), 2),
                'average_hours_per_record' => round($records->avg('total_hours'), 2),
                'total_late_minutes' => $records->sum('late_minutes'),
                'total_undertime_minutes' => $records->sum('undertime_minutes'),
                'average_late_minutes' => round($records->where('late_minutes', '>', 0)->avg('late_minutes'), 1),
                'average_undertime_minutes' => round($records->where('undertime_minutes', '>', 0)->avg('undertime_minutes'), 1)
            ],
            'rates' => [
                'overall_attendance_rate' => $records->count() > 0 ? 
                    round(($records->whereIn('status', ['Present', 'Late'])->count() / $records->count()) * 100, 1) : 0,
                'punctuality_rate' => $records->count() > 0 ? 
                    round(($records->where('status', 'Present')->count() / $records->count()) * 100, 1) : 0,
                'absenteeism_rate' => $records->count() > 0 ? 
                    round(($records->where('status', 'Absent')->count() / $records->count()) * 100, 1) : 0
            ]
        ];

        // Department breakdown
        $departmentStats = $records->groupBy('user.department')->map(function ($deptRecords, $dept) {
            return [
                'department' => $dept,
                'total_records' => $deptRecords->count(),
                'unique_employees' => $deptRecords->pluck('user_id')->unique()->count(),
                'present_count' => $deptRecords->where('status', 'Present')->count(),
                'late_count' => $deptRecords->where('status', 'Late')->count(),
                'absent_count' => $deptRecords->where('status', 'Absent')->count(),
                'attendance_rate' => $deptRecords->count() > 0 ? 
                    round(($deptRecords->whereIn('status', ['Present', 'Late'])->count() / $deptRecords->count()) * 100, 1) : 0,
                'average_hours' => round($deptRecords->avg('total_hours'), 2),
                'total_late_minutes' => $deptRecords->sum('late_minutes'),
                'total_undertime_minutes' => $deptRecords->sum('undertime_minutes')
            ];
        })->values();

        // Daily trend analysis
        $dailyTrends = $records->groupBy('date')->map(function ($dayRecords, $date) {
            return [
                'date' => $date,
                'day_of_week' => Carbon::parse($date)->format('l'),
                'total_records' => $dayRecords->count(),
                'present_count' => $dayRecords->where('status', 'Present')->count(),
                'late_count' => $dayRecords->where('status', 'Late')->count(),
                'absent_count' => $dayRecords->where('status', 'Absent')->count(),
                'attendance_rate' => $dayRecords->count() > 0 ? 
                    round(($dayRecords->whereIn('status', ['Present', 'Late'])->count() / $dayRecords->count()) * 100, 1) : 0,
                'average_hours' => round($dayRecords->avg('total_hours'), 2),
                'total_late_minutes' => $dayRecords->sum('late_minutes')
            ];
        })->sortBy('date')->values();

        return response()->json([
            'period' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'department_filter' => $department
            ],
            'overall_statistics' => $overallStats,
            'department_breakdown' => $departmentStats,
            'daily_trends' => $dailyTrends,
            'generated_at' => now()->toISOString()
        ]);
    }

    /**
     * Helper methods
     */
    private function calculateWorkingDays($startDate, $endDate)
    {
        $start = Carbon::parse($startDate);
        $end = Carbon::parse($endDate);
        $workingDays = 0;

        while ($start->lte($end)) {
            if ($start->isWeekday()) {
                $workingDays++;
            }
            $start->addDay();
        }

        return $workingDays;
    }

    private function getMostCommonTime($records, $field)
    {
        $times = $records->pluck($field)->filter()->countBy();
        if ($times->isEmpty()) {
            return null;
        }
        return $times->sortByDesc(function ($count) {
            return $count;
        })->keys()->first();
    }

    private function exportCSV($data, $summary, $filename)
    {
        $csvData = [];
        
        // Add summary header
        $csvData[] = ['Monthly Attendance Report'];
        $csvData[] = ['Month', $summary['month']];
        $csvData[] = ['Total Employees', $summary['total_employees']];
        $csvData[] = ['Total Records', $summary['total_records']];
        $csvData[] = ['Generated At', $summary['generated_at']];
        $csvData[] = []; // Empty row

        // Add data headers
        $csvData[] = [
            'Employee ID', 'Name', 'Department', 'Total Days', 'Present Days', 'Absent Days', 
            'Late Days', 'Total Hours', 'Late Minutes', 'Undertime Minutes', 'Attendance Rate %'
        ];

        // Add data rows
        foreach ($data as $employee) {
            $csvData[] = [
                $employee['user']['employee_id'],
                $employee['user']['name'],
                $employee['user']['department'],
                $employee['statistics']['total_days_recorded'],
                $employee['statistics']['present_days'],
                $employee['statistics']['absent_days'],
                $employee['statistics']['late_days'],
                $employee['statistics']['total_hours_worked'],
                $employee['statistics']['total_late_minutes'],
                $employee['statistics']['total_undertime_minutes'],
                $employee['statistics']['attendance_rate']
            ];
        }

        return $this->generateCSVResponse($csvData, $filename);
    }

    private function exportTeacherCSV($data, $filename)
    {
        $csvData = [];
        
        // Add headers
        $csvData[] = ['Teacher Attendance Summary'];
        $csvData[] = ['Employee', $data['employee']['name']];
        $csvData[] = ['Employee ID', $data['employee']['employee_id']];
        $csvData[] = ['Department', $data['employee']['department']];
        $csvData[] = ['Period', "{$data['statistics']['period']['start_date']} to {$data['statistics']['period']['end_date']}"];
        $csvData[] = []; // Empty row

        // Summary statistics
        $csvData[] = ['SUMMARY STATISTICS'];
        $csvData[] = ['Total Records', $data['statistics']['attendance']['total_records']];
        $csvData[] = ['Present Days', $data['statistics']['attendance']['present_days']];
        $csvData[] = ['Late Days', $data['statistics']['attendance']['late_days']];
        $csvData[] = ['Absent Days', $data['statistics']['attendance']['absent_days']];
        $csvData[] = ['Total Hours Worked', $data['statistics']['time_analysis']['total_hours_worked']];
        $csvData[] = ['Attendance Rate %', $data['statistics']['rates']['attendance_rate']];
        $csvData[] = []; // Empty row

        // Daily records
        $csvData[] = ['DAILY RECORDS'];
        $csvData[] = [
            'Date', 'Day', 'AM In', 'AM Out', 'PM In', 'PM Out', 
            'Total Hours', 'Late Minutes', 'Undertime Minutes', 'Status', 'Remarks'
        ];

        foreach ($data['records'] as $record) {
            $csvData[] = [
                $record['date'],
                $record['day_of_week'],
                $record['am_in'],
                $record['am_out'],
                $record['pm_in'],
                $record['pm_out'],
                $record['total_hours'],
                $record['late_minutes'],
                $record['undertime_minutes'],
                $record['status'],
                $record['remarks']
            ];
        }

        return $this->generateCSVResponse($csvData, $filename);
    }

    private function exportLateArrivalsCSV($data, $filename)
    {
        $csvData = [];
        
        // Add headers
        $csvData[] = ['Late Arrivals Report'];
        $csvData[] = ['Period', $data['summary']['period']];
        $csvData[] = ['Total Late Instances', $data['summary']['total_late_instances']];
        $csvData[] = ['Average Late Minutes', $data['summary']['average_late_minutes']];
        $csvData[] = []; // Empty row

        $csvData[] = [
            'Date', 'Employee Name', 'Employee ID', 'Department', 
            'AM In Time', 'Late Minutes', 'Status', 'Remarks'
        ];

        foreach ($data['records'] as $record) {
            $csvData[] = [
                $record['date'],
                $record['employee_name'],
                $record['employee_id'],
                $record['department'],
                $record['am_in'],
                $record['late_minutes'],
                $record['status'],
                $record['remarks']
            ];
        }

        return $this->generateCSVResponse($csvData, $filename);
    }

    private function exportUndertimeCSV($data, $filename)
    {
        $csvData = [];
        
        // Add headers
        $csvData[] = ['Undertime Report'];
        $csvData[] = ['Period', $data['summary']['period']];
        $csvData[] = ['Total Undertime Instances', $data['summary']['total_undertime_instances']];
        $csvData[] = ['Total Undertime Hours', $data['summary']['total_undertime_hours']];
        $csvData[] = []; // Empty row

        $csvData[] = [
            'Date', 'Employee Name', 'Employee ID', 'Department', 
            'PM Out Time', 'Undertime Minutes', 'Undertime Hours', 'Total Hours Worked', 'Remarks'
        ];

        foreach ($data['records'] as $record) {
            $csvData[] = [
                $record['date'],
                $record['employee_name'],
                $record['employee_id'],
                $record['department'],
                $record['pm_out'],
                $record['undertime_minutes'],
                $record['undertime_hours'],
                $record['total_hours_worked'],
                $record['remarks']
            ];
        }

        return $this->generateCSVResponse($csvData, $filename);
    }

    private function generateCSVResponse($data, $filename)
    {
        $csv = fopen('php://temp', 'w');
        
        foreach ($data as $row) {
            fputcsv($csv, $row);
        }
        
        rewind($csv);
        $csvContent = stream_get_contents($csv);
        fclose($csv);
        
        return response($csvContent)
            ->header('Content-Type', 'text/csv')
            ->header('Content-Disposition', 'attachment; filename="' . $filename . '_' . date('Y-m-d') . '.csv"');
    }
}