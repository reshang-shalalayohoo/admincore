<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Announcement extends Model
{
    protected $fillable = [
        'author_id', 'title', 'body', 'category', 'visibility',
        'status', 'pinned', 'event_date', 'published_at',
    ];

    protected $casts = [
        'pinned' => 'boolean',
        'event_date' => 'datetime',
        'published_at' => 'datetime',
    ];

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
