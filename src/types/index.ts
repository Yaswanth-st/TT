export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'faculty' | 'student';
  department_id?: string;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  head_of_department?: string;
  total_classes: number;
  created_at: string;
}

export interface Class {
  id: string;
  name: string;
  department_id: string;
  semester: number;
  section: string;
  student_count: number;
  created_at: string;
  department?: Department;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  department_id: string;
  type: 'theory' | 'lab' | 'practical';
  hours_per_week: number;
  credits: number;
  is_elective: boolean;
  is_cross_departmental?: boolean;
  offering_departments?: string[];
  target_departments?: string[];
  min_students?: number;
  max_students?: number;
  created_at: string;
  department?: Department;
}

export interface Faculty {
  id: string;
  name: string;
  email: string;
  employee_id: string;
  department_id: string;
  designation: 'professor' | 'associate_professor' | 'assistant_professor' | 'lecturer';
  max_hours_per_week: number;
  max_hours_per_day: number;
  preferred_subjects: string[];
  unavailable_slots: UnavailableSlot[];
  can_teach_multiple_departments: boolean;
  elective_subjects?: string[];
  cross_dept_availability?: CrossDeptAvailability[];
  created_at: string;
  department?: Department;
}

export interface UnavailableSlot {
  day: string;
  period: number;
  reason?: string;
}

export interface CrossDeptAvailability {
  target_department_id: string;
  available_days: string[];
  max_hours_per_week: number;
  preferred_time_slots?: { day: string; periods: number[] }[];
}

export interface Classroom {
  id: string;
  name: string;
  building: string;
  floor: number;
  capacity: number;
  type: 'lecture_hall' | 'lab' | 'seminar_room' | 'auditorium';
  equipment: string[];
  is_available: boolean;
  created_at: string;
}

export interface TimeSlot {
  id: string;
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
  period: number;
  start_time: string;
  end_time: string;
  is_break: boolean;
  created_at: string;
}

export interface ClassSubject {
  id: string;
  class_id: string;
  subject_id: string;
  faculty_id: string;
  hours_allocated: number;
  priority: number;
  created_at: string;
  class?: Class;
  subject?: Subject;
  faculty?: Faculty;
}

export interface TimetableEntry {
  id: string;
  class_id: string;
  subject_id: string;
  faculty_id: string;
  classroom_id: string;
  timeslot_id: string;
  day: string;
  period: number;
  week_number?: number;
  is_lab_continuation?: boolean;
  created_at: string;
  is_elective_session?: boolean;
  cross_dept_info?: {
    offering_dept_id: string;
    target_dept_id: string;
    enrolled_students: number;
  };
  class?: Class;
  subject?: Subject;
  faculty?: Faculty;
  classroom?: Classroom;
  timeslot?: TimeSlot;
}

export interface ScheduleGeneration {
  id: string;
  department_ids: string[];
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  total_entries: number;
  conflicts_count: number;
  generation_time: number;
  error_message?: string;
  created_at: string;
  completed_at?: string;
}

export interface Conflict {
  id: string;
  type: 'faculty_overlap' | 'classroom_overlap' | 'subject_constraint' | 'time_constraint';
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  affected_entries: string[];
  suggested_solution: string;
  is_resolved: boolean;
  created_at: string;
}

export interface SchedulingConstraint {
  id: string;
  type: 'faculty_max_daily' | 'faculty_max_weekly' | 'no_back_to_back' | 'lab_consecutive' | 'break_mandatory';
  entity_id: string;
  parameters: Record<string, any>;
  is_hard_constraint: boolean;
  weight: number;
  created_at: string;
}

export interface GenerationLog {
  id: string;
  generation_id: string;
  level: 'info' | 'warning' | 'error';
  message: string;
  details?: Record<string, any>;
  timestamp: string;
}

export interface DashboardStats {
  total_departments: number;
  total_classes: number;
  total_subjects: number;
  total_faculty: number;
  total_classrooms: number;
  active_schedules: number;
  pending_conflicts: number;
  last_generation_time?: string;
  success_rate: number;
}

export interface FacultyWorkload {
  faculty_id: string;
  faculty_name: string;
  department: string;
  total_hours: number;
  daily_distribution: Record<string, number>;
  subjects_assigned: string[];
  utilization_percentage: number;
}

export interface ClassroomUtilization {
  classroom_id: string;
  classroom_name: string;
  total_hours_used: number;
  utilization_percentage: number;
  peak_usage_day: string;
  equipment_usage: Record<string, number>;
}

export interface ElectiveAllocation {
  id: string;
  subject_id: string;
  faculty_id: string;
  offering_department_id: string;
  target_department_id: string;
  target_class_id: string;
  enrolled_students: number;
  allocated_slots: {
    day: string;
    period: number;
    classroom_id: string;
  }[];
  status: 'pending' | 'allocated' | 'conflict' | 'cancelled';
  conflicts?: string[];
  created_at: string;
}

export interface CrossDeptConflictCheck {
  faculty_id: string;
  day: string;
  period: number;
  offering_dept_schedule: TimetableEntry[];
  target_dept_schedule: TimetableEntry[];
  is_available: boolean;
  conflicts: string[];
  suggestions: string[];
}