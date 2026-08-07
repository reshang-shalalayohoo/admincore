<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalaryComponent;
use App\Models\PayrollPeriod;
use App\Models\PayrollRecord;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;

class PayrollController extends Controller
{
    public function salaryComponents(Request $request)
    {
        $query = SalaryComponent::with('user:id,first_name,last_name,employee_id,department,position');
        if ($request->filled('user_id')) $query->where('user_id', $request->user_id);
        return response()->json($query->get());
    }

    public function updateSalary(Request $request, User $user)
    {
        $v = $request->validate([
            'basic_salary' => 'required|numeric',
            'allowance_pera' => 'nullable|numeric',
            'allowance_clothing' => 'nullable|numeric',
            'allowance_subsistence' => 'nullable|numeric',
            'allowance_transportation' => 'nullable|numeric',
            'deduction_tax' => 'nullable|numeric',
            'deduction_gsis' => 'nullable|numeric',
            'deduction_pagibig' => 'nullable|numeric',
            'deduction_philhealth' => 'nullable|numeric',
            'deduction_loans' => 'nullable|numeric',
        ]);
        $totalAllow = ($v['allowance_pera'] ?? 0) + ($v['allowance_clothing'] ?? 0) + ($v['allowance_subsistence'] ?? 0) + ($v['allowance_transportation'] ?? 0);
        $totalDeduct = ($v['deduction_tax'] ?? 0) + ($v['deduction_gsis'] ?? 0) + ($v['deduction_pagibig'] ?? 0) + ($v['deduction_philhealth'] ?? 0) + ($v['deduction_loans'] ?? 0);
        $v['net_pay'] = $v['basic_salary'] + $totalAllow - $totalDeduct;

        $comp = SalaryComponent::updateOrCreate(['user_id' => $user->id], $v);
        $user->update(['monthly_salary' => $v['net_pay']]);
        ActivityLog::log('update', 'Financial', "Updated salary for {$user->first_name} {$user->last_name}");
        return response()->json($comp);
    }

    public function periods(Request $request)
    {
        $query = PayrollPeriod::withCount('records')->orderByDesc('created_at');
        if ($request->filled('status')) $query->where('status', $request->status);
        return response()->json($query->paginate(10));
    }

    public function generatePayroll(Request $request)
    {
        $v = $request->validate([
            'name' => 'required|string',
            'start_date' => 'required|date',
            'end_date' => 'required|date',
        ]);
        $period = PayrollPeriod::create($v);

        $employees = User::where('account_status', 'Active')->where('role', 'Teacher')->get();
        foreach ($employees as $emp) {
            $sal = SalaryComponent::where('user_id', $emp->id)->first();
            $basic = $sal ? $sal->basic_salary : ($emp->monthly_salary ?? 0);
            $allowances = $sal ? ($sal->allowance_pera + $sal->allowance_clothing + $sal->allowance_subsistence + $sal->allowance_transportation) : 2000;
            $tax = $sal->deduction_tax ?? 0;
            $gsis = $sal->deduction_gsis ?? 0;
            $pagibig = $sal->deduction_pagibig ?? 100;
            $philhealth = $sal->deduction_philhealth ?? 0;
            $loans = $sal->deduction_loans ?? 0;
            $totalDeduct = $tax + $gsis + $pagibig + $philhealth + $loans;
            $gross = $basic + $allowances;
            $net = $gross - $totalDeduct;

            PayrollRecord::create([
                'payroll_period_id' => $period->id,
                'user_id' => $emp->id,
                'basic_salary' => $basic,
                'total_allowances' => $allowances,
                'total_deductions' => $totalDeduct,
                'tax' => $tax, 'gsis' => $gsis, 'pagibig' => $pagibig,
                'philhealth' => $philhealth, 'loans' => $loans,
                'gross_pay' => $gross, 'net_pay' => $net,
                'days_worked' => 22, 'absences' => 0,
            ]);
        }
        ActivityLog::log('generate', 'Payroll', "Generated payroll: {$v['name']}");
        return response()->json(['message' => 'Payroll generated.', 'period' => $period->fresh()->loadCount('records')], 201);
    }

    public function periodRecords(PayrollPeriod $period)
    {
        $records = PayrollRecord::where('payroll_period_id', $period->id)
            ->with('user:id,first_name,last_name,employee_id,department,position')
            ->get();
        return response()->json(['period' => $period, 'records' => $records]);
    }

    public function approvePeriod(Request $request, PayrollPeriod $period)
    {
        $period->update(['status' => 'Approved', 'approved_by' => $request->user()->id]);
        ActivityLog::log('approve', 'Payroll', "Approved payroll: {$period->name}");
        return response()->json($period);
    }

    public function releasePeriod(PayrollPeriod $period)
    {
        $period->update(['status' => 'Released', 'released_at' => now()]);
        ActivityLog::log('release', 'Payroll', "Released payroll: {$period->name}");
        return response()->json($period);
    }
}
