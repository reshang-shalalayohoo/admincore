<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            // Core Auth & Identity
            $table->string('username')->unique();
            $table->string('email')->unique();
            $table->string('password');
            $table->string('role')->default('Teacher');
            $table->string('account_status')->default('Pending Approval');
            $table->string('profile_photo')->nullable();
            
            // Personal Info
            $table->string('first_name');
            $table->string('middle_name')->nullable();
            $table->string('last_name');
            $table->string('suffix')->nullable();
            $table->string('gender')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('civil_status')->nullable();
            $table->string('nationality')->nullable();
            $table->text('address')->nullable();
            $table->string('contact_number')->nullable();
            $table->string('personal_email')->nullable();

            // Employment Info
            $table->string('employee_id')->nullable();
            $table->string('teacher_id')->nullable();
            $table->string('department')->nullable();
            $table->string('position')->nullable();
            $table->string('employment_status')->nullable();
            $table->date('date_hired')->nullable();
            $table->string('salary_grade')->nullable();
            $table->decimal('monthly_salary', 10, 2)->nullable();
            $table->string('advisory_class')->nullable();
            $table->string('subject_specialization')->nullable();

            // Professional Info
            $table->string('prc_license')->nullable();
            $table->date('prc_expiration')->nullable();
            $table->integer('experience_years')->nullable();
            $table->string('highest_education')->nullable();
            $table->string('school_graduated')->nullable();
            $table->string('major')->nullable();
            $table->text('certifications')->nullable();

            // Uploads (File paths)
            $table->string('prc_id_path')->nullable();
            $table->string('government_id_path')->nullable();
            $table->string('resume_path')->nullable();
            $table->string('certificates_path')->nullable();

            $table->timestamp('email_verified_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};
