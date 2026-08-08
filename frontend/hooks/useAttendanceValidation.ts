import { useState, useEffect, useCallback } from 'react';
import { AttendanceValidator, AttendanceFormData, ValidationResult } from '@/services/attendanceValidation';

export const useAttendanceValidation = (
  initialData?: Partial<AttendanceFormData>,
  enableRealTimeValidation = true
) => {
  const [formData, setFormData] = useState<AttendanceFormData>({
    user_id: '',
    date: new Date().toISOString().slice(0, 10),
    am_in: '',
    am_out: '',
    pm_in: '',
    pm_out: '',
    status: 'Present',
    remarks: '',
    ...initialData
  });

  const [validation, setValidation] = useState<ValidationResult>({
    valid: true,
    errors: [],
    warnings: [],
    suggestions: []
  });

  const [isValidating, setIsValidating] = useState(false);
  const [lastValidation, setLastValidation] = useState<number>(0);

  // Debounced validation function
  const validateForm = useCallback(async (data: AttendanceFormData, forceServerValidation = false) => {
    if (!data.user_id || !data.date) {
      // Don't validate if required fields are missing
      setValidation({
        valid: false,
        errors: [],
        warnings: [],
        suggestions: []
      });
      return;
    }

    // Always run client-side validation first
    const clientValidation = AttendanceValidator.validateClient(data);
    
    if (!enableRealTimeValidation && !forceServerValidation) {
      setValidation(clientValidation);
      return;
    }

    // Only run server validation if client validation passes basic checks
    if (clientValidation.errors.length === 0 || forceServerValidation) {
      setIsValidating(true);
      try {
        const serverValidation = await AttendanceValidator.validateRecord(data);
        
        // Merge client and server validation results
        const mergedValidation: ValidationResult = {
          valid: clientValidation.valid && serverValidation.valid,
          errors: [...clientValidation.errors, ...serverValidation.errors],
          warnings: [...clientValidation.warnings, ...serverValidation.warnings],
          suggestions: [...clientValidation.suggestions, ...serverValidation.suggestions]
        };
        
        setValidation(mergedValidation);
        setLastValidation(Date.now());
      } catch (error) {
        // If server validation fails, use client validation
        setValidation(clientValidation);
      } finally {
        setIsValidating(false);
      }
    } else {
      setValidation(clientValidation);
    }
  }, [enableRealTimeValidation]);

  // Update form data and trigger validation
  const updateFormData = useCallback((updates: Partial<AttendanceFormData>) => {
    const newData = { ...formData, ...updates };
    setFormData(newData);
    
    // Debounce validation
    const validationTimeout = setTimeout(() => {
      validateForm(newData);
    }, 500);

    return () => clearTimeout(validationTimeout);
  }, [formData, validateForm]);

  // Auto-suggest status based on time entries
  const autoSuggestStatus = useCallback((data?: Partial<AttendanceFormData>) => {
    const dataToCheck = data || formData;
    return AttendanceValidator.suggestStatus(dataToCheck);
  }, [formData]);

  // Calculate derived values
  const calculatedValues = {
    totalHours: AttendanceValidator.calculateTotalHours(formData),
    lateMinutes: AttendanceValidator.calculateLateMinutes(formData.am_in),
    undertimeMinutes: AttendanceValidator.calculateUndertimeMinutes(formData.pm_out),
    suggestedStatus: autoSuggestStatus()
  };

  // Validate on mount and when form data changes
  useEffect(() => {
    if (formData.user_id && formData.date) {
      validateForm(formData);
    }
  }, [formData, validateForm]);

  // Force validation (useful for form submission)
  const forceValidation = useCallback(async () => {
    await validateForm(formData, true);
    return validation;
  }, [formData, validateForm, validation]);

  // Reset form
  const resetForm = useCallback(() => {
    setFormData({
      user_id: '',
      date: new Date().toISOString().slice(0, 10),
      am_in: '',
      am_out: '',
      pm_in: '',
      pm_out: '',
      status: 'Present',
      remarks: ''
    });
    setValidation({
      valid: true,
      errors: [],
      warnings: [],
      suggestions: []
    });
  }, []);

  // Check if form has errors
  const hasErrors = validation.errors.length > 0;
  const hasWarnings = validation.warnings.length > 0;
  const hasSuggestions = validation.suggestions.length > 0;

  // Get field-specific errors
  const getFieldErrors = useCallback((fieldName: string) => {
    return validation.errors.filter(error => 
      error.toLowerCase().includes(fieldName.toLowerCase())
    );
  }, [validation.errors]);

  return {
    // Form state
    formData,
    updateFormData,
    resetForm,

    // Validation state
    validation,
    isValidating,
    lastValidation,
    hasErrors,
    hasWarnings,
    hasSuggestions,

    // Validation methods
    validateForm: () => validateForm(formData, true),
    forceValidation,
    getFieldErrors,

    // Calculated values
    calculatedValues,
    autoSuggestStatus,

    // Utilities
    isValid: validation.valid && !hasErrors,
    canSubmit: validation.valid && !hasErrors && !isValidating,
  };
};

// Hook for batch validation (useful for imports)
export const useBatchValidation = () => {
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const validateBatch = useCallback(async (records: AttendanceFormData[]) => {
    setIsValidating(true);
    try {
      const results = await AttendanceValidator.validateBatch(records);
      setValidationResults(results);
      return results;
    } catch (error) {
      console.error('Batch validation failed:', error);
      return [];
    } finally {
      setIsValidating(false);
    }
  }, []);

  const getValidRecords = useCallback(() => {
    return validationResults.filter(result => result.valid).length;
  }, [validationResults]);

  const getInvalidRecords = useCallback(() => {
    return validationResults.filter(result => !result.valid).length;
  }, [validationResults]);

  const getAllErrors = useCallback(() => {
    return validationResults.flatMap((result, index) => 
      result.errors.map(error => ({ row: index + 1, error }))
    );
  }, [validationResults]);

  const getAllWarnings = useCallback(() => {
    return validationResults.flatMap((result, index) => 
      result.warnings.map(warning => ({ row: index + 1, warning }))
    );
  }, [validationResults]);

  return {
    validationResults,
    isValidating,
    validateBatch,
    getValidRecords,
    getInvalidRecords,
    getAllErrors,
    getAllWarnings,
    hasValidationResults: validationResults.length > 0
  };
};