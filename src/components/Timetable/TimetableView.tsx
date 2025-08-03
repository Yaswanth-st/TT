import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { RefreshCw, Download, AlertTriangle, CheckCircle } from 'lucide-react';
import { Class, TimetableEntry, ConflictResolution } from '../../types';

interface TimetableViewProps {
  classes: Class[];
  timetableData: TimetableEntry[];
  conflicts: ConflictResolution[];
  onGenerateTimetable: (classId: string) => void;
  onExportTimetable: (classId: string) => void;
}

export function TimetableView({ 
  classes, 
  timetableData, 
  conflicts, 
  onGenerateTimetable, 
  onExportTimetable 
}: TimetableViewProps) {
  const [selectedClass, setSelectedClass] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const periods = [1, 2, 3, 4, 5, 6, 7, 8];

  const handleGenerate = async () => {
    if (!selectedClass) return;
    setIsGenerating(true);
    await onGenerateTimetable(selectedClass);
    setIsGenerating(false);
  };

  const getClassTimetable = () => {
    if (!selectedClass) return [];
    return timetableData.filter(entry => entry.class_id === selectedClass);
  };

  const getTimetableEntry = (day: string, period: number) => {
    const classTimetable = getClassTimetable();
    return classTimetable.find(entry => 
      entry.day.toLowerCase() === day.toLowerCase() && entry.period === period
    );
  };

  const getConflictForEntry = (entry: TimetableEntry) => {
    return conflicts.find(conflict => 
      conflict.affected_entries.some(affected => affected.id === entry.id)
    );
  };

  const classOptions = classes.map(cls => ({
    value: cls.id,
    label: cls.name
  }));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Timetable Management</h2>
        <div className="flex items-center space-x-3">
          {conflicts.length > 0 && (
            <div className="flex items-center space-x-2 text-sm text-red-600">
              <AlertTriangle className="h-4 w-4" />
              <span>{conflicts.length} conflicts detected</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card title="Generate Timetable" className="lg:col-span-1">
          <div className="space-y-4">
            <Select
              label="Select Class"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              options={classOptions}
            />
            <Button
              onClick={handleGenerate}
              disabled={!selectedClass || isGenerating}
              className="w-full flex items-center justify-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Generating...' : 'Generate Timetable'}</span>
            </Button>
            {selectedClass && (
              <Button
                variant="outline"
                onClick={() => onExportTimetable(selectedClass)}
                className="w-full flex items-center justify-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Export PDF</span>
              </Button>
            )}
          </div>

          {conflicts.length > 0 && (
            <div className="mt-6 space-y-3">
              <h4 className="font-medium text-red-800">Conflicts</h4>
              {conflicts.slice(0, 3).map((conflict, index) => (
                <div key={index} className="p-3 bg-red-50 rounded-lg text-sm">
                  <p className="font-medium text-red-800">{conflict.type.replace('_', ' ')}</p>
                  <p className="text-red-700 text-xs mt-1">{conflict.description}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="lg:col-span-3">
          {selectedClass ? (
            <Card title={`Timetable - ${classes.find(c => c.id === selectedClass)?.name}`}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Period
                      </th>
                      {days.map((day) => (
                        <th key={day} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {periods.map((period) => (
                      <tr key={period}>
                        <td className="px-4 py-4 text-sm font-medium text-gray-900">
                          Period {period}
                        </td>
                        {days.map((day) => {
                          const entry = getTimetableEntry(day, period);
                          const conflict = entry ? getConflictForEntry(entry) : null;
                          
                          return (
                            <td key={`${day}-${period}`} className="px-4 py-4">
                              {entry ? (
                                <div className={`p-3 rounded-lg text-sm ${
                                  conflict ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'
                                }`}>
                                  <div className="font-medium text-gray-900">
                                    {entry.subject?.name}
                                  </div>
                                  <div className="text-xs text-gray-600 mt-1">
                                    {entry.teacher?.name}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {entry.room?.name}
                                  </div>
                                  {conflict && (
                                    <div className="flex items-center mt-2 text-xs text-red-600">
                                      <AlertTriangle className="h-3 w-3 mr-1" />
                                      Conflict
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-center">
                                  <span className="text-xs text-gray-400">Free</span>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <Card>
              <div className="text-center py-12">
                <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Class</h3>
                <p className="text-gray-500">Choose a class from the sidebar to view or generate its timetable.</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}