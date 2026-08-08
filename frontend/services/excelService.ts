import * as XLSX from 'xlsx';

export interface ExcelAttendanceRecord {
  employee_id?: string;
  first_name?: string;
  last_name?: string;
  date: string;
  am_in?: string;
  am_out?: string;
  pm_in?: string;
  pm_out?: string;
  status?: string;
  remarks?: string;
}

export interface ParsedAttendanceData {
  records: ExcelAttendanceRecord[];
  errors: string[];
  totalRows: number;
  validRows: number;
}

export interface ValidationError {
  row: number;
  field: string;
  message: string;
}

// Expected Excel column headers (case insensitive)
const EXPECTED_HEADERS = [
  'employee_id',
  'first_name', 
  'last_name',
  'date',
  'am_in',
  'am_out',
  'pm_in', 
  'pm_out',
  'status',
  'remarks'
];

// Alternative header names that map to our expected headers
const HEADER_MAPPING: { [key: string]: string } = {
  'employee id': 'employee_id',
  'emp id': 'employee_id',
  'id': 'employee_id',
  'first name': 'first_name',
  'fname': 'first_name',
  'firstname': 'first_name',
  'last name': 'last_name',
  'lname': 'last_name',
  'lastname': 'last_name',
  'surname': 'last_name',
  'name': 'last_name',
  'morning in': 'am_in',
  'am arrival': 'am_in',
  'time in am': 'am_in',
  'morning out': 'am_out',
  'am departure': 'am_out',
  'time out am': 'am_out',
  'afternoon in': 'pm_in',
  'pm arrival': 'pm_in',
  'time in pm': 'pm_in',
  'afternoon out': 'pm_out',
  'pm departure': 'pm_out',
  'time out pm': 'pm_out',
  'attendance status': 'status',
  'present': 'status',
  'note': 'remarks',
  'comment': 'remarks',
  'notes': 'remarks'
};

export const parseExcelFile = async (file: File): Promise<ParsedAttendanceData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Get the first worksheet
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          reject(new Error('No worksheets found in the Excel file'));
          return;
        }
        
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        
        if (jsonData.length === 0) {
          reject(new Error('The Excel file is empty'));
          return;
        }
        
        const result = parseAttendanceData(jsonData);
        resolve(result);
        
      } catch (error) {
        reject(new Error(`Failed to parse Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read the Excel file'));
    };
    
    reader.readAsArrayBuffer(file);
  });
};

const parseAttendanceData = (jsonData: any[][]): ParsedAttendanceData => {
  const errors: string[] = [];
  const records: ExcelAttendanceRecord[] = [];
  
  if (jsonData.length < 2) {
    errors.push('Excel file must have at least a header row and one data row');
    return { records, errors, totalRows: jsonData.length, validRows: 0 };
  }
  
  // Parse headers
  const headerRow = jsonData[0].map(h => String(h || '').toLowerCase().trim());
  const columnMapping = createColumnMapping(headerRow);
  
  if (Object.keys(columnMapping).length === 0) {
    errors.push('No valid columns found. Please ensure your Excel file has columns like: Employee ID, Name, Date, AM In, AM Out, PM In, PM Out');
    return { records, errors, totalRows: jsonData.length, validRows: 0 };
  }
  
  // Parse data rows
  for (let i = 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.every(cell => !cell)) continue; // Skip empty rows
    
    try {
      const record = parseRow(row, columnMapping, i + 1);
      if (record) {
        records.push(record);
      }
    } catch (error) {
      errors.push(`Row ${i + 1}: ${error instanceof Error ? error.message : 'Invalid data'}`);
    }
  }
  
  return {
    records,
    errors,
    totalRows: jsonData.length - 1, // Excluding header
    validRows: records.length
  };
};

const createColumnMapping = (headerRow: string[]): { [key: string]: number } => {
  const mapping: { [key: string]: number } = {};
  
  headerRow.forEach((header, index) => {
    const normalizedHeader = header.toLowerCase().trim();
    
    // Direct match
    if (EXPECTED_HEADERS.includes(normalizedHeader)) {
      mapping[normalizedHeader] = index;
      return;
    }
    
    // Check alternative names
    const mappedHeader = HEADER_MAPPING[normalizedHeader];
    if (mappedHeader) {
      mapping[mappedHeader] = index;
    }
  });
  
  return mapping;
};

const parseRow = (row: any[], columnMapping: { [key: string]: number }, rowNumber: number): ExcelAttendanceRecord | null => {
  const record: ExcelAttendanceRecord = {
    date: '',
    status: 'Present'
  };
  
  // Extract data based on column mapping
  Object.entries(columnMapping).forEach(([field, colIndex]) => {
    const value = row[colIndex];
    if (value !== undefined && value !== null && value !== '') {
      record[field as keyof ExcelAttendanceRecord] = String(value).trim();
    }
  });
  
  // Validate required fields
  if (!record.date) {
    throw new Error('Date is required');
  }
  
  // Parse and validate date
  record.date = parseDate(record.date);
  
  // Validate and format time fields
  if (record.am_in) record.am_in = parseTime(record.am_in);
  if (record.am_out) record.am_out = parseTime(record.am_out);
  if (record.pm_in) record.pm_in = parseTime(record.pm_in);
  if (record.pm_out) record.pm_out = parseTime(record.pm_out);
  
  // Validate status
  if (record.status) {
    record.status = validateStatus(record.status);
  }
  
  return record;
};

const parseDate = (dateValue: string): string => {
  // Handle various date formats
  const date = new Date(dateValue);
  if (isNaN(date.getTime())) {
    // Try parsing as Excel serial date
    const excelDate = parseFloat(dateValue);
    if (!isNaN(excelDate)) {
      const jsDate = new Date((excelDate - 25569) * 86400 * 1000);
      if (!isNaN(jsDate.getTime())) {
        return jsDate.toISOString().split('T')[0];
      }
    }
    throw new Error(`Invalid date format: ${dateValue}`);
  }
  return date.toISOString().split('T')[0];
};

const parseTime = (timeValue: string): string => {
  if (!timeValue) return '';
  
  // Remove any extra spaces
  timeValue = timeValue.trim();
  
  // Handle time formats like "8:00 AM", "08:00", "8:00", "800", etc.
  let normalizedTime = timeValue.toLowerCase();
  
  // Convert 12-hour to 24-hour format
  const isPM = normalizedTime.includes('pm');
  const isAM = normalizedTime.includes('am');
  
  // Remove AM/PM indicators
  normalizedTime = normalizedTime.replace(/(am|pm)/g, '').trim();
  
  // Handle formats like "800" -> "8:00"
  if (/^\d{3,4}$/.test(normalizedTime)) {
    if (normalizedTime.length === 3) {
      normalizedTime = normalizedTime[0] + ':' + normalizedTime.slice(1);
    } else {
      normalizedTime = normalizedTime.slice(0, 2) + ':' + normalizedTime.slice(2);
    }
  }
  
  // Ensure we have a colon
  if (!normalizedTime.includes(':')) {
    throw new Error(`Invalid time format: ${timeValue}`);
  }
  
  const [hourStr, minuteStr] = normalizedTime.split(':');
  let hour = parseInt(hourStr);
  const minute = parseInt(minuteStr || '0');
  
  if (isNaN(hour) || isNaN(minute) || minute >= 60) {
    throw new Error(`Invalid time format: ${timeValue}`);
  }
  
  // Convert to 24-hour format
  if (isPM && hour !== 12) {
    hour += 12;
  } else if (isAM && hour === 12) {
    hour = 0;
  }
  
  if (hour >= 24) {
    throw new Error(`Invalid hour: ${hour}`);
  }
  
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
};

const validateStatus = (status: string): string => {
  const validStatuses = ['Present', 'Absent', 'Late', 'Half-day', 'On Leave', 'Holiday'];
  const normalizedStatus = status.trim();
  
  // Check direct match
  const match = validStatuses.find(s => s.toLowerCase() === normalizedStatus.toLowerCase());
  if (match) return match;
  
  // Check partial matches
  if (normalizedStatus.toLowerCase().includes('present')) return 'Present';
  if (normalizedStatus.toLowerCase().includes('absent')) return 'Absent';
  if (normalizedStatus.toLowerCase().includes('late')) return 'Late';
  if (normalizedStatus.toLowerCase().includes('half')) return 'Half-day';
  if (normalizedStatus.toLowerCase().includes('leave')) return 'On Leave';
  if (normalizedStatus.toLowerCase().includes('holiday')) return 'Holiday';
  
  // Default to Present if unclear
  return 'Present';
};

export const validateFileType = (file: File): boolean => {
  const allowedTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.ms-excel', // .xls
    'text/csv' // .csv
  ];
  
  const allowedExtensions = ['.xlsx', '.xls', '.csv'];
  
  return allowedTypes.includes(file.type) || 
         allowedExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
};

export const validateFileSize = (file: File, maxSizeMB: number = 10): boolean => {
  return file.size <= maxSizeMB * 1024 * 1024;
};

// Generate a sample Excel template for download
export const generateSampleTemplate = (): void => {
  const sampleData = [
    ['Employee ID', 'First Name', 'Last Name', 'Date', 'AM In', 'AM Out', 'PM In', 'PM Out', 'Status', 'Remarks'],
    ['EMP001', 'Juan', 'Dela Cruz', '2026-08-01', '8:00 AM', '12:00 PM', '1:00 PM', '5:00 PM', 'Present', ''],
    ['EMP002', 'Maria', 'Santos', '2026-08-01', '8:15 AM', '12:00 PM', '1:00 PM', '5:00 PM', 'Late', 'Late arrival'],
    ['EMP003', 'Jose', 'Garcia', '2026-08-01', '', '', '', '', 'Absent', 'Sick leave'],
    ['EMP001', 'Juan', 'Dela Cruz', '2026-08-02', '8:00 AM', '12:00 PM', '1:00 PM', '4:30 PM', 'Present', 'Left early']
  ];
  
  const ws = XLSX.utils.aoa_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance Template');
  
  // Auto-size columns
  const colWidths = sampleData[0].map((_, i) => ({
    wch: Math.max(...sampleData.map(row => String(row[i] || '').length)) + 2
  }));
  ws['!cols'] = colWidths;
  
  XLSX.writeFile(wb, 'attendance_template.xlsx');
};