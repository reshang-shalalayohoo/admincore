<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Handle administrator login.
     */
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = User::where('username', $request->username)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'username' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($user->account_status !== 'Active') {
            throw ValidationException::withMessages([
                'username' => ['Your account is pending approval. Please contact an administrator.'],
            ]);
        }

        // Update online status in database
        $user->update(['is_online' => true]);

        // Create a Sanctum token
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ]);
    }

    /**
     * Handle teacher registration.
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            // Personal Information
            'first_name'     => 'required|string|max:255',
            'middle_name'    => 'nullable|string|max:255',
            'last_name'      => 'required|string|max:255',
            'suffix'         => 'nullable|string|max:20',
            'gender'         => 'nullable|string|max:20',
            'date_of_birth'  => 'nullable|date',
            'civil_status'   => 'nullable|string|max:30',
            'nationality'    => 'nullable|string|max:50',
            'address'        => 'nullable|string',
            'contact_number' => 'nullable|string|max:30',
            'personal_email' => 'nullable|email|max:255',

            // Employment Information
            'teacher_id'            => 'nullable|string|max:50',
            'department'            => 'nullable|string|max:100',
            'position'              => 'nullable|string|max:100',
            'employment_status'     => 'nullable|string|max:50',
            'date_hired'            => 'nullable|date',
            'salary_grade'          => 'nullable|string|max:20',
            'monthly_salary'        => 'nullable|numeric',
            'advisory_class'        => 'nullable|string|max:50',
            'subject_specialization' => 'nullable|string|max:100',

            // Professional Information
            'prc_license'        => 'nullable|string|max:50',
            'prc_expiration'     => 'nullable|date',
            'experience_years'   => 'nullable|integer|min:0',
            'highest_education'  => 'nullable|string|max:100',
            'school_graduated'   => 'nullable|string|max:200',
            'major'              => 'nullable|string|max:100',
            'certifications'     => 'nullable|string',

            // Account Information
            'username'     => 'required|string|max:50|unique:users,username',
            'email'        => 'required|email|max:255|unique:users,email',
            'password'     => 'required|string|min:8|confirmed',

            // File Uploads
            'profile_photo'  => 'nullable|image|max:5120',
            'prc_id'         => 'nullable|file|max:5120',
            'government_id'  => 'nullable|file|max:5120',
            'resume'         => 'nullable|file|max:10240',
            'certificates'   => 'nullable|file|max:10240',
        ]);

        // Generate Employee ID
        $lastUser = User::orderBy('id', 'desc')->first();
        $employeeId = 'EMP-' . str_pad(($lastUser ? $lastUser->id + 1 : 1), 6, '0', STR_PAD_LEFT);

        // Process file uploads
        $filePaths = [];
        $fileFields = [
            'profile_photo'  => 'profile_photo',
            'prc_id'         => 'prc_id_path',
            'government_id'  => 'government_id_path',
            'resume'         => 'resume_path',
            'certificates'   => 'certificates_path',
        ];

        foreach ($fileFields as $inputName => $dbColumn) {
            if ($request->hasFile($inputName)) {
                $filePaths[$dbColumn] = $request->file($inputName)->store("uploads/{$inputName}s", 'public');
            }
        }

        // Create user
        $user = User::create([
            'username'              => $validated['username'],
            'email'                 => $validated['email'],
            'password'              => Hash::make($validated['password']),
            'role'                  => 'Teacher',
            'account_status'        => 'Pending Approval',
            'first_name'            => $validated['first_name'],
            'middle_name'           => $validated['middle_name'] ?? null,
            'last_name'             => $validated['last_name'],
            'suffix'                => $validated['suffix'] ?? null,
            'gender'                => $validated['gender'] ?? null,
            'date_of_birth'         => $validated['date_of_birth'] ?? null,
            'civil_status'          => $validated['civil_status'] ?? null,
            'nationality'           => $validated['nationality'] ?? null,
            'address'               => $validated['address'] ?? null,
            'contact_number'        => $validated['contact_number'] ?? null,
            'personal_email'        => $validated['personal_email'] ?? null,
            'employee_id'           => $employeeId,
            'teacher_id'            => $validated['teacher_id'] ?? null,
            'department'            => $validated['department'] ?? null,
            'position'              => $validated['position'] ?? null,
            'employment_status'     => $validated['employment_status'] ?? null,
            'date_hired'            => $validated['date_hired'] ?? null,
            'salary_grade'          => $validated['salary_grade'] ?? null,
            'monthly_salary'        => $validated['monthly_salary'] ?? null,
            'advisory_class'        => $validated['advisory_class'] ?? null,
            'subject_specialization' => $validated['subject_specialization'] ?? null,
            'prc_license'           => $validated['prc_license'] ?? null,
            'prc_expiration'        => $validated['prc_expiration'] ?? null,
            'experience_years'      => $validated['experience_years'] ?? null,
            'highest_education'     => $validated['highest_education'] ?? null,
            'school_graduated'      => $validated['school_graduated'] ?? null,
            'major'                 => $validated['major'] ?? null,
            'certifications'        => $validated['certifications'] ?? null,
            ...$filePaths,
        ]);

        return response()->json([
            'message' => 'Registration successful. Your account is pending approval by an Administrator.',
            'user' => $user,
        ], 201);
    }

    /**
     * Get authenticated user.
     */
    public function user(Request $request)
    {
        return response()->json($request->user());
    }

    /**
     * Handle logout.
     */
    public function logout(Request $request)
    {
        $user = $request->user();
        if ($user) {
            $user->update(['is_online' => false]);
            $user->currentAccessToken()->delete();
        }

        return response()->json(['message' => 'Logged out successfully.']);
    }
}
