<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayrollRecord extends Model
{
    protected $fillable = [
        'payroll_period_id', 'user_id', 'basic_salary', 'total_allowances',
        'total_deductions', 'tax', 'gsis', 'pagibig', 'philhealth', 'loans',
        'net_pay', 'gross_pay', 'days_worked', 'absences', 'overtime_pay',
    ];
    public function payrollPeriod(): BelongsTo { return $this->belongsTo(PayrollPeriod::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
