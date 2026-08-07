<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class EmployeeController extends Controller
{
    public function index(Request $request)
    {
        $query = User::query();
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('first_name', 'like', "%{$s}%")
                  ->orWhere('last_name', 'like', "%{$s}%")
                  ->orWhere('employee_id', 'like', "%{$s}%")
                  ->orWhere('email', 'like', "%{$s}%")
                  ->orWhere('department', 'like', "%{$s}%");
            });
        }
        if ($request->filled('department')) $query->where('department', $request->department);
        if ($request->filled('status')) $query->where('employment_status', $request->status);
        if ($request->filled('role')) $query->where('role', $request->role);

        $sort = $request->get('sort', 'created_at');
        $dir = $request->get('dir', 'desc');
        $query->orderBy($sort, $dir);

        return response()->json($query->paginate($request->get('per_page', 15)));
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|email|unique:users',
            'username' => 'required|string|unique:users',
            'password' => 'required|string|min:8',
            'role' => 'nullable|string',
            'department' => 'nullable|string',
            'position' => 'nullable|string',
            'employment_status' => 'nullable|string',
            'monthly_salary' => 'nullable|numeric',
            'profile_photo' => 'nullable|image|max:5120',
        ]);

        $v['password'] = Hash::make($v['password']);
        $v['account_status'] = 'Active';
        $lastUser = User::orderBy('id', 'desc')->first();
        $v['employee_id'] = 'EMP-' . str_pad(($lastUser ? $lastUser->id + 1 : 1), 6, '0', STR_PAD_LEFT);

        if ($request->hasFile('profile_photo')) {
            $v['profile_photo'] = $request->file('profile_photo')->store('uploads/photos', 'public');
        }

        $user = User::create($v);
        ActivityLog::log('create', 'Employees', "Created employee: {$user->first_name} {$user->last_name}");
        return response()->json($user, 201);
    }

    public function show(User $employee)
    {
        return response()->json($employee);
    }

    public function update(Request $request, User $employee)
    {
        $v = $request->validate([
            'first_name' => 'sometimes|string|max:255',
            'last_name' => 'sometimes|string|max:255',
            'email' => "sometimes|email|unique:users,email,{$employee->id}",
            'department' => 'nullable|string',
            'position' => 'nullable|string',
            'employment_status' => 'nullable|string',
            'monthly_salary' => 'nullable|numeric',
            'gender' => 'nullable|string',
            'contact_number' => 'nullable|string',
            'address' => 'nullable|string',
            'date_of_birth' => 'nullable|date',
            'civil_status' => 'nullable|string',
            'nationality' => 'nullable|string',
            'profile_photo' => 'nullable|image|max:5120',
        ]);

        if ($request->hasFile('profile_photo')) {
            $v['profile_photo'] = $request->file('profile_photo')->store('uploads/photos', 'public');
        }

        $employee->update($v);
        ActivityLog::log('update', 'Employees', "Updated employee: {$employee->first_name} {$employee->last_name}");
        return response()->json($employee);
    }

    public function destroy(User $employee)
    {
        ActivityLog::log('delete', 'Employees', "Deleted employee: {$employee->first_name} {$employee->last_name}");
        $employee->delete();
        return response()->json(['message' => 'Employee deleted.']);
    }

    public function departments()
    {
        $deps = User::whereNotNull('department')->distinct()->pluck('department');
        return response()->json($deps);
    }
}
