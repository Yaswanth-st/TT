import React from 'react';
import { Card } from '../ui/Card';
import { Users, BookOpen, MapPin, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';

interface DashboardProps {
  stats: {
    totalClasses: number;
    totalSubjects: number;
    totalTeachers: number;
    totalRooms: number;
    conflictsCount: number;
    generatedTimetables: number;
  };
}

export function Dashboard({ stats }: DashboardProps) {
  const statCards = [
    {
      title: 'Total Classes',
      value: stats.totalClasses,
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      title: 'Total Subjects',
      value: stats.totalSubjects,
      icon: BookOpen,
      color: 'bg-green-500',
    },
    {
      title: 'Total Teachers',
      value: stats.totalTeachers,
      icon: Users,
      color: 'bg-purple-500',
    },
    {
      title: 'Total Rooms',
      value: stats.totalRooms,
      icon: MapPin,
      color: 'bg-indigo-500',
    },
    {
      title: 'Generated Timetables',
      value: stats.generatedTimetables,
      icon: Calendar,
      color: 'bg-emerald-500',
    },
    {
      title: 'Active Conflicts',
      value: stats.conflictsCount,
      icon: AlertTriangle,
      color: 'bg-red-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <CheckCircle className="h-4 w-4 text-green-500" />
          <span>System Status: Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="relative overflow-hidden">
              <div className="flex items-center">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Recent Activities">
          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-sm">
              <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-600">Timetable generated for Class 10-A</span>
              <span className="text-gray-400">2 minutes ago</span>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
              <span className="text-gray-600">New teacher assigned: Dr. Smith</span>
              <span className="text-gray-400">15 minutes ago</span>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <div className="h-2 w-2 bg-orange-500 rounded-full"></div>
              <span className="text-gray-600">Room conflict resolved: Lab-101</span>
              <span className="text-gray-400">1 hour ago</span>
            </div>
          </div>
        </Card>

        <Card title="System Alerts">
          <div className="space-y-4">
            {stats.conflictsCount > 0 && (
              <div className="flex items-center space-x-3 p-3 bg-red-50 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <div>
                  <p className="text-sm font-medium text-red-800">
                    {stats.conflictsCount} scheduling conflicts detected
                  </p>
                  <p className="text-xs text-red-600">Review and resolve conflicts</p>
                </div>
              </div>
            )}
            <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm font-medium text-green-800">All systems operational</p>
                <p className="text-xs text-green-600">Timetable generation ready</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}