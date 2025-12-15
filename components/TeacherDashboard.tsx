import React, { useState, useEffect } from 'react';
import { User, ClassSession, StudentAttendance, Exam, ExamStatus, Assignment } from '../types';
import { CLASSES, EXAMS, ASSIGNMENTS } from '../services/mockData';
import { db } from '../services/database';

interface TeacherDashboardProps {
  user: User;
  onReportSubmit: (data: { type: string; studentId: string; description: string; isUrgent: boolean; examId?: string }) => void;
}

interface GradingState {
    studentId: string;
    studentName: string;
    assignment: Assignment;
}

export default function TeacherDashboard({ user, onReportSubmit }: TeacherDashboardProps) {
  // Navigation & Data States
  const [selectedClass, setSelectedClass] = useState<ClassSession | null>(null);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  
  // Persistent Student List
  const [students, setStudents] = useState<StudentAttendance[]>(() => db.getStudentAttendance());
  
  const [activeTab, setActiveTab] = useState<'attendance' | 'materials' | 'submissions'>('attendance');
  const [expandedAssignmentId, setExpandedAssignmentId] = useState<string | null>(null);

  // Grading Interface States
  const [gradingSubmission, setGradingSubmission] = useState<GradingState | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState('');
  const [isAiGrading, setIsAiGrading] = useState(false);

  // Report Issue States
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportData, setReportData] = useState({
      type: 'Cheating/Malpractice',
      studentId: '',
      description: '',
      isUrgent: false
  });

  // Save attendance changes
  useEffect(() => {
      db.saveStudentAttendance(students);
  }, [students]);

  // --- Actions ---

  const handleClassClick = (cls: ClassSession) => {
    setSelectedClass(cls);
    setSelectedExam(null);
    // In a real app we might reload students here specific to class, but for now we use the persistent list
    // and just reset visual status for 'demo' feel if needed, but since we want persistence, we keep it.
    setActiveTab('attendance');
    setExpandedAssignmentId(null);
  };

  const handleExamClick = (exam: Exam) => {
    setSelectedExam(exam);
    setSelectedClass(null);
  };

  const closeDetails = () => {
      setSelectedClass(null);
      setSelectedExam(null);
  };

  const reportStudent = (id: string) => {
    // Pre-fill report modal for specific student
    setReportData({
        type: 'Suspicious Behavior',
        studentId: id,
        description: 'Flagged from attendance list.',
        isUrgent: false
    });
    setIsReportModalOpen(true);
  };

  const handleOpenReport = () => {
      setReportData({
          type: 'Cheating/Malpractice',
          studentId: '',
          description: '',
          isUrgent: false
      });
      setIsReportModalOpen(true);
  };

  const handleSubmitReport = (e: React.FormEvent) => {
      e.preventDefault();
      
      // Pass data to parent (App.tsx) to handle notification creation
      // Include examId if an exam is selected
      const examId = selectedExam ? selectedExam.id : undefined;
      onReportSubmit({ ...reportData, examId });
      
      // If urgent or cheating, maybe flag the student locally in the UI
      if (reportData.studentId && (reportData.type.includes('Cheating') || reportData.type.includes('Suspicious'))) {
          setStudents(prev => prev.map(s => s.studentId === reportData.studentId ? { ...s, isSuspicious: true } : s));
      }

      setIsReportModalOpen(false);
  };

  const handleStartGrading = (studentId: string, studentName: string, assignment: Assignment) => {
    setGradingSubmission({ studentId, studentName, assignment });
    // Initialize scores map
    const initialScores: Record<string, number> = {};
    assignment.grading.forEach(c => initialScores[c.criteria] = 0);
    setScores(initialScores);
    setFeedback('');
  };

  const handleAiGrade = () => {
    setIsAiGrading(true);
    // Simulate AI API call delay
    setTimeout(() => {
        if (!gradingSubmission) return;
        
        const newScores: Record<string, number> = {};
        let aiFeedback = "Based on the analysis of the submitted document:\n\n";
        let totalScore = 0;
        let totalMax = 0;

        gradingSubmission.assignment.grading.forEach(c => {
            // Generate a random 'good' score (between 80% and 100%)
            const score = Math.floor(c.maxMarks * (0.8 + Math.random() * 0.2));
            newScores[c.criteria] = score;
            totalScore += score;
            totalMax += c.maxMarks;
            aiFeedback += `• ${c.criteria}: Strong performance. (${score}/${c.maxMarks})\n`;
        });

        aiFeedback += `\nOverall, ${gradingSubmission.studentName} has demonstrated a solid understanding of the material. Good job!`;
        
        setScores(newScores);
        setFeedback(aiFeedback);
        setIsAiGrading(false);
    }, 2000);
  };

  const handleCloseGrading = () => {
      setGradingSubmission(null);
  };

  const handleSaveGrade = () => {
      alert("Grade saved successfully!");
      setGradingSubmission(null);
  };

  // --- Helpers ---

  // Helper mock data generator for materials (Similar to StudentDashboard)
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

  const getStudentSubmission = (studentId: string, assignmentId: string) => {
    // Create deterministic mock data based on IDs
    const charCode = studentId.charCodeAt(0) + assignmentId.charCodeAt(1);
    const statuses = ['Submitted', 'Submitted', 'Late', 'Pending', 'Submitted'];
    const status = statuses[charCode % statuses.length];
    
    return {
        status: status as 'Submitted' | 'Late' | 'Pending',
        date: status !== 'Pending' ? '2 days ago' : '-',
        file: status !== 'Pending' ? `Assign_${assignmentId}_${studentId}.pdf` : null,
        fileSize: '1.2 MB'
    };
  };

  // Helper logic for exams
  const getExamStatus = (dateStr: string, startTime: string, endTime: string): ExamStatus => {
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      
      if (dateStr < todayStr) return ExamStatus.COMPLETED;
      if (dateStr > todayStr) return ExamStatus.UPCOMING;
      
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);
      
      const startDate = new Date();
      startDate.setHours(startH, startM, 0);
      
      const endDate = new Date();
      endDate.setHours(endH, endM, 0);
      
      if (now < startDate) return ExamStatus.UPCOMING;
      if (now >= startDate && now <= endDate) return ExamStatus.ONGOING;
      return ExamStatus.COMPLETED;
  };

  const getSessionLabel = (startTime: string) => {
    const hour = parseInt(startTime.split(':')[0], 10);
    return hour < 12 ? 'Morning Session' : 'Afternoon Session';
  };

  const getStatusBadgeStyles = (status: ExamStatus) => {
    switch (status) {
        case ExamStatus.ONGOING: 
            return 'bg-red-50 text-red-700 border-red-200 animate-pulse';
        case ExamStatus.UPCOMING: 
            return 'bg-blue-50 text-blue-700 border-blue-200';
        case ExamStatus.COMPLETED: 
        default:
            return 'bg-gray-100 text-gray-500 border-gray-200';
    }
  };

  const getStatusLabelText = (status: ExamStatus) => {
      switch (status) {
          case ExamStatus.ONGOING: return 'LIVE';
          case ExamStatus.UPCOMING: return 'UPCOMING';
          default: return 'COMPLETED';
      }
  };

  const upcomingExams = EXAMS.filter(e => {
    const examDate = new Date(e.date);
    const today = new Date();
    today.setHours(0,0,0,0);
    const [year, month, day] = e.date.split('-').map(Number);
    const eDateObj = new Date(year, month - 1, day);
    return eDateObj >= today;
  }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Determine if a modal should be shown
  const isModalOpen = selectedClass || selectedExam;

  // For materials view
  const materials = selectedClass ? getAllMaterials(selectedClass.subjectCode) : [];
  const categories = ['Course Info', 'Lecture Notes', 'Tutorials & Labs', 'Recordings'];
  const groupedMaterials = categories.reduce((acc, cat) => {
      acc[cat] = materials.filter(m => m.category === cat);
      return acc;
  }, {} as Record<string, typeof materials>);

  // --- RENDER: Grading Interface (Full Page Replacement when active) ---
  if (gradingSubmission) {
      // ... (Grading interface remains unchanged)
      const totalPossible = gradingSubmission.assignment.grading.reduce((sum, item) => sum + item.maxMarks, 0);
      const currentTotal = (Object.values(scores) as number[]).reduce((sum, val) => sum + val, 0);

      return (
          <div className="fixed inset-0 z-50 bg-gray-100 flex flex-col h-screen animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shadow-sm z-10">
                  <div className="flex items-center">
                      <button 
                          onClick={handleCloseGrading}
                          className="mr-4 p-2 rounded-full hover:bg-gray-100 text-gray-500"
                      >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
                      </button>
                      <div>
                          <h2 className="text-lg font-bold text-gray-800 flex items-center">
                             {gradingSubmission.studentName}
                             <span className="mx-2 text-gray-300">|</span>
                             <span className="text-gray-500 font-normal">{gradingSubmission.assignment.title}</span>
                          </h2>
                          <div className="text-xs text-gray-400">Submission ID: #{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                      </div>
                  </div>
                  <div className="flex items-center gap-3">
                      <div className="text-right mr-2">
                          <p className="text-xs text-gray-500 uppercase font-bold">Total Score</p>
                          <p className="text-xl font-bold text-blue-600">{currentTotal} <span className="text-gray-400 text-sm">/ {totalPossible}</span></p>
                      </div>
                      <button 
                        onClick={handleSaveGrade}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-bold shadow-sm transition-colors"
                      >
                          Submit Grade
                      </button>
                  </div>
              </div>

              <div className="flex-1 flex overflow-hidden">
                  <div className="flex-1 bg-gray-500 relative flex justify-center overflow-y-auto custom-scrollbar p-8">
                      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-gray-800/80 backdrop-blur text-white px-4 py-2 rounded-full flex gap-4 text-sm shadow-lg z-20">
                          <button className="hover:text-blue-300"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4"></path></svg></button>
                          <span>Page 1 / 3</span>
                          <button className="hover:text-blue-300"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg></button>
                          <div className="w-px bg-gray-600 h-5 self-center"></div>
                          <button className="hover:text-blue-300"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg></button>
                      </div>

                      <div className="bg-white w-[800px] min-h-[1100px] shadow-2xl p-12 text-gray-800 box-border origin-top transition-transform">
                          <div className="flex justify-between border-b-2 border-black pb-4 mb-8">
                              <div>
                                  <h1 className="text-3xl font-serif font-bold text-black uppercase tracking-widest">{gradingSubmission.assignment.title}</h1>
                                  <p className="font-serif italic mt-2">Submitted by: {gradingSubmission.studentName}</p>
                              </div>
                              <div className="text-right font-serif">
                                  <p>Date: {new Date().toLocaleDateString()}</p>
                                  <p>Subject: {gradingSubmission.assignment.subjectCode}</p>
                              </div>
                          </div>
                          
                          <div className="font-serif text-justify leading-relaxed space-y-6 text-gray-700">
                              <h3 className="text-xl font-bold text-black border-b border-gray-300 pb-1 mb-4">1. Introduction</h3>
                              <p>
                                  Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.
                              </p>
                              <p>
                                  Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.
                              </p>

                              <h3 className="text-xl font-bold text-black border-b border-gray-300 pb-1 mb-4 mt-8">2. Methodology</h3>
                              <p>
                                  Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit, sed quia non numquam eius modi tempora incidunt ut labore et dolore magnam aliquam quaerat voluptatem.
                              </p>
                              <div className="h-40 bg-gray-100 border border-gray-300 flex items-center justify-center text-gray-400 italic">
                                  [Figure 1: System Architecture Diagram]
                              </div>
                              <p>
                                  Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur? Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur, vel illum qui dolorem eum fugiat quo voluptas nulla pariatur?
                              </p>
                          </div>
                          
                          <div className="mt-12 pt-4 border-t border-gray-200 text-center text-xs text-gray-400 font-sans">
                              Page 1 of 3
                          </div>
                      </div>
                  </div>

                  <div className="w-[400px] bg-white border-l border-gray-200 flex flex-col h-full shadow-xl z-10">
                      <div className="p-6 overflow-y-auto flex-1">
                          <div className="mb-8">
                              <button 
                                  onClick={handleAiGrade}
                                  disabled={isAiGrading}
                                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white p-4 rounded-xl font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center group relative overflow-hidden"
                              >
                                  <div className="absolute top-0 -left-full w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 group-hover:animate-[shimmer_1.5s_infinite]"></div>
                                  
                                  {isAiGrading ? (
                                      <>
                                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                          AI Analyzing...
                                      </>
                                  ) : (
                                      <>
                                          <svg className="w-5 h-5 mr-2 text-yellow-300" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
                                          Auto-Grade with AI
                                      </>
                                  )}
                              </button>
                              <p className="text-center text-xs text-gray-400 mt-2">AI will analyze the document and suggest scores based on the rubric.</p>
                          </div>

                          <div className="space-y-6">
                              <h3 className="font-bold text-gray-800 uppercase text-xs tracking-wider border-b border-gray-100 pb-2">Grading Rubric</h3>
                              {gradingSubmission.assignment.grading.map((criterion, idx) => (
                                  <div key={idx} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                      <div className="flex justify-between items-center mb-2">
                                          <label className="text-sm font-semibold text-gray-700">{criterion.criteria}</label>
                                          <span className="text-xs font-mono text-gray-500">Max: {criterion.maxMarks}</span>
                                      </div>
                                      <div className="flex items-center gap-3">
                                          <input 
                                              type="range" 
                                              min="0" 
                                              max={criterion.maxMarks} 
                                              value={scores[criterion.criteria] || 0}
                                              onChange={(e) => setScores({...scores, [criterion.criteria]: parseInt(e.target.value)})}
                                              className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                          />
                                          <input 
                                              type="number" 
                                              min="0"
                                              max={criterion.maxMarks}
                                              value={scores[criterion.criteria] || 0}
                                              onChange={(e) => setScores({...scores, [criterion.criteria]: parseInt(e.target.value)})}
                                              className="w-16 p-1 text-center border border-gray-300 rounded text-sm font-bold text-gray-800 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                          />
                                      </div>
                                  </div>
                              ))}
                          </div>

                          <div className="mt-8">
                              <h3 className="font-bold text-gray-800 uppercase text-xs tracking-wider border-b border-gray-100 pb-2 mb-4">Feedback</h3>
                              <textarea 
                                  value={feedback}
                                  onChange={(e) => setFeedback(e.target.value)}
                                  placeholder="Enter your feedback for the student here..."
                                  className="w-full h-40 p-4 border border-gray-200 rounded-xl bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                              ></textarea>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  // --- RENDER: Default Dashboard ---

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 rounded-xl p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">Hello, {user.name}</h1>
        <p className="opacity-80">Teacher & Invigilator Panel</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Classes Column */}
        <section id="section-classes" className="space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-800 mb-4">My Classes</h2>
            <div className="grid grid-cols-1 gap-4">
                {CLASSES.map(cls => (
                    <div 
                        key={cls.id} 
                        onClick={() => handleClassClick(cls)}
                        className="p-4 rounded-xl border bg-white border-gray-200 hover:border-blue-300 hover:shadow-md cursor-pointer transition-all group"
                    >
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="font-bold text-gray-800 group-hover:text-blue-700">{cls.subjectName}</h3>
                                <p className="text-sm text-gray-500">{cls.subjectCode}</p>
                            </div>
                            <div className={`w-3 h-3 rounded-full ${cls.color}`}></div>
                        </div>
                        <div className="mt-4 flex items-center text-sm text-gray-600">
                            <span className="mr-3">🕒 {cls.dayOfWeek}, {cls.startTime}</span>
                            <span>📍 {cls.room}</span>
                        </div>
                        <div className="mt-3 text-right">
                             <span className="text-xs font-medium text-blue-600 group-hover:underline">Manage Class →</span>
                        </div>
                    </div>
                ))}
            </div>
        </section>
        
        {/* Invigilation Duties Column */}
        <section id="section-duties" className="space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                <span className="bg-purple-100 text-purple-800 p-2 rounded-lg mr-3">📋</span>
                Invigilation Duties
            </h2>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
                {upcomingExams.length === 0 ? (
                    <div className="p-4 text-center text-gray-500 text-sm">No upcoming duties.</div>
                ) : upcomingExams.map(exam => {
                    const status = getExamStatus(exam.date, exam.startTime, exam.endTime);
                    return (
                        <div 
                            key={exam.id} 
                            onClick={() => handleExamClick(exam)}
                            className="p-4 cursor-pointer hover:bg-gray-50 transition-colors group"
                        >
                            <div className="flex flex-col gap-2">
                                <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-sm text-gray-800 group-hover:text-blue-700">{exam.subjectCode} - {exam.subjectName}</h4>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getStatusBadgeStyles(status)}`}>
                                        {getStatusLabelText(status)}
                                    </span>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                                        {getSessionLabel(exam.startTime)}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{exam.date} • {exam.startTime} - {exam.endTime}</p>
                                <p className="text-xs font-medium text-gray-700">Venue: {exam.venue}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
      </div>

      {/* Pop-out Modal for Details */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center md:p-4">
            {/* Translucent Backdrop */}
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={closeDetails}
            ></div>

            {/* Modal Content */}
            <div className="relative bg-white md:rounded-2xl shadow-2xl w-full max-w-4xl h-full md:h-auto md:max-h-[90vh] flex flex-col animate-[fadeIn_0.2s_ease-out] overflow-hidden">
                
                {/* Modal Header */}
                <div className="p-4 md:p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
                    <div>
                        <h2 className="text-lg md:text-xl font-bold text-gray-800">
                            {selectedClass ? `${selectedClass.subjectName}` : `${selectedExam?.subjectCode} - Invigilation`}
                        </h2>
                        <p className="text-xs md:text-sm text-gray-500">
                            {selectedClass 
                                ? `${selectedClass.subjectCode} • ${selectedClass.dayOfWeek}, ${selectedClass.startTime}`
                                : `Venue: ${selectedExam?.venue} • Time: ${selectedExam?.startTime} - ${selectedExam?.endTime}`
                            }
                        </p>
                    </div>
                    <div className="flex items-center gap-2 md:gap-3">
                        {!selectedClass && (
                            <button 
                                onClick={handleOpenReport}
                                className="text-white px-3 py-1.5 md:px-4 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-colors shadow-sm bg-purple-600 hover:bg-purple-700 flex items-center"
                            >
                                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                                Report Incident
                            </button>
                        )}
                        <button onClick={closeDetails} className="p-2 hover:bg-gray-200 rounded-full text-gray-500">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                    </div>
                </div>

                {/* Tab Navigation for Class */}
                {selectedClass && (
                    <div className="flex border-b border-gray-200 bg-white w-full shrink-0">
                        <button 
                            onClick={() => setActiveTab('attendance')}
                            className={`flex-1 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors text-center ${activeTab === 'attendance' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        >
                            Attendance
                        </button>
                        <button 
                            onClick={() => setActiveTab('materials')}
                            className={`flex-1 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors text-center ${activeTab === 'materials' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        >
                            Materials
                        </button>
                        <button 
                            onClick={() => setActiveTab('submissions')}
                            className={`flex-1 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors text-center ${activeTab === 'submissions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        >
                            Submissions
                        </button>
                    </div>
                )}
                
                {/* Monitoring Banner */}
                {selectedExam && (
                    <div className="bg-yellow-50 px-6 py-3 border-b border-yellow-100 flex items-center justify-center animate-pulse shrink-0">
                        <span className="text-sm font-semibold text-yellow-800 flex items-center">
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            Monitoring Mode Active
                        </span>
                    </div>
                )}

                {/* Content Area */}
                <div className="overflow-y-auto p-0 flex-1 bg-gray-50/50">
                    {/* ATTENDANCE VIEW */}
                    {(!selectedClass || activeTab === 'attendance') && (
                        <table className="w-full text-left text-sm text-gray-600">
                            <thead className="bg-gray-50 text-gray-700 uppercase font-medium text-xs sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th className="px-6 py-4 bg-gray-50">Student</th>
                                    <th className="px-6 py-4 bg-gray-50">Status</th>
                                    <th className="px-6 py-4 bg-gray-50 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {students.map((student) => (
                                    <tr 
                                        key={student.studentId} 
                                        className={`group hover:bg-gray-50 transition-colors ${student.isSuspicious ? 'bg-red-50 hover:bg-red-100' : ''}`}
                                    >
                                        <td className="px-6 py-4 flex items-center">
                                            <div className="relative">
                                                <img className="w-10 h-10 rounded-full mr-3 border border-gray-200" src={student.avatar} alt=""/>
                                                {student.isSuspicious && (
                                                    <span className="absolute -top-1 -right-1 bg-red-600 text-white w-4 h-4 flex items-center justify-center rounded-full text-[10px] shadow-sm animate-bounce">!</span>
                                                )}
                                            </div>
                                            <div>
                                                <div className={`font-medium ${student.isSuspicious ? 'text-red-700' : 'text-gray-900'}`}>{student.studentName}</div>
                                                <div className="text-xs text-gray-400">{student.studentId}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                                                student.status === 'Present' ? 'bg-green-50 text-green-700 border-green-200' :
                                                student.status === 'Absent' ? 'bg-red-50 text-red-700 border-red-200' :
                                                'bg-yellow-50 text-yellow-700 border-yellow-200'
                                            }`}>
                                                {student.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right relative">
                                            <div className="flex items-center justify-end space-x-2">
                                                {/* Suspicious Activity Report Button - Appears on hover */}
                                                <button 
                                                    onClick={() => reportStudent(student.studentId)}
                                                    className={`opacity-0 group-hover:opacity-100 transition-all transform active:scale-95 p-2 rounded-full hover:bg-red-100 text-red-500 ${student.isSuspicious ? 'opacity-100 bg-red-100' : ''}`}
                                                    title="Report Suspicious Activity"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                                                </button>
                                                <button className="text-gray-400 hover:text-blue-600 p-2 hover:bg-blue-50 rounded-full transition-colors">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {/* CLASS MATERIALS VIEW */}
                    {selectedClass && activeTab === 'materials' && (
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-gray-800">Uploaded Resources</h3>
                                <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm">
                                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                    <span className="hidden sm:inline">Upload Material</span>
                                    <span className="sm:hidden">Upload</span>
                                </button>
                            </div>
                            
                            <div className="space-y-8">
                                {categories.map(category => (
                                    <section key={category}>
                                        <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center">
                                            {category}
                                            <span className="ml-2 text-xs font-normal text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">{groupedMaterials[category].length}</span>
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {groupedMaterials[category].map((file, idx) => (
                                                <div key={idx} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-blue-300 transition-all group cursor-pointer flex flex-col h-full">
                                                    <div className="flex items-start justify-between mb-3">
                                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                                            file.type === 'pdf' ? 'bg-red-50 text-red-600' :
                                                            file.type === 'doc' ? 'bg-blue-50 text-blue-600' :
                                                            file.type === 'video' ? 'bg-purple-50 text-purple-600' : 
                                                            file.type === 'zip' ? 'bg-yellow-50 text-yellow-600' : 'bg-gray-100 text-gray-600'
                                                        }`}>
                                                            {file.type === 'pdf' && <span className="font-bold text-xs">PDF</span>}
                                                            {file.type === 'doc' && <span className="font-bold text-xs">DOC</span>}
                                                            {file.type === 'video' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path></svg>}
                                                            {file.type === 'zip' && <span className="font-bold text-xs">ZIP</span>}
                                                        </div>
                                                        <button className="text-gray-400 hover:text-red-600 transition-colors">
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                                        </button>
                                                    </div>
                                                    <h5 className="text-sm font-medium text-gray-900 mb-1 line-clamp-2 group-hover:text-blue-600">{file.name}</h5>
                                                    <div className="mt-auto pt-2 flex items-center justify-between text-xs text-gray-500 border-t border-gray-50">
                                                        <span>{file.date}</span>
                                                        <span>{file.size}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* SUBMISSIONS VIEW */}
                    {selectedClass && activeTab === 'submissions' && (
                        <div className="bg-gray-50/50 min-h-[400px]">
                            {ASSIGNMENTS.filter(a => a.subjectCode === selectedClass.subjectCode).length === 0 ? (
                                <div className="p-8 text-center text-gray-500">
                                    <p>No assignments or tutorials found for this class.</p>
                                    <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Create Assignment</button>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {ASSIGNMENTS.filter(a => a.subjectCode === selectedClass.subjectCode).map(assignment => {
                                        const isExpanded = expandedAssignmentId === assignment.id;
                                        return (
                                            <div key={assignment.id} className="bg-white">
                                                <div 
                                                    onClick={() => setExpandedAssignmentId(isExpanded ? null : assignment.id)}
                                                    className="p-6 cursor-pointer hover:bg-gray-50 transition-colors flex justify-between items-center"
                                                >
                                                    <div>
                                                        <h4 className="text-lg font-bold text-gray-800">{assignment.title}</h4>
                                                        <p className="text-sm text-gray-500 mt-1">Due: {assignment.dueDate} • {assignment.description.substring(0, 50)}...</p>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <div className="text-right hidden sm:block">
                                                            <p className="text-xs font-bold uppercase text-gray-400">Submissions</p>
                                                            <p className="text-lg font-bold text-gray-800">
                                                                {students.filter(s => getStudentSubmission(s.studentId, assignment.id).status !== 'Pending').length} / {students.length}
                                                            </p>
                                                        </div>
                                                        <svg className={`w-5 h-5 text-gray-400 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                                    </div>
                                                </div>
                                                
                                                {isExpanded && (
                                                    <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 animate-[fadeIn_0.2s_ease-out]">
                                                        <table className="w-full text-sm text-left">
                                                            <thead className="text-xs text-gray-500 uppercase font-medium border-b border-gray-200">
                                                                <tr>
                                                                    <th className="py-2">Student</th>
                                                                    <th className="py-2">Status</th>
                                                                    <th className="py-2">Submitted File</th>
                                                                    <th className="py-2 text-right">Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-gray-200">
                                                                {students.map(student => {
                                                                    const sub = getStudentSubmission(student.studentId, assignment.id);
                                                                    return (
                                                                        <tr key={student.studentId}>
                                                                            <td className="py-3 font-medium text-gray-800">{student.studentName}</td>
                                                                            <td className="py-3">
                                                                                <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                                                                                    sub.status === 'Submitted' ? 'bg-green-100 text-green-700' :
                                                                                    sub.status === 'Late' ? 'bg-yellow-100 text-yellow-700' :
                                                                                    'bg-red-100 text-red-700'
                                                                                }`}>
                                                                                    {sub.status}
                                                                                </span>
                                                                                {sub.status !== 'Pending' && <span className="text-xs text-gray-400 ml-2">{sub.date}</span>}
                                                                            </td>
                                                                            <td className="py-3">
                                                                                {sub.file ? (
                                                                                    <button className="flex items-center text-blue-600 hover:underline">
                                                                                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                                                                                        {sub.file}
                                                                                    </button>
                                                                                ) : <span className="text-gray-400 italic">No file</span>}
                                                                            </td>
                                                                            <td className="py-3 text-right">
                                                                                {sub.status !== 'Pending' && (
                                                                                    <button 
                                                                                      onClick={() => handleStartGrading(student.studentId, student.studentName, assignment)}
                                                                                      className="text-xs bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-1 rounded shadow-sm transition-colors"
                                                                                    >
                                                                                      Grade
                                                                                    </button>
                                                                                )}
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                })}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {selectedClass && activeTab === 'attendance' && (
                    <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end shrink-0">
                        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm w-full md:w-auto">
                            Finalize Attendance
                        </button>
                    </div>
                )}
            </div>
        </div>
      )}

      {/* REPORT ISSUE MODAL */}
      {isReportModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-[fadeIn_0.2s_ease-out]">
                  <div className="flex justify-between items-start mb-6">
                      <div>
                          <h2 className="text-xl font-bold text-gray-900">Report Incident</h2>
                          <p className="text-sm text-gray-500">Submit a formal report for invigilation issues.</p>
                      </div>
                      <button onClick={() => setIsReportModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                      </button>
                  </div>

                  <form onSubmit={handleSubmitReport} className="space-y-4">
                      <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">Incident Type</label>
                          <select 
                              value={reportData.type}
                              onChange={(e) => setReportData({...reportData, type: e.target.value})}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                          >
                              <option value="Cheating/Malpractice">Cheating / Malpractice</option>
                              <option value="Disruptive Behavior">Disruptive Behavior</option>
                              <option value="Medical Emergency">Medical Emergency</option>
                              <option value="Technical Issue">Technical Issue</option>
                              <option value="Attendance Discrepancy">Attendance Discrepancy</option>
                              <option value="Other">Other</option>
                          </select>
                      </div>

                      <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">Involved Student (Optional)</label>
                          <select 
                              value={reportData.studentId}
                              onChange={(e) => setReportData({...reportData, studentId: e.target.value})}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                          >
                              <option value="">-- Select Student (If applicable) --</option>
                              {students.map(s => (
                                  <option key={s.studentId} value={s.studentId}>{s.studentName} ({s.studentId})</option>
                              ))}
                          </select>
                      </div>

                      <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">Description</label>
                          <textarea 
                              required
                              value={reportData.description}
                              onChange={(e) => setReportData({...reportData, description: e.target.value})}
                              rows={4}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
                              placeholder="Please describe the incident in detail..."
                          ></textarea>
                      </div>

                      <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-100">
                          <input 
                              type="checkbox" 
                              id="urgent"
                              checked={reportData.isUrgent}
                              onChange={(e) => setReportData({...reportData, isUrgent: e.target.checked})}
                              className="w-5 h-5 text-red-600 rounded focus:ring-red-500 border-gray-300"
                          />
                          <label htmlFor="urgent" className="text-sm font-bold text-red-700 cursor-pointer">
                              Mark as Urgent / Request Immediate Assistance
                          </label>
                      </div>

                      <div className="flex gap-3 pt-2">
                          <button 
                              type="button" 
                              onClick={() => setIsReportModalOpen(false)} 
                              className="flex-1 px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg text-sm"
                          >
                              Cancel
                          </button>
                          <button 
                              type="submit" 
                              className={`flex-1 px-4 py-2 text-white font-bold rounded-lg shadow-sm transition-colors ${
                                  reportData.isUrgent 
                                  ? 'bg-red-600 hover:bg-red-700' 
                                  : 'bg-purple-600 hover:bg-purple-700'
                              }`}
                          >
                              Submit Report
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
}