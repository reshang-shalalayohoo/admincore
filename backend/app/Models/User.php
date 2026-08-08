<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'username', 'email', 'password', 'role', 'account_status', 'profile_photo', 'is_online',
    'first_name', 'middle_name', 'last_name', 'suffix', 'gender', 'date_of_birth',
    'civil_status', 'nationality', 'address', 'contact_number', 'personal_email',
    'employee_id', 'teacher_id', 'department', 'position', 'employment_status',
    'date_hired', 'salary_grade', 'monthly_salary', 'advisory_class', 'subject_specialization',
    'prc_license', 'prc_expiration', 'experience_years', 'highest_education',
    'school_graduated', 'major', 'certifications', 'prc_id_path', 'government_id_path',
    'resume_path', 'certificates_path'
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;


    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }
}
