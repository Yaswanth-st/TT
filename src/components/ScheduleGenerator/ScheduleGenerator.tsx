import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { 
  Play, 
  Pause, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle, 
  Clock,
  Users,
  Building2,
  Zap
} from 'lucide-react';
import { Department, ScheduleGeneration, Conflict, FacultyWorkload } from '../../types';

interface ScheduleGeneratorProps {
  departments: Department[];
  onGenerateSchedule: (departmentIds: string[]) => Promise<{
    generation: ScheduleGeneration;
    conflicts: Conflict[];
    facultyWorkload: FacultyWorkload[];
  }>;
}

export function ScheduleGenerator({ departments, onGenerateSchedule }: ScheduleGeneratorProps) {
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastGeneration, setLastGeneration] = useState<ScheduleGeneration | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [facultyWorkload, setFacultyWorkload] = useState<FacultyWorkload[]>([]);
  const [generationProgress, setGenerationProgress] = useState(0);

  const handleDepartmentToggle = (departmentId: string) => {
    setSelectedDepartments(prev => 
      prev.includes(departmentId)
        ? prev.filter(id => id !== departmentId)
        : [...prev, departmentId]
    );
  };

  const handleSelectAll = () => {
    setSelectedDepartments(departments.map(d => d.id));
  };

  const handleClearAll = () => {
    setSelectedDepartments([]);
  };

  const handleGenerate = async () => {
    if (selectedDepartments.length === 0) return;
    
    setIsGenerating(true);
    setGenerationProgress(0);
    
    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => Math.min(prev + 10, 90));
      }, 200);
      
      const result = await onGenerateSchedule(selectedDepartments);
      
      clearInterval(progressInterval);
      setGenerationProgress(100);
      
      setLastGeneration(result.generation);
      setConflicts(result.conflicts);
      setFacultyWorkload(result.facultyWorkload);
      
    } catch (error) {
      console.error('Schedule generation failed:', error);
    } finally {
      setIsGenerating(false);
      setTimeout(() => setGenerationProgress(0), 2000);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50';
      case 'failed':
        return 'text-red-600 bg-red-50';
      case 'in_progress':
        return 'text-blue-600 bg-blue-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      case 'failed':
        return <AlertTriangle className="h-4 w-4" />;
      case 'in_progress':
        return <RefreshCw className="h-4 w-4 animate-spin" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Schedule Generator</h2>
          <p className="text-gray-600 mt-1">Generate optimized timetables for multiple departments</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            onClick={handleGenerate}
            disabled={selectedDepartments.length === 0 || isGenerating}
            className="flex items-center space-x-2"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                <span>Generate Schedule</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card title="Select Departments">
            <div className="space-y-4">
              <div className="flex space-x-2">
                <Button size="sm" variant="outline" onClick={handleSelectAll}>
                  Select All
                </Button>
                <Button size="sm" variant="outline" onClick={handleClearAll}>
                  Clear All
                </Button>
              </div>
              
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {departments.map((department) => (
                  <label
                    key={department.id}
                    className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDepartments.includes(department.id)}
                      onChange={() => handleDepartmentToggle(department.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Building2 className="h-4 w-4 text-gray-400" />
                        <span className="font-medium text-gray-900">{department.name}</span>
                      </div>
                      <p className="text-sm text-gray-500">{department.code}</p>
                    </div>
                  </label>
                ))}
              </div>
              
              <div className="text-sm text-gray-600">
                {selectedDepartments.length} of {departments.length} departments selected
              </div>
            </div>
          </Card>

          {isGenerating && (
            <Card title="Generation Progress" className="mt-4">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>{generationProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${generationProgress}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500">
                  Analyzing constraints and optimizing schedules...
                </p>
              </div>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          {lastGeneration && (
            <Card title="Generation Results">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(lastGeneration.status)}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(lastGeneration.status)}`}>
                      {lastGeneration.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">
                    {new Date(lastGeneration.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{lastGeneration.total_entries}</div>
                    <div className="text-xs text-blue-600">Total Entries</div>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">{lastGeneration.conflicts_count}</div>
                    <div className="text-xs text-red-600">Conflicts</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{lastGeneration.generation_time}s</div>
                    <div className="text-xs text-green-600">Generation Time</div>
                  </div>
                  <div className="text-center p-3 bg-purple-50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">{selectedDepartments.length}</div>
                    <div className="text-xs text-purple-600">Departments</div>
                  </div>
                </div>

                {lastGeneration.error_message && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center space-x-2 text-red-800">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="font-medium">Generation Error</span>
                    </div>
                    <p className="text-sm text-red-700 mt-1">{lastGeneration.error_message}</p>
                  </div>
                )}
              </div>
            </Card>
          )}

          {conflicts.length > 0 && (
            <Card title="Conflicts Detected">
              <div className="space-y-3">
                {conflicts.slice(0, 5).map((conflict) => (
                  <div key={conflict.id} className="p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                        conflict.severity === 'critical' ? 'bg-red-100 text-red-800' :
                        conflict.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                        conflict.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {conflict.severity}
                      </span>
                      <span className="text-xs text-gray-500">
                        {conflict.type.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-gray-900 mb-2">{conflict.description}</p>
                    <p className="text-xs text-gray-600">{conflict.suggested_solution}</p>
                  </div>
                ))}
                {conflicts.length > 5 && (
                  <p className="text-sm text-gray-500 text-center">
                    And {conflicts.length - 5} more conflicts...
                  </p>
                )}
              </div>
            </Card>
          )}

          {facultyWorkload.length > 0 && (
            <Card title="Faculty Workload Summary">
              <div className="space-y-3">
                {facultyWorkload.slice(0, 5).map((workload) => (
                  <div key={workload.faculty_id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{workload.faculty_name}</p>
                      <p className="text-sm text-gray-500">{workload.department}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">{workload.total_hours} hours</p>
                      <p className="text-xs text-gray-500">{workload.utilization_percentage}% utilization</p>
                    </div>
                  </div>
                ))}
                {facultyWorkload.length > 5 && (
                  <p className="text-sm text-gray-500 text-center">
                    And {facultyWorkload.length - 5} more faculty members...
                  </p>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}