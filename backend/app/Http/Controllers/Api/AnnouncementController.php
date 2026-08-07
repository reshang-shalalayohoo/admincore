<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use Illuminate\Http\Request;

class AnnouncementController extends Controller
{
    public function index(Request $request)
    {
        $query = Announcement::with('author:id,first_name,last_name');

        // Search
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('body', 'like', "%{$search}%");
            });
        }

        // Filter by category
        if ($request->filled('category') && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        // Filter by status
        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }

        // Sort
        $query->orderByDesc('pinned')->orderByDesc('created_at');

        return response()->json($query->paginate($request->get('per_page', 20)));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title'      => 'required|string|max:255',
            'body'       => 'required|string',
            'category'   => 'nullable|string|max:50',
            'visibility' => 'nullable|in:Public,Internal,Department',
            'status'     => 'nullable|in:Draft,Published,Archived',
            'pinned'     => 'nullable|boolean',
            'event_date' => 'nullable|date',
        ]);

        $validated['author_id'] = $request->user()->id;
        if (($validated['status'] ?? '') === 'Published') {
            $validated['published_at'] = now();
        }

        $announcement = Announcement::create($validated);
        $announcement->load('author:id,first_name,last_name');

        return response()->json($announcement, 201);
    }

    public function show(Announcement $announcement)
    {
        $announcement->load('author:id,first_name,last_name');
        return response()->json($announcement);
    }

    public function update(Request $request, Announcement $announcement)
    {
        $validated = $request->validate([
            'title'      => 'sometimes|string|max:255',
            'body'       => 'sometimes|string',
            'category'   => 'nullable|string|max:50',
            'visibility' => 'nullable|in:Public,Internal,Department',
            'status'     => 'nullable|in:Draft,Published,Archived',
            'pinned'     => 'nullable|boolean',
            'event_date' => 'nullable|date',
        ]);

        if (isset($validated['status']) && $validated['status'] === 'Published' && !$announcement->published_at) {
            $validated['published_at'] = now();
        }

        $announcement->update($validated);
        $announcement->load('author:id,first_name,last_name');

        return response()->json($announcement);
    }

    public function destroy(Announcement $announcement)
    {
        $announcement->delete();
        return response()->json(['message' => 'Announcement deleted successfully.']);
    }
}
