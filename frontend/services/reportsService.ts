interface MonthlyAttendanceFilters {
  month: string;
  user_id?: string;
  department?: string;
  format?: 'json' | 'csv' | 'pdf';
}

interface TeacherSummaryFilters {
  user_id: string;
  start_date: string;
  end_date: string;
  format?: 'json' | 'csv' | 'pdf';
}

interface LateArrivalsFilters {
  start_date: string;
  end_date: string;
  department?: string;
  min_late_minutes?: number;
  format?: 'json' | 'csv';
}

interface UndertimeFilters {
  start_date: string;
  end_date: string;
  department?: string;
  min_undertime_minutes?: number;
  format?: 'json' | 'csv';
}

interface StatisticsFilters {
  start_date: string;
  end_date: string;
  department?: string;
}

class ReportsService {
  private baseURL = '/api/reports';

  async generateMonthlyAttendanceReport(filters: MonthlyAttendanceFilters) {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await fetch(`${this.baseURL}/monthly-attendance?${params}`);
    
    if (!response.ok) {
      throw new Error(`Failed to generate monthly attendance report: ${response.statusText}`);
    }

    // Handle CSV download
    if (filters.format === 'csv') {
      const blob = await response.blob();
      this.downloadFile(blob, 'monthly_attendance_report.csv', 'text/csv');
      return;
    }

    return response.json();
  }

  async generateTeacherAttendanceSummary(filters: TeacherSummaryFilters) {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await fetch(`${this.baseURL}/teacher-summary?${params}`);
    
    if (!response.ok) {
      throw new Error(`Failed to generate teacher summary report: ${response.statusText}`);
    }

    // Handle CSV download
    if (filters.format === 'csv') {
      const blob = await response.blob();
      this.downloadFile(blob, 'teacher_attendance_summary.csv', 'text/csv');
      return;
    }

    return response.json();
  }

  async generateLateArrivalsReport(filters: LateArrivalsFilters) {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await fetch(`${this.baseURL}/late-arrivals?${params}`);
    
    if (!response.ok) {
      throw new Error(`Failed to generate late arrivals report: ${response.statusText}`);
    }

    // Handle CSV download
    if (filters.format === 'csv') {
      const blob = await response.blob();
      this.downloadFile(blob, 'late_arrivals_report.csv', 'text/csv');
      return;
    }

    return response.json();
  }

  async generateUndertimeReport(filters: UndertimeFilters) {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await fetch(`${this.baseURL}/undertime?${params}`);
    
    if (!response.ok) {
      throw new Error(`Failed to generate undertime report: ${response.statusText}`);
    }

    // Handle CSV download
    if (filters.format === 'csv') {
      const blob = await response.blob();
      this.downloadFile(blob, 'undertime_report.csv', 'text/csv');
      return;
    }

    return response.json();
  }

  async generateAttendanceStatistics(filters: StatisticsFilters) {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await fetch(`${this.baseURL}/attendance-statistics?${params}`);
    
    if (!response.ok) {
      throw new Error(`Failed to generate attendance statistics: ${response.statusText}`);
    }

    return response.json();
  }

  // PDF Generation using existing pdfService
  async generatePDFReport(reportType: string, data: any, title: string) {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF('l', 'mm', 'a4'); // Landscape orientation
    
    // Add title
    pdf.setFontSize(20);
    pdf.text(title, 20, 20);
    
    // Add generation date
    pdf.setFontSize(10);
    pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);
    
    let yPosition = 50;
    
    switch (reportType) {
      case 'monthly':
        yPosition = this.addMonthlyReportToPDF(pdf, data, yPosition);
        break;
      case 'teacher':
        yPosition = this.addTeacherReportToPDF(pdf, data, yPosition);
        break;
      case 'late':
        yPosition = this.addLateReportToPDF(pdf, data, yPosition);
        break;
      case 'undertime':
        yPosition = this.addUndertimeReportToPDF(pdf, data, yPosition);
        break;
      case 'statistics':
        yPosition = this.addStatisticsReportToPDF(pdf, data, yPosition);
        break;
    }
    
    // Save the PDF
    pdf.save(`${title.replace(/\s+/g, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`);
  }

  private addMonthlyReportToPDF(pdf: any, data: any, yPos: number): number {
    let y = yPos;
    
    // Summary
    pdf.setFontSize(14);
    pdf.text('Summary', 20, y);
    y += 10;
    
    pdf.setFontSize(10);
    pdf.text(`Month: ${data.summary?.month}`, 20, y);
    pdf.text(`Total Employees: ${data.summary?.total_employees}`, 120, y);
    y += 7;
    pdf.text(`Total Records: ${data.summary?.total_records}`, 20, y);
    y += 15;
    
    // Table headers
    pdf.setFontSize(12);
    pdf.text('Employee Details', 20, y);
    y += 10;
    
    pdf.setFontSize(8);
    const headers = ['Name', 'Emp ID', 'Department', 'Present', 'Late', 'Absent', 'Total Hours', 'Rate %'];
    const columnWidths = [40, 20, 30, 15, 15, 15, 20, 15];
    let x = 20;
    
    headers.forEach((header, index) => {
      pdf.text(header, x, y);
      x += columnWidths[index];
    });
    y += 7;
    
    // Table data
    data.data?.slice(0, 15).forEach((employee: any) => {
      x = 20;
      const rowData = [
        employee.user?.name?.substring(0, 18) || '',
        employee.user?.employee_id || '',
        employee.user?.department?.substring(0, 12) || '',
        employee.statistics?.present_days?.toString() || '0',
        employee.statistics?.late_days?.toString() || '0',
        employee.statistics?.absent_days?.toString() || '0',
        employee.statistics?.total_hours_worked?.toString() || '0',
        employee.statistics?.attendance_rate?.toString() + '%' || '0%'
      ];
      
      rowData.forEach((cell, index) => {
        pdf.text(cell, x, y);
        x += columnWidths[index];
      });
      y += 5;
      
      if (y > 180) { // Check if near bottom of page
        pdf.addPage();
        y = 20;
      }
    });
    
    return y;
  }

  private addTeacherReportToPDF(pdf: any, data: any, yPos: number): number {
    let y = yPos;
    
    // Employee info
    pdf.setFontSize(14);
    pdf.text('Employee Information', 20, y);
    y += 10;
    
    pdf.setFontSize(10);
    pdf.text(`Name: ${data.employee?.name}`, 20, y);
    pdf.text(`Employee ID: ${data.employee?.employee_id}`, 120, y);
    y += 7;
    pdf.text(`Department: ${data.employee?.department}`, 20, y);
    pdf.text(`Position: ${data.employee?.position}`, 120, y);
    y += 15;
    
    // Statistics
    pdf.setFontSize(14);
    pdf.text('Statistics Summary', 20, y);
    y += 10;
    
    pdf.setFontSize(10);
    pdf.text(`Attendance Rate: ${data.statistics?.rates?.attendance_rate}%`, 20, y);
    pdf.text(`Total Hours: ${data.statistics?.time_analysis?.total_hours_worked}h`, 120, y);
    y += 7;
    pdf.text(`Late Days: ${data.statistics?.attendance?.late_days}`, 20, y);
    pdf.text(`Absent Days: ${data.statistics?.attendance?.absent_days}`, 120, y);
    y += 15;
    
    // Monthly breakdown if available
    if (data.monthly_breakdown && data.monthly_breakdown.length > 0) {
      pdf.setFontSize(12);
      pdf.text('Monthly Breakdown', 20, y);
      y += 10;
      
      pdf.setFontSize(8);
      const headers = ['Month', 'Present', 'Late', 'Absent', 'Hours', 'Rate %'];
      const columnWidths = [40, 20, 20, 20, 20, 20];
      let x = 20;
      
      headers.forEach((header, index) => {
        pdf.text(header, x, y);
        x += columnWidths[index];
      });
      y += 7;
      
      data.monthly_breakdown.forEach((month: any) => {
        x = 20;
        const rowData = [
          month.month,
          month.present_days?.toString() || '0',
          month.late_days?.toString() || '0',
          month.absent_days?.toString() || '0',
          month.total_hours?.toString() || '0',
          month.attendance_rate?.toString() + '%' || '0%'
        ];
        
        rowData.forEach((cell, index) => {
          pdf.text(cell, x, y);
          x += columnWidths[index];
        });
        y += 5;
        
        if (y > 180) {
          pdf.addPage();
          y = 20;
        }
      });
    }
    
    return y;
  }

  private addLateReportToPDF(pdf: any, data: any, yPos: number): number {
    let y = yPos;
    
    // Summary
    pdf.setFontSize(14);
    pdf.text('Late Arrivals Summary', 20, y);
    y += 10;
    
    pdf.setFontSize(10);
    pdf.text(`Total Late Instances: ${data.summary?.total_late_instances}`, 20, y);
    pdf.text(`Unique Employees: ${data.summary?.unique_employees}`, 120, y);
    y += 7;
    pdf.text(`Average Late Minutes: ${data.summary?.average_late_minutes}`, 20, y);
    pdf.text(`Total Late Minutes: ${data.summary?.total_late_minutes}`, 120, y);
    y += 15;
    
    // Records table
    pdf.setFontSize(12);
    pdf.text('Late Arrival Records', 20, y);
    y += 10;
    
    pdf.setFontSize(8);
    const headers = ['Date', 'Employee', 'Emp ID', 'Department', 'AM In', 'Late Min'];
    const columnWidths = [25, 35, 20, 25, 20, 15];
    let x = 20;
    
    headers.forEach((header, index) => {
      pdf.text(header, x, y);
      x += columnWidths[index];
    });
    y += 7;
    
    data.records?.slice(0, 20).forEach((record: any) => {
      x = 20;
      const rowData = [
        new Date(record.date).toLocaleDateString(),
        record.employee_name?.substring(0, 15) || '',
        record.employee_id || '',
        record.department?.substring(0, 10) || '',
        record.am_in || '',
        record.late_minutes?.toString() || '0'
      ];
      
      rowData.forEach((cell, index) => {
        pdf.text(cell, x, y);
        x += columnWidths[index];
      });
      y += 5;
      
      if (y > 180) {
        pdf.addPage();
        y = 20;
      }
    });
    
    return y;
  }

  private addUndertimeReportToPDF(pdf: any, data: any, yPos: number): number {
    let y = yPos;
    
    // Summary
    pdf.setFontSize(14);
    pdf.text('Undertime Summary', 20, y);
    y += 10;
    
    pdf.setFontSize(10);
    pdf.text(`Total Undertime Instances: ${data.summary?.total_undertime_instances}`, 20, y);
    pdf.text(`Unique Employees: ${data.summary?.unique_employees}`, 120, y);
    y += 7;
    pdf.text(`Total Hours Lost: ${data.summary?.total_undertime_hours}h`, 20, y);
    pdf.text(`Average Undertime: ${data.summary?.average_undertime_minutes} min`, 120, y);
    y += 15;
    
    // Records table
    pdf.setFontSize(12);
    pdf.text('Undertime Records', 20, y);
    y += 10;
    
    pdf.setFontSize(8);
    const headers = ['Date', 'Employee', 'Emp ID', 'Department', 'PM Out', 'Undertime'];
    const columnWidths = [25, 35, 20, 25, 20, 20];
    let x = 20;
    
    headers.forEach((header, index) => {
      pdf.text(header, x, y);
      x += columnWidths[index];
    });
    y += 7;
    
    data.records?.slice(0, 20).forEach((record: any) => {
      x = 20;
      const rowData = [
        new Date(record.date).toLocaleDateString(),
        record.employee_name?.substring(0, 15) || '',
        record.employee_id || '',
        record.department?.substring(0, 10) || '',
        record.pm_out || '',
        `${record.undertime_hours}h`
      ];
      
      rowData.forEach((cell, index) => {
        pdf.text(cell, x, y);
        x += columnWidths[index];
      });
      y += 5;
      
      if (y > 180) {
        pdf.addPage();
        y = 20;
      }
    });
    
    return y;
  }

  private addStatisticsReportToPDF(pdf: any, data: any, yPos: number): number {
    let y = yPos;
    
    // Overall Statistics
    pdf.setFontSize(14);
    pdf.text('Overall Statistics', 20, y);
    y += 10;
    
    pdf.setFontSize(10);
    pdf.text(`Total Records: ${data.overall_statistics?.total_records}`, 20, y);
    pdf.text(`Unique Employees: ${data.overall_statistics?.unique_employees}`, 120, y);
    y += 7;
    pdf.text(`Attendance Rate: ${data.overall_statistics?.rates?.overall_attendance_rate}%`, 20, y);
    pdf.text(`Punctuality Rate: ${data.overall_statistics?.rates?.punctuality_rate}%`, 120, y);
    y += 7;
    pdf.text(`Absenteeism Rate: ${data.overall_statistics?.rates?.absenteeism_rate}%`, 20, y);
    y += 15;
    
    // Status Breakdown
    pdf.setFontSize(12);
    pdf.text('Status Breakdown', 20, y);
    y += 10;
    
    pdf.setFontSize(10);
    const statusData = data.overall_statistics?.status_breakdown;
    if (statusData) {
      pdf.text(`Present: ${statusData.present}`, 20, y);
      pdf.text(`Late: ${statusData.late}`, 70, y);
      pdf.text(`Absent: ${statusData.absent}`, 120, y);
      y += 7;
      pdf.text(`Half Day: ${statusData.half_day}`, 20, y);
      pdf.text(`On Leave: ${statusData.on_leave}`, 70, y);
      pdf.text(`Holiday: ${statusData.holiday}`, 120, y);
      y += 15;
    }
    
    // Department Breakdown
    if (data.department_breakdown && data.department_breakdown.length > 0) {
      pdf.setFontSize(12);
      pdf.text('Department Breakdown', 20, y);
      y += 10;
      
      pdf.setFontSize(8);
      const headers = ['Department', 'Employees', 'Records', 'Present', 'Late', 'Absent', 'Rate %'];
      const columnWidths = [35, 20, 20, 15, 15, 15, 20];
      let x = 20;
      
      headers.forEach((header, index) => {
        pdf.text(header, x, y);
        x += columnWidths[index];
      });
      y += 7;
      
      data.department_breakdown.forEach((dept: any) => {
        x = 20;
        const rowData = [
          dept.department?.substring(0, 15) || '',
          dept.unique_employees?.toString() || '0',
          dept.total_records?.toString() || '0',
          dept.present_count?.toString() || '0',
          dept.late_count?.toString() || '0',
          dept.absent_count?.toString() || '0',
          dept.attendance_rate?.toString() + '%' || '0%'
        ];
        
        rowData.forEach((cell, index) => {
          pdf.text(cell, x, y);
          x += columnWidths[index];
        });
        y += 5;
        
        if (y > 180) {
          pdf.addPage();
          y = 20;
        }
      });
    }
    
    return y;
  }

  private downloadFile(blob: Blob, filename: string, type: string) {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.type = type;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
}

export const reportsService = new ReportsService();