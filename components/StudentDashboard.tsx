import React, { useState, useEffect } from 'react';
import { User, ClassSession, Exam, Fee, ExamStatus, Assignment } from '../types';
import { CLASSES, EXAMS, ASSIGNMENTS } from '../services/mockData';

interface StudentDashboardProps {
  user: User;
}

export default function StudentDashboard({ user }: StudentDashboardProps) {
  // Navigation State
  const [view, setView] = useState<'dashboard' | 'class-details' | 'all-assignments'>('dashboard');
  const [detailClass, setDetailClass] = useState<ClassSession | null>(null);
  
  // Assignment View State
  const [assignmentTab, setAssignmentTab] = useState<'Pending' | 'Late' | 'Completed'>('Pending');

  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // New State for Class Interaction
  const [classCheckInTarget, setClassCheckInTarget] = useState<ClassSession | null>(null);
  const [classMaterialsTarget, setClassMaterialsTarget] = useState<ClassSession | null>(null); // For Modal (Recent)

  // Track checked-in classes locally for this session
  const [checkedInClasses, setCheckedInClasses] = useState<string[]>([]);

  // Local state for the interactive modal (Exam/Class Attendance)
  const [attendanceState, setAttendanceState] = useState<{
    status: 'Present' | 'Absent' | 'Pending';
    signInTime: string | undefined;
    signOutTime: string | undefined;
    isScanning: boolean;
  }>({ status: 'Pending', signInTime: undefined, signOutTime: undefined, isScanning: false });

  // Update time every minute to keep status accurate
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // When opening an exam, initialize local state
  useEffect(() => {
    if (selectedExam) {
        const status = getExamStatus(selectedExam.date, selectedExam.startTime, selectedExam.endTime);
        const isDemoOngoing = status === ExamStatus.ONGOING;

        setAttendanceState({
            status: isDemoOngoing ? 'Pending' : selectedExam.attendanceStatus, 
            signInTime: selectedExam.signInTime,
            signOutTime: selectedExam.signOutTime,
            isScanning: false
        });
    }
  }, [selectedExam]);

  // Handle Class Check-in Button Click
  const openClassCheckIn = (e: React.MouseEvent, cls: ClassSession) => {
      e.stopPropagation();
      setClassCheckInTarget(cls);
      // Reset attendance state for the fresh modal
      setAttendanceState({ 
          status: 'Pending', 
          signInTime: undefined, 
          signOutTime: undefined, 
          isScanning: false 
      });
  };

  // Open Modal for Recent Uploads (Book Icon)
  const openRecentMaterials = (e: React.MouseEvent, cls: ClassSession) => {
      e.stopPropagation();
      setClassMaterialsTarget(cls);
  };

  // Open Full Page for All Materials (Title Click)
  const openAllMaterials = (e: React.MouseEvent, cls: ClassSession) => {
      e.stopPropagation(); // Stop bubbling
      setDetailClass(cls);
      setView('class-details');
  };

  // Shared Logic for SignIn (Used for both Exams and Classes)
  const handleSignIn = (isClass = false) => {
      setAttendanceState(prev => ({ ...prev, isScanning: true }));
      // Simulate NFC Delay
      setTimeout(() => {
          const nowStr = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false});
          setAttendanceState({
              status: 'Present',
              signInTime: nowStr,
              signOutTime: undefined,
              isScanning: false
          });
          
          // If this is a class check-in, update the global dashboard state
          if (isClass && classCheckInTarget) {
              setCheckedInClasses(prev => [...prev, classCheckInTarget.id]);
          }
      }, 2000);
  };

  const handleSignOut = () => {
      setAttendanceState(prev => ({ ...prev, isScanning: true }));
      setTimeout(() => {
          const nowStr = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false});
          setAttendanceState(prev => ({
              ...prev,
              signOutTime: nowStr,
              isScanning: false
          }));
      }, 1500);
  };

  // Determine "today" based on real day of week, or default to Monday for demo if weekend
  const realDay = currentTime.toLocaleDateString('en-US', { weekday: 'long' });
  const displayDay = ['Saturday', 'Sunday'].includes(realDay) ? 'Monday' : realDay;

  const todaysClasses = CLASSES.filter(c => c.dayOfWeek === displayDay);

  // Show all exams (history + upcoming) so user can see details for completed ones
  const displayedExams = EXAMS.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const getExamStatus = (dateStr: string, startTime: string, endTime: string): ExamStatus => {
      // Use local date string instead of UTC
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;

      if (dateStr < todayStr) return ExamStatus.COMPLETED;
      if (dateStr > todayStr) return ExamStatus.UPCOMING;
      
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);
      const startDate = new Date(); startDate.setHours(startH, startM, 0);
      const endDate = new Date(); endDate.setHours(endH, endM, 0);
      
      if (now < startDate) return ExamStatus.UPCOMING; 
      if (now >= startDate && now <= endDate) return ExamStatus.ONGOING;
      return ExamStatus.COMPLETED; 
  }

  const getClassTimeStatus = (startTime: string, endTime: string) => {
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);
      const now = new Date();
      const start = new Date(); start.setHours(startH, startM, 0);
      const end = new Date(); end.setHours(endH, endM, 0);
      
      if (now < start) return 'UPCOMING';
      if (now >= start && now <= end) return 'ONGOING';
      return 'COMPLETED';
  };

  const getClassProgress = (startTime: string, endTime: string) => {
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);
      const now = new Date();
      const start = new Date(); start.setHours(startH, startM, 0);
      const end = new Date(); end.setHours(endH, endM, 0);
      const totalDuration = end.getTime() - start.getTime();
      const elapsed = now.getTime() - start.getTime();
      return Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
  };

  const getSessionLabel = (startTime: string) => {
    const hour = parseInt(startTime.split(':')[0], 10);
    return hour < 12 ? 'Morning Session' : 'Afternoon Session';
  };

  const getStatusBadgeStyles = (status: ExamStatus) => {
    switch (status) {
        case ExamStatus.ONGOING: 
            return {
                container: 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800',
                text: 'text-red-700 dark:text-red-300',
                label: 'LIVE',
                dot: 'bg-red-500 animate-pulse'
            };
        case ExamStatus.UPCOMING: 
            return {
                container: 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800',
                text: 'text-blue-700 dark:text-blue-300',
                label: 'UPCOMING',
                dot: 'bg-blue-500'
            };
        case ExamStatus.COMPLETED: 
        default:
            return {
                container: 'bg-gray-100 dark:bg-gray-700 border-gray-200 dark:border-gray-600',
                text: 'text-gray-600 dark:text-gray-300',
                label: 'COMPLETED',
                dot: 'bg-gray-400'
            };
    }
  };

  const getDateBoxColor = (status: ExamStatus) => {
      switch(status) {
          case ExamStatus.ONGOING: return 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 shadow-sm';
          case ExamStatus.UPCOMING: return 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
          default: return 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-600 grayscale';
      }
  };

  const getSignOutAvailability = (startTime: string) => {
      const [startH, startM] = startTime.split(':').map(Number);
      const examStart = new Date();
      examStart.setHours(startH, startM, 0);
      const allowedTime = new Date(examStart.getTime() + 30 * 60000); 
      const canSignOut = currentTime >= allowedTime;
      return { canSignOut, allowedTimeStr: allowedTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false}) };
  };

  // --- MOCK DATA GENERATORS ---

  const getRecentMaterials = (subjectCode: string) => [
      { type: 'pdf', name: `Chapter_5_Summary.pdf`, size: '2.4 MB', date: '2024-02-10', category: 'Lecture Notes' },
      { type: 'doc', name: `Exercise_Sheet_Week_5.docx`, size: '1.1 MB', date: '2024-02-15', category: 'Tutorials' },
      { type: 'video', name: 'Lecture_Rec_2024-05-20.mp4', size: '150 MB', date: 'Yesterday', category: 'Recordings' },
      { type: 'link', name: 'Ref_Material_Link', size: 'URL', date: '2024-01-05', category: 'References' },
  ];

  const getAllMaterials = (subjectCode: string) => {
    const weeks = Array.from({length: 8}, (_, i) => i + 1);
    const materials = [];

    // Syllabus
    materials.push({ type: 'pdf', name: `${subjectCode}_Syllabus_2024.pdf`, size: '1.5 MB', date: '2024-01-01', category: 'Course Info' });
    materials.push({ type: 'pdf', name: `Course_Schedule.pdf`, size: '0.8 MB', date: '2024-01-01', category: 'Course Info' });

    weeks.forEach(week => {
        materials.push({ type: 'pdf', name: `Week_${week}_Lecture_Slides.pdf`, size: '3.2 MB', date: `2024-0${Math.floor(week/4)+1}-${10 + (week%4)*5}`, category: 'Lecture Notes' });
        materials.push({ type: 'video', name: `Week_${week}_Lecture_Recording.mp4`, size: '250 MB', date: `2024-0${Math.floor(week/4)+1}-${10 + (week%4)*5}`, category: 'Recordings' });
        materials.push({ type: 'doc', name: `Tutorial_${week}_Exercises.docx`, size: '1.2 MB', date: `2024-0${Math.floor(week/4)+1}-${12 + (week%4)*5}`, category: 'Tutorials & Labs' });
        
        if (week % 2 === 0) {
            materials.push({ type: 'zip', name: `Lab_Resources_Week_${week}.zip`, size: '45 MB', date: `2024-0${Math.floor(week/4)+1}-${12 + (week%4)*5}`, category: 'Tutorials & Labs' });
        }
    });

    return materials;
  };

  const getSemesterAssignments = () => {
    const history: Assignment[] = [
        { 
            id: 'h1', subjectCode: 'IT101', title: 'Logic Gates Quiz', dueDate: '2024-01-15', status: 'Graded', 
            description: 'Online quiz about basic logic gates.', parts: [], grading: [] 
        },
        { 
            id: 'h2', subjectCode: 'IT103', title: 'ER Diagram Design', dueDate: '2024-01-20', status: 'Submitted', 
            description: 'Design an Entity Relationship diagram for a library system.', parts: [], grading: [] 
        },
        { 
            id: 'h3', subjectCode: 'IT104', title: 'IP Addressing Worksheet', dueDate: '2024-02-01', status: 'Graded', 
            description: 'Calculate subnets and masks.', parts: [], grading: [] 
        },
        { 
            id: 'h4', subjectCode: 'IT102', title: 'HTML5 Semantic Layout', dueDate: '2024-02-10', status: 'Graded', 
            description: 'Build a layout using semantic tags.', parts: [], grading: [] 
        }
    ];

    return [...ASSIGNMENTS, ...history];
  };

  const renderContent = () => {
      // All Assignments View
      if (view === 'all-assignments') {
          const allAssignments = getSemesterAssignments();
          const filteredAssignments = allAssignments.filter(a => {
              if (assignmentTab === 'Pending') return a.status === 'Pending';
              if (assignmentTab === 'Late') return a.status === 'Late';
              if (assignmentTab === 'Completed') return a.status === 'Submitted' || a.status === 'Graded';
              return false;
          });

          return (
            <div className="animate-[fadeIn_0.3s_ease-out]">
                {/* Header */}
                <div className="mb-6 flex items-center">
                    <button 
                    onClick={() => setView('dashboard')}
                    className="mr-4 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Assignments</h1>
                        <p className="text-gray-500 dark:text-gray-400">Semester 1 • {user.course}</p>
                    </div>
                </div>

                {/* Stats Summary */}
                <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Pending</p>
                        <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{allAssignments.filter(a => a.status === 'Pending').length}</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Late</p>
                        <p className="text-2xl font-bold text-red-600 dark:text-red-400">{allAssignments.filter(a => a.status === 'Late').length}</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Completed</p>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400">{allAssignments.filter(a => a.status === 'Submitted' || a.status === 'Graded').length}</p>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 space-x-6">
                    {(['Pending', 'Late', 'Completed'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setAssignmentTab(tab)}
                            className={`pb-3 text-sm font-medium transition-colors relative ${
                                assignmentTab === tab 
                                ? 'text-blue-600 dark:text-blue-400' 
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                            }`}
                        >
                            {tab}
                            {assignmentTab === tab && (
                                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-t-full"></span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Assignment List */}
                <div className="space-y-4">
                    {filteredAssignments.length === 0 ? (
                        <div className="text-center py-12 text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
                            <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                            <p>No {assignmentTab.toLowerCase()} assignments found.</p>
                        </div>
                    ) : (
                        filteredAssignments.map(assignment => (
                            <div 
                                key={assignment.id} 
                                onClick={() => setSelectedAssignment(assignment)}
                                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 hover:shadow-md transition-all cursor-pointer flex justify-between items-center group"
                            >
                                <div className="flex items-start">
                                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center mr-5 shrink-0 font-bold text-lg ${
                                        assignment.status === 'Late' ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 
                                        (assignment.status === 'Submitted' || assignment.status === 'Graded') ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400'
                                    }`}>
                                    {assignment.subjectCode.substring(0, 2)}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-800 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{assignment.title}</h4>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">{assignment.subjectCode} • {assignment.description.substring(0, 60)}...</p>
                                        <div className="flex items-center mt-2 text-xs font-medium text-gray-400 dark:text-gray-500">
                                            <span className={`mr-3 flex items-center ${
                                                assignment.status === 'Late' ? 'text-red-500 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'
                                            }`}>
                                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                                Due: {assignment.dueDate}
                                            </span>
                                            {assignment.status === 'Graded' && (
                                                <span className="text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30 px-2 py-0.5 rounded">Grade Available</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                        assignment.status === 'Late' ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300' : 
                                        assignment.status === 'Submitted' ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300' : 
                                        assignment.status === 'Graded' ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200' : 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300'
                                    }`}>
                                        {assignment.status}
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
                <div className="h-20"></div>
            </div>
          );
      }

      // Class Details View
      if (view === 'class-details' && detailClass) {
          const allMaterials = getAllMaterials(detailClass.subjectCode);
          // Group by category
          const categories = ['Course Info', 'Lecture Notes', 'Tutorials & Labs', 'Recordings'];
          const groupedMaterials = categories.reduce((acc, cat) => {
              acc[cat] = allMaterials.filter(m => m.category === cat);
              return acc;
          }, {} as Record<string, typeof allMaterials>);

          return (
              <div className="animate-[fadeIn_0.3s_ease-out]">
                  {/* Header */}
                  <div className="mb-6 flex items-center">
                      <button 
                        onClick={() => setView('dashboard')}
                        className="mr-4 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                      >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
                      </button>
                      <div>
                          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{detailClass.subjectName}</h1>
                          <p className="text-gray-500 dark:text-gray-400">{detailClass.subjectCode} • {detailClass.instructor}</p>
                      </div>
                  </div>

                  {/* Class Info Card */}
                  <div className={`${detailClass.color} rounded-xl p-8 text-white shadow-md mb-8 relative overflow-hidden`}>
                      <div className="relative z-10">
                        <h2 className="text-3xl font-bold mb-2">Class Materials & Resources</h2>
                        <p className="opacity-90 max-w-2xl">Access all lecture notes, recordings, tutorial sheets, and supplementary resources for the entire semester. Ensure you stay updated with the weekly content.</p>
                      </div>
                      <div className="absolute right-0 bottom-0 opacity-10 transform translate-y-1/4 translate-x-1/4">
                          <svg className="w-64 h-64" fill="currentColor" viewBox="0 0 24 24"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"></path></svg>
                      </div>
                  </div>

                  {/* Search / Filter (Mock) */}
                  <div className="flex justify-between items-center mb-6">
                      <div className="relative w-full max-w-md">
                          <input type="text" placeholder="Search materials..." className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                          <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                      </div>
                      <div className="flex gap-2">
                          <button className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium transition-colors">Download All</button>
                      </div>
                  </div>

                  {/* Materials Grid */}
                  <div className="space-y-8">
                      {categories.map(category => (
                          <section key={category}>
                              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                                  {category === 'Recordings' ? '🎥' : category === 'Lecture Notes' ? '📚' : category === 'Tutorials & Labs' ? '🧪' : 'ℹ️'}
                                  <span className="ml-2">{category}</span>
                                  <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">{groupedMaterials[category].length} items</span>
                              </h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                  {groupedMaterials[category].map((file, idx) => (
                                      <div key={idx} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md hover:border-blue-300 transition-all group cursor-pointer flex flex-col h-full">
                                          <div className="flex items-start justify-between mb-3">
                                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                                  file.type === 'pdf' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' :
                                                  file.type === 'doc' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' :
                                                  file.type === 'video' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' : 
                                                  file.type === 'zip' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                              }`}>
                                                  {file.type === 'pdf' && <span className="font-bold text-xs">PDF</span>}
                                                  {file.type === 'doc' && <span className="font-bold text-xs">DOC</span>}
                                                  {file.type === 'video' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path></svg>}
                                                  {file.type === 'zip' && <span className="font-bold text-xs">ZIP</span>}
                                              </div>
                                              <button className="text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                              </button>
                                          </div>
                                          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400">{file.name}</h4>
                                          <div className="mt-auto pt-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 border-t border-gray-50 dark:border-gray-700">
                                              <span>{file.date}</span>
                                              <span>{file.size}</span>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          </section>
                      ))}
                  </div>
                  <div className="h-20"></div> {/* Bottom spacer */}
              </div>
          );
      }

      // Default Dashboard
      return (
        <div className="space-y-8">
          
          {/* Welcome Banner */}
          <div className="bg-gradient-to-r from-blue-800 to-indigo-900 rounded-xl p-8 text-white shadow-lg flex justify-between items-end">
            <div>
                <h1 className="text-3xl font-bold mb-2">Welcome back, {user.name}</h1>
                <p className="opacity-80">{user.course} • {user.intake}</p>
            </div>
            <div className="text-right hidden sm:block">
                <p className="text-2xl font-mono">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                <p className="text-sm opacity-70">{currentTime.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>

          {/* Today's Timetable */}
          <section id="section-today" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
              <span className="bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 p-2 rounded-lg mr-3">📅</span>
              Today's Classes ({displayDay})
            </h2>
            
            {todaysClasses.length === 0 ? (
              <div className="text-gray-500 dark:text-gray-400 italic p-4 bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700">No classes scheduled for today.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {todaysClasses.map(cls => {
                    const status = getClassTimeStatus(cls.startTime, cls.endTime);
                    const progress = getClassProgress(cls.startTime, cls.endTime);
                    const isCheckedIn = checkedInClasses.includes(cls.id) || cls.attendanceStatus === 'Present';

                    return (
                      <div key={cls.id} className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border overflow-hidden transition-all flex flex-col h-auto group relative ${status === 'ONGOING' ? 'ring-2 ring-emerald-400 border-emerald-200 dark:border-emerald-800' : 'border-gray-200 dark:border-gray-700 hover:shadow-md'}`}>
                        
                        {/* Header */}
                        <div className={`${cls.color} p-5 text-white relative`}>
                          <div className="flex justify-between items-start mb-2">
                              <h3 
                                onClick={(e) => openAllMaterials(e, cls)}
                                className="text-lg font-bold truncate pr-4 cursor-pointer hover:underline"
                                title="Click to view full course materials"
                              >
                                {cls.subjectName}
                              </h3>
                              {status === 'ONGOING' && (
                                <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-full animate-pulse shadow-sm flex items-center">
                                    <span className="w-1.5 h-1.5 bg-white rounded-full mr-1.5"></span> LIVE
                                </span>
                              )}
                          </div>
                          <p className="text-sm opacity-90 font-mono">{cls.subjectCode}</p>
                          
                          {/* Progress Bar for Ongoing */}
                          {status === 'ONGOING' && (
                              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/20">
                                  <div className="h-full bg-emerald-400 transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                              </div>
                          )}
                        </div>

                        {/* Body */}
                        <div className="p-5 flex-1 flex flex-col gap-4">
                            <div className="space-y-2">
                                <div className="flex items-center text-gray-600 dark:text-gray-300 text-sm">
                                    <span className="bg-gray-100 dark:bg-gray-700 p-1.5 rounded-md mr-3 text-gray-500 dark:text-gray-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                    </span>
                                    {cls.startTime} - {cls.endTime}
                                </div>
                                <div className="flex items-center text-gray-600 dark:text-gray-300 text-sm">
                                    <span className="bg-gray-100 dark:bg-gray-700 p-1.5 rounded-md mr-3 text-gray-500 dark:text-gray-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                                    </span>
                                    {cls.room}
                                </div>
                                <div className="flex items-center text-gray-600 dark:text-gray-300 text-sm">
                                    <span className="bg-gray-100 dark:bg-gray-700 p-1.5 rounded-md mr-3 text-gray-500 dark:text-gray-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                                    </span>
                                    {cls.instructor}
                                </div>
                            </div>
                            
                            {/* Status Message */}
                            <div className="mt-auto">
                                {status === 'COMPLETED' ? (
                                    <p className="text-xs font-semibold text-gray-400 bg-gray-50 dark:bg-gray-700 dark:text-gray-300 py-1 px-2 rounded inline-block">Session Ended</p>
                                ) : status === 'UPCOMING' ? (
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 py-1 px-2 rounded inline-block">Starts later today</p>
                                ) : (
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Happening now</p>
                                )}
                            </div>
                        </div>

                        {/* Footer / Actions */}
                        <div className="border-t border-gray-100 dark:border-gray-700 p-3 bg-gray-50 dark:bg-gray-900/50 flex justify-between items-center gap-2">
                          {status === 'ONGOING' && !isCheckedIn ? (
                              <button 
                                    onClick={(e) => openClassCheckIn(e, cls)}
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-3 rounded-lg shadow-sm transition-colors flex items-center justify-center"
                              >
                                  <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                                  Check In
                              </button>
                          ) : isCheckedIn ? (
                                <span className="flex-1 text-center text-emerald-600 dark:text-emerald-400 text-xs font-bold py-2 border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
                                    ✓ Present
                                </span>
                          ) : status === 'COMPLETED' ? (
                              <span className="flex-1 text-center text-gray-500 dark:text-gray-400 text-xs font-medium py-2">Attendance Closed</span>
                          ) : (
                              <span className="flex-1 text-center text-gray-400 dark:text-gray-500 text-xs font-medium py-2">Check-in opens soon</span>
                          )}

                          <button 
                                onClick={(e) => openRecentMaterials(e, cls)}
                                className="p-2 text-gray-500 hover:bg-white dark:hover:bg-gray-700 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition-all relative z-10" 
                                title="Recent Uploads"
                          >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
                          </button>
                        </div>
                      </div>
                    )
                })}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Exams Section */}
            <section id="section-exams" className="lg:col-span-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200 p-2 rounded-lg mr-3">📝</span>
                Exam Schedule
              </h2>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                {displayedExams.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">No exams found.</div>
                ) : displayedExams.map(exam => {
                    const status = getExamStatus(exam.date, exam.startTime, exam.endTime);
                    const styles = getStatusBadgeStyles(status);
                    const sessionLabel = getSessionLabel(exam.startTime);
                    const dateBoxColor = getDateBoxColor(status);

                    return (
                        <div 
                            key={exam.id} 
                            onClick={() => setSelectedExam(exam)}
                            className="p-5 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors flex items-center justify-between group"
                        >
                            <div className="flex items-center">
                                <div className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center mr-5 border ${dateBoxColor}`}>
                                    <span className="text-xs font-bold uppercase">{new Date(exam.date).toLocaleString('default', { month: 'short' })}</span>
                                    <span className="text-xl font-bold">{new Date(exam.date).getDate()}</span>
                                </div>
                                <div>
                                    <h4 className={`font-bold text-lg group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors ${status === ExamStatus.COMPLETED ? 'text-gray-500 dark:text-gray-400' : 'text-gray-800 dark:text-gray-100'}`}>
                                        {exam.subjectCode} - {exam.subjectName}
                                    </h4>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                                        <span className="font-bold text-gray-700 dark:text-gray-300">Venue:</span> {exam.venue} • <span className="font-bold text-gray-700 dark:text-gray-300">Seat:</span> {exam.seatNumber} • {exam.startTime} - {exam.endTime}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider border ${styles.container} ${styles.text}`}>
                                            <span className={`w-2 h-2 rounded-full mr-1.5 ${styles.dot}`}></span>
                                            {styles.label}
                                        </span>
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                                            {sessionLabel}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="text-gray-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                            </div>
                        </div>
                    )
                })}
              </div>
            </section>

            {/* Assignments Section */}
            <section id="section-assignments" className="scroll-mt-24">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="bg-orange-100 dark:bg-orange-900/50 text-orange-800 dark:text-orange-200 p-2 rounded-lg mr-3">📌</span>
                Pending Assignments
              </h2>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 space-y-3">
                {ASSIGNMENTS.map(assignment => (
                    <div 
                        key={assignment.id} 
                        onClick={() => setSelectedAssignment(assignment)}
                        className="flex flex-col border-b border-gray-100 dark:border-gray-700 last:border-0 pb-3 last:pb-0 group cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 p-2 rounded-lg -mx-2 transition-colors"
                    >
                        <div className="flex justify-between items-start mb-1">
                            <div>
                                <h4 className="font-bold text-gray-800 dark:text-gray-200 text-sm group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">{assignment.title}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{assignment.subjectCode}</p>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                assignment.status === 'Late' ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300' : 
                                assignment.status === 'Submitted' ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300' : 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300'
                            }`}>
                                {assignment.status}
                            </span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 mt-1">
                            <span>Due: <span className="font-medium text-gray-700 dark:text-gray-300">{assignment.dueDate}</span></span>
                        </div>
                    </div>
                ))}
                <button 
                    onClick={() => setView('all-assignments')}
                    className="w-full mt-2 py-2 text-sm text-orange-600 dark:text-orange-400 font-medium hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded-lg transition-colors flex items-center justify-center"
                >
                    View All Assignments →
                </button>
              </div>
            </section>
          </div>
        </div>
      );
  }

  return (
    <>
      {renderContent()}

      {/* Class NFC Check-in Modal */}
      {classCheckInTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-[fadeIn_0.2s_ease-out] relative">
                <button 
                    onClick={() => setClassCheckInTarget(null)} 
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 z-20"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
                
                <div className={`${classCheckInTarget.color} p-6 text-white text-center pt-10 pb-16 relative`}>
                     <h3 className="text-xl font-bold">{classCheckInTarget.subjectName}</h3>
                     <p className="opacity-90">{classCheckInTarget.subjectCode}</p>
                     
                     <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2 w-20 h-20 bg-white dark:bg-gray-800 rounded-full p-1 shadow-lg flex items-center justify-center">
                        <div className={`${classCheckInTarget.color} w-full h-full rounded-full flex items-center justify-center text-white text-2xl`}>
                            📍
                        </div>
                     </div>
                </div>

                <div className="px-6 pt-12 pb-8 text-center">
                    <h4 className="font-bold text-gray-800 dark:text-white text-lg mb-2">Class Check-in</h4>
                    
                    {attendanceState.status === 'Pending' && (
                        <div className="space-y-4">
                            <p className="text-sm text-gray-500 dark:text-gray-400">Tap the button below or scan the NFC tag on the desk to confirm your attendance.</p>
                            <button 
                                onClick={() => handleSignIn(true)}
                                disabled={attendanceState.isScanning}
                                className="relative inline-flex items-center justify-center w-24 h-24 rounded-full bg-blue-600 text-white shadow-xl hover:bg-blue-700 transition-all focus:outline-none focus:ring-4 focus:ring-blue-300 mx-auto group"
                            >
                                {attendanceState.isScanning ? (
                                    <svg className="animate-spin h-8 w-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                ) : (
                                        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                                )}
                                <span className="absolute -inset-1 rounded-full border-2 border-blue-400 opacity-0 group-hover:opacity-100 group-hover:animate-ping"></span>
                            </button>
                        </div>
                    )}

                    {attendanceState.status === 'Present' && (
                        <div className="animate-[scaleIn_0.3s_ease-out]">
                            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                            </div>
                            <h5 className="text-xl font-bold text-gray-800 dark:text-white mb-1">Check-in Successful!</h5>
                            <p className="text-gray-500 dark:text-gray-400 text-sm">You are marked present at {attendanceState.signInTime}</p>
                            
                            <button onClick={() => setClassCheckInTarget(null)} className="mt-6 w-full py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors">
                                Done
                            </button>
                        </div>
                    )}
                </div>
             </div>
        </div>
      )}

      {/* Class Materials Modal (Recent Only) */}
      {classMaterialsTarget && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-[fadeIn_0.2s_ease-out] flex flex-col max-h-[90vh]">
                <div className={`${classMaterialsTarget.color} p-6 text-white flex justify-between items-start shrink-0`}>
                    <div>
                        <h3 className="text-xl font-bold">{classMaterialsTarget.subjectName}</h3>
                        <p className="opacity-90 text-sm flex items-center mt-1">
                            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            Recent Uploads
                        </p>
                    </div>
                    <button onClick={() => setClassMaterialsTarget(null)} className="text-white/70 hover:text-white">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                
                <div className="p-0 overflow-y-auto">
                    <div className="bg-gray-50 dark:bg-gray-700/50 px-6 py-3 border-b border-gray-100 dark:border-gray-700 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Latest Files
                    </div>
                    <div className="divide-y divide-gray-100 dark:divide-gray-700">
                        {getRecentMaterials(classMaterialsTarget.subjectCode).map((file, idx) => (
                            <div key={idx} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center group cursor-pointer transition-colors">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-4 shrink-0 ${
                                    file.type === 'pdf' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' :
                                    file.type === 'doc' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' :
                                    file.type === 'video' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                }`}>
                                    {file.type === 'pdf' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>}
                                    {file.type === 'doc' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>}
                                    {file.type === 'video' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>}
                                    {file.type === 'link' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">{file.name}</h4>
                                    <div className="flex items-center mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        <span>{file.category}</span>
                                        <span className="mx-1">•</span>
                                        <span>{file.size}</span>
                                    </div>
                                </div>
                                <button className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
                
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 border-t dark:border-gray-700 text-center shrink-0">
                    <button onClick={() => setClassMaterialsTarget(null)} className="text-gray-600 dark:text-gray-300 font-medium hover:text-gray-900 dark:hover:text-white text-sm">Close</button>
                </div>
            </div>
          </div>
      )}

      {/* Exam Details Modal (Existing) */}
      {selectedExam && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-[fadeIn_0.2s_ease-out] flex flex-col max-h-[90vh]">
                <div className="bg-blue-900 p-6 text-white flex justify-between items-start shrink-0">
                    <div>
                        <h3 className="text-2xl font-bold">{selectedExam.subjectCode} - {selectedExam.subjectName}</h3>
                        <p className="opacity-80">Seat: {selectedExam.seatNumber}</p>
                    </div>
                    <button onClick={() => setSelectedExam(null)} className="text-white/70 hover:text-white">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                
                <div className="p-6 space-y-6 overflow-y-auto">
                    {/* Status Banner in Modal */}
                    <div className="flex gap-2">
                        {(() => {
                            const status = getExamStatus(selectedExam.date, selectedExam.startTime, selectedExam.endTime);
                            const styles = getStatusBadgeStyles(status);
                            return (
                                <>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center ${styles.container} ${styles.text}`}>
                                        <span className={`w-2 h-2 rounded-full mr-2 ${styles.dot}`}></span>
                                        {styles.label}
                                    </span>
                                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                                        {getSessionLabel(selectedExam.startTime)}
                                    </span>
                                </>
                            );
                        })()}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Course</p>
                            <p className="font-medium text-gray-800 dark:text-gray-200 text-sm">{selectedExam.course}</p>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Intake</p>
                            <p className="font-medium text-gray-800 dark:text-gray-200 text-sm">{selectedExam.intake}</p>
                        </div>
                    </div>
                    
                    <div>
                        <h4 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center"><span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>Exam Schedule</h4>
                        <div className="grid grid-cols-2 gap-y-2 text-sm">
                            <span className="text-gray-500 dark:text-gray-400">Date:</span>
                            <span className="text-gray-900 dark:text-gray-100 font-medium">{selectedExam.date}</span>
                            <span className="text-gray-500 dark:text-gray-400">Time:</span>
                            <span className="text-gray-900 dark:text-gray-100 font-medium">{selectedExam.startTime} - {selectedExam.endTime}</span>
                            <span className="text-gray-500 dark:text-gray-400">Duration:</span>
                            <span className="text-gray-900 dark:text-gray-100 font-medium">{selectedExam.duration}</span>
                            <span className="text-gray-500 dark:text-gray-400">Venue:</span>
                            <span className="text-gray-900 dark:text-gray-100 font-medium">{selectedExam.venue}</span>
                            <span className="text-gray-500 dark:text-gray-400">Seat:</span>
                            <span className="text-gray-900 dark:text-gray-100 font-medium">{selectedExam.seatNumber}</span>
                        </div>
                    </div>

                    {/* INTERACTIVE NFC ATTENDANCE SECTION (EXAM) */}
                    {getExamStatus(selectedExam.date, selectedExam.startTime, selectedExam.endTime) === ExamStatus.ONGOING && (
                        <div className="border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 relative overflow-hidden">
                             <div className="relative z-10">
                                <h4 className="font-bold text-blue-900 dark:text-blue-200 mb-2 flex items-center">
                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
                                    NFC Attendance
                                </h4>
                                
                                {attendanceState.status === 'Pending' && (
                                    <div className="text-center py-4">
                                        <button 
                                            onClick={() => handleSignIn(false)}
                                            disabled={attendanceState.isScanning}
                                            className="group relative inline-flex items-center justify-center w-24 h-24 rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 transition-all focus:outline-none focus:ring-4 focus:ring-blue-300 mx-auto group"
                                        >
                                            {attendanceState.isScanning ? (
                                                <svg className="animate-spin h-8 w-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                            ) : (
                                                 <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                                            )}
                                            <span className="absolute -inset-1 rounded-full border-2 border-blue-400 opacity-0 group-hover:opacity-100 group-hover:animate-ping"></span>
                                        </button>
                                        <p className="mt-3 text-sm font-medium text-blue-800 dark:text-blue-300">Tap phone on desk sticker to Sign In</p>
                                    </div>
                                )}

                                {attendanceState.status === 'Present' && !attendanceState.signOutTime && (
                                    <div className="text-center py-2">
                                        <div className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 px-4 py-2 rounded-lg inline-block mb-4 font-bold border border-green-200 dark:border-green-800">
                                            ✓ Signed In at {attendanceState.signInTime}
                                        </div>
                                        
                                        {(() => {
                                            const { canSignOut, allowedTimeStr } = getSignOutAvailability(selectedExam.startTime);
                                            return canSignOut ? (
                                                <button 
                                                    onClick={handleSignOut}
                                                    disabled={attendanceState.isScanning}
                                                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold py-2 px-4 rounded-lg flex items-center justify-center transition-colors"
                                                >
                                                     {attendanceState.isScanning ? (
                                                         <span className="flex items-center"><svg className="animate-spin h-4 w-4 mr-2" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Signing Out...</span>
                                                     ) : "Sign Out Now"}
                                                </button>
                                            ) : (
                                                <div className="text-xs text-gray-500 dark:text-gray-400 bg-white/50 dark:bg-black/20 p-2 rounded border border-blue-100 dark:border-blue-900/30">
                                                    Sign out available after {allowedTimeStr} (30 mins into exam)
                                                </div>
                                            )
                                        })()}
                                    </div>
                                )}

                                {attendanceState.signOutTime && (
                                     <div className="text-center py-2">
                                        <div className="bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg inline-block font-bold border border-gray-200 dark:border-gray-600">
                                            ✓ Signed Out at {attendanceState.signOutTime}
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">You may leave the exam hall quietly.</p>
                                    </div>
                                )}
                             </div>
                        </div>
                    )}

                    <div className="border-t dark:border-gray-700 pt-4">
                         <h4 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center"><span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>Attendance Log</h4>
                         {attendanceState.status === 'Present' || attendanceState.signInTime ? (
                            <div className="grid grid-cols-2 gap-y-2 text-sm bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Sign-in Time:</span>
                                <span className="text-gray-900 dark:text-gray-100 font-mono">{attendanceState.signInTime || '--:--'}</span>
                                <span className="text-gray-500 dark:text-gray-400">Sign-out Time:</span>
                                <span className="text-gray-900 dark:text-gray-100 font-mono">{attendanceState.signOutTime || '--:--'}</span>
                                <span className="text-gray-500 dark:text-gray-400">Status:</span>
                                <span className="text-green-600 dark:text-green-400 font-bold">Present</span>
                            </div>
                         ) : (
                             <p className="text-sm text-gray-500 dark:text-gray-400 italic">No attendance record found for this exam yet.</p>
                         )}
                    </div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 border-t dark:border-gray-700 text-center shrink-0">
                    <button onClick={() => setSelectedExam(null)} className="px-4 py-2 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-sm transition-colors">Close</button>
                </div>
            </div>
        </div>
      )}

      {/* Assignment Details Modal (New) */}
      {selectedAssignment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-[fadeIn_0.2s_ease-out] flex flex-col max-h-[90vh]">
                <div className="bg-orange-600 p-6 text-white flex justify-between items-start shrink-0">
                    <div>
                        <h3 className="text-xl font-bold">{selectedAssignment.title}</h3>
                        <p className="opacity-90">{selectedAssignment.subjectCode}</p>
                    </div>
                    <button onClick={() => setSelectedAssignment(null)} className="text-white/70 hover:text-white">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                
                <div className="p-6 space-y-6 overflow-y-auto">
                     {/* Details */}
                     <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <span className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase ${
                                selectedAssignment.status === 'Late' ? 'bg-red-100 text-red-700' : 
                                selectedAssignment.status === 'Submitted' ? 'bg-green-100 text-green-700' : 
                                selectedAssignment.status === 'Graded' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                                {selectedAssignment.status}
                            </span>
                            <span className="text-sm text-gray-500">Due: {selectedAssignment.dueDate}</span>
                        </div>
                        
                        <div>
                            <h4 className="font-bold text-gray-800 dark:text-white mb-2">Description</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{selectedAssignment.description}</p>
                        </div>

                        {selectedAssignment.parts && selectedAssignment.parts.length > 0 && (
                            <div>
                                <h4 className="font-bold text-gray-800 dark:text-white mb-2">Deliverables</h4>
                                <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-300 space-y-1">
                                    {selectedAssignment.parts.map(part => (
                                        <li key={part.id}>{part.title}: {part.description}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                     </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 border-t dark:border-gray-700 text-center shrink-0">
                    <button onClick={() => setSelectedAssignment(null)} className="px-4 py-2 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-sm transition-colors mr-3">Close</button>
                    {selectedAssignment.status === 'Pending' && (
                        <button className="px-4 py-2 bg-orange-600 text-white font-medium hover:bg-orange-700 rounded-lg text-sm transition-colors shadow-sm">Submit Assignment</button>
                    )}
                </div>
            </div>
        </div>
      )}
    </>
  );
}