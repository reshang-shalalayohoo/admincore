<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LeaveType;
use App\Models\LeaveRequest;
use App\Models\LeaveBalance;
use App\Models\ActivityLog;
use Illuminate\Http\Request;

class LeaveController extends Controller
{
    public function types() { return response()->json(LeaveType::where('is_active', true)->get()); }

    public function index(Request $request)
    {
        $query = LeaveRequest::with(['user:id,first_name,last_name,employee_id,department', 'leaveType:id,name,code', 'approver:id,first_name,last_name']);
        if ($request->filled('status') && $request->status !== 'All') $query->where('status', $request->status);
        if ($request->filled('user_id')) $query->where('user_id', $request->user_id);
        if ($request->filled('search')) {
            $s = $request->search;
            $query->whereHas('user', fn($q) => $q->where('first_name', 'like', "%{$s}%")->orWhere('last_name', 'like', "%{$s}%"));
        }
        $query->orderByDesc('created_at');
        return response()->json($query->paginate($request->get('per_page', 15)));
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'user_id' => 'required|exists:users,id',
            'leave_type_id' => 'required|exists:leave_types,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'reason' => 'required|string',
        ]);
        $start = \Carbon\Carbon::parse($v['start_date']);
        $end = \Carbon\Carbon::parse($v['end_date']);
        $v['total_days'] = $start->diffInDays($end) + 1;
        $v['status'] = 'Pending';

        $leave = LeaveRequest::create($v);
        $leave->load(['user:id,first_name,last_name', 'leaveType:id,name']);
        ActivityLog::log('create', 'Leave', "Leave request by user #{$v['user_id']}: {$v['total_days']} days");
        return response()->json($leave, 201);
    }

    public function approve(Request $request, LeaveRequest $leave)
    {
        $leave->update(['status' => 'Approved', 'approved_by' => $request->user()->id, 'admin_remarks' => $request->admin_remarks]);
        // Deduct from balance
        $bal = LeaveBalance::firstOrCreate(
            ['user_id' => $leave->user_id, 'leave_type_id' => $leave->leave_type_id, 'year' => now()->year],
            ['total_credits' => LeaveType::find($leave->leave_type_id)->default_days ?? 0, 'used' => 0]
        );
        $bal->increment('used', $leave->total_days);
        $bal->update(['remaining' => $bal->total_credits - $bal->used]);

        ActivityLog::log('approve', 'Leave', "Approved leave #{$leave->id}");
        return response()->json(['message' => 'Leave approved.', 'leave' => $leave->fresh(['user', 'leaveType', 'approver'])]);
    }

    public function reject(Request $request, LeaveRequest $leave)
    {
        $leave->update(['status' => 'Rejected', 'approved_by' => $request->user()->id, 'admin_remarks' => $request->admin_remarks]);
        ActivityLog::log('reject', 'Leave', "Rejected leave #{$leave->id}");
        return response()->json(['message' => 'Leave rejected.', 'leave' => $leave->fresh()]);
    }

    public function balances(Request $request)
    {
        $query = LeaveBalance::with(['user:id,first_name,last_name,employee_id', 'leaveType:id,name,code'])
            ->where('year', $request->get('year', now()->year));
        if ($request->filled('user_id')) $query->where('user_id', $request->user_id);
        return response()->json($query->get());
    }

    public function analytics()
    {
        $year = now()->year;
        $byType = LeaveRequest::where('status', 'Approved')->whereYear('created_at', $year)
            ->selectRaw('leave_type_id, COUNT(*) as count, SUM(total_days) as total_days')
            ->groupBy('leave_type_id')->with('leaveType:id,name')->get();
        $byMonth = LeaveRequest::where('status', 'Approved')->whereYear('created_at', $year)
            ->selectRaw('MONTH(start_date) as month, COUNT(*) as count')
            ->groupBy('month')->orderBy('month')->get();
        $byStatus = LeaveRequest::whereYear('created_at', $year)
            ->selectRaw('status, COUNT(*) as count')->groupBy('status')->get();
        return response()->json(compact('byType', 'byMonth', 'byStatus'));
    }
}
