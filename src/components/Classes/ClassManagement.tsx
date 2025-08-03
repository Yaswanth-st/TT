import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell } from '../ui/Table';
import { Plus, Edit, Trash2, Users } from 'lucide-react';
import { Class } from '../../types';

interface ClassManagementProps {
  classes: Class[];
  onAddClass: (classData: Omit<Class, 'id' | 'created_at'>) => void;
  onEditClass: (id: string, classData: Partial<Class>) => void;
  onDeleteClass: (id: string) => void;
}

export function ClassManagement({ classes, onAddClass, onEditClass, onDeleteClass }: ClassManagementProps) {
  const [isAddingClass, setIsAddingClass] = useState(false);
  const [editingClass, setEditingClass] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    grade: '',
    section: '',
    student_count: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingClass) {
      onEditClass(editingClass, {
        name: formData.name,
        grade: parseInt(formData.grade),
        section: formData.section,
        student_count: parseInt(formData.student_count)
      });
      setEditingClass(null);
    } else {
      onAddClass({
        name: formData.name,
        grade: parseInt(formData.grade),
        section: formData.section,
        student_count: parseInt(formData.student_count)
      });
      setIsAddingClass(false);
    }
    setFormData({ name: '', grade: '', section: '', student_count: '' });
  };

  const handleEdit = (classItem: Class) => {
    setFormData({
      name: classItem.name,
      grade: classItem.grade.toString(),
      section: classItem.section,
      student_count: classItem.student_count.toString()
    });
    setEditingClass(classItem.id);
    setIsAddingClass(true);
  };

  const handleCancel = () => {
    setIsAddingClass(false);
    setEditingClass(null);
    setFormData({ name: '', grade: '', section: '', student_count: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Class Management</h2>
        <Button
          onClick={() => setIsAddingClass(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Class</span>
        </Button>
      </div>

      {isAddingClass && (
        <Card title={editingClass ? "Edit Class" : "Add New Class"}>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Class Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., 10-A, CSE-3rd Year"
              required
            />
            <Input
              label="Grade/Year"
              type="number"
              value={formData.grade}
              onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
              placeholder="e.g., 10, 12"
              required
            />
            <Input
              label="Section"
              value={formData.section}
              onChange={(e) => setFormData({ ...formData, section: e.target.value })}
              placeholder="e.g., A, B, C"
              required
            />
            <Input
              label="Student Count"
              type="number"
              value={formData.student_count}
              onChange={(e) => setFormData({ ...formData, student_count: e.target.value })}
              placeholder="e.g., 30, 45"
              required
            />
            <div className="col-span-full flex space-x-3">
              <Button type="submit">
                {editingClass ? 'Update Class' : 'Add Class'}
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Classes List">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Class Name</TableHeaderCell>
              <TableHeaderCell>Grade</TableHeaderCell>
              <TableHeaderCell>Section</TableHeaderCell>
              <TableHeaderCell>Students</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {classes.map((classItem) => (
              <TableRow key={classItem.id}>
                <TableCell className="font-medium">{classItem.name}</TableCell>
                <TableCell>{classItem.grade}</TableCell>
                <TableCell>{classItem.section}</TableCell>
                <TableCell>
                  <div className="flex items-center space-x-1">
                    <Users className="h-4 w-4 text-gray-400" />
                    <span>{classItem.student_count}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(classItem)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => onDeleteClass(classItem.id)}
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