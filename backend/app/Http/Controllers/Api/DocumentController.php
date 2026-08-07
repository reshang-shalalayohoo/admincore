<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\DocumentFolder;
use App\Models\DocumentVersion;
use App\Models\ActivityLog;
use Illuminate\Http\Request;

class DocumentController extends Controller
{
    public function index(Request $request)
    {
        $query = Document::with(['user:id,first_name,last_name', 'folder:id,name']);
        if ($request->filled('folder_id')) $query->where('folder_id', $request->folder_id);
        if ($request->filled('search')) $query->where('title', 'like', "%{$request->search}%");
        if ($request->filled('category')) $query->where('category', $request->category);
        if ($request->filled('visibility')) $query->where('visibility', $request->visibility);
        $query->where('status', '!=', 'Deleted')->orderByDesc('updated_at');
        return response()->json($query->paginate($request->get('per_page', 20)));
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
            'folder_id' => 'nullable|exists:document_folders,id',
            'category' => 'nullable|string',
            'visibility' => 'nullable|in:Private,Public,Shared',
            'file' => 'nullable|file|max:20480',
        ]);
        $v['user_id'] = $request->user()->id;
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $v['file_path'] = $file->store('uploads/documents', 'public');
            $v['file_type'] = $file->getClientOriginalExtension();
            $v['file_size'] = $file->getSize();
        }
        $doc = Document::create($v);
        DocumentVersion::create(['document_id' => $doc->id, 'user_id' => $doc->user_id, 'version' => 1, 'content' => $doc->content, 'file_path' => $doc->file_path]);
        ActivityLog::log('create', 'Documents', "Created document: {$doc->title}");
        return response()->json($doc->load(['user:id,first_name,last_name', 'folder:id,name']), 201);
    }

    public function show(Document $document)
    {
        return response()->json($document->load(['user', 'folder', 'versions.user:id,first_name,last_name']));
    }

    public function update(Request $request, Document $document)
    {
        $v = $request->validate([
            'title' => 'sometimes|string|max:255',
            'content' => 'nullable|string',
            'category' => 'nullable|string',
            'visibility' => 'nullable|in:Private,Public,Shared',
            'folder_id' => 'nullable',
        ]);
        $document->update($v);
        if (isset($v['content'])) {
            $document->increment('version');
            DocumentVersion::create(['document_id' => $document->id, 'user_id' => $request->user()->id, 'version' => $document->version, 'content' => $v['content']]);
        }
        ActivityLog::log('update', 'Documents', "Updated document: {$document->title}");
        return response()->json($document);
    }

    public function destroy(Document $document)
    {
        $document->update(['status' => 'Deleted']);
        ActivityLog::log('delete', 'Documents', "Deleted document: {$document->title}");
        return response()->json(['message' => 'Document deleted.']);
    }

    // Folders
    public function folders(Request $request)
    {
        $folders = DocumentFolder::where('user_id', $request->user()->id)->withCount('documents')->orderBy('name')->get();
        return response()->json($folders);
    }

    public function createFolder(Request $request)
    {
        $v = $request->validate(['name' => 'required|string|max:100', 'parent_id' => 'nullable|exists:document_folders,id', 'color' => 'nullable|string']);
        $v['user_id'] = $request->user()->id;
        return response()->json(DocumentFolder::create($v), 201);
    }

    public function deleteFolder(DocumentFolder $folder)
    {
        $folder->documents()->update(['folder_id' => null]);
        $folder->delete();
        return response()->json(['message' => 'Folder deleted.']);
    }
}
