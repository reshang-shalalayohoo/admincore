<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Document extends Model
{
    protected $fillable = [
        'user_id', 'folder_id', 'title', 'content', 'file_path', 'file_type',
        'file_size', 'category', 'visibility', 'status', 'version',
    ];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function folder(): BelongsTo { return $this->belongsTo(DocumentFolder::class, 'folder_id'); }
    public function versions(): HasMany { return $this->hasMany(DocumentVersion::class); }
}
