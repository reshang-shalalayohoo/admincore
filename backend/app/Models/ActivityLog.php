<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActivityLog extends Model
{
    protected $fillable = ['user_id', 'action', 'module', 'description', 'ip_address', 'metadata'];
    protected $casts = ['metadata' => 'array'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }

    public static function log(string $action, string $module, string $desc, ?int $userId = null, ?array $meta = null): self
    {
        return self::create([
            'user_id' => $userId ?? auth()->id(),
            'action' => $action,
            'module' => $module,
            'description' => $desc,
            'ip_address' => request()->ip(),
            'metadata' => $meta,
        ]);
    }
}
