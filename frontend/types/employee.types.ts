export interface Employee {
  id: number;
  employee_id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  status: "Active" | "On Leave" | "Inactive";
  date_joined: string;
  salary: number;
  address: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeCreateRequest {
  name: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  salary: number;
  address: string;
}

export interface Attendance {
  id: number;
  employee_id: number;
  employee_name: string;
  date: string;
  time_in: string | null;
  time_out: string | null;
  status: "Present" | "Late" | "Absent" | "On Leave";
  hours_worked: string | null;
}

export interface LeaveRequest {
  id: number;
  employee_id: number;
  employee_name: string;
  type: string;
  start_date: string;
  end_date: string;
  days: number;
  status: "Pending" | "Approved" | "Rejected";
  reason: string;
  created_at: string;
}

export interface PayrollRecord {
  id: number;
  employee_id: number;
  employee_name: string;
  position: string;
  period: string;
  basic_pay: number;
  allowances: number;
  deductions: number;
  net_pay: number;
  created_at: string;
}

export interface Document {
  id: number;
  name: string;
  category: string;
  file_path: string;
  size: string;
  uploaded_by: string;
  created_at: string;
}

export interface Announcement {
  id: number;
  title: string;
  body: string;
  author: string;
  category: string;
  pinned: boolean;
  read_count: number;
  published_at: string;
}

export interface FinancialRecord {
  id: number;
  description: string;
  type: "Revenue" | "Expense";
  category: string;
  amount: number;
  date: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}
