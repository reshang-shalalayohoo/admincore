<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayrollPeriod extends Model
{
    protected $fillable = ['name', 'start_date', 'end_date', 'status', 'approved_by', 'released_at'];
    protected $casts = ['start_date' => 'date', 'end_date' => 'date', 'released_at' => 'datetime'];
    public function records(): HasMany { return $this->hasMany(PayrollRecord::class); }
    public function approver(): BelongsTo { return $this->belongsTo(User::class, 'approved_by'); }
}
