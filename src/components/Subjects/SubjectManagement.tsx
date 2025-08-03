import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell } from '../ui/Table';
import { Plus, Edit, Trash2, Clock, FlaskConical, Book } from 'lucide-react';
import { Subject } from '../../types';

interface SubjectManagementProps {
  subjects: Subject[];
  onAddSubject: (subjectData: Omit<Subject, 'id' | 'created_at'>) => void;
  onEditSubject: (id: string, subjectData: Partial<Subject>) => void;
  onDeleteSubject: (id: string) => void;
}

export function SubjectManagement({ subjects, onAddSubject, onEditSubject, onDeleteSubject }: SubjectManagementProps) {
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [editingSubject, setEditingSubject] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: '',
    hours_per_week: '',
    is_elective: false,
    is_cross_departmental: false
  });

  const subjectTypes = [
    { value: 'theory', label: 'Theory' },
    { value: 'lab', label: 'Laboratory' },
    { value: 'elective', label: 'Elective' }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSubject) {
      onEditSubject(editingSubject, {
        name: formData.name,
        code: formData.code,
        type: formData.type as 'theory' | 'lab' | 'elective',
        hours_per_week: parseInt(formData.hours_per_week),
        is_elective: formData.is_elective,
        is_cross_departmental: formData.is_cross_departmental
      });
      setEditingSubject(null);
    } else {
      onAddSubject({
        name: formData.name,
        code: formData.code,
        type: formData.type as 'theory' | 'lab' | 'elective',
        hours_per_week: parseInt(formData.hours_per_week),
        is_elective: formData.is_elective,
        is_cross_departmental: formData.is_cross_departmental
      });
      setIsAddingSubject(false);
    }
    setFormData({ name: '', code: '', type: '', hours_per_week: '', is_elective: false, is_cross_departmental: false });
  };

  const handleEdit = (subject: Subject) => {
    setFormData({
      name: subject.name,
      code: subject.code,
      type: subject.type,
      hours_per_week: subject.hours_per_week.toString(),
      is_elective: subject.is_elective,
      is_cross_departmental: subject.is_cross_departmental || false
    });
    setEditingSubject(subject.id);
    setIsAddingSubject(true);
  };

  const handleCancel = () => {
    setIsAddingSubject(false);
    setEditingSubject(null);
    setFormData({ name: '', code: '', type: '', hours_per_week: '', is_elective: false, is_cross_departmental: false });
  };

  const getSubjectIcon = (type: string) => {
    switch (type) {
      case 'lab':
        return <FlaskConical className="h-4 w-4 text-purple-500" />;
      case 'elective':
        return <Book className="h-4 w-4 text-green-500" />;
      default:
        return <Book className="h-4 w-4 text-blue-500" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'lab':
        return 'bg-purple-100 text-purple-800';
      case 'elective':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Subject Management</h2>
        <Button
          onClick={() => setIsAddingSubject(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Subject</span>
        </Button>
      </div>

      {isAddingSubject && (
        <Card title={editingSubject ? "Edit Subject" : "Add New Subject"}>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Subject Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Mathematics, Physics"
              required
            />
            <Input
              label="Subject Code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g., MATH101, PHY201"
              required
            />
            <Select
              label="Subject Type"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              options={subjectTypes}
              required
            />
            <Input
              label="Hours per Week"
              type="number"
              value={formData.hours_per_week}
              onChange={(e) => setFormData({ ...formData, hours_per_week: e.target.value })}
              placeholder="e.g., 4, 6, 8"
              min="1"
              max="20"
              required
            />
            <div className="col-span-full flex space-x-3">
              <Button type="submit">
                {editingSubject ? 'Update Subject' : 'Add Subject'}
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
           
           <div className="col-span-full space-y-3">
             <label className="block text-sm font-medium text-gray-700">Subject Properties</label>
             <div className="space-y-2">
               <label className="flex items-center space-x-2 cursor-pointer">
                 <input
                   type="checkbox"
                   checked={formData.is_elective}
                   onChange={(e) => setFormData({ ...formData, is_elective: e.target.checked })}
                   className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                 />
                 <span className="text-sm">Elective Subject</span>
               </label>
               {formData.is_elective && (
                 <label className="flex items-center space-x-2 cursor-pointer ml-6">
                   <input
                     type="checkbox"
                     checked={formData.is_cross_departmental}
                     onChange={(e) => setFormData({ ...formData, is_cross_departmental: e.target.checked })}
                     className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                   />
                   <span className="text-sm">Cross-Departmental (can be taught to other departments)</span>
                 </label>
               )}
             </div>
           </div>
           
          </form>
        </Card>
      )}

      <Card title="Subjects List">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Subject</TableHeaderCell>
              <TableHeaderCell>Code</TableHeaderCell>
              <TableHeaderCell>Type</TableHeaderCell>
              <TableHeaderCell>Hours/Week</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subjects.map((subject) => (
              <TableRow key={subject.id}>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    {getSubjectIcon(subject.type)}
                    <span className="font-medium">{subject.name}</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">{subject.code}</TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getTypeColor(subject.type)}`}>
                    {subject.type}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span>{subject.hours_per_week}h</span>
                    {subject.is_elective && (
                      <span className="ml-2 px-1 py-0.5 bg-purple-100 text-purple-700 text-xs rounded">
                        Elective
                      </span>
                    )}
                    {subject.is_cross_departmental && (
                      <span className="ml-1 px-1 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                        Cross-Dept
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(subject)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => onDeleteSubject(subject.id)}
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