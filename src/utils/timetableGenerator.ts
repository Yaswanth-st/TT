import { Class, Subject, Teacher, Room, TimeSlot, TimetableEntry, ConflictResolution, ClassSubject, TeacherSubject } from '../types';

interface GenerationConstraints {
  classes: Class[];
  subjects: Subject[];
  teachers: Teacher[];
  rooms: Room[];
  classSubjects: ClassSubject[];
  teacherSubjects: TeacherSubject[];
}

export class TimetableGenerator {
  private constraints: GenerationConstraints;
  private timetable: TimetableEntry[] = [];
  private conflicts: ConflictResolution[] = [];
  private teacherSchedule: Map<string, Map<string, number[]>> = new Map();
  private roomSchedule: Map<string, Map<string, number[]>> = new Map();

  constructor(constraints: GenerationConstraints) {
    this.constraints = constraints;
    this.initializeSchedules();
  }

  private initializeSchedules() {
    // Initialize teacher schedules
    this.constraints.teachers.forEach(teacher => {
      const schedule = new Map<string, number[]>();
      teacher.available_days.forEach(day => {
        schedule.set(day, []);
      });
      this.teacherSchedule.set(teacher.id, schedule);
    });

    // Initialize room schedules
    this.constraints.rooms.forEach(room => {
      const schedule = new Map<string, number[]>();
      ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].forEach(day => {
        schedule.set(day, []);
      });
      this.roomSchedule.set(room.id, schedule);
    });
  }

  public generateTimetable(classId: string): { timetable: TimetableEntry[], conflicts: ConflictResolution[] } {
    this.timetable = [];
    this.conflicts = [];
    this.initializeSchedules();

    const targetClass = this.constraints.classes.find(c => c.id === classId);
    if (!targetClass) {
      throw new Error('Class not found');
    }

    const classSubjects = this.constraints.classSubjects.filter(cs => cs.class_id === classId);
    
    // Create schedule requirements based on hours per subject
    const scheduleRequirements = this.createScheduleRequirements(classSubjects);
    
    // Generate timetable entries
    this.generateSchedule(targetClass, scheduleRequirements);
    
    // Detect conflicts
    this.detectConflicts();

    return {
      timetable: this.timetable,
      conflicts: this.conflicts
    };
  }

  private createScheduleRequirements(classSubjects: ClassSubject[]): Array<{subject: Subject, hoursNeeded: number}> {
    return classSubjects.map(cs => {
      const subject = this.constraints.subjects.find(s => s.id === cs.subject_id);
      if (!subject) throw new Error(`Subject not found: ${cs.subject_id}`);
      
      return {
        subject,
        hoursNeeded: cs.hours_allocated || subject.hours_per_week
      };
    });
  }

  private generateSchedule(targetClass: Class, requirements: Array<{subject: Subject, hoursNeeded: number}>) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const periods = [1, 2, 3, 4, 5, 6, 7, 8];
    
    const classSchedule = new Map<string, number[]>();
    days.forEach(day => classSchedule.set(day, []));

    for (const requirement of requirements) {
      let hoursScheduled = 0;
      const { subject, hoursNeeded } = requirement;

      // Find available teachers for this subject
      const availableTeachers = this.getAvailableTeachers(subject.id);
      
      if (availableTeachers.length === 0) {
        this.addConflict('teacher_conflict', `No available teachers for ${subject.name}`, []);
        continue;
      }

      // Schedule hours for this subject
      while (hoursScheduled < hoursNeeded) {
        let scheduled = false;

        for (const day of days) {
          if (hoursScheduled >= hoursNeeded) break;

          for (const period of periods) {
            if (hoursScheduled >= hoursNeeded) break;

            // Check if class is free
            if (classSchedule.get(day)?.includes(period)) continue;

            // Find available teacher and room
            const assignment = this.findAvailableAssignment(subject, day, period, availableTeachers);
            
            if (assignment) {
              // Create timetable entry
              const entry: TimetableEntry = {
                id: `${targetClass.id}-${subject.id}-${day}-${period}`,
                class_id: targetClass.id,
                subject_id: subject.id,
                teacher_id: assignment.teacher.id,
                room_id: assignment.room.id,
                timeslot_id: `${day}-${period}`,
                day,
                period,
                created_at: new Date().toISOString(),
                class: targetClass,
                subject,
                teacher: assignment.teacher,
                room: assignment.room
              };

              this.timetable.push(entry);
              
              // Update schedules
              classSchedule.get(day)?.push(period);
              this.teacherSchedule.get(assignment.teacher.id)?.get(day)?.push(period);
              this.roomSchedule.get(assignment.room.id)?.get(day)?.push(period);
              
              hoursScheduled++;
              scheduled = true;
            }
          }
        }

        // If we couldn't schedule any more hours, break to avoid infinite loop
        if (!scheduled) {
          this.addConflict('time_conflict', 
            `Could only schedule ${hoursScheduled}/${hoursNeeded} hours for ${subject.name}`, 
            []
          );
          break;
        }
      }
    }
  }

  private getAvailableTeachers(subjectId: string): Teacher[] {
    const teacherSubjectMappings = this.constraints.teacherSubjects.filter(ts => ts.subject_id === subjectId);
    return teacherSubjectMappings.map(ts => 
      this.constraints.teachers.find(t => t.id === ts.teacher_id)
    ).filter(Boolean) as Teacher[];
  }

  private findAvailableAssignment(
    subject: Subject, 
    day: string, 
    period: number, 
    availableTeachers: Teacher[]
  ): { teacher: Teacher, room: Room } | null {
    
    // Find available teacher
    const availableTeacher = availableTeachers.find(teacher => {
      const teacherDaySchedule = this.teacherSchedule.get(teacher.id)?.get(day);
      const teacherWeeklyHours = this.getTeacherWeeklyHours(teacher.id);
      
      return teacher.available_days.includes(day) && 
             !teacherDaySchedule?.includes(period) &&
             teacherWeeklyHours < teacher.max_hours_per_week;
    });

    if (!availableTeacher) return null;

    // Find suitable room
    const suitableRooms = this.constraints.rooms.filter(room => {
      const isLabSubject = subject.type === 'lab';
      const isLabRoom = room.type === 'lab';
      
      // Lab subjects need lab rooms, theory subjects can use any room except if it's exclusively a lab
      if (isLabSubject && !isLabRoom) return false;
      if (!isLabSubject && room.type === 'auditorium') return false; // Save auditoriums for large classes
      
      const roomDaySchedule = this.roomSchedule.get(room.id)?.get(day);
      return !roomDaySchedule?.includes(period);
    });

    const availableRoom = suitableRooms[0]; // Take first available room
    
    return availableRoom ? { teacher: availableTeacher, room: availableRoom } : null;
  }

  private getTeacherWeeklyHours(teacherId: string): number {
    return this.timetable.filter(entry => entry.teacher_id === teacherId).length;
  }

  private detectConflicts() {
    // Check for room conflicts
    this.detectRoomConflicts();
    
    // Check for teacher conflicts
    this.detectTeacherConflicts();
    
    // Check for consecutive lab sessions
    this.detectLabSessionConflicts();
  }

  private detectRoomConflicts() {
    const roomTimeSlots = new Map<string, TimetableEntry[]>();
    
    this.timetable.forEach(entry => {
      const key = `${entry.room_id}-${entry.day}-${entry.period}`;
      if (!roomTimeSlots.has(key)) {
        roomTimeSlots.set(key, []);
      }
      roomTimeSlots.get(key)?.push(entry);
    });

    roomTimeSlots.forEach((entries, key) => {
      if (entries.length > 1) {
        this.addConflict('room_conflict', 
          `Room ${entries[0].room?.name} is double-booked on ${entries[0].day} period ${entries[0].period}`,
          entries
        );
      }
    });
  }

  private detectTeacherConflicts() {
    const teacherTimeSlots = new Map<string, TimetableEntry[]>();
    
    this.timetable.forEach(entry => {
      const key = `${entry.teacher_id}-${entry.day}-${entry.period}`;
      if (!teacherTimeSlots.has(key)) {
        teacherTimeSlots.set(key, []);
      }
      teacherTimeSlots.get(key)?.push(entry);
    });

    teacherTimeSlots.forEach((entries, key) => {
      if (entries.length > 1) {
        this.addConflict('teacher_conflict',
          `Teacher ${entries[0].teacher?.name} is double-booked on ${entries[0].day} period ${entries[0].period}`,
          entries
        );
      }
    });
  }

  private detectLabSessionConflicts() {
    // Check if lab subjects have consecutive periods when needed
    this.timetable.forEach(entry => {
      if (entry.subject?.type === 'lab') {
        const nextPeriodEntry = this.timetable.find(e => 
          e.class_id === entry.class_id && 
          e.day === entry.day && 
          e.period === entry.period + 1 &&
          e.subject_id === entry.subject_id
        );
        
        // Lab sessions should ideally be consecutive
        if (!nextPeriodEntry && entry.subject.hours_per_week > 1) {
          this.addConflict('time_conflict',
            `Lab subject ${entry.subject.name} may need consecutive periods`,
            [entry]
          );
        }
      }
    });
  }

  private addConflict(type: ConflictResolution['type'], description: string, affectedEntries: TimetableEntry[]) {
    this.conflicts.push({
      type,
      description,
      affected_entries: affectedEntries,
      suggested_solution: this.getSuggestedSolution(type, description)
    });
  }

  private getSuggestedSolution(type: ConflictResolution['type'], description: string): string {
    switch (type) {
      case 'room_conflict':
        return 'Consider adding more rooms or rescheduling one of the conflicting classes';
      case 'teacher_conflict':
        return 'Assign a substitute teacher or reschedule one of the classes';
      case 'time_conflict':
        return 'Adjust class timing or redistribute subject hours across the week';
      default:
        return 'Review the constraints and make necessary adjustments';
    }
  }
}