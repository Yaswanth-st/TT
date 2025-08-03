import { 
  Department, 
  Class, 
  Subject, 
  Faculty, 
  Classroom, 
  TimetableEntry, 
  ElectiveAllocation,
  CrossDeptConflictCheck,
  Conflict
} from '../types';

interface CrossDeptSchedulingContext {
  departments: Department[];
  classes: Class[];
  subjects: Subject[];
  faculty: Faculty[];
  classrooms: Classroom[];
  existingTimetables: Map<string, TimetableEntry[]>; // departmentId -> timetable entries
  electiveAllocations: ElectiveAllocation[];
}

export class CrossDepartmentalScheduler {
  private context: CrossDeptSchedulingContext;
  private conflicts: Conflict[] = [];

  constructor(context: CrossDeptSchedulingContext) {
    this.context = context;
  }

  /**
   * Find available time slots for cross-departmental electives
   */
  public findElectiveSlots(
    electiveSubject: Subject,
    targetClassId: string,
    requiredHours: number
  ): {
    availableSlots: Array<{
      faculty: Faculty;
      day: string;
      period: number;
      classroom: Classroom;
      confidence: number;
    }>;
    conflicts: CrossDeptConflictCheck[];
  } {
    const availableSlots: Array<{
      faculty: Faculty;
      day: string;
      period: number;
      classroom: Classroom;
      confidence: number;
    }> = [];
    const conflictChecks: CrossDeptConflictCheck[] = [];

    // Get target class and its department
    const targetClass = this.context.classes.find(c => c.id === targetClassId);
    if (!targetClass) {
      throw new Error('Target class not found');
    }

    // Find faculty who can teach this elective across departments
    const eligibleFaculty = this.getEligibleCrossDeptFaculty(electiveSubject);

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const periods = [1, 2, 3, 4, 5, 6, 7, 8];

    for (const faculty of eligibleFaculty) {
      for (const day of days) {
        for (const period of periods) {
          const conflictCheck = this.checkCrossDeptAvailability(
            faculty,
            day,
            period,
            targetClass.department_id
          );
          
          conflictChecks.push(conflictCheck);

          if (conflictCheck.is_available) {
            const suitableClassroom = this.findSuitableClassroom(
              electiveSubject,
              day,
              period,
              targetClass.department_id
            );

            if (suitableClassroom) {
              const confidence = this.calculateSlotConfidence(
                faculty,
                day,
                period,
                electiveSubject,
                targetClass
              );

              availableSlots.push({
                faculty,
                day,
                period,
                classroom: suitableClassroom,
                confidence
              });
            }
          }
        }
      }
    }

    // Sort by confidence score (higher is better)
    availableSlots.sort((a, b) => b.confidence - a.confidence);

    return {
      availableSlots: availableSlots.slice(0, requiredHours * 2), // Return more options
      conflicts: conflictChecks.filter(c => !c.is_available)
    };
  }

  /**
   * Check if faculty is available across both departments
   */
  private checkCrossDeptAvailability(
    faculty: Faculty,
    day: string,
    period: number,
    targetDepartmentId: string
  ): CrossDeptConflictCheck {
    const offeringDeptSchedule = this.context.existingTimetables.get(faculty.department_id) || [];
    const targetDeptSchedule = this.context.existingTimetables.get(targetDepartmentId) || [];
    
    const conflicts: string[] = [];
    const suggestions: string[] = [];

    // Check faculty's home department schedule
    const homeConflict = offeringDeptSchedule.find(entry => 
      entry.faculty_id === faculty.id && 
      entry.day === day && 
      entry.period === period
    );

    if (homeConflict) {
      conflicts.push(`Faculty busy in home department: ${homeConflict.subject?.name} with ${homeConflict.class?.name}`);
    }

    // Check if faculty has unavailable slots
    const unavailableSlot = faculty.unavailable_slots.find(slot => 
      slot.day === day && slot.period === period
    );

    if (unavailableSlot) {
      conflicts.push(`Faculty unavailable: ${unavailableSlot.reason || 'Personal constraint'}`);
    }

    // Check faculty's daily hour limit
    const dailyHours = offeringDeptSchedule.filter(entry => 
      entry.faculty_id === faculty.id && entry.day === day
    ).length;

    if (dailyHours >= faculty.max_hours_per_day) {
      conflicts.push(`Faculty daily limit exceeded (${dailyHours}/${faculty.max_hours_per_day})`);
      suggestions.push('Consider scheduling on a different day');
    }

    // Check faculty's weekly hour limit
    const weeklyHours = offeringDeptSchedule.filter(entry => 
      entry.faculty_id === faculty.id
    ).length;

    if (weeklyHours >= faculty.max_hours_per_week) {
      conflicts.push(`Faculty weekly limit exceeded (${weeklyHours}/${faculty.max_hours_per_week})`);
      suggestions.push('Assign to a different faculty member');
    }

    // Check cross-departmental availability preferences
    const crossDeptPref = faculty.cross_dept_availability?.find(
      pref => pref.target_department_id === targetDepartmentId
    );

    if (crossDeptPref) {
      if (!crossDeptPref.available_days.includes(day)) {
        conflicts.push(`Faculty not available for cross-dept teaching on ${day}`);
      }

      const crossDeptHours = this.getCrossDeptHours(faculty.id, targetDepartmentId);
      if (crossDeptHours >= crossDeptPref.max_hours_per_week) {
        conflicts.push(`Cross-dept weekly limit exceeded for this department`);
      }
    }

    // Check target department classroom availability
    const targetClassroomConflict = targetDeptSchedule.find(entry => 
      entry.day === day && entry.period === period
    );

    if (targetClassroomConflict) {
      suggestions.push(`Consider using a different classroom in target department`);
    }

    return {
      faculty_id: faculty.id,
      day,
      period,
      offering_dept_schedule: offeringDeptSchedule,
      target_dept_schedule: targetDeptSchedule,
      is_available: conflicts.length === 0,
      conflicts,
      suggestions
    };
  }

  /**
   * Get faculty eligible for cross-departmental teaching
   */
  private getEligibleCrossDeptFaculty(electiveSubject: Subject): Faculty[] {
    return this.context.faculty.filter(faculty => {
      // Faculty can teach multiple departments
      if (!faculty.can_teach_multiple_departments) return false;

      // Faculty has this subject in their elective subjects
      if (!faculty.elective_subjects?.includes(electiveSubject.id)) return false;

      // Faculty has cross-departmental availability configured
      if (!faculty.cross_dept_availability || faculty.cross_dept_availability.length === 0) return false;

      // Check if faculty can teach in target departments
      const canTeachInTargetDepts = electiveSubject.target_departments?.some(deptId =>
        faculty.cross_dept_availability?.some(avail => avail.target_department_id === deptId)
      );

      return canTeachInTargetDepts;
    });
  }

  /**
   * Find suitable classroom for elective in target department
   */
  private findSuitableClassroom(
    subject: Subject,
    day: string,
    period: number,
    targetDepartmentId: string
  ): Classroom | null {
    // Get classrooms that could be used by target department
    const suitableClassrooms = this.context.classrooms.filter(classroom => {
      if (!classroom.is_available) return false;

      // Check room type suitability
      if (subject.type === 'lab' && classroom.type !== 'lab') return false;
      if (subject.type === 'theory' && classroom.type === 'lab') return false;

      return true;
    });

    // Check availability for the specific time slot
    for (const classroom of suitableClassrooms) {
      const isOccupied = Array.from(this.context.existingTimetables.values())
        .flat()
        .some(entry => 
          entry.classroom_id === classroom.id && 
          entry.day === day && 
          entry.period === period
        );

      if (!isOccupied) {
        return classroom;
      }
    }

    return null;
  }

  /**
   * Calculate confidence score for a time slot
   */
  private calculateSlotConfidence(
    faculty: Faculty,
    day: string,
    period: number,
    subject: Subject,
    targetClass: Class
  ): number {
    let confidence = 100;

    // Reduce confidence for back-to-back sessions (unless it's a lab)
    if (subject.type !== 'lab') {
      const prevPeriodBusy = this.isFacultyBusy(faculty.id, day, period - 1);
      const nextPeriodBusy = this.isFacultyBusy(faculty.id, day, period + 1);
      
      if (prevPeriodBusy || nextPeriodBusy) {
        confidence -= 20;
      }
    }

    // Prefer faculty's preferred time slots
    const crossDeptPref = faculty.cross_dept_availability?.find(
      pref => pref.target_department_id === targetClass.department_id
    );

    if (crossDeptPref?.preferred_time_slots) {
      const isPreferred = crossDeptPref.preferred_time_slots.some(
        slot => slot.day === day && slot.periods.includes(period)
      );
      
      if (isPreferred) {
        confidence += 30;
      } else {
        confidence -= 10;
      }
    }

    // Prefer balanced distribution across days
    const facultyDailyLoad = this.getFacultyDailyLoad(faculty.id, day);
    if (facultyDailyLoad > faculty.max_hours_per_day * 0.8) {
      confidence -= 25;
    }

    // Avoid early morning or late evening slots for electives
    if (period <= 2 || period >= 7) {
      confidence -= 15;
    }

    return Math.max(0, confidence);
  }

  /**
   * Check if faculty is busy at a specific time
   */
  private isFacultyBusy(facultyId: string, day: string, period: number): boolean {
    return Array.from(this.context.existingTimetables.values())
      .flat()
      .some(entry => 
        entry.faculty_id === facultyId && 
        entry.day === day && 
        entry.period === period
      );
  }

  /**
   * Get faculty's current cross-departmental teaching hours
   */
  private getCrossDeptHours(facultyId: string, targetDepartmentId: string): number {
    return this.context.electiveAllocations.filter(allocation =>
      allocation.faculty_id === facultyId &&
      allocation.target_department_id === targetDepartmentId &&
      allocation.status === 'allocated'
    ).reduce((total, allocation) => total + allocation.allocated_slots.length, 0);
  }

  /**
   * Get faculty's daily teaching load
   */
  private getFacultyDailyLoad(facultyId: string, day: string): number {
    return Array.from(this.context.existingTimetables.values())
      .flat()
      .filter(entry => 
        entry.faculty_id === facultyId && 
        entry.day === day
      ).length;
  }

  /**
   * Generate elective allocation plan
   */
  public generateElectiveAllocation(
    electiveSubject: Subject,
    targetClassId: string,
    enrolledStudents: number,
    requiredHours: number
  ): ElectiveAllocation | null {
    const result = this.findElectiveSlots(electiveSubject, targetClassId, requiredHours);
    
    if (result.availableSlots.length < requiredHours) {
      return null; // Cannot allocate required hours
    }

    const targetClass = this.context.classes.find(c => c.id === targetClassId)!;
    const selectedSlots = result.availableSlots.slice(0, requiredHours);

    return {
      id: `elective-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      subject_id: electiveSubject.id,
      faculty_id: selectedSlots[0].faculty.id,
      offering_department_id: selectedSlots[0].faculty.department_id,
      target_department_id: targetClass.department_id,
      target_class_id: targetClassId,
      enrolled_students: enrolledStudents,
      allocated_slots: selectedSlots.map(slot => ({
        day: slot.day,
        period: slot.period,
        classroom_id: slot.classroom.id
      })),
      status: 'allocated',
      created_at: new Date().toISOString()
    };
  }

  /**
   * Validate elective allocation against all constraints
   */
  public validateElectiveAllocation(allocation: ElectiveAllocation): {
    isValid: boolean;
    conflicts: string[];
    suggestions: string[];
  } {
    const conflicts: string[] = [];
    const suggestions: string[] = [];

    // Re-check all time slots for conflicts
    for (const slot of allocation.allocated_slots) {
      const conflictCheck = this.checkCrossDeptAvailability(
        this.context.faculty.find(f => f.id === allocation.faculty_id)!,
        slot.day,
        slot.period,
        allocation.target_department_id
      );

      if (!conflictCheck.is_available) {
        conflicts.push(...conflictCheck.conflicts);
        suggestions.push(...conflictCheck.suggestions);
      }
    }

    return {
      isValid: conflicts.length === 0,
      conflicts: [...new Set(conflicts)], // Remove duplicates
      suggestions: [...new Set(suggestions)]
    };
  }
}