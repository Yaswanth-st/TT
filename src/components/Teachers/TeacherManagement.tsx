import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell } from '../ui/Table';
import { Plus, Edit, Trash2, Clock, Mail, Award } from 'lucide-react';
import { Teacher } from '../../types';

interface TeacherManagementProps {
  teachers: Teacher[];
  onAddTeacher: (teacherData: Omit<Teacher, 'id' | 'created_at'>) => void;
  onEditTeacher: (id: string, teacherData: Partial<Teacher>) => void;
  onDeleteTeacher: (id: string) => void;
}

export function TeacherManagement({ teachers, onAddTeacher, onEditTeacher, onDeleteTeacher }: TeacherManagementProps) {
  const [isAddingTeacher, setIsAddingTeacher] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    designation: '',
    max_hours_per_week: '',
    available_days: [] as string[]
  });

  const designations = [
    { value: 'professor', label: 'Professor' },
    { value: 'associate_professor', label: 'Associate Professor' },
    { value: 'assistant_professor', label: 'Assistant Professor' },
    { value: 'lecturer', label: 'Lecturer' }
  ];

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTeacher) {
      onEditTeacher(editingTeacher, {
        name: formData.name,
        email: formData.email,
        designation: formData.designation as Teacher['designation'],
        max_hours_per_week: parseInt(formData.max_hours_per_week),
        available_days: formData.available_days
      });
      setEditingTeacher(null);
    } else {
      onAddTeacher({
        name: formData.name,
        email: formData.email,
        designation: formData.designation as Teacher['designation'],
        max_hours_per_week: parseInt(formData.max_hours_per_week),
        available_days: formData.available_days
      });
      setIsAddingTeacher(false);
    }
    setFormData({ name: '', email: '', designation: '', max_hours_per_week: '', available_days: [] });
  };

  const handleEdit = (teacher: Teacher) => {
    setFormData({
      name: teacher.name,
      email: teacher.email,
      designation: teacher.designation,
      max_hours_per_week: teacher.max_hours_per_week.toString(),
      available_days: teacher.available_days
    });
    setEditingTeacher(teacher.id);
    setIsAddingTeacher(true);
  };

  const handleCancel = () => {
    setIsAddingTeacher(false);
    setEditingTeacher(null);
    setFormData({ name: '', email: '', designation: '', max_hours_per_week: '', available_days: [] });
  };

  const handleDayToggle = (day: string) => {
    setFormData(prev => ({
      ...prev,
      available_days: prev.available_days.includes(day)
        ? prev.available_days.filter(d => d !== day)
        : [...prev.available_days, day]
    }));
  };

  const getDesignationColor = (designation: string) => {
    switch (designation) {
      case 'professor':
        return 'bg-purple-100 text-purple-800';
      case 'associate_professor':
        return 'bg-blue-100 text-blue-800';
      case 'assistant_professor':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Teacher Management</h2>
        <Button
          onClick={() => setIsAddingTeacher(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Teacher</span>
        </Button>
      </div>

      {isAddingTeacher && (
        <Card title={editingTeacher ? "Edit Teacher" : "Add New Teacher"}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Dr. John Smith"
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="e.g., john.smith@university.edu"
                required
              />
              <Select
                label="Designation"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                options={designations}
                required
              />
              <Input
                label="Max Hours per Week"
                type="number"
                value={formData.max_hours_per_week}
                onChange={(e) => setFormData({ ...formData, max_hours_per_week: e.target.value })}
                placeholder="e.g., 20, 25, 30"
                min="1"
                max="40"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cross-Departmental Teaching
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.can_teach_multiple_departments}
                  onChange={(e) => setFormData({ ...formData, can_teach_multiple_departments: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm">Can teach across departments (for electives)</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Available Days
              </label>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {days.map((day) => (
                  <label key={day} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.available_days.includes(day)}
                      onChange={() => handleDayToggle(day)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm capitalize">{day.slice(0, 3)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <Button type="submit">
                {editingTeacher ? 'Update Teacher' : 'Add Teacher'}
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Teachers List">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Email</TableHeaderCell>
              <TableHeaderCell>Designation</TableHeaderCell>
              <TableHeaderCell>Max Hours</TableHeaderCell>
              <TableHeaderCell>Available Days</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teachers.map((teacher) => (
              <TableRow key={teacher.id}>
                <TableCell className="font-medium">{teacher.name}</TableCell>
                <TableCell>
                  <div className="flex items-center space-x-1">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{teacher.email}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDesignationColor(teacher.designation)}`}>
                    <Award className="inline h-3 w-3 mr-1" />
                    {teacher.designation.replace('_', ' ')}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span>{teacher.max_hours_per_week}h</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-xs text-gray-600">
                    {teacher.available_days.length} days
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(teacher)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => onDeleteTeacher(teacher.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}