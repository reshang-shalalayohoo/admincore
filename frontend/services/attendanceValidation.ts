import api from './api';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export interface AttendanceFormData {
  user_id: string | number;
  date: string;
  am_in?: string;
  am_out?: string;
  pm_in?: string;
  pm_out?: string;
  status: string;
  remarks?: string;
  record_id?: number;
}

export class AttendanceValidator {
  // Real-time validation with backend
  static async validateRecord(data: AttendanceFormData): Promise<ValidationResult> {
    try {
      const response = await api.post('/attendance/validate', data);
      return response.data;
    } catch (error: any) {
      return {
        valid: false,
        errors: ['Validation service temporarily unavailable'],
        warnings: [],
        suggestions: []
      };
    }
  }

  // Client-side validation for immediate feedback
  static validateClient(data: AttendanceFormData): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Required fields
    if (!data.user_id) {
      errors.push('Please select an employee');
    }

    if (!data.date) {
      errors.push('Date is required');
    }

    if (!data.status) {
      errors.push('Status is required');
    }

    // Date validation
    if (data.date) {
      const selectedDate = new Date(data.date);
      const today = new Date();
      today.setHours(23, 59, 59, 999); // End of today

      if (selectedDate > today) {
        errors.push('Attendance date cannot be in the future');
      }

      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      if (selectedDate < sixMonthsAgo) {
        warnings.push('Attendance date is older than 6 months');
      }

      const dayOfWeek = selectedDate.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        warnings.push('Selected date is a weekend');
      }
    }

    // Time format validation
    const timeFields = ['am_in', 'am_out', 'pm_in', 'pm_out'] as const;
    timeFields.forEach(field => {
      const time = data[field];
      if (time && !this.isValidTimeFormat(time)) {
        errors.push(`${this.getFieldLabel(field)} has invalid format`);
      }
    });

    // Time sequence validation
    if (data.am_in && data.am_out) {
      if (!this.isValidTimeSequence(data.am_in, data.am_out)) {
        errors.push('AM Out must be after AM In');
      } else {
        const duration = this.getMinutesDifference(data.am_in, data.am_out);
        if (duration < 60) {
          warnings.push('Morning session is less than 1 hour');
        } else if (duration > 360) {
          warnings.push('Morning session is longer than 6 hours');
        }
      }
    }

    if (data.pm_in && data.pm_out) {
      if (!this.isValidTimeSequence(data.pm_in, data.pm_out)) {
        errors.push('PM Out must be after PM In');
      } else {
        const duration = this.getMinutesDifference(data.pm_in, data.pm_out);
        if (duration < 60) {
          warnings.push('Afternoon session is less than 1 hour');
        } else if (duration > 360) {
          warnings.push('Afternoon session is longer than 6 hours');
        }
      }
    }

    if (data.am_out && data.pm_in) {
      if (!this.isValidTimeSequence(data.am_out, data.pm_in)) {
        errors.push('PM In must be after AM Out');
      } else {
        const lunchBreak = this.getMinutesDifference(data.am_out, data.pm_in);
        if (lunchBreak < 30) {
          warnings.push('Lunch break is less than 30 minutes');
        } else if (lunchBreak > 180) {
          warnings.push('Lunch break is longer than 3 hours');
        }
      }
    }

    // Status consistency validation
    const hasTimeEntries = !!(data.am_in || data.am_out || data.pm_in || data.pm_out);

    switch (data.status) {
      case 'Absent':
        if (hasTimeEntries) {
          errors.push('Absent status should not have time entries');
        }
        break;

      case 'Present':
        if (!hasTimeEntries) {
          errors.push('Present status requires time entries');
        }
        // Check if should be marked as late
        if (data.am_in && this.isLate(data.am_in)) {
          suggestions.push('Employee arrived late, consider changing status to "Late"');
        }
        break;

      case 'Late':
        if (!hasTimeEntries) {
          errors.push('Late status requires time entries');
        }
        break;

      case 'Half-day':
        if (!hasTimeEntries) {
          errors.push('Half-day status requires time entries');
        }
        break;

      case 'On Leave':
        if (hasTimeEntries) {
          warnings.push('On Leave status typically should not have time entries');
        }
        break;
    }

    // Remarks validation
    if (['Absent', 'On Leave', 'Half-day'].includes(data.status) && !data.remarks?.trim()) {
      suggestions.push(`Consider adding remarks to explain the ${data.status} status`);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions
    };
  }

  // Helper methods
  private static isValidTimeFormat(time: string): boolean {
    return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time);
  }

  private static isValidTimeSequence(startTime: string, endTime: string): boolean {
    const start = this.timeToMinutes(startTime);
    const end = this.timeToMinutes(endTime);
    return end > start;
  }

  private static timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private static getMinutesDifference(startTime: string, endTime: string): number {
    return this.timeToMinutes(endTime) - this.timeToMinutes(startTime);
  }

  private static isLate(amInTime: string): boolean {
    const scheduledStart = this.timeToMinutes('08:00');
    const actualStart = this.timeToMinutes(amInTime);
    return actualStart > scheduledStart;
  }

  private static getFieldLabel(field: string): string {
    const labels: Record<string, string> = {
      am_in: 'AM In',
      am_out: 'AM Out',
      pm_in: 'PM In',
      pm_out: 'PM Out'
    };
    return labels[field] || field;
  }

  // Batch validation for imports
  static validateBatch(records: AttendanceFormData[]): Promise<ValidationResult[]> {
    return Promise.all(records.map(record => this.validateRecord(record)));
  }

  // Auto-suggest status based on time entries
  static suggestStatus(data: Partial<AttendanceFormData>): string {
    const hasTimeEntries = !!(data.am_in || data.am_out || data.pm_in || data.pm_out);
    
    if (!hasTimeEntries) {
      return 'Absent';
    }

    // Check if late
    if (data.am_in && this.isLate(data.am_in)) {
      return 'Late';
    }

    return 'Present';
  }

  // Calculate total hours
  static calculateTotalHours(data: AttendanceFormData): number {
    let totalMinutes = 0;

    // Morning session
    if (data.am_in && data.am_out) {
      totalMinutes += this.getMinutesDifference(data.am_in, data.am_out);
    }

    // Afternoon session
    if (data.pm_in && data.pm_out) {
      totalMinutes += this.getMinutesDifference(data.pm_in, data.pm_out);
    }

    return Math.round((totalMinutes / 60) * 100) / 100; // Round to 2 decimal places
  }

  // Calculate late minutes
  static calculateLateMinutes(amInTime?: string): number {
    if (!amInTime) return 0;
    
    const scheduledStart = this.timeToMinutes('08:00');
    const actualStart = this.timeToMinutes(amInTime);
    
    return Math.max(0, actualStart - scheduledStart);
  }

  // Calculate undertime minutes
  static calculateUndertimeMinutes(pmOutTime?: string): number {
    if (!pmOutTime) return 0;
    
    const scheduledEnd = this.timeToMinutes('17:00');
    const actualEnd = this.timeToMinutes(pmOutTime);
    
    return Math.max(0, scheduledEnd - actualEnd);
  }
}