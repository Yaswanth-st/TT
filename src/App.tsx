import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginForm } from './components/Auth/LoginForm';
import { Sidebar } from './components/Layout/Sidebar';
import { AdminDashboard } from './components/Dashboard/AdminDashboard';
import { DepartmentManagement } from './components/Departments/DepartmentManagement';
import { ClassManagement } from './components/Classes/ClassManagement';
import { SubjectManagement } from './components/Subjects/SubjectManagement';
import { TeacherManagement } from './components/Teachers/TeacherManagement';
import { RoomManagement } from './components/Rooms/RoomManagement';
import { ScheduleGenerator } from './components/ScheduleGenerator/ScheduleGenerator';
import { ElectiveManagement } from './components/Electives/ElectiveManagement';
import { TimetableView } from './components/Timetable/TimetableView';
import { useLocalStorage } from './hooks/useLocalStorage';
import { AdvancedScheduler } from './utils/advancedScheduler';
import { 
  Department,
  Class, 
  Subject, 
  Faculty, 
  Classroom, 
  TimetableEntry, 
  Conflict, 
  ClassSubject, 
  ScheduleGeneration,
  DashboardStats,
  FacultyWorkload,
  ElectiveAllocation
} from './types';

function AppContent() {
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Data management with localStorage
  const [departments, setDepartments] = useLocalStorage<Department[]>('timetable_departments', []);
  const [classes, setClasses] = useLocalStorage<Class[]>('timetable_classes', []);
  const [subjects, setSubjects] = useLocalStorage<Subject[]>('timetable_subjects', []);
  const [faculty, setFaculty] = useLocalStorage<Faculty[]>('timetable_faculty', []);
  const [classrooms, setClassrooms] = useLocalStorage<Classroom[]>('timetable_classrooms', []);
  const [classSubjects, setClassSubjects] = useLocalStorage<ClassSubject[]>('timetable_class_subjects', []);
  const [timetableData, setTimetableData] = useLocalStorage<TimetableEntry[]>('timetable_entries', []);
  const [conflicts, setConflicts] = useLocalStorage<Conflict[]>('timetable_conflicts', []);
  const [scheduleGenerations, setScheduleGenerations] = useLocalStorage<ScheduleGeneration[]>('schedule_generations', []);
  const [electiveAllocations, setElectiveAllocations] = useLocalStorage<ElectiveAllocation[]>('elective_allocations', []);

  // Generate unique IDs
  const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);

  // Dashboard stats
  const stats: DashboardStats = {
    total_departments: departments.length,
    totalClasses: classes.length,
    totalSubjects: subjects.length,
    total_subjects: subjects.length,
    total_faculty: faculty.length,
    total_classrooms: classrooms.length,
    active_schedules: [...new Set(timetableData.map(t => t.class_id))].length,
    pending_conflicts: conflicts.filter(c => !c.is_resolved).length,
    last_generation_time: scheduleGenerations[scheduleGenerations.length - 1]?.created_at,
    success_rate: scheduleGenerations.length > 0 
      ? Math.round((scheduleGenerations.filter(g => g.status === 'completed').length / scheduleGenerations.length) * 100)
      : 100
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginForm />;
  }

  // Department management handlers
  const handleAddDepartment = (departmentData: Omit<Department, 'id' | 'created_at'>) => {
    const newDepartment: Department = {
      ...departmentData,
      id: generateId(),
      created_at: new Date().toISOString()
    };
    setDepartments([...departments, newDepartment]);
  };

  const handleEditDepartment = (id: string, departmentData: Partial<Department>) => {
    setDepartments(departments.map(dept => dept.id === id ? { ...dept, ...departmentData } : dept));
  };

  const handleDeleteDepartment = (id: string) => {
    setDepartments(departments.filter(dept => dept.id !== id));
    setClasses(classes.filter(cls => cls.department_id !== id));
    setSubjects(subjects.filter(sub => sub.department_id !== id));
    setFaculty(faculty.filter(fac => fac.department_id !== id));
  };

  // Class management handlers
  const handleAddClass = (classData: Omit<Class, 'id' | 'created_at'>) => {
    const newClass: Class = {
      ...classData,
      id: generateId(),
      created_at: new Date().toISOString()
    };
    setClasses([...classes, newClass]);
  };

  const handleEditClass = (id: string, classData: Partial<Class>) => {
    setClasses(classes.map(cls => cls.id === id ? { ...cls, ...classData } : cls));
  };

  const handleDeleteClass = (id: string) => {
    setClasses(classes.filter(cls => cls.id !== id));
    setClassSubjects(classSubjects.filter(cs => cs.class_id !== id));
    setTimetableData(timetableData.filter(t => t.class_id !== id));
  };

  // Subject management handlers
  const handleAddSubject = (subjectData: Omit<Subject, 'id' | 'created_at'>) => {
    const newSubject: Subject = {
      ...subjectData,
      id: generateId(),
      created_at: new Date().toISOString()
    };
    setSubjects([...subjects, newSubject]);
  };

  const handleEditSubject = (id: string, subjectData: Partial<Subject>) => {
    setSubjects(subjects.map(sub => sub.id === id ? { ...sub, ...subjectData } : sub));
  };

  const handleDeleteSubject = (id: string) => {
    setSubjects(subjects.filter(sub => sub.id !== id));
    setClassSubjects(classSubjects.filter(cs => cs.subject_id !== id));
    setTimetableData(timetableData.filter(t => t.subject_id !== id));
  };

  // Faculty management handlers
  const handleAddFaculty = (facultyData: Omit<Faculty, 'id' | 'created_at'>) => {
    const newFaculty: Faculty = {
      ...facultyData,
      id: generateId(),
      created_at: new Date().toISOString()
    };
    setFaculty([...faculty, newFaculty]);
  };

  const handleEditFaculty = (id: string, facultyData: Partial<Faculty>) => {
    setFaculty(faculty.map(fac => fac.id === id ? { ...fac, ...facultyData } : fac));
  };

  const handleDeleteFaculty = (id: string) => {
    setFaculty(faculty.filter(fac => fac.id !== id));
    setTimetableData(timetableData.filter(t => t.faculty_id !== id));
  };

  // Classroom management handlers
  const handleAddClassroom = (classroomData: Omit<Classroom, 'id' | 'created_at'>) => {
    const newClassroom: Classroom = {
      ...classroomData,
      id: generateId(),
      created_at: new Date().toISOString()
    };
    setClassrooms([...classrooms, newClassroom]);
  };

  const handleEditClassroom = (id: string, classroomData: Partial<Classroom>) => {
    setClassrooms(classrooms.map(room => room.id === id ? { ...room, ...classroomData } : room));
  };

  const handleDeleteClassroom = (id: string) => {
    setClassrooms(classrooms.filter(room => room.id !== id));
    setTimetableData(timetableData.filter(t => t.classroom_id !== id));
  };

  // Elective management handlers
  const handleAddElectiveAllocation = (allocation: ElectiveAllocation) => {
    setElectiveAllocations([...electiveAllocations, allocation]);
  };

  const handleUpdateElectiveAllocation = (id: string, allocationData: Partial<ElectiveAllocation>) => {
    setElectiveAllocations(electiveAllocations.map(allocation => 
      allocation.id === id ? { ...allocation, ...allocationData } : allocation
    ));
  };

  // Advanced schedule generation
  const handleGenerateSchedule = async (departmentIds: string[]): Promise<{
    generation: ScheduleGeneration;
    conflicts: Conflict[];
    facultyWorkload: FacultyWorkload[];
  }> => {
    const startTime = Date.now();
    
    const generation: ScheduleGeneration = {
      id: generateId(),
      department_ids: departmentIds,
      status: 'in_progress',
      total_entries: 0,
      conflicts_count: 0,
      generation_time: 0,
      created_at: new Date().toISOString()
    };
    
    setScheduleGenerations([...scheduleGenerations, generation]);
    
    try {
      const scheduler = new AdvancedScheduler({
        departments,
        classes: classes.filter(c => departmentIds.includes(c.department_id)),
        subjects,
        faculty,
        classrooms,
        timeSlots: [], // Will be generated internally
        classSubjects,
        constraints: [] // Will be generated based on faculty constraints
      });

      const result = await scheduler.generateSchedule(departmentIds);
      
      const endTime = Date.now();
      const generationTime = Math.round((endTime - startTime) / 1000);
      
      const completedGeneration: ScheduleGeneration = {
        ...generation,
        status: 'completed',
        total_entries: result.entries.length,
        conflicts_count: result.conflicts.length,
        generation_time: generationTime,
        completed_at: new Date().toISOString()
      };
      
      setScheduleGenerations(prev => 
        prev.map(g => g.id === generation.id ? completedGeneration : g)
      );
      
      // Update timetable data
      const filteredTimetable = timetableData.filter(t => 
        !departmentIds.some(deptId => 
          classes.find(c => c.id === t.class_id)?.department_id === deptId
        )
      );
      setTimetableData([...filteredTimetable, ...result.entries]);
      setConflicts(result.conflicts);
      
      return {
        generation: completedGeneration,
        conflicts: result.conflicts,
        facultyWorkload: result.facultyWorkload
      };

    } catch (error) {
      const failedGeneration: ScheduleGeneration = {
        ...generation,
        status: 'failed',
        error_message: error instanceof Error ? error.message : 'Unknown error occurred',
        completed_at: new Date().toISOString()
      };
      
      setScheduleGenerations(prev => 
        prev.map(g => g.id === generation.id ? failedGeneration : g)
      );
      
      throw error;
    }
  };


  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <AdminDashboard stats={stats} />;
      case 'departments':
        return (
          <DepartmentManagement
            departments={departments}
            onAddDepartment={handleAddDepartment}
            onEditDepartment={handleEditDepartment}
            onDeleteDepartment={handleDeleteDepartment}
          />
        );
      case 'classes':
        return (
          <ClassManagement
            classes={classes}
            onAddClass={handleAddClass}
            onEditClass={handleEditClass}
            onDeleteClass={handleDeleteClass}
          />
        );
      case 'subjects':
        return (
          <SubjectManagement
            subjects={subjects}
            onAddSubject={handleAddSubject}
            onEditSubject={handleEditSubject}
            onDeleteSubject={handleDeleteSubject}
          />
        );
      case 'faculty':
        return (
          <TeacherManagement
            teachers={faculty}
            onAddTeacher={handleAddFaculty}
            onEditTeacher={handleEditFaculty}
            onDeleteTeacher={handleDeleteFaculty}
          />
        );
      case 'classrooms':
        return (
          <RoomManagement
            rooms={classrooms}
            onAddRoom={handleAddClassroom}
            onEditRoom={handleEditClassroom}
            onDeleteRoom={handleDeleteClassroom}
          />
        );
      case 'schedule-generator':
        return (
          <ScheduleGenerator
            departments={departments}
            onGenerateSchedule={handleGenerateSchedule}
          />
        );
      case 'electives':
        return (
          <ElectiveManagement
            subjects={subjects}
            departments={departments}
            classes={classes}
            faculty={faculty}
            existingTimetables={new Map(departments.map(d => [
              d.id, 
              timetableData.filter(t => {
                const entryClass = classes.find(c => c.id === t.class_id);
                return entryClass?.department_id === d.id;
              })
            ]))}
            electiveAllocations={electiveAllocations}
            onAddElectiveSubject={handleAddSubject}
            onAllocateElective={handleAddElectiveAllocation}
            onUpdateAllocation={handleUpdateElectiveAllocation}
          />
        );
      case 'timetable':
        return (
          <TimetableView
            classes={classes}
            timetableData={timetableData}
            conflicts={conflicts}
            onGenerateTimetable={() => {}}
            onExportTimetable={() => {}}
          />
        );
      default:
        return <AdminDashboard stats={stats} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 overflow-auto">
        <main className="p-8">
          {renderActiveTab()}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;