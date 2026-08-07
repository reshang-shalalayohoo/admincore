<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalaryComponent extends Model
{
    protected $fillable = [
        'user_id', 'basic_salary', 'allowance_pera', 'allowance_clothing',
        'allowance_subsistence', 'allowance_transportation', 'deduction_tax',
        'deduction_gsis', 'deduction_pagibig', 'deduction_philhealth',
        'deduction_loans', 'net_pay',
    ];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
