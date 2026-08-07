<?php

namespace App\Services;

use App\Models\AttendanceRecord;
use App\Models\User;
use App\Models\Document;
use App\Models\LeaveRequest;
use App\Models\ActivityLog;
use App\Models\Announcement;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DatabaseOptimizationService
{
    /**
     * Cache duration in minutes
     */
    const CACHE_DURATION = 30;

    /**
     * Get optimized dashboard statistics with caching
     */
    public function getDashboardStats()
    {
        return Cache::remember('dashboard_stats', self::CACHE_DURATION, function () {
            // Use single queries with subqueries to reduce database hits
            $today = Carbon::today()->format('Y-d');

            // Get all basic counts in optimized queries
            $stats = DB::select("
                SELECT 
                    (SELECT COUNT(*) FROM users WHERE role != 'Administrator Officer') as total_employees,
                    (SELECT COUNT(*) FROM leave_requests WHERE status = 'Pending') as pending_leaves,
                    (SELECT COUNT(*) FROM users WHERE account_status = 'Pending Approval') as pending_accounts,
                    (SELECT COUNT(*) FROM documents WHERE status = 'Active') as total_documents,
                    (SELECT COUNT(*) FROM announcements) as total_announcements,
                    (SELECT COUNT(*) FROM attendance_records WHERE date = ? AND status = 'Present') as present_today,
                    (SELECT COUNT(*) FROM attendance_records WHERE date = ? AND status = 'Absent') as absent_today,
                    (SELECT COUNT(*) FROM attendance_records WHERE date = ? AND status = 'Late') as late_today,
                    (SELECT COUNT(*) FROM attendance_records) as total_attendance_records,
                    (SELECT COUNT(*) FROM documents WHERE created_at >= ?) as recent_uploads
            ", [$today, $today, $today, Carbon::now()->subDays(7)]);

            return (array) $stats[0];
        });
    }

    /**
     * Get optimized attendance trend data
     */
    public function getAttendanceTrend()
    {
        return Cache::remember('attendance_trend', self::CACHE_DURATION, function () {
            $startDate = Carbon::now()->subDays(6)->format('Y-m-d');
            $endDate = Carbon::now()->format('Y-m-d');

            // Use single query with conditional aggregation
            $results = DB::select("
                SELECT 
                    date,
                    SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present,
                    SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent,
                    SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) as late
                FROM attendance_records 
                WHERE date BETWEEN ? AND ?
                GROUP BY date
                ORDER BY date
            ", [$startDate, $endDate]);

            // Fill in missing dates with zeros
            $trend = [];
            for ($i = 6; $i >= 0; $i--) {
                $date = Carbon::now()->subDays($i);
                $dateStr = $date->format('Y-m-d');
                
                $found = collect($results)->firstWhere('date', $dateStr);
                
                $trend[] = [
                    'date' => $date->format('M d'),
                    'day' => $date->format('D'),
                    'present' => $found ? (int)$found->present : 0,
                    'absent' => $found ? (int)$found->absent : 0,
                    'late' => $found ? (int)$found->late : 0,
                ];
            }

            return $trend;
        });
    }

    /**
     * Get optimized monthly attendance statistics
     */
    public function getMonthlyAttendanceStats($year, $month)
    {
        $cacheKey = "monthly_stats_{$year}_{$month}";
        
        return Cache::remember($cacheKey, self::CACHE_DURATION * 2, function () use ($year, $month) {
            // Single optimized query for all monthly stats
            $result = DB::selectOne("
                SELECT 
                    COUNT(*) as total_records,
                    SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as total_present,
                    SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as total_absent,
                    SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) as total_late,
                    SUM(total_hours) as total_hours,
                    SUM(late_minutes) as total_late_minutes,
                    SUM(undertime_minutes) as total_undertime_minutes,
                    AVG(total_hours) as avg_hours_per_day
                FROM attendance_records 
                WHERE YEAR(date) = ? AND MONTH(date) = ?
            ", [$year, $month]);

            if (!$result) {
                return $this->getEmptyMonthlyStats($year, $month);
            }

            $attendanceRate = $result->total_records > 0 
                ? round(($result->total_present / $result->total_records) * 100, 1) 
                : 0;

            return [
                'month' => Carbon::createFromDate($year, $month, 1)->format('F Y'),
                'total_records' => (int)$result->total_records,
                'total_present' => (int)$result->total_present,
                'total_absent' => (int)$result->total_absent,
                'total_late' => (int)$result->total_late,
                'total_hours' => round($result->total_hours ?? 0, 2),
                'total_late_minutes' => (int)$result->total_late_minutes,
                'total_undertime_minutes' => (int)$result->total_undertime_minutes,
                'avg_hours_per_day' => round($result->avg_hours_per_day ?? 0, 2),
                'attendance_rate' => $attendanceRate,
            ];
        });
    }

    /**
     * Get optimized employee status breakdown
     */
    public function getEmployeeStatusBreakdown()
    {
        return Cache::remember('employee_status', self::CACHE_DURATION, function () {
            $results = DB::select("
                SELECT 
                    account_status,
                    COUNT(*) as count
                FROM users 
                WHERE role != 'Administrator Officer'
                GROUP BY account_status
            ");

            $breakdown = [
                'Active' => 0,
                'Pending Approval' => 0,
                'Inactive' => 0,
            ];

            foreach ($results as $result) {
                if (isset($breakdown[$result->account_status])) {
                    $breakdown[$result->account_status] = (int)$result->count;
                }
            }

            return array_map(function ($status, $count) {
                return [
                    'name' => $status === 'Pending Approval' ? 'Pending' : $status,
                    'value' => $count
                ];
            }, array_keys($breakdown), $breakdown);
        });
    }

    /**
     * Get optimized document allocation by category
     */
    public function getDocumentAllocation()
    {
        return Cache::remember('document_allocation', self::CACHE_DURATION, function () {
            return DB::select("
                SELECT 
                    COALESCE(category, 'General') as name,
                    COUNT(*) as count
                FROM documents 
                WHERE status = 'Active'
                GROUP BY category
                ORDER BY count DESC
                LIMIT 10
            ");
        });
    }

    /**
     * Get optimized recent activities
     */
    public function getRecentActivities($limit = 8)
    {
        return Cache::remember("recent_activities_{$limit}", 10, function () use ($limit) {
            // Use join instead of with() for better performance
            $activities = DB::select("
                SELECT 
                    al.action,
                    al.module,
                    al.description,
                    al.created_at,
                    COALESCE(CONCAT(u.first_name, ' ', u.last_name), 'System') as user_name
                FROM activity_logs al
                LEFT JOIN users u ON al.user_id = u.id
                ORDER BY al.created_at DESC
                LIMIT ?
            ", [$limit]);

            return collect($activities)->map(function ($activity) {
                return [
                    'name' => $activity->user_name,
                    'action' => $activity->description,
                    'module' => $activity->module,
                    'time' => Carbon::parse($activity->created_at)->diffForHumans(),
                    'status' => $this->getActivityStatus($activity->action),
                ];
            });
        });
    }

    /**
     * Get optimized attendance records with pagination
     */
    public function getAttendanceRecords($filters = [])
    {
        $query = AttendanceRecord::select([
            'attendance_records.*',
            'users.first_name',
            'users.last_name', 
            'users.employee_id',
            'users.department'
        ])
        ->join('users', 'attendance_records.user_id', '=', 'users.id');

        // Apply filters efficiently using indexes
        if (!empty($filters['user_id'])) {
            $query->where('attendance_records.user_id', $filters['user_id']);
        }

        if (!empty($filters['date'])) {
            $query->where('attendance_records.date', $filters['date']);
        }

        if (!empty($filters['month'])) {
            [$year, $month] = explode('-', $filters['month']);
            $query->whereYear('attendance_records.date', $year)
                  ->whereMonth('attendance_records.date', $month);
        }

        if (!empty($filters['status'])) {
            $query->where('attendance_records.status', $filters['status']);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('users.first_name', 'like', "%{$search}%")
                  ->orWhere('users.last_name', 'like', "%{$search}%")
                  ->orWhere('users.employee_id', 'like', "%{$search}%");
            });
        }

        return $query->orderByDesc('attendance_records.date')
                    ->orderBy('users.last_name')
                    ->paginate($filters['per_page'] ?? 50);
    }

    /**
     * Optimized bulk attendance statistics for reports
     */
    public function getAttendanceStatistics($startDate, $endDate, $department = null)
    {
        $cacheKey = "attendance_stats_{$startDate}_{$endDate}_{$department}";
        
        return Cache::remember($cacheKey, self::CACHE_DURATION * 4, function () use ($startDate, $endDate, $department) {
            $query = "
                SELECT 
                    COUNT(*) as total_records,
                    COUNT(DISTINCT ar.user_id) as unique_employees,
                    SUM(CASE WHEN ar.status = 'Present' THEN 1 ELSE 0 END) as present_count,
                    SUM(CASE WHEN ar.status = 'Late' THEN 1 ELSE 0 END) as late_count,
                    SUM(CASE WHEN ar.status = 'Absent' THEN 1 ELSE 0 END) as absent_count,
                    SUM(CASE WHEN ar.status = 'Half-day' THEN 1 ELSE 0 END) as half_day_count,
                    SUM(CASE WHEN ar.status = 'On Leave' THEN 1 ELSE 0 END) as on_leave_count,
                    SUM(CASE WHEN ar.status = 'Holiday' THEN 1 ELSE 0 END) as holiday_count,
                    SUM(ar.total_hours) as total_hours,
                    AVG(ar.total_hours) as avg_hours,
                    SUM(ar.late_minutes) as total_late_minutes,
                    SUM(ar.undertime_minutes) as total_undertime_minutes
                FROM attendance_records ar
                JOIN users u ON ar.user_id = u.id
                WHERE ar.date BETWEEN ? AND ?
            ";

            $params = [$startDate, $endDate];
            
            if ($department) {
                $query .= " AND u.department = ?";
                $params[] = $department;
            }

            $result = DB::selectOne($query, $params);

            return $result;
        });
    }

    /**
     * Optimize leave requests queries
     */
    public function getLeaveStatistics($year = null)
    {
        $year = $year ?? now()->year;
        $cacheKey = "leave_stats_{$year}";

        return Cache::remember($cacheKey, self::CACHE_DURATION * 2, function () use ($year) {
            return DB::select("
                SELECT 
                    lt.name,
                    lt.code,
                    COUNT(lr.id) as total_requests,
                    SUM(CASE WHEN lr.status = 'Approved' THEN 1 ELSE 0 END) as approved_count,
                    SUM(CASE WHEN lr.status = 'Pending' THEN 1 ELSE 0 END) as pending_count,
                    SUM(CASE WHEN lr.status = 'Rejected' THEN 1 ELSE 0 END) as rejected_count,
                    SUM(CASE WHEN lr.status = 'Approved' THEN lr.total_days ELSE 0 END) as approved_days
                FROM leave_types lt
                LEFT JOIN leave_requests lr ON lt.id = lr.leave_type_id 
                    AND YEAR(lr.created_at) = ?
                WHERE lt.is_active = 1
                GROUP BY lt.id, lt.name, lt.code
                ORDER BY total_requests DESC
            ", [$year]);
        });
    }

    /**
     * Clear all optimization caches
     */
    public function clearOptimizationCaches()
    {
        Cache::forget('dashboard_stats');
        Cache::forget('attendance_trend');
        Cache::forget('employee_status');
        Cache::forget('document_allocation');
        
        // Clear monthly stats for current and previous month
        $current = now();
        $previous = now()->subMonth();
        
        Cache::forget("monthly_stats_{$current->year}_{$current->month}");
        Cache::forget("monthly_stats_{$previous->year}_{$previous->month}");
        
        // Clear recent activities
        for ($i = 5; $i <= 20; $i += 5) {
            Cache::forget("recent_activities_{$i}");
        }
    }

    /**
     * Helper method for activity status
     */
    private function getActivityStatus($action)
    {
        $successActions = ['create', 'approve', 'login', 'register', 'upload', 'bulk_import'];
        $warningActions = ['update', 'reject', 'cancel'];
        $errorActions = ['delete', 'disable', 'logout'];

        $actionLower = strtolower($action);
        
        if (in_array($actionLower, $successActions)) {
            return 'success';
        } elseif (in_array($actionLower, $warningActions)) {
            return 'warning';
        } elseif (in_array($actionLower, $errorActions)) {
            return 'error';
        }

        return 'info';
    }

    /**
     * Helper method for empty monthly stats
     */
    private function getEmptyMonthlyStats($year, $month)
    {
        return [
            'month' => Carbon::createFromDate($year, $month, 1)->format('F Y'),
            'total_records' => 0,
            'total_present' => 0,
            'total_absent' => 0,
            'total_late' => 0,
            'total_hours' => 0,
            'total_late_minutes' => 0,
            'total_undertime_minutes' => 0,
            'avg_hours_per_day' => 0,
            'attendance_rate' => 0,
        ];
    }
}