<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('author_id')->constrained('users')->onDelete('cascade');
            $table->string('title');
            $table->longText('body');
            $table->string('category')->default('General');
            $table->enum('visibility', ['Public', 'Internal', 'Department'])->default('Public');
            $table->enum('status', ['Draft', 'Published', 'Archived'])->default('Draft');
            $table->boolean('pinned')->default(false);
            $table->dateTime('event_date')->nullable();
            $table->dateTime('published_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('announcements');
    }
};
