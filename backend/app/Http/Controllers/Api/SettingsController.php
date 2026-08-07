<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SettingsController extends Controller
{
    public function index()
    {
        $settings = DB::table('settings')->get()->mapWithKeys(fn($s) => [$s->key => $s->value]);
        return response()->json($settings);
    }

    public function update(Request $request)
    {
        foreach ($request->all() as $key => $value) {
            DB::table('settings')->updateOrInsert(['key' => $key], ['value' => $value, 'updated_at' => now()]);
        }
        ActivityLog::log('update', 'Settings', 'Updated system settings');
        return response()->json(['message' => 'Settings updated.']);
    }

    public function activityLogs(Request $request)
    {
        $query = ActivityLog::with('user:id,first_name,last_name,username')->orderByDesc('created_at');
        if ($request->filled('module')) $query->where('module', $request->module);
        return response()->json($query->paginate(30));
    }
}
