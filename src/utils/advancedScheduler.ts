import { 
  Department, 
  Class, 
  Subject, 
  Faculty, 
  Classroom, 
  TimeSlot, 
  ClassSubject, 
  TimetableEntry, 
  Conflict,
  SchedulingConstraint,
  FacultyWorkload
} from '../types';

interface SchedulingContext {
  departments: Department[];
  classes: Class[];
  subjects: Subject[];
  faculty: Faculty[];
  classrooms: Classroom[];
  timeSlots: TimeSlot[];
  classSubjects: ClassSubject[];
  constraints: SchedulingConstraint[];
}

interface ScheduleSlot {
  day: string;
  period: number;
  isOccupied: boolean;
  occupiedBy?: {
    classId: string;
    facultyId: string;
    classroomId: string;
  };
}

export class AdvancedScheduler {
  private context: SchedulingContext;
  private schedule: Map<string, ScheduleSlot[][]> = new Map(); // departmentId -> day -> period -> slot
  private facultySchedule: Map<string, ScheduleSlot[][]> = new Map(); // facultyId -> day -> period -> slot
  private classroomSchedule: Map<string, ScheduleSlot[][]> = new Map(); // classroomId -> day -> period -> slot
  private conflicts: Conflict[] = [];
  private generatedEntries: TimetableEntry[] = [];

  private readonly DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  private readonly MAX_PERIODS = 8;
  private readonly BREAK_PERIODS = [4]; // Period 4 is lunch break

  constructor(context: SchedulingContext) {
    this.context = context;
    this.initializeSchedules();
  }

  private initializeSchedules() {
    // Initialize department schedules
    this.context.departments.forEach(dept => {
      this.schedule.set(dept.id, this.createEmptySchedule());
    });

    // Initialize faculty schedules
    this.context.faculty.forEach(faculty => {
      this.facultySchedule.set(faculty.id, this.createEmptySchedule());
    });

    // Initialize classroom schedules
    this.context.classrooms.forEach(classroom => {
      this.classroomSchedule.set(classroom.id, this.createEmptySchedule());
    });
  }

  private createEmptySchedule(): ScheduleSlot[][] {
    return this.DAYS.map(() => 
      Array.from({ length: this.MAX_PERIODS }, (_, period) => ({
        day: '',
        period: period + 1,
        isOccupied: this.BREAK_PERIODS.includes(period + 1),
        occupiedBy: undefined
      }))
    );
  }

  public async generateSchedule(departmentIds: string[]): Promise<{
    entries: TimetableEntry[];
    conflicts: Conflict[];
    facultyWorkload: FacultyWorkload[];
  }> {
    this.conflicts = [];
    this.generatedEntries = [];
    
    // Reset schedules
    this.initializeSchedules();

    // Phase 1: Generate base schedule using constraint satisfaction
    await this.generateBaseSchedule(departmentIds);

    // Phase 2: Optimize schedule using genetic algorithm principles
    await this.optimizeSchedule();

    // Phase 3: Detect and resolve conflicts
    await this.detectConflicts();

    // Phase 4: Calculate faculty workload
    const facultyWorkload = this.calculateFacultyWorkload();

    return {
      entries: this.generatedEntries,
      conflicts: this.conflicts,
      facultyWorkload
    };
  }

  private async generateBaseSchedule(departmentIds: string[]) {
    for (const deptId of departmentIds) {
      const departmentClasses = this.context.classes.filter(c => c.department_id === deptId);
      
      for (const classEntity of departmentClasses) {
        await this.scheduleClassSubjects(classEntity);
      }
    }
  }

  private async scheduleClassSubjects(classEntity: Class) {
    const classSubjects = this.context.classSubjects.filter(cs => cs.class_id === classEntity.id);
    
    // Sort subjects by priority and constraints
    const sortedSubjects = this.prioritizeSubjects(classSubjects);

    for (const classSubject of sortedSubjects) {
      const subject = this.context.subjects.find(s => s.id === classSubject.subject_id);
      if (!subject) continue;

      const hoursToSchedule = classSubject.hours_allocated;
      let scheduledHours = 0;

      // Try to schedule all required hours for this subject
      while (scheduledHours < hoursToSchedule) {
        const assignment = await this.findOptimalAssignment(classEntity, subject, classSubject);
        
        if (assignment) {
          await this.createTimetableEntry(assignment);
          scheduledHours++;
        } else {
          // Cannot schedule more hours - log conflict
          this.addConflict({
            type: 'subject_constraint',
            description: `Cannot schedule ${hoursToSchedule - scheduledHours} remaining hours for ${subject.name} in ${classEntity.name}`,
            severity: 'high',
            affected_entries: [],
            suggested_solution: 'Consider adjusting faculty availability or classroom allocation'
          });
          break;
        }
      }
    }
  }

  private prioritizeSubjects(classSubjects: ClassSubject[]): ClassSubject[] {
    return classSubjects.sort((a, b) => {
      const subjectA = this.context.subjects.find(s => s.id === a.subject_id);
      const subjectB = this.context.subjects.find(s => s.id === b.subject_id);
      
      // Priority order: Labs first (need consecutive slots), then theory, then electives
      const priorityA = subjectA?.type === 'lab' ? 3 : subjectA?.type === 'theory' ? 2 : 1;
      const priorityB = subjectB?.type === 'lab' ? 3 : subjectB?.type === 'theory' ? 2 : 1;
      
      if (priorityA !== priorityB) return priorityB - priorityA;
      
      // Then by explicit priority
      return (b.priority || 0) - (a.priority || 0);
    });
  }

  private async findOptimalAssignment(
    classEntity: Class, 
    subject: Subject, 
    classSubject: ClassSubject
  ): Promise<{
    day: string;
    period: number;
    faculty: Faculty;
    classroom: Classroom;
  } | null> {
    
    // Get available faculty for this subject
    const availableFaculty = this.getAvailableFaculty(subject, classSubject);
    
    // Try each day and period combination
    for (let dayIndex = 0; dayIndex < this.DAYS.length; dayIndex++) {
      const day = this.DAYS[dayIndex];
      
      for (let period = 1; period <= this.MAX_PERIODS; period++) {
        if (this.BREAK_PERIODS.includes(period)) continue;
        
        // Check if class is free
        if (this.isClassBusy(classEntity.id, dayIndex, period - 1)) continue;
        
        // Find available faculty and classroom
        for (const faculty of availableFaculty) {
          if (!this.isFacultyAvailable(faculty, day, period)) continue;
          if (this.violatesFacultyConstraints(faculty, day, period)) continue;
          
          const classroom = this.findAvailableClassroom(subject, day, period);
          if (!classroom) continue;
          
          // Check for back-to-back constraint
          if (subject.type !== 'lab' && this.wouldCreateBackToBack(classEntity.id, subject.id, dayIndex, period - 1)) {
            continue;
          }
          
          return { day, period, faculty, classroom };
        }
      }
    }
    
    return null;
  }

  private getAvailableFaculty(subject: Subject, classSubject: ClassSubject): Faculty[] {
    // First try assigned faculty
    if (classSubject.faculty_id) {
      const assignedFaculty = this.context.faculty.find(f => f.id === classSubject.faculty_id);
      if (assignedFaculty) return [assignedFaculty];
    }
    
    // Then find faculty who can teach this subject
    return this.context.faculty.filter(faculty => {
      // Check if faculty can teach this subject (by department or preferences)
      if (faculty.department_id === subject.department_id) return true;
      if (faculty.can_teach_multiple_departments && faculty.preferred_subjects.includes(subject.id)) return true;
      return false;
    });
  }

  private isFacultyAvailable(faculty: Faculty, day: string, period: number): boolean {
    // Check unavailable slots
    const isUnavailable = faculty.unavailable_slots.some(slot => 
      slot.day === day && slot.period === period
    );
    if (isUnavailable) return false;
    
    // Check if faculty is already scheduled
    const dayIndex = this.DAYS.indexOf(day);
    const facultySchedule = this.facultySchedule.get(faculty.id);
    if (!facultySchedule) return false;
    
    return !facultySchedule[dayIndex][period - 1].isOccupied;
  }

  private violatesFacultyConstraints(faculty: Faculty, day: string, period: number): boolean {
    const dayIndex = this.DAYS.indexOf(day);
    const facultySchedule = this.facultySchedule.get(faculty.id);
    if (!facultySchedule) return true;
    
    // Check daily hour limit
    const dailyHours = facultySchedule[dayIndex].filter(slot => slot.isOccupied).length;
    if (dailyHours >= faculty.max_hours_per_day) return true;
    
    // Check weekly hour limit
    const weeklyHours = facultySchedule.flat().filter(slot => slot.isOccupied).length;
    if (weeklyHours >= faculty.max_hours_per_week) return true;
    
    return false;
  }

  private findAvailableClassroom(subject: Subject, day: string, period: number): Classroom | null {
    const dayIndex = this.DAYS.indexOf(day);
    
    // Filter classrooms by type suitability
    const suitableClassrooms = this.context.classrooms.filter(classroom => {
      if (!classroom.is_available) return false;
      
      // Lab subjects need lab classrooms
      if (subject.type === 'lab' && classroom.type !== 'lab') return false;
      
      // Theory subjects can use lecture halls or seminar rooms
      if (subject.type === 'theory' && !['lecture_hall', 'seminar_room'].includes(classroom.type)) return false;
      
      return true;
    });
    
    // Find first available classroom
    for (const classroom of suitableClassrooms) {
      const classroomSchedule = this.classroomSchedule.get(classroom.id);
      if (!classroomSchedule) continue;
      
      if (!classroomSchedule[dayIndex][period - 1].isOccupied) {
        return classroom;
      }
    }
    
    return null;
  }

  private isClassBusy(classId: string, dayIndex: number, periodIndex: number): boolean {
    // Check if any department schedule shows this class as busy
    for (const [deptId, schedule] of this.schedule.entries()) {
      const slot = schedule[dayIndex][periodIndex];
      if (slot.isOccupied && slot.occupiedBy?.classId === classId) {
        return true;
      }
    }
    return false;
  }

  private wouldCreateBackToBack(classId: string, subjectId: string, dayIndex: number, periodIndex: number): boolean {
    // Check previous period
    if (periodIndex > 0) {
      const prevEntry = this.generatedEntries.find(entry => 
        entry.class_id === classId && 
        entry.day === this.DAYS[dayIndex] && 
        entry.period === periodIndex &&
        entry.subject_id === subjectId
      );
      if (prevEntry) return true;
    }
    
    // Check next period
    if (periodIndex < this.MAX_PERIODS - 1) {
      const nextEntry = this.generatedEntries.find(entry => 
        entry.class_id === classId && 
        entry.day === this.DAYS[dayIndex] && 
        entry.period === periodIndex + 2 &&
        entry.subject_id === subjectId
      );
      if (nextEntry) return true;
    }
    
    return false;
  }

  private async createTimetableEntry(assignment: {
    day: string;
    period: number;
    faculty: Faculty;
    classroom: Classroom;
  }) {
    const entry: TimetableEntry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      class_id: '', // Will be set by caller
      subject_id: '', // Will be set by caller
      faculty_id: assignment.faculty.id,
      classroom_id: assignment.classroom.id,
      timeslot_id: `${assignment.day}-${assignment.period}`,
      day: assignment.day,
      period: assignment.period,
      created_at: new Date().toISOString()
    };
    
    this.generatedEntries.push(entry);
    
    // Update schedules
    const dayIndex = this.DAYS.indexOf(assignment.day);
    const periodIndex = assignment.period - 1;
    
    // Update faculty schedule
    const facultySchedule = this.facultySchedule.get(assignment.faculty.id);
    if (facultySchedule) {
      facultySchedule[dayIndex][periodIndex] = {
        day: assignment.day,
        period: assignment.period,
        isOccupied: true,
        occupiedBy: {
          classId: entry.class_id,
          facultyId: assignment.faculty.id,
          classroomId: assignment.classroom.id
        }
      };
    }
    
    // Update classroom schedule
    const classroomSchedule = this.classroomSchedule.get(assignment.classroom.id);
    if (classroomSchedule) {
      classroomSchedule[dayIndex][periodIndex] = {
        day: assignment.day,
        period: assignment.period,
        isOccupied: true,
        occupiedBy: {
          classId: entry.class_id,
          facultyId: assignment.faculty.id,
          classroomId: assignment.classroom.id
        }
      };
    }
  }

  private async optimizeSchedule() {
    // Implement genetic algorithm-like optimization
    // This is a simplified version - in production, you'd implement full GA
    
    let improved = true;
    let iterations = 0;
    const maxIterations = 100;
    
    while (improved && iterations < maxIterations) {
      improved = false;
      iterations++;
      
      // Try to improve schedule by swapping assignments
      for (let i = 0; i < this.generatedEntries.length; i++) {
        for (let j = i + 1; j < this.generatedEntries.length; j++) {
          if (this.wouldImproveSchedule(this.generatedEntries[i], this.generatedEntries[j])) {
            this.swapAssignments(this.generatedEntries[i], this.generatedEntries[j]);
            improved = true;
          }
        }
      }
    }
  }

  private wouldImproveSchedule(entry1: TimetableEntry, entry2: TimetableEntry): boolean {
    // Simple heuristic: prefer spreading subjects across days
    if (entry1.class_id === entry2.class_id && entry1.day === entry2.day) {
      return true; // Moving one to different day would be better
    }
    return false;
  }

  private swapAssignments(entry1: TimetableEntry, entry2: TimetableEntry) {
    // Swap time slots between two entries
    const tempDay = entry1.day;
    const tempPeriod = entry1.period;
    const tempTimeslotId = entry1.timeslot_id;
    
    entry1.day = entry2.day;
    entry1.period = entry2.period;
    entry1.timeslot_id = entry2.timeslot_id;
    
    entry2.day = tempDay;
    entry2.period = tempPeriod;
    entry2.timeslot_id = tempTimeslotId;
  }

  private async detectConflicts() {
    // Detect faculty conflicts
    this.detectFacultyConflicts();
    
    // Detect classroom conflicts
    this.detectClassroomConflicts();
    
    // Detect constraint violations
    this.detectConstraintViolations();
  }

  private detectFacultyConflicts() {
    const facultyTimeSlots = new Map<string, TimetableEntry[]>();
    
    this.generatedEntries.forEach(entry => {
      const key = `${entry.faculty_id}-${entry.day}-${entry.period}`;
      if (!facultyTimeSlots.has(key)) {
        facultyTimeSlots.set(key, []);
      }
      facultyTimeSlots.get(key)?.push(entry);
    });
    
    facultyTimeSlots.forEach((entries, key) => {
      if (entries.length > 1) {
        this.addConflict({
          type: 'faculty_overlap',
          description: `Faculty double-booked: ${entries.length} classes scheduled simultaneously`,
          severity: 'critical',
          affected_entries: entries.map(e => e.id),
          suggested_solution: 'Reschedule one of the conflicting classes or assign substitute faculty'
        });
      }
    });
  }

  private detectClassroomConflicts() {
    const classroomTimeSlots = new Map<string, TimetableEntry[]>();
    
    this.generatedEntries.forEach(entry => {
      const key = `${entry.classroom_id}-${entry.day}-${entry.period}`;
      if (!classroomTimeSlots.has(key)) {
        classroomTimeSlots.set(key, []);
      }
      classroomTimeSlots.get(key)?.push(entry);
    });
    
    classroomTimeSlots.forEach((entries, key) => {
      if (entries.length > 1) {
        this.addConflict({
          type: 'classroom_overlap',
          description: `Classroom double-booked: ${entries.length} classes scheduled simultaneously`,
          severity: 'critical',
          affected_entries: entries.map(e => e.id),
          suggested_solution: 'Reschedule one of the conflicting classes to a different classroom'
        });
      }
    });
  }

  private detectConstraintViolations() {
    // Check faculty daily/weekly hour limits
    this.context.faculty.forEach(faculty => {
      const facultyEntries = this.generatedEntries.filter(e => e.faculty_id === faculty.id);
      
      // Check weekly limit
      if (facultyEntries.length > faculty.max_hours_per_week) {
        this.addConflict({
          type: 'faculty_overlap',
          description: `Faculty ${faculty.name} exceeds weekly hour limit (${facultyEntries.length}/${faculty.max_hours_per_week})`,
          severity: 'high',
          affected_entries: facultyEntries.map(e => e.id),
          suggested_solution: 'Redistribute classes to other faculty or increase faculty hour limit'
        });
      }
      
      // Check daily limits
      const dailyDistribution = new Map<string, number>();
      facultyEntries.forEach(entry => {
        dailyDistribution.set(entry.day, (dailyDistribution.get(entry.day) || 0) + 1);
      });
      
      dailyDistribution.forEach((hours, day) => {
        if (hours > faculty.max_hours_per_day) {
          this.addConflict({
            type: 'faculty_overlap',
            description: `Faculty ${faculty.name} exceeds daily hour limit on ${day} (${hours}/${faculty.max_hours_per_day})`,
            severity: 'medium',
            affected_entries: facultyEntries.filter(e => e.day === day).map(e => e.id),
            suggested_solution: 'Redistribute some classes to other days'
          });
        }
      });
    });
  }

  private calculateFacultyWorkload(): FacultyWorkload[] {
    return this.context.faculty.map(faculty => {
      const facultyEntries = this.generatedEntries.filter(e => e.faculty_id === faculty.id);
      
      const dailyDistribution: Record<string, number> = {};
      this.DAYS.forEach(day => {
        dailyDistribution[day] = facultyEntries.filter(e => e.day === day).length;
      });
      
      const subjectsAssigned = [...new Set(facultyEntries.map(e => e.subject_id))];
      
      return {
        faculty_id: faculty.id,
        faculty_name: faculty.name,
        department: this.context.departments.find(d => d.id === faculty.department_id)?.name || 'Unknown',
        total_hours: facultyEntries.length,
        daily_distribution: dailyDistribution,
        subjects_assigned: subjectsAssigned,
        utilization_percentage: Math.round((facultyEntries.length / faculty.max_hours_per_week) * 100)
      };
    });
  }

  private addConflict(conflictData: Omit<Conflict, 'id' | 'is_resolved' | 'created_at'>) {
    this.conflicts.push({
      ...conflictData,
      id: `conflict-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      is_resolved: false,
      created_at: new Date().toISOString()
    });
  }
}