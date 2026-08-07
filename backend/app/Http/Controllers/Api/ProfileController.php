<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class ProfileController extends Controller
{
    public function show(Request $request) { return response()->json($request->user()); }

    public function update(Request $request)
    {
        $user = $request->user();
        $v = $request->validate([
            'first_name' => 'sometimes|string', 'last_name' => 'sometimes|string',
            'contact_number' => 'nullable|string', 'address' => 'nullable|string',
            'personal_email' => 'nullable|email', 'gender' => 'nullable|string',
            'date_of_birth' => 'nullable|date', 'civil_status' => 'nullable|string',
            'nationality' => 'nullable|string',
        ]);
        $user->update($v);
        ActivityLog::log('update', 'Profile', 'Updated profile');
        return response()->json($user);
    }

    public function uploadPhoto(Request $request)
    {
        $request->validate(['photo' => 'required|image|max:5120']);
        $path = $request->file('photo')->store('uploads/photos', 'public');
        $request->user()->update(['profile_photo' => $path]);
        ActivityLog::log('upload', 'Profile', 'Updated profile photo');
        return response()->json(['path' => $path]);
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);
        if (!Hash::check($request->current_password, $request->user()->password)) {
            return response()->json(['message' => 'Current password is incorrect.'], 422);
        }
        $request->user()->update(['password' => Hash::make($request->password)]);
        ActivityLog::log('change_password', 'Profile', 'Changed password');
        return response()->json(['message' => 'Password changed.']);
    }

    public function activityHistory(Request $request)
    {
        $logs = ActivityLog::where('user_id', $request->user()->id)->orderByDesc('created_at')->paginate(20);
        return response()->json($logs);
    }
}
