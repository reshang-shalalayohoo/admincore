<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DocumentFolder extends Model
{
    protected $fillable = ['user_id', 'parent_id', 'name', 'color'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function parent(): BelongsTo { return $this->belongsTo(DocumentFolder::class, 'parent_id'); }
    public function children(): HasMany { return $this->hasMany(DocumentFolder::class, 'parent_id'); }
    public function documents(): HasMany { return $this->hasMany(Document::class, 'folder_id'); }
}
