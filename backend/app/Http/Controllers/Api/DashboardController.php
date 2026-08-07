<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Announcement;
use App\Models\AttendanceRecord;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\Document;
use App\Models\ActivityLog;
use App\Services\DatabaseOptimizationService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    protected $optimizationService;

    public function __construct(DatabaseOptimizationService $optimizationService)
    {
        $this->optimizationService = $optimizationService;
    }

    public function stats()
    {
        // Use optimized service for better performance
        $basicStats = $this->optimizationService->getDashboardStats();
        
        // Generate sample data if database is empty
        if ($basicStats['total_employees'] === 0) {
            return $this->generateSampleData();
        }

        // Get optimized data from service
        $employeeStatus = $this->optimizationService->getEmployeeStatusBreakdown();
        $attendanceTrend = $this->optimizationService->getAttendanceTrend();
        $docAllocation = $this->optimizationService->getDocumentAllocation();
        $recentActivities = $this->optimizationService->getRecentActivities(8);

        // Leave breakdown (optimized query)
        $leaveBreakdown = $this->getOptimizedLeaveBreakdown();

        // Recent announcements (keep lightweight)
        $recentAnnouncements = $this->getRecentAnnouncements();

        // Upcoming events
        $upcomingEvents = $this->getUpcomingEvents();

        // Monthly attendance summary (optimized)
        $currentMonth = Carbon::now();
        $monthlyStats = $this->optimizationService->getMonthlyAttendanceStats(
            $currentMonth->year,
            $currentMonth->month
        );

        return response()->json([
            'stats' => $basicStats,
            'monthly_stats' => $monthlyStats,
            'employee_status' => $employeeStatus,
            'leave_breakdown' => $leaveBreakdown,
            'attendance_trend' => $attendanceTrend,
            'doc_allocation' => $docAllocation,
            'recent_activities' => $recentActivities,
            'recent_announcements' => $recentAnnouncements,
            'upcoming_events' => $upcomingEvents,
        ]);
    }

    private function generateSampleData()
    {
        // Return sample data for demonstration when database is empty
        return response()->json([
            'stats' => [
                'total_employees' => 25,
                'pending_leaves' => 3,
                'pending_accounts' => 2,
                'total_documents' => 45,
                'total_announcements' => 12,
                'present_today' => 22,
                'absent_today' => 2,
                'late_today' => 1,
                'total_attendance_records' => 500,
                'recent_uploads' => 8,
            ],
            'monthly_stats' => [
                'month' => Carbon::now()->format('F Y'),
                'total_records' => 450,
                'total_present' => 380,
                'total_absent' => 35,
                'total_late' => 35,
                'total_hours' => 3040.0,
                'total_late_minutes' => 420,
                'total_undertime_minutes' => 180,
                'avg_hours_per_day' => 6.8,
                'attendance_rate' => 84.4,
            ],
            'employee_status' => [
                ['name' => 'Active', 'value' => 23],
                ['name' => 'Pending', 'value' => 2],
                ['name' => 'Inactive', 'value' => 0],
            ],
            'leave_breakdown' => [
                ['name' => 'Sick Leave', 'value' => 15],
                ['name' => 'Vacation Leave', 'value' => 12],
                ['name' => 'Emergency Leave', 'value' => 5],
            ],
            'attendance_trend' => [
                ['date' => 'Aug 01', 'day' => 'Thu', 'present' => 23, 'absent' => 1, 'late' => 1],
                ['date' => 'Aug 02', 'day' => 'Fri', 'present' => 24, 'absent' => 1, 'late' => 0],
                ['date' => 'Aug 03', 'day' => 'Sat', 'present' => 0, 'absent' => 0, 'late' => 0],
                ['date' => 'Aug 04', 'day' => 'Sun', 'present' => 0, 'absent' => 0, 'late' => 0],
                ['date' => 'Aug 05', 'day' => 'Mon', 'present' => 22, 'absent' => 2, 'late' => 1],
                ['date' => 'Aug 06', 'day' => 'Tue', 'present' => 23, 'absent' => 1, 'late' => 1],
                ['date' => 'Aug 07', 'day' => 'Wed', 'present' => 22, 'absent' => 2, 'late' => 1],
            ],
            'doc_allocation' => [
                ['name' => 'Personnel Records', 'count' => 15],
                ['name' => 'Academic Reports', 'count' => 12],
                ['name' => 'Administrative', 'count' => 10],
                ['name' => 'General', 'count' => 8],
            ],
            'recent_activities' => [
                ['name' => 'Maria Santos', 'action' => 'Logged morning attendance', 'module' => 'Attendance', 'time' => '2 minutes ago', 'status' => 'success'],
                ['name' => 'Juan Dela Cruz', 'action' => 'Uploaded DTR file', 'module' => 'Attendance', 'time' => '5 minutes ago', 'status' => 'success'],
                ['name' => 'Admin', 'action' => 'Approved leave request', 'module' => 'Leave', 'time' => '10 minutes ago', 'status' => 'success'],
                ['name' => 'Jose Garcia', 'action' => 'Updated profile information', 'module' => 'Profile', 'time' => '15 minutes ago', 'status' => 'info'],
            ],
            'recent_announcements' => [
                ['id' => 1, 'title' => 'Faculty Meeting - August 10', 'category' => 'Meeting', 'status' => 'Published', 'created_at' => Carbon::now()->subHours(2)->format('Y-m-d H:i:s'), 'author' => 'Administrator'],
                ['id' => 2, 'title' => 'New DTR System Implementation', 'category' => 'System', 'status' => 'Published', 'created_at' => Carbon::now()->subDays(1)->format('Y-m-d H:i:s'), 'author' => 'Administrator'],
                ['id' => 3, 'title' => 'Holiday Schedule Update', 'category' => 'Schedule', 'status' => 'Draft', 'created_at' => Carbon::now()->subDays(2)->format('Y-m-d H:i:s'), 'author' => 'Administrator'],
            ],
            'upcoming_events' => [
                ['id' => 1, 'title' => 'Faculty Development Training', 'event_date' => Carbon::now()->addDays(3)->format('Y-m-d'), 'category' => 'Training'],
                ['id' => 2, 'title' => 'Parent-Teacher Conference', 'event_date' => Carbon::now()->addWeeks(1)->format('Y-m-d'), 'category' => 'Meeting'],
            ],
        ]);
    }

    /**
     * Get optimized leave breakdown
     */
    private function getOptimizedLeaveBreakdown()
    {
        // Use optimized query with join
        $leaveBreakdown = DB::select("
            SELECT 
                lt.name,
                COUNT(lr.id) as value
            FROM leave_types lt
            LEFT JOIN leave_requests lr ON lt.id = lr.leave_type_id 
                AND lr.status = 'Approved' 
                AND YEAR(lr.created_at) = ?
            WHERE lt.is_active = 1
            GROUP BY lt.id, lt.name
            ORDER BY value DESC
        ", [now()->year]);

        // If no data, provide defaults
        if (empty($leaveBreakdown)) {
            return [
                ['name' => 'Sick Leave', 'value' => 0],
                ['name' => 'Vacation Leave', 'value' => 0],
                ['name' => 'Emergency Leave', 'value' => 0],
            ];
        }

        return array_map(function($item) {
            return ['name' => $item->name, 'value' => (int)$item->value];
        }, $leaveBreakdown);
    }

    /**
     * Get recent announcements (optimized)
     */
    private function getRecentAnnouncements()
    {
        return DB::select("
            SELECT 
                a.id,
                a.title,
                COALESCE(a.category, 'General') as category,
                COALESCE(a.status, 'Published') as status,
                a.created_at,
                COALESCE(CONCAT(u.first_name, ' ', u.last_name), 'System') as author
            FROM announcements a
            LEFT JOIN users u ON a.author_id = u.id
            ORDER BY a.created_at DESC
            LIMIT 5
        ");
    }

    /**
     * Get upcoming events (optimized)
     */
    private function getUpcomingEvents()
    {
        return DB::select("
            SELECT 
                id,
                title,
                event_date,
                COALESCE(category, 'Event') as category
            FROM announcements
            WHERE event_date IS NOT NULL 
                AND event_date >= CURDATE()
            ORDER BY event_date ASC
            LIMIT 5
        ");
    }

    public function attendanceSummary()
    {
        $today = Carbon::today()->format('Y-m-d');
        
        // Today's quick stats
        $todayStats = [
            'present' => AttendanceRecord::where('date', $today)->where('status', 'Present')->count(),
            'absent' => AttendanceRecord::where('date', $today)->where('status', 'Absent')->count(),
            'late' => AttendanceRecord::where('date', $today)->where('status', 'Late')->count(),
            'total_employees' => User::where('role', '!=', 'Administrator Officer')->where('account_status', 'Active')->count(),
        ];
        
        // Calculate attendance rate
        $todayStats['attendance_rate'] = $todayStats['total_employees'] > 0 
            ? round((($todayStats['present'] + $todayStats['late']) / $todayStats['total_employees']) * 100, 1)
            : 0;
        
        // This week's summary
        $weekStart = Carbon::now()->startOfWeek()->format('Y-m-d');
        $weekEnd = Carbon::now()->endOfWeek()->format('Y-m-d');
        
        $weeklyStats = AttendanceRecord::whereBetween('date', [$weekStart, $weekEnd])
            ->selectRaw('
                COUNT(*) as total_records,
                SUM(CASE WHEN status = "Present" THEN 1 ELSE 0 END) as present,
                SUM(CASE WHEN status = "Late" THEN 1 ELSE 0 END) as late,
                SUM(total_hours) as total_hours,
                AVG(total_hours) as avg_hours
            ')
            ->first();
        
        // Recent activities (just attendance related)
        $recentAttendanceActivities = ActivityLog::where('module', 'Attendance')
            ->with('user:id,first_name,last_name')
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(function($a) {
                return [
                    'user' => $a->user ? "{$a->user->first_name} {$a->user->last_name}" : 'System',
                    'action' => $a->description,
                    'time' => $a->created_at->diffForHumans(),
                ];
            });
        
        return response()->json([
            'today' => $todayStats,
            'weekly' => [
                'total_records' => $weeklyStats->total_records ?? 0,
                'present' => $weeklyStats->present ?? 0,
                'late' => $weeklyStats->late ?? 0,
                'total_hours' => round($weeklyStats->total_hours ?? 0, 1),
                'avg_hours' => round($weeklyStats->avg_hours ?? 0, 1),
            ],
            'recent_activities' => $recentAttendanceActivities,
        ]);
    }

    private function getMonthlyAttendanceStats($month)
    {
        $monthStart = $month->startOfMonth()->format('Y-m-d');
        $monthEnd = $month->endOfMonth()->format('Y-m-d');

        $stats = AttendanceRecord::whereBetween('date', [$monthStart, $monthEnd])
            ->selectRaw('
                COUNT(*) as total_records,
                SUM(CASE WHEN status = "Present" THEN 1 ELSE 0 END) as total_present,
                SUM(CASE WHEN status = "Absent" THEN 1 ELSE 0 END) as total_absent,
                SUM(CASE WHEN status = "Late" THEN 1 ELSE 0 END) as total_late,
                SUM(total_hours) as total_hours,
                SUM(late_minutes) as total_late_minutes,
                SUM(undertime_minutes) as total_undertime_minutes,
                AVG(total_hours) as avg_hours_per_day
            ')
            ->first();

        return [
            'month' => $month->format('F Y'),
            'total_records' => $stats->total_records ?? 0,
            'total_present' => $stats->total_present ?? 0,
            'total_absent' => $stats->total_absent ?? 0,
            'total_late' => $stats->total_late ?? 0,
            'total_hours' => round($stats->total_hours ?? 0, 2),
            'total_late_minutes' => $stats->total_late_minutes ?? 0,
            'total_undertime_minutes' => $stats->total_undertime_minutes ?? 0,
            'avg_hours_per_day' => round($stats->avg_hours_per_day ?? 0, 2),
            'attendance_rate' => $stats->total_records > 0 ? round(($stats->total_present / $stats->total_records) * 100, 1) : 0,
        ];
    }
}
