import * as XLSX from 'xlsx';

export interface ExcelAttendanceRecord {
  person_id: string;
  name?: string;
  department?: string;
  date: string;
  time: string;
  status?: string;
  check_point?: string;
  custom_name?: string;
  data_source?: string;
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
  'person_id',
  'name', 
  'department',
  'date',
  'time',
  'status',
  'check_point', 
  'custom_name',
  'data_source'
];

// Alternative header names that map to our expected headers
const HEADER_MAPPING: { [key: string]: string } = {
  'person id': 'person_id',
  'employee id': 'person_id',
  'emp id': 'person_id',
  'id': 'person_id',
  'first name': 'name',
  'last name': 'name',
  'full name': 'name',
  'dept': 'department',
  'attendance status': 'status',
  'event': 'status',
  'check point': 'check_point',
  'custom name': 'custom_name',
  'data source': 'data_source'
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
    errors.push('No valid columns found. Please ensure your Excel file has columns like: Person ID, Date, Time');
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
    person_id: '',
    date: '',
    time: '',
  };
  
  // Extract data based on column mapping
  Object.entries(columnMapping).forEach(([field, colIndex]) => {
    const value = row[colIndex];
    if (value !== undefined && value !== null && value !== '') {
      record[field as keyof ExcelAttendanceRecord] = String(value).trim();
    }
  });
  
  // Validate required fields
  if (!record.person_id) {
    throw new Error('Person ID is required');
  }
  if (!record.date) {
    throw new Error('Date is required');
  }
  if (!record.time) {
    throw new Error('Time is required');
  }
  
  // Parse and validate date
  record.date = parseDate(record.date);
  
  // Validate and format time fields
  record.time = parseTime(record.time);
  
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
  
  // Try mapping decimal times from Excel (e.g., 0.3125 = 07:30 AM)
  const excelTime = parseFloat(timeValue);
  if (!isNaN(excelTime) && excelTime > 0 && excelTime < 1) {
    const totalSeconds = Math.round(excelTime * 86400);
    const hour = Math.floor(totalSeconds / 3600);
    const minute = Math.floor((totalSeconds % 3600) / 60);
    return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  }
  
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
    ['Person ID', 'Name', 'Department', 'Date', 'Time', 'Attendance Status', 'Attendance Check Point', 'Custom Name', 'Data Source'],
    ['1001', 'Rosa Aquino', 'Teaching', '2026-08-08', '07:30 AM', 'Check-in', 'Gate 1', 'Main Scanner', 'Biometrics'],
    ['1001', 'Rosa Aquino', 'Teaching', '2026-08-08', '12:00 PM', 'Break-out', 'Gate 1', 'Main Scanner', 'Biometrics'],
    ['1001', 'Rosa Aquino', 'Teaching', '2026-08-08', '01:00 PM', 'Break-in', 'Gate 1', 'Main Scanner', 'Biometrics'],
    ['1001', 'Rosa Aquino', 'Teaching', '2026-08-08', '05:00 PM', 'Check-out', 'Gate 1', 'Main Scanner', 'Biometrics'],
    ['1002', 'Maria Santos', 'Admin', '2026-08-08', '08:15 AM', 'Check-in', 'Gate 2', 'Office Scanner', 'Biometrics'],
  ];
  
  const ws = XLSX.utils.aoa_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance Raw Logs Template');
  
  // Auto-size columns
  const colWidths = sampleData[0].map((_, i) => ({
    wch: Math.max(...sampleData.map(row => String(row[i] || '').length)) + 2
  }));
  ws['!cols'] = colWidths;
  
  XLSX.writeFile(wb, 'attendance_raw_logs_template.xlsx');
};