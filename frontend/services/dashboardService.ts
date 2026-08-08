import api from './api';

export interface DashboardStats {
  total_employees: number;
  pending_leaves: number;
  pending_accounts: number;
  total_documents: number;
  total_announcements: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  total_attendance_records: number;
  recent_uploads: number;
}

export interface MonthlyStats {
  month: string;
  total_records: number;
  total_present: number;
  total_absent: number;
  total_late: number;
  total_hours: number;
  total_late_minutes: number;
  total_undertime_minutes: number;
  avg_hours_per_day: number;
  attendance_rate: number;
}

export interface AttendanceSummary {
  today: {
    present: number;
    absent: number;
    late: number;
    total_employees: number;
    attendance_rate: number;
  };
  weekly: {
    total_records: number;
    present: number;
    late: number;
    total_hours: number;
    avg_hours: number;
  };
  recent_activities: Array<{
    user: string;
    action: string;
    time: string;
  }>;
}

export const dashboardService = {
  // Get full dashboard data
  async getStats() {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },

  // Get quick attendance summary (lighter request)
  async getAttendanceSummary(): Promise<AttendanceSummary> {
    const response = await api.get('/dashboard/attendance-summary');
    return response.data;
  },

  // Cache management
  _cache: new Map<string, { data: any; timestamp: number }>(),
  _cacheTimeout: 5 * 60 * 1000, // 5 minutes

  async getCachedStats() {
    const cacheKey = 'dashboard-stats';
    const cached = this._cache.get(cacheKey);
    
    if (cached && (Date.now() - cached.timestamp) < this._cacheTimeout) {
      return cached.data;
    }

    const data = await this.getStats();
    this._cache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  },

  // Clear cache when data is updated
  clearCache() {
    this._cache.clear();
  },

  // Real-time updates for attendance
  async refreshAttendanceStats() {
    return await this.getAttendanceSummary();
  }
};