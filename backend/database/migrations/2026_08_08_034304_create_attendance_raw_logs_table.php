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
        Schema::create('attendance_raw_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('upload_id')->constrained('attendance_uploads')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('person_id')->nullable();
            $table->string('name')->nullable();
            $table->string('department')->nullable();
            $table->date('date');
            $table->time('time');
            $table->string('status')->nullable();
            $table->string('check_point')->nullable();
            $table->string('custom_name')->nullable();
            $table->string('data_source')->nullable();
            $table->timestamps();
            
            // Unique constraint to prevent exact duplicates for the same user, date, time, and status.
            $table->unique(['user_id', 'date', 'time', 'status'], 'user_log_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('attendance_raw_logs');
    }
};
