import React from 'react';
import { Card } from '../ui/Card';
import { 
  Building2, 
  Users, 
  BookOpen, 
  UserCheck, 
  MapPin, 
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp
} from 'lucide-react';
import { DashboardStats } from '../../types';

interface AdminDashboardProps {
  stats: DashboardStats;
}

export function AdminDashboard({ stats }: AdminDashboardProps) {
  const statCards = [
    {
      title: 'Departments',
      value: stats.total_departments,
      icon: Building2,
      color: 'bg-blue-500',
      change: '+2 this month'
    },
    {
      title: 'Classes',
      value: stats.total_classes,
      icon: Users,
      color: 'bg-green-500',
      change: '+5 this semester'
    },
    {
      title: 'Subjects',
      value: stats.total_subjects,
      icon: BookOpen,
      color: 'bg-purple-500',
      change: '+8 this year'
    },
    {
      title: 'Faculty Members',
      value: stats.total_faculty,
      icon: UserCheck,
      color: 'bg-indigo-500',
      change: '+3 this month'
    },
    {
      title: 'Classrooms',
      value: stats.total_classrooms,
      icon: MapPin,
      color: 'bg-orange-500',
      change: 'All operational'
    },
    {
      title: 'Active Schedules',
      value: stats.active_schedules,
      icon: Calendar,
      color: 'bg-teal-500',
      change: `${stats.success_rate}% success rate`
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome to Smart Timetable Scheduler</p>
        </div>
        <div className="flex items-center space-x-4">
          {stats.pending_conflicts > 0 ? (
            <div className="flex items-center space-x-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              <span className="text-sm font-medium">{stats.pending_conflicts} conflicts pending</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <span className="text-sm font-medium">All systems operational</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{stat.change}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Recent Activities">
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Schedule generated for Computer Science</p>
                <p className="text-xs text-gray-500">2 minutes ago</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">New faculty member added: Dr. Sarah Johnson</p>
                <p className="text-xs text-gray-500">15 minutes ago</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Classroom Lab-201 marked for maintenance</p>
                <p className="text-xs text-gray-500">1 hour ago</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Conflict resolved in Mechanical Engineering</p>
                <p className="text-xs text-gray-500">3 hours ago</p>
              </div>
            </div>
          </div>
        </Card>

        <Card title="System Performance">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Schedule Generation Success Rate</span>
              <span className="text-sm font-medium text-green-600">{stats.success_rate}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full" 
                style={{ width: `${stats.success_rate}%` }}
              ></div>
            </div>
            
            <div className="flex items-center justify-between mt-4">
              <span className="text-sm text-gray-600">Average Generation Time</span>
              <span className="text-sm font-medium text-blue-600">2.3 seconds</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Faculty Utilization</span>
              <span className="text-sm font-medium text-purple-600">87%</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Classroom Utilization</span>
              <span className="text-sm font-medium text-orange-600">92%</span>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left">
            <Calendar className="h-8 w-8 text-blue-600 mb-2" />
            <h3 className="font-medium text-gray-900">Generate All Schedules</h3>
            <p className="text-sm text-gray-600">Create timetables for all departments</p>
          </button>
          
          <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left">
            <AlertTriangle className="h-8 w-8 text-amber-600 mb-2" />
            <h3 className="font-medium text-gray-900">Resolve Conflicts</h3>
            <p className="text-sm text-gray-600">Review and fix scheduling conflicts</p>
          </button>
          
          <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left">
            <TrendingUp className="h-8 w-8 text-green-600 mb-2" />
            <h3 className="font-medium text-gray-900">View Analytics</h3>
            <p className="text-sm text-gray-600">Analyze scheduling patterns and efficiency</p>
          </button>
        </div>
      </Card>
    </div>
  );
}