<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // Attendance Records Optimization
        try {
            Schema::table('attendance_records', function (Blueprint $table) {
                // Composite indexes for common queries
                $table->index(['date', 'status'], 'attendance_date_status_idx');
                $table->index(['user_id', 'date'], 'attendance_user_date_idx'); // Already unique, but helps with ordering
                $table->index(['date', 'user_id', 'status'], 'attendance_date_user_status_idx');
                
                // Individual indexes for frequent filters
                $table->index('status', 'attendance_status_idx');
                $table->index('date', 'attendance_date_idx');
                $table->index('created_at', 'attendance_created_at_idx');
                
                // Indexes for numeric calculations (reports)
                $table->index(['date', 'total_hours'], 'attendance_date_hours_idx');
                $table->index(['date', 'late_minutes'], 'attendance_date_late_idx');
                $table->index(['date', 'undertime_minutes'], 'attendance_date_undertime_idx');
                
                // Month/Year queries optimization
                $table->rawIndex('(YEAR(date), MONTH(date))', 'attendance_year_month_idx');
                $table->rawIndex('(YEAR(date), MONTH(date), user_id)', 'attendance_year_month_user_idx');
            });
        } catch (\Exception $e) {}

        // Users Table Optimization
        try {
            Schema::table('users', function (Blueprint $table) {
                // Indexes for common filters
                $table->index('role', 'users_role_idx');
                $table->index('account_status', 'users_account_status_idx');
                $table->index('department', 'users_department_idx');
                $table->index(['role', 'account_status'], 'users_role_status_idx');
                
                // Search optimization
                $table->index(['first_name', 'last_name'], 'users_name_idx');
                $table->index('employee_id', 'users_employee_id_idx');
                
                // Active employees filter (exclude admins)
                $table->index(['role', 'account_status', 'department'], 'users_active_filter_idx');
            });
        } catch (\Exception $e) {}

        // Leave Requests Optimization
        try {
            Schema::table('leave_requests', function (Blueprint $table) {
                // Common query patterns
                $table->index('status', 'leave_requests_status_idx');
                $table->index(['user_id', 'status'], 'leave_requests_user_status_idx');
                $table->index(['start_date', 'end_date'], 'leave_requests_date_range_idx');
                $table->index(['status', 'created_at'], 'leave_requests_status_created_idx');
                
                // Leave type analytics
                $table->index(['leave_type_id', 'status'], 'leave_requests_type_status_idx');
                $table->index(['leave_type_id', 'status', 'created_at'], 'leave_requests_type_status_created_idx');
                
                // Year-based queries
                $table->rawIndex('(YEAR(created_at), status)', 'leave_requests_year_status_idx');
                $table->rawIndex('(user_id, YEAR(start_date))', 'leave_requests_user_year_idx');
            });
        } catch (\Exception $e) {}

        // Leave Balances Optimization
        try {
            Schema::table('leave_balances', function (Blueprint $table) {
                // Current year lookups
                $table->index(['user_id', 'year'], 'leave_balances_user_year_idx');
                $table->index(['leave_type_id', 'year'], 'leave_balances_type_year_idx');
                $table->index('year', 'leave_balances_year_idx');
            });
        } catch (\Exception $e) {}

        // Documents Optimization
        try {
            Schema::table('documents', function (Blueprint $table) {
                // Common filters
                $table->index('status', 'documents_status_idx');
                $table->index('category', 'documents_category_idx');
                $table->index('visibility', 'documents_visibility_idx');
                $table->index(['user_id', 'status'], 'documents_user_status_idx');
                $table->index(['status', 'category'], 'documents_status_category_idx');
                
                // Recent documents
                $table->index(['status', 'created_at'], 'documents_status_created_idx');
                $table->index('created_at', 'documents_created_at_idx');
                
                // Folder organization
                $table->index(['folder_id', 'status'], 'documents_folder_status_idx');
            });
        } catch (\Exception $e) {}

        // Document Folders Optimization
        try {
            Schema::table('document_folders', function (Blueprint $table) {
                $table->index(['user_id', 'parent_id'], 'document_folders_user_parent_idx');
                $table->index('parent_id', 'document_folders_parent_idx');
            });
        } catch (\Exception $e) {}

        // Payroll Records Optimization
        try {
            Schema::table('payroll_records', function (Blueprint $table) {
                // Period-based queries
                $table->index('payroll_period_id', 'payroll_records_period_idx');
                $table->index(['payroll_period_id', 'user_id'], 'payroll_records_period_user_idx');
                
                // Salary calculations
                $table->index(['payroll_period_id', 'net_pay'], 'payroll_records_period_netpay_idx');
                $table->index(['payroll_period_id', 'gross_pay'], 'payroll_records_period_grosspay_idx');
            });
        } catch (\Exception $e) {}

        // Payroll Periods Optimization
        try {
            Schema::table('payroll_periods', function (Blueprint $table) {
                $table->index('status', 'payroll_periods_status_idx');
                $table->index(['start_date', 'end_date'], 'payroll_periods_date_range_idx');
                $table->index(['status', 'start_date'], 'payroll_periods_status_start_idx');
                $table->index('released_at', 'payroll_periods_released_idx');
            });
        } catch (\Exception $e) {}

        // Activity Logs Optimization
        try {
            Schema::table('activity_logs', function (Blueprint $table) {
                // Recent activity queries
                $table->index('created_at', 'activity_logs_created_at_idx');
                $table->index(['user_id', 'created_at'], 'activity_logs_user_created_idx');
                $table->index(['module', 'created_at'], 'activity_logs_module_created_idx');
                $table->index(['action', 'created_at'], 'activity_logs_action_created_idx');
                
                // Dashboard queries
                $table->index(['created_at', 'module'], 'activity_logs_created_module_idx');
            });
        } catch (\Exception $e) {}

        // Announcements Optimization  
        try {
            Schema::table('announcements', function (Blueprint $table) {
                $table->index('created_at', 'announcements_created_at_idx');
                $table->index(['status', 'created_at'], 'announcements_status_created_idx');
                $table->index('event_date', 'announcements_event_date_idx');
                $table->index(['event_date', 'status'], 'announcements_event_status_idx');
                $table->index('category', 'announcements_category_idx');
            });
        } catch (\Exception $e) {}

        // Notifications Optimization
        try {
            Schema::table('notifications_custom', function (Blueprint $table) {
                $table->index(['user_id', 'read'], 'notifications_user_read_idx');
                $table->index(['user_id', 'created_at'], 'notifications_user_created_idx');
                $table->index(['read', 'created_at'], 'notifications_read_created_idx');
            });
        } catch (\Exception $e) {}

        // Salary Components Optimization
        try {
            Schema::table('salary_components', function (Blueprint $table) {
                $table->index('user_id', 'salary_components_user_idx'); // Should be unique but helps with joins
                $table->index(['user_id', 'basic_salary'], 'salary_components_user_basic_idx');
                $table->index('basic_salary', 'salary_components_basic_salary_idx');
            });
        } catch (\Exception $e) {}
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        // Drop indexes in reverse order
        
        Schema::table('salary_components', function (Blueprint $table) {
            $table->dropIndex('salary_components_basic_salary_idx');
            $table->dropIndex('salary_components_user_basic_idx');
            $table->dropIndex('salary_components_user_idx');
        });

        Schema::table('notifications_custom', function (Blueprint $table) {
            $table->dropIndex('notifications_read_created_idx');
            $table->dropIndex('notifications_user_created_idx');
            $table->dropIndex('notifications_user_read_idx');
        });

        Schema::table('announcements', function (Blueprint $table) {
            $table->dropIndex('announcements_category_idx');
            $table->dropIndex('announcements_event_status_idx');
            $table->dropIndex('announcements_event_date_idx');
            $table->dropIndex('announcements_status_created_idx');
            $table->dropIndex('announcements_created_at_idx');
        });

        Schema::table('activity_logs', function (Blueprint $table) {
            $table->dropIndex('activity_logs_created_module_idx');
            $table->dropIndex('activity_logs_action_created_idx');
            $table->dropIndex('activity_logs_module_created_idx');
            $table->dropIndex('activity_logs_user_created_idx');
            $table->dropIndex('activity_logs_created_at_idx');
        });

        Schema::table('payroll_periods', function (Blueprint $table) {
            $table->dropIndex('payroll_periods_released_idx');
            $table->dropIndex('payroll_periods_status_start_idx');
            $table->dropIndex('payroll_periods_date_range_idx');
            $table->dropIndex('payroll_periods_status_idx');
        });

        Schema::table('payroll_records', function (Blueprint $table) {
            $table->dropIndex('payroll_records_period_grosspay_idx');
            $table->dropIndex('payroll_records_period_netpay_idx');
            $table->dropIndex('payroll_records_period_user_idx');
            $table->dropIndex('payroll_records_period_idx');
        });

        Schema::table('document_folders', function (Blueprint $table) {
            $table->dropIndex('document_folders_parent_idx');
            $table->dropIndex('document_folders_user_parent_idx');
        });

        Schema::table('documents', function (Blueprint $table) {
            $table->dropIndex('documents_folder_status_idx');
            $table->dropIndex('documents_created_at_idx');
            $table->dropIndex('documents_status_created_idx');
            $table->dropIndex('documents_status_category_idx');
            $table->dropIndex('documents_user_status_idx');
            $table->dropIndex('documents_visibility_idx');
            $table->dropIndex('documents_category_idx');
            $table->dropIndex('documents_status_idx');
        });

        Schema::table('leave_balances', function (Blueprint $table) {
            $table->dropIndex('leave_balances_year_idx');
            $table->dropIndex('leave_balances_type_year_idx');
            $table->dropIndex('leave_balances_user_year_idx');
        });

        Schema::table('leave_requests', function (Blueprint $table) {
            $table->dropIndex('leave_requests_user_year_idx');
            $table->dropIndex('leave_requests_year_status_idx');
            $table->dropIndex('leave_requests_type_status_created_idx');
            $table->dropIndex('leave_requests_type_status_idx');
            $table->dropIndex('leave_requests_status_created_idx');
            $table->dropIndex('leave_requests_date_range_idx');
            $table->dropIndex('leave_requests_user_status_idx');
            $table->dropIndex('leave_requests_status_idx');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('users_active_filter_idx');
            $table->dropIndex('users_employee_id_idx');
            $table->dropIndex('users_name_idx');
            $table->dropIndex('users_role_status_idx');
            $table->dropIndex('users_department_idx');
            $table->dropIndex('users_account_status_idx');
            $table->dropIndex('users_role_idx');
        });

        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dropIndex('attendance_year_month_user_idx');
            $table->dropIndex('attendance_year_month_idx');
            $table->dropIndex('attendance_date_undertime_idx');
            $table->dropIndex('attendance_date_late_idx');
            $table->dropIndex('attendance_date_hours_idx');
            $table->dropIndex('attendance_created_at_idx');
            $table->dropIndex('attendance_date_idx');
            $table->dropIndex('attendance_status_idx');
            $table->dropIndex('attendance_date_user_status_idx');
            $table->dropIndex('attendance_user_date_idx');
            $table->dropIndex('attendance_date_status_idx');
        });
    }
};