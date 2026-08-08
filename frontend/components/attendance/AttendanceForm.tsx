"use client";
import { useEffect } from 'react';
import { X, Loader2, AlertTriangle, CheckCircle, Info, Lightbulb } from 'lucide-react';
import { useAttendanceValidation } from '@/hooks/useAttendanceValidation';

interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  employee_id: string;
  department: string;
}

interface AttendanceFormProps {
  employees: Employee[];
  editingRecord?: any;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

export default function AttendanceForm({ 
  employees, 
  editingRecord, 
  onClose, 
  onSave 
}: AttendanceFormProps) {
  const {
    formData,
    updateFormData,
    validation,
    isValidating,
    hasErrors,
    hasWarnings,
    hasSuggestions,
    calculatedValues,
    canSubmit,
    getFieldErrors
  } = useAttendanceValidation(
    editingRecord ? {
      user_id: editingRecord.user_id,
      date: editingRecord.date.slice(0, 10),
      am_in: editingRecord.am_in || '',
      am_out: editingRecord.am_out || '',
      pm_in: editingRecord.pm_in || '',
      pm_out: editingRecord.pm_out || '',
      status: editingRecord.status,
      remarks: editingRecord.remarks || '',
      record_id: editingRecord.id
    } : undefined,
    true // Enable real-time validation
  );

  // Auto-suggest status when time entries change
  useEffect(() => {
    if (formData.am_in || formData.am_out || formData.pm_in || formData.pm_out) {
      const suggestedStatus = calculatedValues.suggestedStatus;
      if (suggestedStatus !== formData.status && !editingRecord) {
        updateFormData({ status: suggestedStatus });
      }
    }
  }, [formData.am_in, formData.am_out, formData.pm_in, formData.pm_out, calculatedValues.suggestedStatus, formData.status, editingRecord, updateFormData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Failed to save attendance:', error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    updateFormData({ [field]: value });
  };

  const getFieldError = (field: string) => {
    const errors = getFieldErrors(field);
    return errors.length > 0 ? errors[0] : null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <X size={16} className="text-slate-400" />
        </button>

        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">
          {editingRecord ? "Edit Attendance" : "Manual Attendance Entry"}
        </h2>

        {/* Validation Summary */}
        {(hasErrors || hasWarnings || hasSuggestions) && (
          <div className="mb-6 space-y-3">
            {hasErrors && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-700">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="text-red-600 mt-0.5 flex-shrink-0" size={16} />
                  <div>
                    <h4 className="font-medium text-red-800 dark:text-red-200">Validation Errors</h4>
                    <ul className="mt-1 text-sm text-red-600 dark:text-red-300 list-disc list-inside">
                      {validation.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {hasWarnings && (
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-700">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="text-amber-600 mt-0.5 flex-shrink-0" size={16} />
                  <div>
                    <h4 className="font-medium text-amber-800 dark:text-amber-200">Warnings</h4>
                    <ul className="mt-1 text-sm text-amber-600 dark:text-amber-300 list-disc list-inside">
                      {validation.warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {hasSuggestions && (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-700">
                <div className="flex items-start gap-3">
                  <Lightbulb className="text-blue-600 mt-0.5 flex-shrink-0" size={16} />
                  <div>
                    <h4 className="font-medium text-blue-800 dark:text-blue-200">Suggestions</h4>
                    <ul className="mt-1 text-sm text-blue-600 dark:text-blue-300 list-disc list-inside">
                      {validation.suggestions.map((suggestion, index) => (
                        <li key={index}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Employee Selection */}
          {!editingRecord && (
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">
                Teacher
                {isValidating && <Loader2 className="inline ml-2 w-3 h-3 animate-spin" />}
              </label>
              <select
                value={formData.user_id}
                onChange={e => handleInputChange('user_id', e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 ${
                  getFieldError('user_id') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
                }`}
                required
              >
                <option value="">Select Employee</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.last_name}, {emp.first_name} ({emp.employee_id})
                  </option>
                ))}
              </select>
              {getFieldError('user_id') && (
                <p className="mt-1 text-xs text-red-500">{getFieldError('user_id')}</p>
              )}
            </div>
          )}

          {/* Date and Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={e => handleInputChange('date', e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 ${
                  getFieldError('date') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
                }`}
                required
              />
              {getFieldError('date') && (
                <p className="mt-1 text-xs text-red-500">{getFieldError('date')}</p>
              )}
            </div>
            
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Status</label>
              <select
                value={formData.status}
                onChange={e => handleInputChange('status', e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 ${
                  getFieldError('status') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
                }`}
                required
              >
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Absent">Absent</option>
                <option value="Half-day">Half-day</option>
                <option value="On Leave">On Leave</option>
                <option value="Holiday">Holiday</option>
              </select>
              {getFieldError('status') && (
                <p className="mt-1 text-xs text-red-500">{getFieldError('status')}</p>
              )}
            </div>
          </div>

          {/* Morning Session */}
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Morning Session (AM)</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">AM In</label>
                <input
                  type="time"
                  value={formData.am_in}
                  onChange={e => handleInputChange('am_in', e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 ${
                    getFieldError('am_in') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
                  }`}
                />
                {getFieldError('am_in') && (
                  <p className="mt-1 text-xs text-red-500">{getFieldError('am_in')}</p>
                )}
              </div>
              
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">AM Out</label>
                <input
                  type="time"
                  value={formData.am_out}
                  onChange={e => handleInputChange('am_out', e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 ${
                    getFieldError('am_out') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
                  }`}
                />
                {getFieldError('am_out') && (
                  <p className="mt-1 text-xs text-red-500">{getFieldError('am_out')}</p>
                )}
              </div>
            </div>
          </div>

          {/* Afternoon Session */}
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Afternoon Session (PM)</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">PM In</label>
                <input
                  type="time"
                  value={formData.pm_in}
                  onChange={e => handleInputChange('pm_in', e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 ${
                    getFieldError('pm_in') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
                  }`}
                />
                {getFieldError('pm_in') && (
                  <p className="mt-1 text-xs text-red-500">{getFieldError('pm_in')}</p>
                )}
              </div>
              
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">PM Out</label>
                <input
                  type="time"
                  value={formData.pm_out}
                  onChange={e => handleInputChange('pm_out', e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 ${
                    getFieldError('pm_out') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
                  }`}
                />
                {getFieldError('pm_out') && (
                  <p className="mt-1 text-xs text-red-500">{getFieldError('pm_out')}</p>
                )}
              </div>
            </div>
          </div>

          {/* Calculated Values Display */}
          {(calculatedValues.totalHours > 0 || calculatedValues.lateMinutes > 0 || calculatedValues.undertimeMinutes > 0) && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-700">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="text-green-600" size={16} />
                <h4 className="font-medium text-green-800 dark:text-green-200">Calculated Values</h4>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-slate-500">Total Hours:</span>
                  <span className="ml-2 font-medium text-slate-700 dark:text-slate-200">
                    {calculatedValues.totalHours}h
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Late Minutes:</span>
                  <span className="ml-2 font-medium text-slate-700 dark:text-slate-200">
                    {calculatedValues.lateMinutes}m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Undertime:</span>
                  <span className="ml-2 font-medium text-slate-700 dark:text-slate-200">
                    {calculatedValues.undertimeMinutes}m
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Remarks */}
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Remarks</label>
            <textarea
              value={formData.remarks}
              onChange={e => handleInputChange('remarks', e.target.value)}
              placeholder="Optional notes or explanation"
              rows={3}
              className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border text-sm text-slate-700 dark:text-slate-200 resize-none ${
                getFieldError('remarks') ? 'border-red-500' : 'border-slate-200 dark:border-slate-600'
              }`}
              maxLength={500}
            />
            {getFieldError('remarks') && (
              <p className="mt-1 text-xs text-red-500">{getFieldError('remarks')}</p>
            )}
            <p className="mt-1 text-xs text-slate-400">
              {(formData.remarks ?? "").length}/500 characters
            </p>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            
            <button
              type="submit"
              disabled={!canSubmit || isValidating}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isValidating && <Loader2 size={16} className="animate-spin" />}
              {editingRecord ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}