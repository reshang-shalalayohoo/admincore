<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttendanceUpload extends Model
{
    protected $fillable = [
        'filename',
        'file_path',
        'uploaded_by',
        'total_rows',
        'valid_rows',
        'invalid_rows',
        'duplicate_rows',
        'imported_rows',
        'skipped_rows',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function logs()
    {
        return $this->hasMany(AttendanceRawLog::class, 'upload_id');
    }
}
