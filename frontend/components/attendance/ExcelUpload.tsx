"use client";
import { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, X, Download, AlertTriangle, CheckCircle, Loader2, FileText, File as FileIcon } from 'lucide-react';
import { parseExcelFile, validateFileType, validateFileSize, generateSampleTemplate } from '@/services/excelService';
import api from '@/services/api';

interface ExcelUploadProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface UploadSummary {
  employees_added: number;
  employees_updated: number;
  attendance_records_detected: number;
  attendance_records_imported: number;
  duplicate_records_removed: number;
  existing_database_records_skipped: number;
  invalid_records: number;
  total_records_saved: number;
}

interface UploadStatus {
  uploading: boolean;
  completed: boolean;
  error: string | null;
  summary: UploadSummary | null;
}

export default function ExcelUpload({ onClose, onSuccess }: ExcelUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>({
    uploading: false,
    completed: false,
    error: null,
    summary: null
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleFileSelect = (file: File) => {
    setStatus({ uploading: false, completed: false, error: null, summary: null });

    if (!validateFileType(file)) {
      setStatus(prev => ({ ...prev, error: 'Please upload an Excel file (.xlsx, .xls) or CSV file.' }));
      return;
    }

    if (!validateFileSize(file, 10)) {
      setStatus(prev => ({ ...prev, error: 'File size must be less than 10MB.' }));
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setStatus(prev => ({ ...prev, error: 'Please select a file to upload.' }));
      return;
    }

    setStatus(prev => ({ ...prev, uploading: true, error: null }));

    try {
      // 1. Parse Excel in the background
      const parsedData = await parseExcelFile(selectedFile);
      
      if (parsedData.records.length === 0) {
        setStatus(prev => ({ ...prev, uploading: false, error: 'No valid records found in the Excel file.' }));
        return;
      }

      // 2. Prepare FormData
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('records', JSON.stringify(parsedData.records));

      // 3. Upload to API
      const response = await api.post('/attendance/upload-raw', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setStatus({ 
        uploading: false, 
        completed: true,
        summary: response.data.summary,
        error: null
      });

      // Refresh the grid behind the modal
      onSuccess();

    } catch (error: any) {
      setStatus(prev => ({ 
        ...prev, 
        uploading: false, 
        error: error.response?.data?.message || error.message || 'Upload failed'
      }));
    }
  };

  const resetUpload = () => {
    setSelectedFile(null);
    setStatus({ uploading: false, completed: false, error: null, summary: null });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <FileSpreadsheet className="text-blue-600" size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white">Excel Upload</h2>
              <p className="text-sm text-slate-500">Import attendance raw punch logs</p>
            </div>
          </div>
          <button 
            onClick={!status.uploading ? onClose : undefined}
            className={`p-2 rounded-lg ${status.uploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
            disabled={status.uploading}
          >
            <X size={16} className="text-slate-400" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {status.uploading ? (
             <div className="flex flex-col items-center justify-center py-12 space-y-4">
               <Loader2 className="animate-spin text-blue-600 dark:text-blue-400" size={48} />
               <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">
                 Uploading and processing attendance records...
               </h3>
               <p className="text-sm text-slate-500 text-center max-w-md">
                 Please wait while we validate the data, remove duplicates, and update employee records. Do not close this window.
               </p>
             </div>
          ) : status.completed && status.summary ? (
            <div className="space-y-6">
              <div className="p-5 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800 flex items-center gap-4">
                <div className="h-12 w-12 bg-green-100 dark:bg-green-800/50 rounded-full flex items-center justify-center shrink-0">
                  <CheckCircle className="text-green-600 dark:text-green-400" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-green-800 dark:text-green-300">Processing Complete</h3>
                  <p className="text-sm text-green-700 dark:text-green-400">
                    The Excel file has been successfully processed and synced with the database.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-4">
                  Final Processing Summary
                </h4>
                <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Employees Added</span>
                    <span className="font-bold text-green-600 dark:text-green-400">{status.summary.employees_added}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Employees Updated</span>
                    <span className="font-bold text-slate-800 dark:text-white">{status.summary.employees_updated}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Records Imported</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">{status.summary.attendance_records_imported}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Duplicates Removed</span>
                    <span className="font-bold text-orange-500">{status.summary.duplicate_records_removed}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Records Skipped</span>
                    <span className="font-bold text-slate-500">{status.summary.existing_database_records_skipped}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Sample Template Download */}
              <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-700">
                <div className="flex items-start gap-3">
                  <FileText className="text-blue-600 mt-0.5" size={16} />
                  <div className="flex-1">
                    <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-1">Need a template?</h3>
                    <p className="text-sm text-blue-600 dark:text-blue-300 mb-3">
                      Download our raw attendance logs template with the correct format.
                    </p>
                    <button
                      onClick={generateSampleTemplate}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Download size={14} />
                      Download Template
                    </button>
                  </div>
                </div>
              </div>

              {/* File Upload Area */}
              <div
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                    : selectedFile
                    ? 'border-green-400 bg-green-50 dark:bg-green-900/20'
                    : 'border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileInputChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                
                <div className="pointer-events-none">
                  {selectedFile ? (
                    <div className="flex flex-col items-center justify-center">
                      <div className="mx-auto w-12 h-12 bg-green-100 dark:bg-green-800/50 rounded-full flex items-center justify-center mb-4">
                        <FileIcon className="text-green-600 dark:text-green-400" size={20} />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">
                        File Selected
                      </h3>
                      <p className="text-slate-600 dark:text-slate-300 font-medium bg-white dark:bg-slate-800 px-4 py-2 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-4">
                        Click "Upload Records" below to begin processing
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="mx-auto w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mb-4">
                        <Upload className="text-slate-500" size={20} />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">
                        Drop your Excel file here
                      </h3>
                      <p className="text-slate-500 mb-4">
                        or <span className="text-blue-600 font-medium">browse</span> to choose a file
                      </p>
                      <p className="text-xs text-slate-400">
                        Supports .xlsx, .xls, and .csv files up to 10MB
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Error Display */}
              {status.error && (
                <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-700">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="text-red-600 mt-0.5" size={16} />
                    <div>
                      <h4 className="font-medium text-red-800 dark:text-red-200">Upload Error</h4>
                      <p className="text-sm text-red-600 dark:text-red-300">{status.error}</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50 shrink-0">
          {!status.completed && !status.uploading ? (
            <button
              onClick={resetUpload}
              className={`px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 rounded-lg ${!selectedFile ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-100 dark:hover:bg-slate-600'}`}
              disabled={!selectedFile}
            >
              Clear File
            </button>
          ) : (
            <div></div> // Spacer
          )}
          
          <div className="flex gap-3">
            {!status.completed ? (
              <>
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg"
                  disabled={status.uploading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!selectedFile || status.uploading}
                  className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:shadow-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
                >
                  Upload Records
                </button>
              </>
            ) : (
              <button
                onClick={onClose}
                className="px-6 py-2 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 shadow-md hover:shadow-lg transition-all"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}