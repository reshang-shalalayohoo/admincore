<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AttendanceRecord extends Model
{
    protected $fillable = [
        'user_id', 'date', 'am_in', 'am_out', 'pm_in', 'pm_out',
        'total_hours', 'late_minutes', 'undertime_minutes', 'overtime_hours',
        'status', 'remarks',
    ];
    protected $casts = ['date' => 'date'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
