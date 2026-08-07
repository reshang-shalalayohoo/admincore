<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Announcement;
use App\Models\AttendanceRecord;
use App\Models\LeaveType;
use App\Models\LeaveRequest;
use App\Models\LeaveBalance;
use App\Models\SalaryComponent;
use App\Models\PayrollPeriod;
use App\Models\PayrollRecord;
use App\Models\Document;
use App\Models\DocumentFolder;
use App\Models\ActivityLog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // === ADMIN ===
        $admin = User::create([
            'username' => 'adminof', 'email' => 'adminof@admincore.app',
            'password' => Hash::make('adminof123'), 'role' => 'Administrator Officer',
            'account_status' => 'Active', 'first_name' => 'System', 'last_name' => 'Administrator',
            'email_verified_at' => now(),
        ]);

        // === TEACHERS ===
        $teachers = [
            ['first_name'=>'Maria','last_name'=>'Santos','department'=>'Science','position'=>'Teacher III','employment_status'=>'Regular','gender'=>'Female','monthly_salary'=>35000,'date_hired'=>'2022-06-15'],
            ['first_name'=>'Juan','last_name'=>'Dela Cruz','department'=>'Mathematics','position'=>'Teacher II','employment_status'=>'Regular','gender'=>'Male','monthly_salary'=>30000,'date_hired'=>'2023-01-10'],
            ['first_name'=>'Ana','last_name'=>'Reyes','department'=>'English','position'=>'Teacher I','employment_status'=>'Probationary','gender'=>'Female','monthly_salary'=>25000,'date_hired'=>'2024-08-01'],
            ['first_name'=>'Pedro','last_name'=>'Garcia','department'=>'Filipino','position'=>'Teacher II','employment_status'=>'Regular','gender'=>'Male','monthly_salary'=>30000,'date_hired'=>'2021-03-20'],
            ['first_name'=>'Luz','last_name'=>'Fernandez','department'=>'MAPEH','position'=>'Teacher I','employment_status'=>'Contractual','gender'=>'Female','monthly_salary'=>22000,'date_hired'=>'2025-01-05'],
            ['first_name'=>'Carlos','last_name'=>'Mendoza','department'=>'TLE','position'=>'Teacher III','employment_status'=>'Regular','gender'=>'Male','monthly_salary'=>38000,'date_hired'=>'2020-07-01'],
            ['first_name'=>'Rosa','last_name'=>'Aquino','department'=>'Science','position'=>'Head Teacher','employment_status'=>'Regular','gender'=>'Female','monthly_salary'=>42000,'date_hired'=>'2019-06-15'],
            ['first_name'=>'Miguel','last_name'=>'Torres','department'=>'Social Studies','position'=>'Teacher II','employment_status'=>'Regular','gender'=>'Male','monthly_salary'=>31000,'date_hired'=>'2022-11-01'],
            ['first_name'=>'Elena','last_name'=>'Bautista','department'=>'Mathematics','position'=>'Teacher I','employment_status'=>'Probationary','gender'=>'Female','monthly_salary'=>24000,'date_hired'=>'2025-06-01'],
            ['first_name'=>'Diego','last_name'=>'Villanueva','department'=>'English','position'=>'Teacher III','employment_status'=>'Regular','gender'=>'Male','monthly_salary'=>36000,'date_hired'=>'2021-01-10'],
        ];

        $teacherIds = [];
        foreach ($teachers as $i => $t) {
            $u = User::create([
                'username' => strtolower($t['first_name']).'.'.strtolower($t['last_name']),
                'email' => strtolower($t['first_name']).'.'.strtolower($t['last_name']).'@school.edu',
                'password' => Hash::make('password123'),
                'role' => 'Teacher',
                'account_status' => $i < 8 ? 'Active' : 'Pending Approval',
                'first_name' => $t['first_name'], 'last_name' => $t['last_name'],
                'department' => $t['department'], 'position' => $t['position'],
                'employment_status' => $t['employment_status'], 'gender' => $t['gender'],
                'monthly_salary' => $t['monthly_salary'], 'date_hired' => $t['date_hired'],
                'employee_id' => 'EMP-'.str_pad($i+2, 6, '0', STR_PAD_LEFT),
                'contact_number' => '09'.rand(100000000,999999999),
                'address' => 'Brgy. '.($i+1).', Municipality, Province',
                'nationality' => 'Filipino',
                'civil_status' => ['Single','Married','Single','Married','Single','Married','Married','Single','Single','Married'][$i],
            ]);
            $teacherIds[] = $u->id;
        }

        // === ANNOUNCEMENTS ===
        $anns = [
            ['title'=>'Faculty Meeting — August 2026','body'=>'<p>All faculty members are required to attend the monthly meeting on <strong>August 15, 2026</strong> at 2:00 PM.</p>','category'=>'Meeting','status'=>'Published','visibility'=>'Internal','pinned'=>true,'event_date'=>'2026-08-15 14:00:00','published_at'=>now()],
            ['title'=>'New Grading System Implementation','body'=>'<p>The new competency-based grading system will be implemented this academic year. Training on August 20–22.</p>','category'=>'Academic','status'=>'Published','visibility'=>'Public','published_at'=>now()->subDays(2)],
            ['title'=>'School Foundation Day','body'=>'<p>Join us for the <strong>50th Foundation Day</strong> on September 1, 2026!</p>','category'=>'Event','status'=>'Published','visibility'=>'Public','event_date'=>'2026-09-01 08:00:00','published_at'=>now()->subDays(5)],
            ['title'=>'Payroll Schedule Update','body'=>'<p>August payroll will be released on August 25 instead of August 30.</p>','category'=>'HR','status'=>'Draft','visibility'=>'Internal'],
            ['title'=>'Fire Drill Notice','body'=>'<p>Mandatory fire drill on August 18, 2026 at 10:00 AM.</p>','category'=>'Safety','status'=>'Published','visibility'=>'Public','event_date'=>'2026-08-18 10:00:00','published_at'=>now()->subDays(1)],
        ];
        foreach ($anns as $a) { Announcement::create(array_merge($a, ['author_id' => $admin->id])); }

        // === ATTENDANCE (last 30 days for active teachers) ===
        for ($d = 29; $d >= 0; $d--) {
            $date = Carbon::now()->subDays($d);
            if ($date->isWeekend()) continue;
            foreach (array_slice($teacherIds, 0, 8) as $tid) {
                $late = rand(0, 100) < 15;
                $absent = rand(0, 100) < 5;
                $amIn = $absent ? null : ($late ? '08:'.str_pad(rand(5,30),2,'0',STR_PAD_LEFT) : '07:'.str_pad(rand(45,59),2,'0',STR_PAD_LEFT));
                $amOut = $absent ? null : '12:'.str_pad(rand(0,5),2,'0',STR_PAD_LEFT);
                $pmIn = $absent ? null : '13:'.str_pad(rand(0,5),2,'0',STR_PAD_LEFT);
                $pmOut = $absent ? null : '17:'.str_pad(rand(0,30),2,'0',STR_PAD_LEFT);

                $totalHours = 0;
                if ($amIn && $amOut) $totalHours += (strtotime($amOut) - strtotime($amIn)) / 3600;
                if ($pmIn && $pmOut) $totalHours += (strtotime($pmOut) - strtotime($pmIn)) / 3600;

                $lateMins = 0;
                if ($amIn) $lateMins = max(0, (strtotime($amIn) - strtotime('08:00')) / 60);

                $undertime = 0;
                if ($pmOut) $undertime = max(0, (strtotime('17:00') - strtotime($pmOut)) / 60);

                AttendanceRecord::create([
                    'user_id' => $tid, 'date' => $date->format('Y-m-d'),
                    'am_in' => $amIn, 'am_out' => $amOut,
                    'pm_in' => $pmIn, 'pm_out' => $pmOut,
                    'total_hours' => round($totalHours, 2),
                    'late_minutes' => round($lateMins),
                    'undertime_minutes' => round($undertime),
                    'overtime_hours' => 0,
                    'status' => $absent ? 'Absent' : ($late ? 'Late' : 'Present'),
                ]);
            }
        }

        // === LEAVE TYPES ===
        $leaveTypes = [
            ['name'=>'Sick Leave','code'=>'SL','default_days'=>15],
            ['name'=>'Vacation Leave','code'=>'VL','default_days'=>15],
            ['name'=>'Emergency Leave','code'=>'EL','default_days'=>5],
            ['name'=>'Maternity Leave','code'=>'ML','default_days'=>105],
            ['name'=>'Paternity Leave','code'=>'PL','default_days'=>7],
        ];
        foreach ($leaveTypes as $lt) { LeaveType::create($lt); }

        // Leave balances + requests
        foreach (array_slice($teacherIds, 0, 8) as $tid) {
            foreach ([1,2,3] as $ltId) {
                $lt = LeaveType::find($ltId);
                $used = rand(0, 5);
                LeaveBalance::create(['user_id'=>$tid,'leave_type_id'=>$ltId,'year'=>2026,'total_credits'=>$lt->default_days,'used'=>$used,'remaining'=>$lt->default_days-$used]);
            }
        }

        // Sample leave requests
        LeaveRequest::create(['user_id'=>$teacherIds[0],'leave_type_id'=>1,'start_date'=>'2026-08-10','end_date'=>'2026-08-12','total_days'=>3,'reason'=>'Medical check-up','status'=>'Pending']);
        LeaveRequest::create(['user_id'=>$teacherIds[1],'leave_type_id'=>2,'start_date'=>'2026-08-20','end_date'=>'2026-08-24','total_days'=>5,'reason'=>'Family vacation','status'=>'Approved','approved_by'=>$admin->id]);
        LeaveRequest::create(['user_id'=>$teacherIds[2],'leave_type_id'=>3,'start_date'=>'2026-08-05','end_date'=>'2026-08-05','total_days'=>1,'reason'=>'Family emergency','status'=>'Approved','approved_by'=>$admin->id]);
        LeaveRequest::create(['user_id'=>$teacherIds[3],'leave_type_id'=>1,'start_date'=>'2026-08-15','end_date'=>'2026-08-16','total_days'=>2,'reason'=>'Not feeling well','status'=>'Pending']);

        // === SALARY COMPONENTS ===
        foreach ($teacherIds as $tid) {
            $user = User::find($tid);
            $basic = $user->monthly_salary ?? 25000;
            $gsis = round($basic * 0.09, 2);
            $philhealth = round($basic * 0.025, 2);
            $tax = round(max(0, ($basic - 20833)) * 0.15, 2);
            SalaryComponent::create([
                'user_id'=>$tid, 'basic_salary'=>$basic,
                'allowance_pera'=>2000, 'allowance_clothing'=>500,
                'deduction_tax'=>$tax, 'deduction_gsis'=>$gsis,
                'deduction_pagibig'=>100, 'deduction_philhealth'=>$philhealth,
                'net_pay'=>$basic + 2500 - $tax - $gsis - 100 - $philhealth,
            ]);
        }

        // === PAYROLL PERIOD ===
        $period = PayrollPeriod::create(['name'=>'July 2026','start_date'=>'2026-07-01','end_date'=>'2026-07-31','status'=>'Released','approved_by'=>$admin->id,'released_at'=>now()->subDays(7)]);
        foreach (array_slice($teacherIds, 0, 8) as $tid) {
            $sc = SalaryComponent::where('user_id', $tid)->first();
            PayrollRecord::create([
                'payroll_period_id'=>$period->id, 'user_id'=>$tid,
                'basic_salary'=>$sc->basic_salary, 'total_allowances'=>$sc->allowance_pera+$sc->allowance_clothing,
                'total_deductions'=>$sc->deduction_tax+$sc->deduction_gsis+$sc->deduction_pagibig+$sc->deduction_philhealth,
                'tax'=>$sc->deduction_tax, 'gsis'=>$sc->deduction_gsis, 'pagibig'=>$sc->deduction_pagibig,
                'philhealth'=>$sc->deduction_philhealth, 'loans'=>0,
                'gross_pay'=>$sc->basic_salary+$sc->allowance_pera+$sc->allowance_clothing,
                'net_pay'=>$sc->net_pay, 'days_worked'=>22, 'absences'=>rand(0,2),
            ]);
        }

        // === DOCUMENTS ===
        $folder = DocumentFolder::create(['user_id'=>$admin->id,'name'=>'Policies','color'=>'#3b82f6']);
        $folder2 = DocumentFolder::create(['user_id'=>$admin->id,'name'=>'Forms','color'=>'#10b981']);
        Document::create(['user_id'=>$admin->id,'folder_id'=>$folder->id,'title'=>'Employee Handbook 2026','content'=>'<h1>Employee Handbook</h1><p>Welcome to AdminCore. This document outlines the policies and procedures for all employees.</p>','category'=>'Policy','visibility'=>'Public']);
        Document::create(['user_id'=>$admin->id,'folder_id'=>$folder2->id,'title'=>'Leave Application Form','content'=>'<h1>Leave Application</h1><p>Use this form to submit your leave requests.</p>','category'=>'Form','visibility'=>'Public']);
        Document::create(['user_id'=>$admin->id,'title'=>'Monthly Attendance Report Template','content'=>'<h1>Monthly Attendance Report</h1><p>Template for generating monthly attendance reports.</p>','category'=>'Template','visibility'=>'Shared']);

        // === SETTINGS ===
        DB::table('settings')->insert([
            ['key'=>'system_name','value'=>'AdminCore','group'=>'general','created_at'=>now(),'updated_at'=>now()],
            ['key'=>'theme','value'=>'light','group'=>'appearance','created_at'=>now(),'updated_at'=>now()],
            ['key'=>'maintenance_mode','value'=>'false','group'=>'system','created_at'=>now(),'updated_at'=>now()],
            ['key'=>'email_notifications','value'=>'true','group'=>'notifications','created_at'=>now(),'updated_at'=>now()],
            ['key'=>'auto_backup','value'=>'true','group'=>'system','created_at'=>now(),'updated_at'=>now()],
        ]);

        // === ACTIVITY LOGS ===
        ActivityLog::create(['user_id'=>$admin->id,'action'=>'login','module'=>'Auth','description'=>'Administrator logged in','ip_address'=>'127.0.0.1']);
        ActivityLog::create(['user_id'=>$admin->id,'action'=>'create','module'=>'Announcements','description'=>'Created 5 announcements','ip_address'=>'127.0.0.1']);
    }
}
