<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AccountController extends Controller
{
    public function index(Request $request)
    {
        $query = User::query();
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('username', 'like', "%{$s}%")
                  ->orWhere('email', 'like', "%{$s}%")
                  ->orWhere('first_name', 'like', "%{$s}%")
                  ->orWhere('last_name', 'like', "%{$s}%");
            });
        }
        if ($request->filled('status')) $query->where('account_status', $request->status);
        if ($request->filled('role')) $query->where('role', $request->role);
        $query->orderByDesc('created_at');
        return response()->json($query->paginate($request->get('per_page', 15)));
    }

    public function activate(User $user)
    {
        $user->update(['account_status' => 'Active']);
        ActivityLog::log('activate', 'Accounts', "Activated account: {$user->username}");
        return response()->json(['message' => 'Account activated.', 'user' => $user]);
    }

    public function disable(User $user)
    {
        $user->update(['account_status' => 'Inactive']);
        ActivityLog::log('disable', 'Accounts', "Disabled account: {$user->username}");
        return response()->json(['message' => 'Account disabled.', 'user' => $user]);
    }

    public function resetPassword(Request $request, User $user)
    {
        $request->validate(['password' => 'required|string|min:8']);
        $user->update(['password' => Hash::make($request->password)]);
        ActivityLog::log('reset_password', 'Accounts', "Reset password for: {$user->username}");
        return response()->json(['message' => 'Password reset successfully.']);
    }

    public function updateRole(Request $request, User $user)
    {
        $request->validate(['role' => 'required|string']);
        $old = $user->role;
        $user->update(['role' => $request->role]);
        ActivityLog::log('update_role', 'Accounts', "Changed role for {$user->username}: {$old} → {$request->role}");
        return response()->json(['message' => 'Role updated.', 'user' => $user]);
    }

    public function auditLogs(Request $request)
    {
        $query = ActivityLog::with('user:id,first_name,last_name,username')->orderByDesc('created_at');
        if ($request->filled('module')) $query->where('module', $request->module);
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where('description', 'like', "%{$s}%");
        }
        return response()->json($query->paginate(20));
    }
}
