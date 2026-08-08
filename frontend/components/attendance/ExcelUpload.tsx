"use client";
import { useState, useEffect, useRef } from 'react';
import { Upload, FileSpreadsheet, X, Download, AlertTriangle, CheckCircle, Loader2, FileText } from 'lucide-react';
import { parseExcelFile, validateFileType, validateFileSize, generateSampleTemplate, ParsedAttendanceData } from '@/services/excelService';
import api from '@/services/api';

interface ExcelUploadProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface UploadStatus {
  uploading: boolean;
  processing: boolean;
  completed: boolean;
  error: string | null;
}

export default function ExcelUpload({ onClose, onSuccess }: ExcelUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedAttendanceData | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [status, setStatus] = useState<UploadStatus>({
    uploading: false,
    processing: false,
    completed: false,
    error: null
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load employees when component mounts
  useEffect(() => {
    api.get('/attendance/employees')
      .then(res => setEmployees(res.data || []))
      .catch(err => console.error('Failed to load employees:', err));
  }, []);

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

  const handleFileSelect = async (file: File) => {
    setStatus({ uploading: false, processing: false, completed: false, error: null });
    setParsedData(null);

    // Validate file type
    if (!validateFileType(file)) {
      setStatus(prev => ({ ...prev, error: 'Please upload an Excel file (.xlsx, .xls) or CSV file.' }));
      return;
    }

    // Validate file size (10MB limit)
    if (!validateFileSize(file, 10)) {
      setStatus(prev => ({ ...prev, error: 'File size must be less than 10MB.' }));
      return;
    }

    setSelectedFile(file);
    setStatus(prev => ({ ...prev, processing: true }));

    try {
      const parsed = await parseExcelFile(file);
      setParsedData(parsed);
      setStatus(prev => ({ ...prev, processing: false }));
    } catch (error) {
      setStatus(prev => ({ 
        ...prev, 
        processing: false, 
        error: error instanceof Error ? error.message : 'Failed to parse file'
      }));
    }
  };

  const handleUpload = async () => {
    if (!parsedData || parsedData.records.length === 0) {
      setStatus(prev => ({ ...prev, error: 'No valid records to upload' }));
      return;
    }

    setStatus(prev => ({ ...prev, uploading: true, error: null }));

    try {
      // Match employees and prepare records
      const recordsToUpload = parsedData.records.map(record => {
        let user_id = null;

        // Try to match by employee_id first
        if (record.employee_id) {
          const employee = employees.find(emp => 
            emp.employee_id === record.employee_id
          );
          if (employee) {
            user_id = employee.id;
          }
        }

        // If no match by employee_id, try to match by name
        if (!user_id && record.first_name && record.last_name) {
          const employee = employees.find(emp => 
            emp.first_name.toLowerCase() === record.first_name?.toLowerCase() &&
            emp.last_name.toLowerCase() === record.last_name?.toLowerCase()
          );
          if (employee) {
            user_id = employee.id;
          }
        }

        if (!user_id) {
          throw new Error(`Employee not found: ${record.employee_id || `${record.first_name} ${record.last_name}`}`);
        }

        return {
          user_id,
          date: record.date,
          am_in: record.am_in || null,
          am_out: record.am_out || null,
          pm_in: record.pm_in || null,
          pm_out: record.pm_out || null,
          status: record.status || 'Present',
          remarks: record.remarks || null
        };
      });

      // Upload to server
      const response = await api.post('/attendance/bulk', {
        records: recordsToUpload
      });

      setStatus(prev => ({ 
        ...prev, 
        uploading: false, 
        completed: true 
      }));

      // Call success callback after a short delay
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);

    } catch (error) {
      setStatus(prev => ({ 
        ...prev, 
        uploading: false, 
        error: error instanceof Error ? error.message : 'Upload failed'
      }));
    }
  };

  const resetUpload = () => {
    setSelectedFile(null);
    setParsedData(null);
    setStatus({ uploading: false, processing: false, completed: false, error: null });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <FileSpreadsheet className="text-blue-600" size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white">Excel Upload</h2>
              <p className="text-sm text-slate-500">Import attendance records from Excel</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <X size={16} className="text-slate-400" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {/* Sample Template Download */}
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-700">
            <div className="flex items-start gap-3">
              <FileText className="text-blue-600 mt-0.5" size={16} />
              <div className="flex-1">
                <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-1">Need a template?</h3>
                <p className="text-sm text-blue-600 dark:text-blue-300 mb-3">
                  Download our Excel template with the correct format and sample data.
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
              disabled={status.processing || status.uploading}
            />
            
            <div className="pointer-events-none">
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
            </div>
          </div>

          {/* Processing Status */}
          {status.processing && (
            <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-700">
              <div className="flex items-center gap-3">
                <Loader2 className="animate-spin text-yellow-600" size={16} />
                <span className="text-yellow-800 dark:text-yellow-200">Processing file...</span>
              </div>
            </div>
          )}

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

          {/* Success Status */}
          {status.completed && (
            <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-700">
              <div className="flex items-center gap-3">
                <CheckCircle className="text-green-600" size={16} />
                <span className="text-green-800 dark:text-green-200">
                  Successfully uploaded {parsedData?.validRows} attendance records!
                </span>
              </div>
            </div>
          )}

          {/* Parsed Data Preview */}
          {parsedData && !status.uploading && !status.completed && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-xl">
                  <div className="text-2xl font-bold text-slate-800 dark:text-white">
                    {parsedData.totalRows}
                  </div>
                  <div className="text-sm text-slate-500">Total Rows</div>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl">
                  <div className="text-2xl font-bold text-green-600">
                    {parsedData.validRows}
                  </div>
                  <div className="text-sm text-green-600">Valid Records</div>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl">
                  <div className="text-2xl font-bold text-red-600">
                    {parsedData.errors.length}
                  </div>
                  <div className="text-sm text-red-600">Errors</div>
                </div>
              </div>

              {/* Errors List */}
              {parsedData.errors.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-700 p-4">
                  <h4 className="font-medium text-red-800 dark:text-red-200 mb-2">
                    Issues Found ({parsedData.errors.length})
                  </h4>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {parsedData.errors.map((error, index) => (
                      <div key={index} className="text-sm text-red-600 dark:text-red-300">
                        • {error}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sample Records Preview */}
              {parsedData.records.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-4">
                  <h4 className="font-medium text-slate-800 dark:text-white mb-3">
                    Sample Records (showing first 5)
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b border-slate-200 dark:border-slate-600">
                          <th className="pb-2 text-slate-600 dark:text-slate-300">Employee</th>
                          <th className="pb-2 text-slate-600 dark:text-slate-300">Date</th>
                          <th className="pb-2 text-slate-600 dark:text-slate-300">AM In</th>
                          <th className="pb-2 text-slate-600 dark:text-slate-300">AM Out</th>
                          <th className="pb-2 text-slate-600 dark:text-slate-300">PM In</th>
                          <th className="pb-2 text-slate-600 dark:text-slate-300">PM Out</th>
                          <th className="pb-2 text-slate-600 dark:text-slate-300">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedData.records.slice(0, 5).map((record, index) => (
                          <tr key={index} className="border-b border-slate-100 dark:border-slate-600">
                            <td className="py-2 text-slate-800 dark:text-slate-200">
                              {record.employee_id || `${record.first_name} ${record.last_name}`}
                            </td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">{record.date}</td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">{record.am_in || '—'}</td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">{record.am_out || '—'}</td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">{record.pm_in || '—'}</td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">{record.pm_out || '—'}</td>
                            <td className="py-2">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                record.status === 'Present' ? 'bg-green-100 text-green-700' :
                                record.status === 'Late' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {record.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
          <button
            onClick={resetUpload}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg"
            disabled={status.uploading}
          >
            Reset
          </button>
          
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg"
              disabled={status.uploading}
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={!parsedData?.records.length || status.uploading || status.completed}
              className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {status.uploading && <Loader2 size={14} className="animate-spin" />}
              {status.uploading ? 'Uploading...' : 'Upload Records'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}