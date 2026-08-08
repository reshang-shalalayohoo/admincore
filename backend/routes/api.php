<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\LeaveController;
use App\Http\Controllers\Api\PayrollController;
use App\Http\Controllers\Api\DocumentController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\ReportsController;
use Illuminate\Support\Facades\Route;

// Public
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);

// Protected
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Dashboard
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/dashboard/attendance-summary', [DashboardController::class, 'attendanceSummary']);

    // Announcements
    Route::apiResource('announcements', AnnouncementController::class);

    // Employees
    Route::get('/employees/departments', [EmployeeController::class, 'departments']);
    Route::apiResource('employees', EmployeeController::class);

    // Accounts
    Route::get('/accounts', [AccountController::class, 'index']);
    Route::get('/accounts/audit-logs', [AccountController::class, 'auditLogs']);
    Route::post('/accounts/{user}/activate', [AccountController::class, 'activate']);
    Route::post('/accounts/{user}/disable', [AccountController::class, 'disable']);
    Route::post('/accounts/{user}/reset-password', [AccountController::class, 'resetPassword']);
    Route::post('/accounts/{user}/role', [AccountController::class, 'updateRole']);

    // Attendance (static routes FIRST)
    Route::get('/attendance/employees', [AttendanceController::class, 'employees']);
    Route::get('/attendance/dtr', [AttendanceController::class, 'dtr']);
    Route::get('/attendance/check-duplicates', [AttendanceController::class, 'checkDuplicates']);
    Route::get('/attendance/summary', [AttendanceController::class, 'summary']);
    Route::post('/attendance/validate', [AttendanceController::class, 'validateRecord']);
    Route::post('/attendance/bulk', [AttendanceController::class, 'bulkStore']);
    Route::post('/attendance/upload-raw', [\App\Http\Controllers\Api\UploadAttendanceController::class, 'upload']);
    // Parameterized routes last
    Route::get('/attendance', [AttendanceController::class, 'index']);
    Route::post('/attendance', [AttendanceController::class, 'store']);
    Route::put('/attendance/{attendance}', [AttendanceController::class, 'update']);
    Route::delete('/attendance/{attendance}', [AttendanceController::class, 'destroy']);

    // Leave (static routes FIRST)
    Route::get('/leave/types', [LeaveController::class, 'types']);
    Route::get('/leave/balances', [LeaveController::class, 'balances']);
    Route::get('/leave/analytics', [LeaveController::class, 'analytics']);
    Route::get('/leave', [LeaveController::class, 'index']);
    Route::post('/leave', [LeaveController::class, 'store']);
    Route::post('/leave/{leave}/approve', [LeaveController::class, 'approve']);
    Route::post('/leave/{leave}/reject', [LeaveController::class, 'reject']);

    // Financial / Payroll
    Route::get('/payroll/salary-components', [PayrollController::class, 'salaryComponents']);
    Route::put('/payroll/salary/{user}', [PayrollController::class, 'updateSalary']);
    Route::get('/payroll/periods', [PayrollController::class, 'periods']);
    Route::post('/payroll/generate', [PayrollController::class, 'generatePayroll']);
    Route::get('/payroll/periods/{period}/records', [PayrollController::class, 'periodRecords']);
    Route::post('/payroll/periods/{period}/approve', [PayrollController::class, 'approvePeriod']);
    Route::post('/payroll/periods/{period}/release', [PayrollController::class, 'releasePeriod']);

    // Documents
    Route::get('/documents', [DocumentController::class, 'index']);
    Route::post('/documents', [DocumentController::class, 'store']);
    Route::get('/documents/{document}', [DocumentController::class, 'show']);
    Route::put('/documents/{document}', [DocumentController::class, 'update']);
    Route::delete('/documents/{document}', [DocumentController::class, 'destroy']);
    Route::get('/document-folders', [DocumentController::class, 'folders']);
    Route::post('/document-folders', [DocumentController::class, 'createFolder']);
    Route::delete('/document-folders/{folder}', [DocumentController::class, 'deleteFolder']);

    // Profile
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::post('/profile/photo', [ProfileController::class, 'uploadPhoto']);
    Route::post('/profile/password', [ProfileController::class, 'changePassword']);
    Route::get('/profile/activity', [ProfileController::class, 'activityHistory']);

    // Settings
    Route::get('/settings', [SettingsController::class, 'index']);
    Route::put('/settings', [SettingsController::class, 'update']);
    Route::get('/settings/activity-logs', [SettingsController::class, 'activityLogs']);

    // Reports
    Route::get('/reports/monthly-attendance', [ReportsController::class, 'monthlyAttendanceReport']);
    Route::get('/reports/teacher-summary', [ReportsController::class, 'teacherAttendanceSummary']);
    Route::get('/reports/late-arrivals', [ReportsController::class, 'lateArrivalsReport']);
    Route::get('/reports/undertime', [ReportsController::class, 'undertimeReport']);
    Route::get('/reports/attendance-statistics', [ReportsController::class, 'attendanceStatistics']);
});
