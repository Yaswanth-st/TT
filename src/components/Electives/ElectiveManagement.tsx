import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell } from '../ui/Table';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Building2, 
  Clock, 
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { 
  Subject, 
  Department, 
  Class, 
  Faculty, 
  ElectiveAllocation,
  CrossDeptConflictCheck 
} from '../../types';
import { CrossDepartmentalScheduler } from '../../utils/crossDepartmentalScheduler';

interface ElectiveManagementProps {
  subjects: Subject[];
  departments: Department[];
  classes: Class[];
  faculty: Faculty[];
  existingTimetables: Map<string, any[]>;
  electiveAllocations: ElectiveAllocation[];
  onAddElectiveSubject: (subjectData: Omit<Subject, 'id' | 'created_at'>) => void;
  onAllocateElective: (allocation: ElectiveAllocation) => void;
  onUpdateAllocation: (id: string, allocation: Partial<ElectiveAllocation>) => void;
}

export function ElectiveManagement({
  subjects,
  departments,
  classes,
  faculty,
  existingTimetables,
  electiveAllocations,
  onAddElectiveSubject,
  onAllocateElective,
  onUpdateAllocation
}: ElectiveManagementProps) {
  const [activeTab, setActiveTab] = useState<'subjects' | 'allocations' | 'conflicts'>('subjects');
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [isAllocating, setIsAllocating] = useState(false);
  const [selectedElective, setSelectedElective] = useState<string>('');
  const [allocationForm, setAllocationForm] = useState({
    target_class_id: '',
    enrolled_students: '',
    required_hours: ''
  });
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [conflicts, setConflicts] = useState<CrossDeptConflictCheck[]>([]);

  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    department_id: '',
    type: 'theory' as 'theory' | 'lab' | 'practical',
    hours_per_week: '',
    credits: '',
    target_departments: [] as string[],
    min_students: '',
    max_students: ''
  });

  const electiveSubjects = subjects.filter(s => s.is_elective && s.is_cross_departmental);

  const handleAddElectiveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    onAddElectiveSubject({
      name: subjectForm.name,
      code: subjectForm.code,
      department_id: subjectForm.department_id,
      type: subjectForm.type,
      hours_per_week: parseInt(subjectForm.hours_per_week),
      credits: parseInt(subjectForm.credits),
      is_elective: true,
      is_cross_departmental: true,
      target_departments: subjectForm.target_departments,
      min_students: parseInt(subjectForm.min_students),
      max_students: parseInt(subjectForm.max_students)
    });
    setIsAddingSubject(false);
    setSubjectForm({
      name: '', code: '', department_id: '', type: 'theory',
      hours_per_week: '', credits: '', target_departments: [],
      min_students: '', max_students: ''
    });
  };

  const handleFindSlots = () => {
    if (!selectedElective || !allocationForm.target_class_id || !allocationForm.required_hours) return;

    const subject = subjects.find(s => s.id === selectedElective)!;
    const scheduler = new CrossDepartmentalScheduler({
      departments,
      classes,
      subjects,
      faculty,
      classrooms: [], // You'll need to pass this from parent
      existingTimetables,
      electiveAllocations
    });

    const result = scheduler.findElectiveSlots(
      subject,
      allocationForm.target_class_id,
      parseInt(allocationForm.required_hours)
    );

    setAvailableSlots(result.availableSlots);
    setConflicts(result.conflicts);
  };

  const handleAllocateSlots = (selectedSlots: any[]) => {
    if (!selectedElective || selectedSlots.length === 0) return;

    const subject = subjects.find(s => s.id === selectedElective)!;
    const targetClass = classes.find(c => c.id === allocationForm.target_class_id)!;

    const allocation: ElectiveAllocation = {
      id: `elective-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      subject_id: selectedElective,
      faculty_id: selectedSlots[0].faculty.id,
      offering_department_id: selectedSlots[0].faculty.department_id,
      target_department_id: targetClass.department_id,
      target_class_id: allocationForm.target_class_id,
      enrolled_students: parseInt(allocationForm.enrolled_students),
      allocated_slots: selectedSlots.map(slot => ({
        day: slot.day,
        period: slot.period,
        classroom_id: slot.classroom.id
      })),
      status: 'allocated',
      created_at: new Date().toISOString()
    };

    onAllocateElective(allocation);
    setIsAllocating(false);
    setAvailableSlots([]);
    setAllocationForm({ target_class_id: '', enrolled_students: '', required_hours: '' });
  };

  const departmentOptions = departments.map(d => ({ value: d.id, label: d.name }));
  const classOptions = classes.map(c => ({ value: c.id, label: `${c.name} (${c.department?.name})` }));
  const electiveOptions = electiveSubjects.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Cross-Departmental Electives</h2>
          <p className="text-gray-600 mt-1">Manage elective subjects across multiple departments</p>
        </div>
        <div className="flex space-x-3">
          <Button
            onClick={() => setIsAddingSubject(true)}
            variant="outline"
            className="flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add Elective Subject</span>
          </Button>
          <Button
            onClick={() => setIsAllocating(true)}
            className="flex items-center space-x-2"
          >
            <ArrowRight className="h-4 w-4" />
            <span>Allocate Elective</span>
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'subjects', label: 'Elective Subjects', icon: BookOpen },
            { id: 'allocations', label: 'Current Allocations', icon: Users },
            { id: 'conflicts', label: 'Conflict Analysis', icon: AlertTriangle }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Add Elective Subject Modal */}
      {isAddingSubject && (
        <Card title="Add Cross-Departmental Elective Subject">
          <form onSubmit={handleAddElectiveSubject} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Subject Name"
                value={subjectForm.name}
                onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                placeholder="e.g., Artificial Intelligence, Data Science"
                required
              />
              <Input
                label="Subject Code"
                value={subjectForm.code}
                onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                placeholder="e.g., AI101, DS201"
                required
              />
              <Select
                label="Offering Department"
                value={subjectForm.department_id}
                onChange={(e) => setSubjectForm({ ...subjectForm, department_id: e.target.value })}
                options={departmentOptions}
                required
              />
              <Select
                label="Subject Type"
                value={subjectForm.type}
                onChange={(e) => setSubjectForm({ ...subjectForm, type: e.target.value as any })}
                options={[
                  { value: 'theory', label: 'Theory' },
                  { value: 'lab', label: 'Laboratory' },
                  { value: 'practical', label: 'Practical' }
                ]}
                required
              />
              <Input
                label="Hours per Week"
                type="number"
                value={subjectForm.hours_per_week}
                onChange={(e) => setSubjectForm({ ...subjectForm, hours_per_week: e.target.value })}
                min="1"
                max="10"
                required
              />
              <Input
                label="Credits"
                type="number"
                value={subjectForm.credits}
                onChange={(e) => setSubjectForm({ ...subjectForm, credits: e.target.value })}
                min="1"
                max="6"
                required
              />
              <Input
                label="Minimum Students"
                type="number"
                value={subjectForm.min_students}
                onChange={(e) => setSubjectForm({ ...subjectForm, min_students: e.target.value })}
                min="5"
                required
              />
              <Input
                label="Maximum Students"
                type="number"
                value={subjectForm.max_students}
                onChange={(e) => setSubjectForm({ ...subjectForm, max_students: e.target.value })}
                min="10"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Departments
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {departments.map((dept) => (
                  <label key={dept.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={subjectForm.target_departments.includes(dept.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSubjectForm({
                            ...subjectForm,
                            target_departments: [...subjectForm.target_departments, dept.id]
                          });
                        } else {
                          setSubjectForm({
                            ...subjectForm,
                            target_departments: subjectForm.target_departments.filter(id => id !== dept.id)
                          });
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm">{dept.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <Button type="submit">Add Elective Subject</Button>
              <Button type="button" variant="outline" onClick={() => setIsAddingSubject(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Allocate Elective Modal */}
      {isAllocating && (
        <Card title="Allocate Cross-Departmental Elective">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select
                label="Elective Subject"
                value={selectedElective}
                onChange={(e) => setSelectedElective(e.target.value)}
                options={electiveOptions}
                required
              />
              <Select
                label="Target Class"
                value={allocationForm.target_class_id}
                onChange={(e) => setAllocationForm({ ...allocationForm, target_class_id: e.target.value })}
                options={classOptions}
                required
              />
              <Input
                label="Enrolled Students"
                type="number"
                value={allocationForm.enrolled_students}
                onChange={(e) => setAllocationForm({ ...allocationForm, enrolled_students: e.target.value })}
                min="1"
                required
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Required Hours per Week"
                type="number"
                value={allocationForm.required_hours}
                onChange={(e) => setAllocationForm({ ...allocationForm, required_hours: e.target.value })}
                min="1"
                max="6"
                required
              />
              <div className="flex items-end">
                <Button
                  onClick={handleFindSlots}
                  disabled={!selectedElective || !allocationForm.target_class_id || !allocationForm.required_hours}
                  className="w-full"
                >
                  Find Available Slots
                </Button>
              </div>
            </div>

            {availableSlots.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Available Time Slots</h4>
                <div className="grid gap-3">
                  {availableSlots.slice(0, parseInt(allocationForm.required_hours)).map((slot, index) => (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg bg-green-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">
                            {slot.day.charAt(0).toUpperCase() + slot.day.slice(1)} - Period {slot.period}
                          </p>
                          <p className="text-sm text-gray-600">
                            Faculty: {slot.faculty.name} | Room: {slot.classroom.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-green-600">
                            Confidence: {slot.confidence}%
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <Button
                  onClick={() => handleAllocateSlots(availableSlots.slice(0, parseInt(allocationForm.required_hours)))}
                  className="w-full"
                >
                  Confirm Allocation
                </Button>
              </div>
            )}

            {conflicts.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium text-red-800">Detected Conflicts</h4>
                {conflicts.slice(0, 3).map((conflict, index) => (
                  <div key={index} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-800">{conflict.conflicts.join(', ')}</p>
                    {conflict.suggestions.length > 0 && (
                      <p className="text-xs text-red-600 mt-1">
                        Suggestion: {conflict.suggestions[0]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex space-x-3">
              <Button type="button" variant="outline" onClick={() => setIsAllocating(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Tab Content */}
      {activeTab === 'subjects' && (
        <Card title="Cross-Departmental Elective Subjects">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Subject</TableHeaderCell>
                <TableHeaderCell>Offering Dept</TableHeaderCell>
                <TableHeaderCell>Target Departments</TableHeaderCell>
                <TableHeaderCell>Hours/Week</TableHeaderCell>
                <TableHeaderCell>Student Range</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {electiveSubjects.map((subject) => (
                <TableRow key={subject.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">{subject.name}</p>
                      <p className="text-sm text-gray-500">{subject.code}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Building2 className="h-4 w-4 text-gray-400" />
                      <span>{subject.department?.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {subject.target_departments?.length || 0} departments
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span>{subject.hours_per_week}h</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1">
                      <Users className="h-4 w-4 text-gray-400" />
                      <span>{subject.min_students}-{subject.max_students}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                      Active
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {activeTab === 'allocations' && (
        <Card title="Current Elective Allocations">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Subject</TableHeaderCell>
                <TableHeaderCell>Faculty</TableHeaderCell>
                <TableHeaderCell>From → To Department</TableHeaderCell>
                <TableHeaderCell>Target Class</TableHeaderCell>
                <TableHeaderCell>Students</TableHeaderCell>
                <TableHeaderCell>Time Slots</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {electiveAllocations.map((allocation) => {
                const subject = subjects.find(s => s.id === allocation.subject_id);
                const faculty = faculty.find(f => f.id === allocation.faculty_id);
                const targetClass = classes.find(c => c.id === allocation.target_class_id);
                const offeringDept = departments.find(d => d.id === allocation.offering_department_id);
                const targetDept = departments.find(d => d.id === allocation.target_department_id);

                return (
                  <TableRow key={allocation.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900">{subject?.name}</p>
                        <p className="text-sm text-gray-500">{subject?.code}</p>
                      </div>
                    </TableCell>
                    <TableCell>{faculty?.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm">{offeringDept?.code}</span>
                        <ArrowRight className="h-3 w-3 text-gray-400" />
                        <span className="text-sm">{targetDept?.code}</span>
                      </div>
                    </TableCell>
                    <TableCell>{targetClass?.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span>{allocation.enrolled_students}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {allocation.allocated_slots.length} slots/week
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        allocation.status === 'allocated' ? 'bg-green-100 text-green-800' :
                        allocation.status === 'conflict' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {allocation.status}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {activeTab === 'conflicts' && (
        <Card title="Cross-Departmental Conflict Analysis">
          <div className="space-y-4">
            {conflicts.length > 0 ? (
              conflicts.map((conflict, index) => (
                <div key={index} className="p-4 border border-red-200 rounded-lg bg-red-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <span className="font-medium text-red-800">
                          Faculty Conflict - {conflict.day.charAt(0).toUpperCase() + conflict.day.slice(1)} Period {conflict.period}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {conflict.conflicts.map((conf, i) => (
                          <p key={i} className="text-sm text-red-700">• {conf}</p>
                        ))}
                      </div>
                      {conflict.suggestions.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-medium text-red-800">Suggestions:</p>
                          {conflict.suggestions.map((suggestion, i) => (
                            <p key={i} className="text-sm text-red-600">• {suggestion}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Conflicts Detected</h3>
                <p className="text-gray-500">All cross-departmental elective allocations are conflict-free.</p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}