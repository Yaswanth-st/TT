import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell } from '../ui/Table';
import { Plus, Edit, Trash2, Building2, Users } from 'lucide-react';
import { Department } from '../../types';

interface DepartmentManagementProps {
  departments: Department[];
  onAddDepartment: (departmentData: Omit<Department, 'id' | 'created_at'>) => void;
  onEditDepartment: (id: string, departmentData: Partial<Department>) => void;
  onDeleteDepartment: (id: string) => void;
}

export function DepartmentManagement({ 
  departments, 
  onAddDepartment, 
  onEditDepartment, 
  onDeleteDepartment 
}: DepartmentManagementProps) {
  const [isAddingDepartment, setIsAddingDepartment] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    head_of_department: '',
    total_classes: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDepartment) {
      onEditDepartment(editingDepartment, {
        name: formData.name,
        code: formData.code,
        head_of_department: formData.head_of_department,
        total_classes: parseInt(formData.total_classes)
      });
      setEditingDepartment(null);
    } else {
      onAddDepartment({
        name: formData.name,
        code: formData.code,
        head_of_department: formData.head_of_department,
        total_classes: parseInt(formData.total_classes)
      });
      setIsAddingDepartment(false);
    }
    setFormData({ name: '', code: '', head_of_department: '', total_classes: '' });
  };

  const handleEdit = (department: Department) => {
    setFormData({
      name: department.name,
      code: department.code,
      head_of_department: department.head_of_department || '',
      total_classes: department.total_classes.toString()
    });
    setEditingDepartment(department.id);
    setIsAddingDepartment(true);
  };

  const handleCancel = () => {
    setIsAddingDepartment(false);
    setEditingDepartment(null);
    setFormData({ name: '', code: '', head_of_department: '', total_classes: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Department Management</h2>
          <p className="text-gray-600 mt-1">Manage academic departments and their configurations</p>
        </div>
        <Button
          onClick={() => setIsAddingDepartment(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Department</span>
        </Button>
      </div>

      {isAddingDepartment && (
        <Card title={editingDepartment ? "Edit Department" : "Add New Department"}>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Department Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Computer Science & Engineering"
              required
            />
            <Input
              label="Department Code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g., CSE, ECE, MECH"
              required
            />
            <Input
              label="Head of Department"
              value={formData.head_of_department}
              onChange={(e) => setFormData({ ...formData, head_of_department: e.target.value })}
              placeholder="e.g., Dr. John Smith"
            />
            <Input
              label="Total Classes"
              type="number"
              value={formData.total_classes}
              onChange={(e) => setFormData({ ...formData, total_classes: e.target.value })}
              placeholder="e.g., 8, 12, 16"
              min="1"
              required
            />
            <div className="col-span-full flex space-x-3">
              <Button type="submit">
                {editingDepartment ? 'Update Department' : 'Add Department'}
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Departments List">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Department</TableHeaderCell>
              <TableHeaderCell>Code</TableHeaderCell>
              <TableHeaderCell>Head of Department</TableHeaderCell>
              <TableHeaderCell>Total Classes</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.map((department) => (
              <TableRow key={department.id}>
                <TableCell>
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Building2 className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{department.name}</p>
                      <p className="text-sm text-gray-500">Est. {new Date(department.created_at).getFullYear()}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-md text-sm font-mono">
                    {department.code}
                  </span>
                </TableCell>
                <TableCell>
                  {department.head_of_department || (
                    <span className="text-gray-400 italic">Not assigned</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-1">
                    <Users className="h-4 w-4 text-gray-400" />
                    <span>{department.total_classes}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(department)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => onDeleteDepartment(department.id)}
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