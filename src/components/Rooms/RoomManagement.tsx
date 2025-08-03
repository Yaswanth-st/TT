import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell } from '../ui/Table';
import { Plus, Edit, Trash2, MapPin, Users, Monitor, Computer } from 'lucide-react';
import { Room } from '../../types';

interface RoomManagementProps {
  rooms: Room[];
  onAddRoom: (roomData: Omit<Room, 'id' | 'created_at'>) => void;
  onEditRoom: (id: string, roomData: Partial<Room>) => void;
  onDeleteRoom: (id: string) => void;
}

export function RoomManagement({ rooms, onAddRoom, onEditRoom, onDeleteRoom }: RoomManagementProps) {
  const [isAddingRoom, setIsAddingRoom] = useState(false);
  const [editingRoom, setEditingRoom] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    capacity: '',
    has_projector: false,
    has_computer: false
  });

  const roomTypes = [
    { value: 'classroom', label: 'Classroom' },
    { value: 'lab', label: 'Laboratory' },
    { value: 'auditorium', label: 'Auditorium' }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRoom) {
      onEditRoom(editingRoom, {
        name: formData.name,
        type: formData.type as Room['type'],
        capacity: parseInt(formData.capacity),
        has_projector: formData.has_projector,
        has_computer: formData.has_computer
      });
      setEditingRoom(null);
    } else {
      onAddRoom({
        name: formData.name,
        type: formData.type as Room['type'],
        capacity: parseInt(formData.capacity),
        has_projector: formData.has_projector,
        has_computer: formData.has_computer
      });
      setIsAddingRoom(false);
    }
    setFormData({ name: '', type: '', capacity: '', has_projector: false, has_computer: false });
  };

  const handleEdit = (room: Room) => {
    setFormData({
      name: room.name,
      type: room.type,
      capacity: room.capacity.toString(),
      has_projector: room.has_projector,
      has_computer: room.has_computer
    });
    setEditingRoom(room.id);
    setIsAddingRoom(true);
  };

  const handleCancel = () => {
    setIsAddingRoom(false);
    setEditingRoom(null);
    setFormData({ name: '', type: '', capacity: '', has_projector: false, has_computer: false });
  };

  const getRoomIcon = (type: string) => {
    switch (type) {
      case 'lab':
        return <Computer className="h-4 w-4 text-purple-500" />;
      case 'auditorium':
        return <Users className="h-4 w-4 text-green-500" />;
      default:
        return <MapPin className="h-4 w-4 text-blue-500" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'lab':
        return 'bg-purple-100 text-purple-800';
      case 'auditorium':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Room Management</h2>
        <Button
          onClick={() => setIsAddingRoom(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Room</span>
        </Button>
      </div>

      {isAddingRoom && (
        <Card title={editingRoom ? "Edit Room" : "Add New Room"}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Room Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Room 101, Lab A, Main Auditorium"
                required
              />
              <Select
                label="Room Type"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                options={roomTypes}
                required
              />
              <Input
                label="Capacity"
                type="number"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                placeholder="e.g., 30, 50, 100"
                min="1"
                required
              />
            </div>
            
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Equipment</label>
              <div className="space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.has_projector}
                    onChange={(e) => setFormData({ ...formData, has_projector: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Monitor className="h-4 w-4 text-gray-500" />
                  <span className="text-sm">Has Projector</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.has_computer}
                    onChange={(e) => setFormData({ ...formData, has_computer: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Computer className="h-4 w-4 text-gray-500" />
                  <span className="text-sm">Has Computer/Lab Setup</span>
                </label>
              </div>
            </div>

            <div className="flex space-x-3">
              <Button type="submit">
                {editingRoom ? 'Update Room' : 'Add Room'}
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Rooms List">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Room</TableHeaderCell>
              <TableHeaderCell>Type</TableHeaderCell>
              <TableHeaderCell>Capacity</TableHeaderCell>
              <TableHeaderCell>Equipment</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.map((room) => (
              <TableRow key={room.id}>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    {getRoomIcon(room.type)}
                    <span className="font-medium">{room.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getTypeColor(room.type)}`}>
                    {room.type}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-1">
                    <Users className="h-4 w-4 text-gray-400" />
                    <span>{room.capacity}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    {room.has_projector && (
                      <Monitor className="h-4 w-4 text-green-500" title="Has Projector" />
                    )}
                    {room.has_computer && (
                      <Computer className="h-4 w-4 text-blue-500" title="Has Computer" />
                    )}
                    {!room.has_projector && !room.has_computer && (
                      <span className="text-xs text-gray-400">No equipment</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(room)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => onDeleteRoom(room.id)}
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