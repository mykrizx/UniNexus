import React, { useState, useEffect } from 'react';
import { User, Exam, Course, Module, Notification, Fee, Role } from '../types';
import { db } from '../services/database';
import { EXAMS } from '../services/mockData';

interface AdminDashboardProps {
  user: User;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  notifications: Notification[];
  fees: Fee[];
  allAttendanceData: Record<string, Record<string, { status: string, timeIn: string, timeOut: string }>>;
  setAllAttendanceData: React.Dispatch<React.SetStateAction<Record<string, Record<string, { status: string, timeIn: string, timeOut: string }>>>>;
  initialView?: 'debtors' | null;
  initialStudentId?: string | null;
  onClearInitialView?: () => void;
}

export default function AdminDashboard({ user, users, setUsers, notifications, fees, allAttendanceData, setAllAttendanceData, initialView, initialStudentId, onClearInitialView }: AdminDashboardProps) {
  // activeTab includes hidden views 'courses' and 'exams' accessed via dashboard cards
  const [activeTab, setActiveTab] = useState<'overview' | 'courses' | 'students' | 'exams' | 'import'>('overview');
  const [studentFilter, setStudentFilter] = useState<'all' | 'outstanding' | 'blocked'>('all');
  
  // Data States - Initialized from DB
  const [courses, setCourses] = useState<Course[]>(() => db.getCourses()); 
  const [modules, setModules] = useState<Module[]>(() => db.getModules());

  // Drill-down states for Student Management
  const [studentMgmtCourse, setStudentMgmtCourse] = useState<Course | null>(null);
  const [studentMgmtIntake, setStudentMgmtIntake] = useState<string | null>(null);
  
  // Drill-down states for Course Management
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [selectedModuleIntake, setSelectedModuleIntake] = useState<string | null>(null);

  // Drill-down states for Exam Management
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  
  // Current view's local slice of attendance (derived from props in effect)
  const [attendanceData, setAttendanceData] = useState<Record<string, { status: string, timeIn: string, timeOut: string }>>({});

  const [importStatus, setImportStatus] = useState<string>('');
  
  // MC Upload Modal State
  const [isMcModalOpen, setIsMcModalOpen] = useState(false);
  const [mcTargetStudentId, setMcTargetStudentId] = useState<string | null>(null);
  const [isMcUploading, setIsMcUploading] = useState(false);
  
  // Store ID to ensure we always pull the freshest user object from the 'users' prop
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isStudentProfileOpen, setIsStudentProfileOpen] = useState(false);

  // Add Course Modal State
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [newCourseData, setNewCourseData] = useState({ name: '', code: '', faculty: '' });

  // Add Module Modal State
  const [isAddModuleOpen, setIsAddModuleOpen] = useState(false);
  const [newModuleData, setNewModuleData] = useState({ name: '', code: '', credits: 3, leadInstructor: '' });

  // Derive the student object from the live users list
  const selectedStudent = selectedStudentId ? users.find(u => u.id === selectedStudentId) || null : null;

  // Persist Courses & Modules changes
  useEffect(() => {
      db.saveCourses(courses);
  }, [courses]);

  useEffect(() => {
      db.saveModules(modules);
  }, [modules]);

  // Handle external navigation intent
  useEffect(() => {
      if (initialStudentId) {
          const targetUser = users.find(u => u.id === initialStudentId);
          if (targetUser && targetUser.course && targetUser.intake) {
              setActiveTab('students');
              const targetCourse = courses.find(c => c.name === targetUser.course);
              if (targetCourse) {
                  setStudentMgmtCourse(targetCourse);
                  setStudentMgmtIntake(targetUser.intake);
                  setSelectedStudentId(initialStudentId);
                  setIsStudentProfileOpen(true);
              }
          }
          if (onClearInitialView) onClearInitialView();
      } else if (initialView === 'debtors') {
          setActiveTab('students');
          setStudentFilter('outstanding');
          if (onClearInitialView) onClearInitialView();
      }
  }, [initialView, initialStudentId, onClearInitialView]);

  // Initialize attendance data when an exam is selected
  useEffect(() => {
    if (selectedExam) {
        // Check if we have persisted data for this exam passed from props
        const persisted = allAttendanceData[selectedExam.id];
        
        if (persisted) {
            setAttendanceData(persisted);
        } else {
            // Generate initial if not exists
            const eligibleStudents = users.filter(u => u.role === 'STUDENT' && u.course === selectedExam.course && u.intake === selectedExam.intake);
            const initialData: Record<string, { status: string, timeIn: string, timeOut: string }> = {};
            
            eligibleStudents.forEach((student, i) => {
                // Generate deterministic initial state for demo purposes
                const statuses = ['Present', 'Present', 'Present', 'Absent', 'Pending'];
                const mockStatus = statuses[(student.id.charCodeAt(0) + i) % statuses.length];
                
                initialData[student.id] = {
                    status: mockStatus,
                    timeIn: mockStatus === 'Present' ? selectedExam.startTime : '-',
                    timeOut: mockStatus === 'Present' ? selectedExam.endTime : '-'
                };
            });
            setAttendanceData(initialData);
            // Save immediately to init DB for this exam via prop setter
            setAllAttendanceData(prev => ({...prev, [selectedExam.id]: initialData}));
        }
    }
  }, [selectedExam, users, allAttendanceData]); // Depend on allAttendanceData to receive updates from App

  const updateAttendanceStatus = (studentId: string, newStatus: string) => {
      if (!selectedExam) return;

      const updatedRecord = (prev: Record<string, { status: string, timeIn: string, timeOut: string }>) => {
          const currentRecord = prev[studentId] || { status: 'Pending', timeIn: '-', timeOut: '-' };
          let newTimeIn = currentRecord.timeIn;
          let newTimeOut = currentRecord.timeOut;

          // Auto-update times based on status change
          if (newStatus === 'Present') {
              if (newTimeIn === '-') newTimeIn = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false});
          } else if (['Absent', 'Pending', 'Barred', 'MC', 'Investigate'].includes(newStatus)) {
              newTimeIn = '-';
              newTimeOut = '-';
          }

          return {
              ...prev,
              [studentId]: {
                  status: newStatus,
                  timeIn: newTimeIn,
                  timeOut: newTimeOut
              }
          };
      };

      // Update via prop setter to ensure global state consistency
      setAllAttendanceData(all => {
          const prevExamData = all[selectedExam.id] || {};
          const newData = updatedRecord(prevExamData);
          return {
              ...all,
              [selectedExam.id]: newData
          };
      });
  };

  const handleAttendanceChange = (studentId: string, newStatus: string) => {
      if (newStatus === 'MC') {
          setMcTargetStudentId(studentId);
          setIsMcModalOpen(true);
          return;
      }
      updateAttendanceStatus(studentId, newStatus);
  };

  const handleMcUpload = (e: React.FormEvent) => {
      e.preventDefault();
      setIsMcUploading(true);
      // Simulate API upload delay
      setTimeout(() => {
          if (mcTargetStudentId) {
              updateAttendanceStatus(mcTargetStudentId, 'MC');
          }
          setIsMcUploading(false);
          setIsMcModalOpen(false);
          setMcTargetStudentId(null);
      }, 1500);
  };

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    setImportStatus('processing');
    setTimeout(() => {
        setImportStatus('success');
        setTimeout(() => setImportStatus(''), 3000);
    }, 1500);
  };

  const resetStudentMgmtDrillDown = () => {
      setStudentMgmtCourse(null);
      setStudentMgmtIntake(null);
      setSelectedStudentId(null);
  }

  const resetCourseDrillDown = () => {
      setSelectedModuleIntake(null);
      setSelectedModule(null);
      setSelectedCourse(null);
  }

  const resetExamDrillDown = () => {
      setSelectedExam(null);
      setAttendanceData({});
  }

  const getFilteredStudents = () => {
      let filtered = users.filter(u => u.role === 'STUDENT');
      
      // Apply Hierarchy Filters
      if (studentMgmtCourse) {
          filtered = filtered.filter(u => u.course === studentMgmtCourse.name);
      }
      if (studentMgmtIntake) {
          filtered = filtered.filter(u => u.intake === studentMgmtIntake);
      }

      // Apply Status Filters
      if (studentFilter === 'blocked') {
          filtered = filtered.filter(u => u.isBlocked);
      } else if (studentFilter === 'outstanding') {
          filtered = filtered.filter(u => {
              const studentFees = fees.filter(f => f.studentId === u.id);
              return studentFees.some(f => f.status !== 'Paid');
          });
      }
      
      return filtered;
  };

  const getFeeStatus = (targetId: string) => {
      if (!targetId) return { status: 'Paid', amount: 0, color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-100' };

      const studentFees = fees.filter(f => f.studentId === targetId);
      const outstanding = studentFees.filter(f => f.status !== 'Paid');
      const totalOutstanding = outstanding.reduce((acc, curr) => acc + curr.amount, 0);
      
      return {
          status: totalOutstanding > 0 ? 'Outstanding' : 'Paid',
          amount: totalOutstanding,
          color: totalOutstanding > 0 ? 'text-red-600' : 'text-green-600',
          bgColor: totalOutstanding > 0 ? 'bg-red-50 dark:bg-red-900/20' : 'bg-green-50 dark:bg-green-900/20',
          borderColor: totalOutstanding > 0 ? 'border-red-100 dark:border-red-900/30' : 'border-green-100 dark:border-green-900/30'
      };
  };

  const toggleBlockUser = (studentId: string) => {
      const targetUser = users.find(u => u.id === studentId);
      if (!targetUser) return;
      
      const newStatus = !targetUser.isBlocked;
      setUsers(prevUsers => prevUsers.map(u => u.id === studentId ? { ...u, isBlocked: newStatus } : u));
  };

  const outstandingDebtors = users.filter(u => u.role === 'STUDENT' && fees.filter(f => f.studentId === u.id).some(f => f.status !== 'Paid'));
  const hasUnblockedOutstanding = outstandingDebtors.some(u => !u.isBlocked);
  const showBlockAllButton = studentFilter === 'outstanding' && outstandingDebtors.length > 0;

  const handleToggleAllOutstanding = () => {
      if (outstandingDebtors.length === 0) return;

      if (hasUnblockedOutstanding) {
          const idsToBlock = new Set(outstandingDebtors.map(u => u.id));
          setUsers(prevUsers => prevUsers.map(u => 
              idsToBlock.has(u.id) ? { ...u, isBlocked: true } : u
          ));
      } else {
          const idsToUnblock = new Set(outstandingDebtors.map(u => u.id));
          setUsers(prevUsers => prevUsers.map(u => 
              idsToUnblock.has(u.id) ? { ...u, isBlocked: false } : u
          ));
      }
  };

  const handleAddCourse = (e: React.FormEvent) => {
      e.preventDefault();
      const newCourse: Course = {
          id: `crs_${Date.now()}`,
          code: newCourseData.code.toUpperCase(),
          name: newCourseData.name,
          faculty: newCourseData.faculty,
          enrolledStudents: 0,
          status: 'Active'
      };
      setCourses([...courses, newCourse]);
      setIsAddCourseOpen(false);
      setNewCourseData({ name: '', code: '', faculty: '' });
  };

  const handleAddModule = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedCourse) return;

      const newModule: Module = {
          id: `mod_${Date.now()}`,
          courseId: selectedCourse.id,
          code: newModuleData.code.toUpperCase(),
          name: newModuleData.name,
          credits: Number(newModuleData.credits),
          leadInstructor: newModuleData.leadInstructor || 'Unassigned',
          intakes: [] 
      };
      setModules([...modules, newModule]);
      setIsAddModuleOpen(false);
      setNewModuleData({ name: '', code: '', credits: 3, leadInstructor: '' });
  };

  return (
    <div className="space-y-8 animate-[fadeIn_0.3s_ease-out]">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
           <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Admin Dashboard</h1>
           <p className="text-gray-500 dark:text-gray-400">Manage university resources</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 space-x-6 overflow-x-auto">
          {(['overview', 'students', 'import'] as const).map(tab => (
              <button
                  key={tab}
                  onClick={() => {
                      setActiveTab(tab);
                      if (tab === 'students') resetStudentMgmtDrillDown();
                      if (tab === 'overview') resetCourseDrillDown();
                  }}
                  className={`pb-3 text-sm font-bold uppercase tracking-wide whitespace-nowrap border-b-2 transition-colors ${
                      activeTab === tab 
                      ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400' 
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                  }`}
              >
                  {tab === 'overview' ? 'Overview' : tab}
              </button>
          ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-[fadeIn_0.3s_ease-out]">
              {/* Interactive Total Courses Card */}
              <div 
                  onClick={() => { setActiveTab('courses'); resetCourseDrillDown(); }}
                  className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all group"
              >
                  <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium uppercase group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Total Courses</h3>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{courses.length}</p>
                  <div className="flex justify-between items-center mt-1">
                      <p className="text-sm text-green-600 dark:text-green-400">Active</p>
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-medium group-hover:underline">Manage Curriculum →</span>
                  </div>
              </div>

              {/* Interactive Total Students Card */}
              <div 
                  onClick={() => { setActiveTab('students'); resetStudentMgmtDrillDown(); setStudentFilter('all'); }}
                  className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all group"
              >
                  <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium uppercase group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Total Students</h3>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{users.filter(u => u.role === 'STUDENT').length}</p>
                  <div className="flex justify-between items-center mt-1">
                      <p className="text-sm text-green-600 dark:text-green-400">Active Enrolled</p>
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-medium group-hover:underline">View All →</span>
                  </div>
              </div>

              {/* Interactive Exams Card */}
              <div 
                  onClick={() => { setActiveTab('exams'); resetExamDrillDown(); }}
                  className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all group"
              >
                  <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium uppercase group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Scheduled Exams</h3>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{EXAMS.length}</p>
                  <div className="flex justify-between items-center mt-1">
                      <p className="text-sm text-gray-500 dark:text-gray-400">Upcoming</p>
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-medium group-hover:underline">View Schedule →</span>
                  </div>
              </div>

              {/* Activity Section */}
              <div className="md:col-span-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
                      <h3 className="font-bold text-gray-800 dark:text-white">Recent Activity</h3>
                  </div>
                  <div className="divide-y divide-gray-100 dark:divide-gray-700">
                     {notifications.length > 0 ? (
                         notifications.slice(0, 3).map(n => (
                             <div key={n.id} className="p-4 flex gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                 <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${n.type === 'alert' ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                                 <div>
                                     <p className="text-sm font-medium text-gray-900 dark:text-white">{n.message}</p>
                                     <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{n.date}</p>
                                 </div>
                             </div>
                         ))
                     ) : (
                         <div className="p-6 text-center text-gray-500">No recent activity.</div>
                     )}
                  </div>
              </div>
          </div>
      )}

      {/* COURSES VIEW (Grid Layout) */}
      {activeTab === 'courses' && (
          <div className="animate-[fadeIn_0.3s_ease-out]">
              {selectedCourse ? (
                  selectedModule ? (
                      selectedModuleIntake ? (
                        // LEVEL 4: Student List for Module Intake
                        <div className="space-y-6">
                            {/* Breadcrumb Level 4 */}
                             <div className="flex items-center gap-2 text-sm mb-4">
                                <button onClick={() => setActiveTab('overview')} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">Dashboard</button>
                                <span className="text-gray-400">/</span>
                                <button onClick={resetCourseDrillDown} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">Courses</button>
                                <span className="text-gray-400">/</span>
                                <button onClick={() => {setSelectedModule(null); setSelectedModuleIntake(null)}} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">{selectedCourse.code}</button>
                                <span className="text-gray-400">/</span>
                                <button onClick={() => setSelectedModuleIntake(null)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">{selectedModule.code}</button>
                                <span className="text-gray-400">/</span>
                                <span className="font-bold text-gray-900 dark:text-white">Intake {selectedModuleIntake}</span>
                            </div>

                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">{selectedModule.name} - Students</h2>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm">Intake {selectedModuleIntake}</p>
                                </div>
                                <button onClick={() => setSelectedModuleIntake(null)} className="text-sm text-blue-600 hover:text-blue-800 font-medium">Back to Intakes</button>
                            </div>

                            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                                <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                                    <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 uppercase font-medium text-xs">
                                        <tr>
                                            <th className="px-6 py-3">Name</th>
                                            <th className="px-6 py-3">ID</th>
                                            <th className="px-6 py-3">Email</th>
                                            <th className="px-6 py-3">Fees Status</th>
                                            <th className="px-6 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {users.filter(u => u.role === 'STUDENT' && u.course === selectedCourse.name && u.intake === selectedModuleIntake).length > 0 ? 
                                            users.filter(u => u.role === 'STUDENT' && u.course === selectedCourse.name && u.intake === selectedModuleIntake).map(student => {
                                            const feeInfo = getFeeStatus(student.id);
                                            return (
                                                <tr 
                                                    key={student.id} 
                                                    onClick={() => { setSelectedStudentId(student.id); setIsStudentProfileOpen(true); }}
                                                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                                                >
                                                    <td className="px-6 py-4 flex items-center gap-3">
                                                        <div className="relative">
                                                            <img src={student.avatar} alt="" className="w-8 h-8 rounded-full bg-gray-200" />
                                                            {student.isBlocked && <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-600 border border-white rounded-full"></div>}
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className={`font-medium ${student.isBlocked ? 'text-gray-400' : 'text-gray-900 dark:text-white'}`}>{student.name}</span>
                                                            {student.isBlocked && <span className="text-[10px] text-red-500 font-bold uppercase tracking-wide">BLOCKED</span>}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 font-mono text-xs">{student.id.toUpperCase()}</td>
                                                    <td className="px-6 py-4">{student.email}</td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2 py-1 rounded text-xs font-bold border ${feeInfo.amount > 0 ? 'bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800' : 'bg-green-50 text-green-700 border-green-100 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800'}`}>
                                                            {feeInfo.status} {feeInfo.amount > 0 && `($${feeInfo.amount})`}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right text-blue-600 hover:underline">Manage</td>
                                                </tr>
                                            );
                                        }) : (
                                            <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No students found in this intake.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                      ) : (
                        // LEVEL 3: Intake List for Module
                        <div className="space-y-6">
                            {/* Breadcrumb Level 3 */}
                            <div className="flex items-center gap-2 text-sm mb-4">
                                <button onClick={() => setActiveTab('overview')} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">Dashboard</button>
                                <span className="text-gray-400">/</span>
                                <button onClick={resetCourseDrillDown} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">Courses</button>
                                <span className="text-gray-400">/</span>
                                <button onClick={() => setSelectedModule(null)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">{selectedCourse.code}</button>
                                <span className="text-gray-400">/</span>
                                <span className="font-bold text-gray-900 dark:text-white">{selectedModule.code}</span>
                            </div>

                            <div className="flex justify-between items-center mb-4">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">{selectedModule.name}</h2>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm">Select an intake to view students taking this module.</p>
                                </div>
                                <button onClick={() => setSelectedModule(null)} className="text-sm text-blue-600 hover:text-blue-800 font-medium">Back to Modules</button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {selectedModule.intakes.length > 0 ? selectedModule.intakes.map(intake => (
                                    <div 
                                      key={intake}
                                      onClick={() => setSelectedModuleIntake(intake)}
                                      className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer transition-all group text-center"
                                    >
                                        <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-bold text-sm mx-auto mb-3">
                                            {intake.substring(4)}
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">Intake {intake}</h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                            {users.filter(u => u.role === 'STUDENT' && u.course === selectedCourse.name && u.intake === intake).length} Students
                                        </p>
                                    </div>
                                )) : (
                                    <div className="col-span-full p-8 text-center bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                                        <p className="text-gray-500">No active intakes for this module.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                      )
                  ) : (
                      // LEVEL 2: Course Details (Modules)
                      <div className="space-y-6">
                          <div className="flex items-center gap-2 mb-4">
                              <button 
                                  onClick={() => setSelectedCourse(null)} 
                                  className="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white flex items-center text-sm font-medium"
                              >
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                                  Back to Courses
                              </button>
                              <span className="text-gray-300 dark:text-gray-600">|</span>
                              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{selectedCourse.name}</h2>
                              <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">{selectedCourse.code}</span>
                          </div>

                          <div className="flex justify-between items-center mb-4">
                              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Modules</h3>
                              <button 
                                onClick={() => setIsAddModuleOpen(true)}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors flex items-center"
                              >
                                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                                  Add Module
                              </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {modules.filter(m => m.courseId === selectedCourse.id).map(module => (
                                  <div 
                                    key={module.id} 
                                    onClick={() => setSelectedModule(module)}
                                    className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:border-blue-300 dark:hover:border-blue-500 cursor-pointer transition-colors group"
                                  >
                                      <div className="flex justify-between items-start mb-2">
                                          <div className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-bold px-2 py-1 rounded text-xs">
                                              {module.code}
                                          </div>
                                          <span className="text-xs text-gray-500 dark:text-gray-400">{module.credits} Credits</span>
                                      </div>
                                      <h4 className="font-bold text-gray-900 dark:text-white mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400">{module.name}</h4>
                                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Lead: {module.leadInstructor}</p>
                                      <div className="flex flex-wrap gap-1">
                                          {module.intakes.map(intake => (
                                              <span key={intake} className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded text-[10px]">
                                                  {intake}
                                              </span>
                                          ))}
                                      </div>
                                  </div>
                              ))}
                              {modules.filter(m => m.courseId === selectedCourse.id).length === 0 && (
                                  <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-gray-700 rounded-xl">
                                      No modules found for this course.
                                  </div>
                              )}
                          </div>
                      </div>
                  )
              ) : (
                  // LEVEL 1: All Courses
                  <div className="space-y-6">
                      {/* Breadcrumb for Courses View */}
                      <div className="flex items-center gap-2 text-sm">
                          <button 
                            onClick={() => setActiveTab('overview')}
                            className="text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                          >
                              Dashboard
                          </button>
                          <span className="text-gray-400">/</span>
                          <span className="font-bold text-gray-900 dark:text-white">Curriculum Management</span>
                      </div>

                      <div className="flex justify-between items-center mb-2">
                          <h2 className="text-xl font-bold text-gray-900 dark:text-white">All Courses</h2>
                          <button 
                            onClick={() => setIsAddCourseOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors flex items-center"
                          >
                              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                              Add Course
                          </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {courses.map(course => (
                              <div 
                                  key={course.id} 
                                  onClick={() => setSelectedCourse(course)}
                                  className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer transition-all group"
                              >
                                  <div className="flex justify-between items-start mb-4">
                                      <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center font-bold text-lg">
                                          {course.code}
                                      </div>
                                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${course.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                          {course.status}
                                      </span>
                                  </div>
                                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{course.name}</h3>
                                  <p className="text-sm text-gray-500 dark:text-gray-400">{course.faculty}</p>
                                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-sm">
                                      <span className="text-gray-600 dark:text-gray-300 font-medium">{course.enrolledStudents} Students</span>
                                      <span className="text-blue-600 dark:text-blue-400 font-medium flex items-center">
                                          Manage Modules <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                                      </span>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              )}
          </div>
      )}

      {/* EXAMS VIEW */}
      {activeTab === 'exams' && (
          <div className="animate-[fadeIn_0.3s_ease-out]">
              {/* ... (Existing Exam View Logic, only changes are state based) */}
              {selectedExam ? (
                  // LEVEL 2: EXAM DETAILS VIEW
                  <div className="space-y-6">
                      {/* Breadcrumb */}
                      <div className="flex items-center gap-2 text-sm mb-4">
                          <button onClick={() => setActiveTab('overview')} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">Dashboard</button>
                          <span className="text-gray-400">/</span>
                          <button onClick={resetExamDrillDown} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">Exam Schedule</button>
                          <span className="text-gray-400">/</span>
                          <span className="font-bold text-gray-900 dark:text-white">{selectedExam.subjectCode}</span>
                      </div>

                      {/* Header Card */}
                      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                              <div>
                                  <div className="flex items-center gap-3 mb-1">
                                      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedExam.subjectName}</h2>
                                      <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs font-bold px-2 py-1 rounded">{selectedExam.subjectCode}</span>
                                      <span className={`text-xs font-bold px-2 py-1 rounded border ${selectedExam.type === 'Final' ? 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800' : 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800'}`}>
                                          {selectedExam.type || 'Final Exam'}
                                      </span>
                                  </div>
                                  <p className="text-gray-500 dark:text-gray-400 flex items-center">
                                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                                      {selectedExam.venue}
                                  </p>
                              </div>
                              <button onClick={resetExamDrillDown} className="text-sm text-blue-600 hover:underline">Back to List</button>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
                              <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Date</p>
                                  <p className="font-medium text-gray-900 dark:text-white">{selectedExam.date}</p>
                              </div>
                              <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Time</p>
                                  <p className="font-medium text-gray-900 dark:text-white">{selectedExam.startTime} - {selectedExam.endTime}</p>
                              </div>
                              <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Duration</p>
                                  <p className="font-medium text-gray-900 dark:text-white">{selectedExam.duration}</p>
                              </div>
                              <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Intake</p>
                                  <p className="font-medium text-gray-900 dark:text-white">{selectedExam.course} ({selectedExam.intake})</p>
                              </div>
                          </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                          {/* Invigilators Section */}
                          <div className="lg:col-span-1 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                              <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                                  <svg className="w-5 h-5 mr-2 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                  Invigilators ({users.filter(u => u.role === 'TEACHER').slice(0, 2).length})
                              </h3>
                              <div className="space-y-4">
                                  {users.filter(u => u.role === 'TEACHER').slice(0, 2).map((teacher, idx) => (
                                      <div key={teacher.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                                          <img src={teacher.avatar} alt="" className="w-10 h-10 rounded-full border border-gray-200 dark:border-gray-600" />
                                          <div>
                                              <p className="font-bold text-sm text-gray-900 dark:text-white">{teacher.name}</p>
                                              <p className="text-xs text-gray-500 dark:text-gray-400">{idx === 0 ? 'Chief Invigilator' : 'Invigilator'}</p>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          </div>

                          {/* Student Attendance Section */}
                          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                              <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                                  <h3 className="font-bold text-gray-800 dark:text-white flex items-center">
                                      <svg className="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                                      Student Attendance ({users.filter(u => u.role === 'STUDENT' && u.course === selectedExam.course && u.intake === selectedExam.intake).length})
                                  </h3>
                                  <button className="text-xs bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 px-3 py-1.5 rounded-md font-medium transition-colors">Download List</button>
                              </div>
                              <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                                  <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 uppercase font-medium text-xs">
                                      <tr>
                                          <th className="px-6 py-3">Student</th>
                                          <th className="px-6 py-3">ID</th>
                                          <th className="px-6 py-3">Seat</th>
                                          <th className="px-6 py-3">Time In</th>
                                          <th className="px-6 py-3">Time Out</th>
                                          <th className="px-6 py-3 text-right">Status</th>
                                      </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                      {users.filter(u => u.role === 'STUDENT' && u.course === selectedExam.course && u.intake === selectedExam.intake).length > 0 ? (
                                          users.filter(u => u.role === 'STUDENT' && u.course === selectedExam.course && u.intake === selectedExam.intake).map((student, i) => {
                                              // Get attendance record from local state or fallback to default
                                              const record = attendanceData[student.id] || { status: 'Pending', timeIn: '-', timeOut: '-' };
                                              
                                              return (
                                                  <tr key={student.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                                      <td className="px-6 py-3 font-medium text-gray-900 dark:text-white flex items-center gap-3">
                                                          <img src={student.avatar} alt="" className="w-8 h-8 rounded-full bg-gray-200" />
                                                          {student.name}
                                                      </td>
                                                      <td className="px-6 py-3 font-mono text-xs">{student.id.toUpperCase()}</td>
                                                      <td className="px-6 py-3 font-mono text-xs font-bold text-gray-500">{(String.fromCharCode(65 + (i % 5))) + "-" + (Math.floor(i / 5) + 1)}</td>
                                                      <td className="px-6 py-3 font-mono text-xs text-gray-500">{record.timeIn}</td>
                                                      <td className="px-6 py-3 font-mono text-xs text-gray-500">{record.timeOut}</td>
                                                      <td className="px-6 py-3 text-right">
                                                          <select 
                                                              value={record.status}
                                                              onChange={(e) => handleAttendanceChange(student.id, e.target.value)}
                                                              className={`px-2 py-1 rounded text-xs font-bold border outline-none cursor-pointer appearance-none text-right ${
                                                                  record.status === 'Present' ? 'text-green-700 border-green-200 dark:text-green-300 dark:border-green-800 bg-green-50 dark:bg-green-900/30' :
                                                                  record.status === 'Absent' ? 'text-red-700 border-red-200 dark:text-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/30' :
                                                                  record.status === 'Barred' ? 'text-gray-800 border-gray-300 dark:text-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-gray-700' :
                                                                  record.status === 'MC' ? 'text-blue-700 border-blue-200 dark:text-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/30' :
                                                                  record.status === 'Investigate' ? 'text-orange-800 border-orange-200 dark:text-orange-300 dark:border-orange-800 bg-orange-100 dark:bg-orange-900/30' :
                                                                  'text-yellow-700 border-yellow-200 dark:text-yellow-300 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/30'
                                                              }`}
                                                          >
                                                              <option value="Present" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Present</option>
                                                              <option value="Absent" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Absent</option>
                                                              <option value="Barred" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Barred</option>
                                                              <option value="MC" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">MC</option>
                                                              <option value="Investigate" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Investigate</option>
                                                              <option value="Pending" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Pending</option>
                                                          </select>
                                                      </td>
                                                  </tr>
                                              );
                                          })
                                      ) : (
                                          <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">No students found enrolled in this intake.</td></tr>
                                      )}
                                  </tbody>
                              </table>
                          </div>
                      </div>
                  </div>
              ) : (
                  // LEVEL 1: EXAM LIST VIEW
                  <>
                      {/* Breadcrumb for Exams View */}
                      <div className="flex items-center gap-2 text-sm mb-6">
                          <button 
                            onClick={() => setActiveTab('overview')}
                            className="text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                          >
                              Dashboard
                          </button>
                          <span className="text-gray-400">/</span>
                          <span className="font-bold text-gray-900 dark:text-white">Exam Schedule</span>
                      </div>

                      <div className="flex justify-between items-center mb-6">
                          <div>
                              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Scheduled Examinations</h2>
                              <p className="text-sm text-gray-500 dark:text-gray-400">Manage upcoming examinations and venues.</p>
                          </div>
                          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors flex items-center">
                              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                              Schedule Exam
                          </button>
                      </div>

                      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                          <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                              <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 uppercase font-medium text-xs">
                                  <tr>
                                      <th className="px-6 py-3">Date & Time</th>
                                      <th className="px-6 py-3">Subject</th>
                                      <th className="px-6 py-3">Venue</th>
                                      <th className="px-6 py-3">Cohort</th>
                                      <th className="px-6 py-3 text-right">Actions</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                  {EXAMS.map(exam => (
                                      <tr 
                                        key={exam.id} 
                                        onClick={() => setSelectedExam(exam)}
                                        className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer"
                                      >
                                          <td className="px-6 py-4">
                                              <div className="font-bold text-gray-900 dark:text-white">{exam.date}</div>
                                              <div className="text-xs text-gray-500 dark:text-gray-400">{exam.startTime} - {exam.endTime}</div>
                                          </td>
                                          <td className="px-6 py-4">
                                              <div className="font-medium text-gray-900 dark:text-white">{exam.subjectName}</div>
                                              <div className="text-xs font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded inline-block mt-1">{exam.subjectCode}</div>
                                          </td>
                                          <td className="px-6 py-4">{exam.venue}</td>
                                          <td className="px-6 py-4 text-xs">
                                              <span className="block text-gray-900 dark:text-white font-medium truncate max-w-[150px]">{exam.course}</span>
                                              <span className="text-gray-500 dark:text-gray-400">Intake {exam.intake}</span>
                                          </td>
                                          <td className="px-6 py-4 text-right">
                                              <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium text-xs">View Details</button>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </>
              )}
          </div>
      )}

      {/* STUDENTS TAB and others remain mostly unchanged except leveraging new data props if needed */}
      {/* ... (Rest of component rendered above) ... */}
      
      {/* (Duplicate code omitted for brevity as mainly the hooks and initializers changed, structure is same) */}
      {/* Re-including the rest of the component logic for tabs that didn't change logic but need to be returned */}
      
      {/* STUDENTS TAB */}
      {activeTab === 'students' && (
          <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
              {/* Navigation Header */}
              <div className="flex items-center gap-2 text-sm">
                  <button 
                    onClick={() => setActiveTab('overview')}
                    className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                      Dashboard
                  </button>
                  <span className="text-gray-400">/</span>
                  <button 
                    onClick={resetStudentMgmtDrillDown}
                    className={`transition-colors ${!studentMgmtCourse ? 'font-bold text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                  >
                      Student Management
                  </button>
                  {studentMgmtCourse && (
                      <>
                          <span className="text-gray-400">/</span>
                          <button 
                            onClick={() => { setStudentMgmtIntake(null); setSelectedStudentId(null); }}
                            className={`transition-colors ${!studentMgmtIntake ? 'font-bold text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                          >
                              {studentMgmtCourse.code}
                          </button>
                      </>
                  )}
                  {studentMgmtIntake && (
                      <>
                          <span className="text-gray-400">/</span>
                          <span className="font-bold text-gray-900 dark:text-white">Intake {studentMgmtIntake}</span>
                      </>
                  )}
              </div>

              {/* LEVEL 1: COURSE LIST */}
              {!studentMgmtCourse && (
                  <div className="animate-[fadeIn_0.3s_ease-out]">
                      <div className="flex justify-between items-center mb-4">
                          <h2 className="text-xl font-bold text-gray-800 dark:text-white">Select a Course</h2>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {courses.map(course => (
                              <div 
                                key={course.id} 
                                onClick={() => setStudentMgmtCourse(course)}
                                className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer transition-all group"
                              >
                                  <div className="flex justify-between items-start mb-4">
                                      <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded text-xs font-bold">{course.code}</span>
                                      <span className="text-gray-400 dark:text-gray-500 hover:text-blue-600 transition-colors">
                                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                                      </span>
                                  </div>
                                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{course.name}</h3>
                                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{course.faculty}</p>
                                  
                                  <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center">
                                      <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                                          {users.filter(u => u.role === 'STUDENT' && u.course === course.name).length} Students
                                      </span>
                                      <span className="text-xs text-blue-600 dark:text-blue-400 font-bold group-hover:underline">View Intakes</span>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              {/* LEVEL 2: INTAKE LIST */}
              {studentMgmtCourse && !studentMgmtIntake && (
                  <div className="animate-[fadeIn_0.3s_ease-out]">
                      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-1">{studentMgmtCourse.name}</h2>
                      <p className="text-gray-500 dark:text-gray-400 mb-6">Select an intake to manage students</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                          {(() => {
                              const courseIntakes = Array.from(new Set(
                                  users
                                    .filter(u => u.role === 'STUDENT' && u.course === studentMgmtCourse.name && u.intake)
                                    .map(u => u.intake!)
                              )).sort().reverse();

                              if (courseIntakes.length === 0) {
                                  return (
                                      <div className="col-span-full p-8 text-center bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                                          <p className="text-gray-500">No students found in this course yet.</p>
                                          <button onClick={() => setActiveTab('import')} className="mt-2 text-blue-600 hover:underline text-sm font-bold">Import Students</button>
                                      </div>
                                  );
                              }

                              return courseIntakes.map(intake => {
                                  const count = users.filter(u => u.role === 'STUDENT' && u.course === studentMgmtCourse.name && u.intake === intake).length;
                                  return (
                                      <div 
                                        key={intake}
                                        onClick={() => setStudentMgmtIntake(intake)}
                                        className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer transition-all group text-center"
                                      >
                                          <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-bold text-sm mx-auto mb-3">
                                              {intake.substring(4)}
                                          </div>
                                          <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">Intake {intake}</h3>
                                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{count} Students</p>
                                      </div>
                                  );
                              });
                          })()}
                      </div>
                  </div>
              )}

              {/* LEVEL 3: STUDENT LIST */}
              {studentMgmtCourse && studentMgmtIntake && (
                  <div className="animate-[fadeIn_0.3s_ease-out]">
                      <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 mb-6">
                          <div>
                              <h2 className="text-xl font-bold text-gray-800 dark:text-white">Student List</h2>
                              <p className="text-gray-500 dark:text-gray-400 text-sm">{studentMgmtCourse.code} • Intake {studentMgmtIntake}</p>
                          </div>
                          
                          <div className="flex items-center gap-3">
                              <button 
                                onClick={() => setActiveTab('import')}
                                className="flex items-center bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-xs font-bold transition-colors shadow-sm"
                              >
                                  <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                                  Import
                              </button>

                              {showBlockAllButton && (
                                  <button 
                                    onClick={handleToggleAllOutstanding}
                                    className={`flex items-center px-3 py-1.5 rounded-md text-xs font-bold transition-colors shadow-sm animate-[fadeIn_0.3s_ease-out] ${
                                        hasUnblockedOutstanding 
                                        ? 'bg-red-600 hover:bg-red-700 text-white' 
                                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                    }`}
                                  >
                                      {hasUnblockedOutstanding ? 'Block All Outstanding' : 'Unblock All Outstanding'}
                                  </button>
                              )}

                              <div className="flex bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg p-1">
                                  <button onClick={() => setStudentFilter('all')} className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${studentFilter === 'all' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>All</button>
                                  <button onClick={() => setStudentFilter('outstanding')} className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${studentFilter === 'outstanding' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>Outstanding</button>
                                  <button onClick={() => setStudentFilter('blocked')} className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${studentFilter === 'blocked' ? 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>Blocked</button>
                              </div>
                          </div>
                      </div>

                      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                          <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                              <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 uppercase font-medium text-xs">
                                  <tr>
                                      <th className="px-6 py-3">Name</th>
                                      <th className="px-6 py-3">ID</th>
                                      <th className="px-6 py-3">Email</th>
                                      <th className="px-6 py-3">Fees Status</th>
                                      <th className="px-6 py-3 text-right">Action</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                  {getFilteredStudents().length > 0 ? getFilteredStudents().map(student => {
                                      const feeInfo = getFeeStatus(student.id);
                                      const isSelected = selectedStudentId === student.id;
                                      return (
                                          <tr 
                                            key={student.id} 
                                            onClick={() => { setSelectedStudentId(student.id); setIsStudentProfileOpen(true); }}
                                            className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                                          >
                                              <td className="px-6 py-4 flex items-center gap-3">
                                                  <div className="relative">
                                                      <img src={student.avatar} alt="" className="w-8 h-8 rounded-full bg-gray-200" />
                                                      {student.isBlocked && <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-600 border border-white rounded-full"></div>}
                                                  </div>
                                                  <div className="flex flex-col">
                                                      <span className={`font-medium ${student.isBlocked ? 'text-gray-400' : 'text-gray-900 dark:text-white'}`}>{student.name}</span>
                                                      {student.isBlocked && <span className="text-[10px] text-red-500 font-bold uppercase tracking-wide">BLOCKED</span>}
                                                  </div>
                                              </td>
                                              <td className="px-6 py-4 font-mono text-xs">{student.id.toUpperCase()}</td>
                                              <td className="px-6 py-4">{student.email}</td>
                                              <td className="px-6 py-4">
                                                  <span className={`px-2 py-1 rounded text-xs font-bold border ${feeInfo.amount > 0 ? 'bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800' : 'bg-green-50 text-green-700 border-green-100 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800'}`}>
                                                      {feeInfo.status} {feeInfo.amount > 0 && `($${feeInfo.amount})`}
                                                  </span>
                                              </td>
                                              <td className="px-6 py-4 text-right text-blue-600 hover:underline">Manage</td>
                                          </tr>
                                      );
                                  }) : (
                                      <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No students found matching filters.</td></tr>
                                  )}
                              </tbody>
                          </table>
                      </div>
                  </div>
              )}
          </div>
      )}

      {/* Import View */}
      {activeTab === 'import' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center animate-[fadeIn_0.3s_ease-out]">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Import Students</h2>
                <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-8">Upload a CSV or Excel file to bulk add students to a course intake.</p>
                
                <div className="max-w-md mx-auto border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer bg-gray-50 dark:bg-gray-900/50">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Drag and drop your file here, or click to browse</p>
                    <p className="text-xs text-gray-400 mt-2">Supported formats: .csv, .xlsx</p>
                </div>
                
                <button onClick={() => setActiveTab('students')} className="mt-6 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 text-sm font-medium">
                    Cancel and return to list
                </button>
          </div>
      )}

      {/* STUDENT PROFILE MODAL - Same as before but with logic for rendering */}
      {isStudentProfileOpen && selectedStudent && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-[fadeIn_0.2s_ease-out]">
                  <div className="bg-white dark:bg-gray-800 p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-start">
                      <div className="flex items-center gap-4">
                          <div className="relative">
                              <img 
                                src={selectedStudent.avatar} 
                                alt="" 
                                className={`w-16 h-16 rounded-full border-4 border-gray-100 dark:border-gray-700 bg-gray-200 object-cover ${selectedStudent.isBlocked ? 'grayscale opacity-50' : ''}`} 
                              />
                              {selectedStudent.isBlocked && (
                                  <div className="absolute inset-0 flex items-center justify-center">
                                      <svg className="w-8 h-8 text-gray-700 dark:text-gray-300 drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                                  </div>
                              )}
                          </div>
                          
                          <div>
                              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                  {selectedStudent.name}
                              </h2>
                              <div className="flex items-center gap-2 mt-1">
                                  <p className="text-gray-500 dark:text-gray-400 text-sm">{selectedStudent.email}</p>
                                  <span className="text-gray-300 dark:text-gray-600">•</span>
                                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${selectedStudent.isBlocked ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'}`}>
                                      {selectedStudent.isBlocked ? 'Blocked' : 'Active'}
                                  </span>
                              </div>
                              <p className="text-xs text-gray-400 font-mono mt-1">{selectedStudent.id.toUpperCase()}</p>
                          </div>
                      </div>
                      <button onClick={() => setIsStudentProfileOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                      </button>
                  </div>

                  <div className="p-6 space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                          <div className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Course</p>
                              <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedStudent.course || 'N/A'}</p>
                          </div>
                          <div className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Intake</p>
                              <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedStudent.intake || 'N/A'}</p>
                          </div>
                      </div>

                      {(() => {
                          const feeInfo = getFeeStatus(selectedStudent.id);
                          return (
                              <>
                                  <div className={`p-4 rounded-xl border ${feeInfo.amount > 0 ? 'bg-red-50 border-red-100 dark:bg-red-900/10 dark:border-red-900/30' : 'bg-green-50 border-green-100 dark:bg-green-900/10 dark:border-green-900/30'}`}>
                                      <div className="flex justify-between items-center mb-1">
                                          <p className={`text-sm font-bold uppercase tracking-wide ${feeInfo.amount > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>Financial Status</p>
                                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${feeInfo.amount > 0 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'}`}>{feeInfo.status}</span>
                                      </div>
                                      <p className="text-2xl font-bold text-gray-900 dark:text-white">${feeInfo.amount.toFixed(2)}</p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total Outstanding Amount</p>
                                  </div>

                                  {feeInfo.status !== 'Paid' && (
                                      <div>
                                          <p className="text-sm font-bold text-gray-900 dark:text-white mb-3">Account Actions</p>
                                          <button 
                                              onClick={() => toggleBlockUser(selectedStudent.id)}
                                              className={`w-full py-3 rounded-xl font-bold transition-all shadow-sm flex items-center justify-center gap-2 ${
                                                  selectedStudent.isBlocked 
                                                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                                                  : 'bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-400 dark:border-red-800'
                                              }`}
                                          >
                                              {selectedStudent.isBlocked ? 'Unblock Account' : 'Block Account'}
                                          </button>
                                      </div>
                                  )}
                              </>
                          );
                      })()}
                  </div>
              </div>
          </div>
      )}

      {/* MC Upload Modal */}
      {isMcModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-[fadeIn_0.2s_ease-out]">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Upload Medical Certificate</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                      Please upload the MC file to mark student {mcTargetStudentId ? users.find(u => u.id === mcTargetStudentId)?.name : ''} as 'MC'.
                  </p>
                  
                  <form onSubmit={handleMcUpload}>
                      <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center hover:border-blue-500 dark:hover:border-blue-400 transition-colors bg-gray-50 dark:bg-gray-900/50 mb-6">
                          <svg className="w-10 h-10 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                          <label className="block text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                              <span>Choose a file</span>
                              <input type="file" className="sr-only" required />
                          </label>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">PDF, JPG, or PNG up to 5MB</p>
                      </div>

                      <div className="flex justify-end gap-3">
                          <button 
                            type="button" 
                            onClick={() => { setIsMcModalOpen(false); setMcTargetStudentId(null); }}
                            className="px-4 py-2 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-sm"
                          >
                              Cancel
                          </button>
                          <button 
                            type="submit" 
                            disabled={isMcUploading}
                            className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-sm text-sm flex items-center"
                          >
                              {isMcUploading ? (
                                  <>
                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    Uploading...
                                  </>
                              ) : 'Upload & Verify'}
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Add Course Modal */}
      {isAddCourseOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-[fadeIn_0.2s_ease-out]">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Add New Course</h2>
                  <form onSubmit={handleAddCourse} className="space-y-4">
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Course Code</label>
                          <input 
                            type="text" 
                            required 
                            value={newCourseData.code} 
                            onChange={e => setNewCourseData({...newCourseData, code: e.target.value})} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors uppercase" 
                            placeholder="e.g. BCS" 
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Course Name</label>
                          <input 
                            type="text" 
                            required 
                            value={newCourseData.name} 
                            onChange={e => setNewCourseData({...newCourseData, name: e.target.value})} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                            placeholder="e.g. Bachelor of Computer Science" 
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Faculty</label>
                          <input 
                            type="text" 
                            required 
                            value={newCourseData.faculty} 
                            onChange={e => setNewCourseData({...newCourseData, faculty: e.target.value})} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                            placeholder="e.g. Faculty of Computing" 
                          />
                      </div>

                      <div className="flex justify-end gap-3 mt-6">
                          <button type="button" onClick={() => setIsAddCourseOpen(false)} className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg font-medium">Cancel</button>
                          <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-sm">Create Course</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Add Module Modal */}
      {isAddModuleOpen && selectedCourse && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-[fadeIn_0.2s_ease-out]">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Add New Module</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">For {selectedCourse.name} ({selectedCourse.code})</p>
                  
                  <form onSubmit={handleAddModule} className="space-y-4">
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Module Code</label>
                          <input 
                            type="text" 
                            required 
                            value={newModuleData.code} 
                            onChange={e => setNewModuleData({...newModuleData, code: e.target.value})} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors uppercase" 
                            placeholder="e.g. IT205" 
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Module Name</label>
                          <input 
                            type="text" 
                            required 
                            value={newModuleData.name} 
                            onChange={e => setNewModuleData({...newModuleData, name: e.target.value})} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                            placeholder="e.g. Advanced Networking" 
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Credits</label>
                          <input 
                            type="number" 
                            required 
                            min="1"
                            max="20"
                            value={newModuleData.credits} 
                            onChange={e => setNewModuleData({...newModuleData, credits: parseInt(e.target.value)})} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Lead Instructor</label>
                          <select 
                            required
                            value={newModuleData.leadInstructor} 
                            onChange={e => setNewModuleData({...newModuleData, leadInstructor: e.target.value})} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors"
                          >
                              <option value="">Select Instructor</option>
                              {users.filter(u => u.role === 'TEACHER').map(t => (
                                  <option key={t.id} value={t.name}>{t.name}</option>
                              ))}
                          </select>
                      </div>

                      <div className="flex justify-end gap-3 mt-6">
                          <button type="button" onClick={() => setIsAddModuleOpen(false)} className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg font-medium">Cancel</button>
                          <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-sm">Add Module</button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
}