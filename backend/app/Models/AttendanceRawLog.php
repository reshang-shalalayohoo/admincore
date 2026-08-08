<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttendanceRawLog extends Model
{
    protected $fillable = [
        'upload_id',
        'user_id',
        'person_id',
        'name',
        'department',
        'date',
        'time',
        'status',
        'check_point',
        'custom_name',
        'data_source',
    ];

    public function upload()
    {
        return $this->belongsTo(AttendanceUpload::class, 'upload_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
