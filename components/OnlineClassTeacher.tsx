import React, { useState, useEffect } from 'react';
import { User, OnlineClass, StudentAttendance } from '../types';
import { ONLINE_CLASSES, STUDENT_LIST } from '../services/mockData';
import { db } from '../services/database';
import MeetingRoom from './MeetingRoom';

interface OnlineClassTeacherProps {
  user: User;
}

export default function OnlineClassTeacher({ user }: OnlineClassTeacherProps) {
  const [classes, setClasses] = useState<OnlineClass[]>(() => db.getOnlineClasses());
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [attendanceClass, setAttendanceClass] = useState<OnlineClass | null>(null);
  const [activeMeeting, setActiveMeeting] = useState<OnlineClass | null>(null);

  // Create Form State
  const [newClassSubject, setNewClassSubject] = useState('');
  const [newClassTopic, setNewClassTopic] = useState('');
  const [newClassDate, setNewClassDate] = useState('');
  const [newClassTime, setNewClassTime] = useState('');
  const [newClassDuration, setNewClassDuration] = useState('1');

  // Persistence
  useEffect(() => {
      db.saveOnlineClasses(classes);
  }, [classes]);

  const handleCreateClass = (e: React.FormEvent) => {
      e.preventDefault();
      
      const startTime = newClassTime;
      // Simple mock end time calc
      const [h, m] = startTime.split(':').map(Number);
      const endH = h + parseInt(newClassDuration);
      const endTime = `${endH.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;

      const newClass: OnlineClass = {
          id: `oc_${Date.now()}`,
          subjectCode: 'NEW101', // Mock
          subjectName: newClassSubject,
          topic: newClassTopic,
          instructorName: user.name,
          date: newClassDate,
          startTime: startTime,
          endTime: endTime,
          status: 'Upcoming',
          meetLink: 'https://meet.google.com/new-class-link',
          attendees: 0
      };

      setClasses([newClass, ...classes]);
      setIsCreateModalOpen(false);
      // Reset form
      setNewClassSubject('');
      setNewClassTopic('');
      setNewClassDate('');
      setNewClassTime('');
  };

  const handleStartClass = (cls: OnlineClass) => {
      // In a real app this would update backend status
      if (cls.status !== 'Completed') {
        setActiveMeeting(cls);
      }
  };

  const viewAttendance = (cls: OnlineClass) => {
      setAttendanceClass(cls);
  };

  if (activeMeeting) {
      return <MeetingRoom user={user} classSession={activeMeeting} onLeave={() => setActiveMeeting(null)} />;
  }

  return (
    <div className="animate-[fadeIn_0.3s_ease-out] space-y-6">
       <div className="flex justify-between items-end bg-gradient-to-r from-purple-800 to-indigo-900 rounded-xl p-8 text-white shadow-lg">
            <div>
                <h1 className="text-3xl font-bold mb-2">Manage Online Classes</h1>
                <p className="opacity-80">Schedule classes, host live sessions, and track attendance.</p>
            </div>
            <button 
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-white text-purple-900 hover:bg-purple-50 font-bold py-2 px-6 rounded-lg shadow-md transition-colors flex items-center"
            >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                Create Class
            </button>
      </div>

      <div className="space-y-4">
        {classes.map(cls => (
            <div 
                key={cls.id}
                className={`bg-white dark:bg-gray-800 rounded-xl p-6 border transition-all ${
                    cls.status === 'Live' ? 'border-red-400 dark:border-red-500 shadow-md' : 'border-gray-200 dark:border-gray-700'
                }`}
            >
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="flex-1">
                         <div className="flex items-center gap-3 mb-2">
                             <span className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wide border ${
                                 cls.status === 'Live' 
                                 ? 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800 animate-pulse'
                                 : cls.status === 'Completed'
                                 ? 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:border-gray-600'
                                 : 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'
                             }`}>
                                 {cls.status}
                             </span>
                             <span className="text-sm font-mono text-gray-500 dark:text-gray-400">{cls.subjectCode}</span>
                         </div>
                         <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{cls.subjectName}</h3>
                         <p className="text-gray-700 dark:text-gray-300 font-medium mb-1">{cls.topic}</p>
                         <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                             <span className="flex items-center"><svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>{cls.date}</span>
                             <span className="flex items-center"><svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>{cls.startTime} - {cls.endTime}</span>
                         </div>
                    </div>

                    <div className="flex-shrink-0 w-full md:w-auto flex gap-2">
                        {cls.status !== 'Completed' ? (
                            <button 
                                onClick={() => handleStartClass(cls)}
                                className={`w-full md:w-auto px-6 py-2 font-bold rounded-lg shadow-sm transition-all flex items-center justify-center ${
                                    cls.status === 'Live' 
                                    ? 'bg-red-600 hover:bg-red-700 text-white' 
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                }`}
                            >
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                                {cls.status === 'Live' ? 'Join Hosting' : 'Start Class'}
                            </button>
                        ) : (
                            <button 
                                onClick={() => viewAttendance(cls)}
                                className="w-full md:w-auto px-6 py-2 bg-purple-100 hover:bg-purple-200 dark:bg-purple-900/30 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 font-bold rounded-lg border border-purple-200 dark:border-purple-800 transition-all flex items-center justify-center"
                            >
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>
                                View Report
                            </button>
                        )}
                    </div>
                </div>
            </div>
        ))}
      </div>

      {/* Create Class Modal */}
      {isCreateModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg p-6 animate-[fadeIn_0.2s_ease-out]">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Schedule Online Class</h2>
                  <form onSubmit={handleCreateClass} className="space-y-4">
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Subject</label>
                          <input 
                            type="text" 
                            required 
                            value={newClassSubject} 
                            onChange={e => setNewClassSubject(e.target.value)} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                            placeholder="e.g. Web Development" 
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Topic</label>
                          <input 
                            type="text" 
                            required 
                            value={newClassTopic} 
                            onChange={e => setNewClassTopic(e.target.value)} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                            placeholder="e.g. React Hooks" 
                          />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Date</label>
                              <input 
                                type="date" 
                                required 
                                value={newClassDate} 
                                onChange={e => setNewClassDate(e.target.value)} 
                                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                              />
                          </div>
                          <div>
                              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Start Time</label>
                              <input 
                                type="time" 
                                required 
                                value={newClassTime} 
                                onChange={e => setNewClassTime(e.target.value)} 
                                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors" 
                              />
                          </div>
                      </div>
                      <div>
                           <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Duration (Hours)</label>
                           <select 
                            value={newClassDuration} 
                            onChange={e => setNewClassDuration(e.target.value)} 
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-colors"
                           >
                               <option value="1">1 Hour</option>
                               <option value="2">2 Hours</option>
                               <option value="3">3 Hours</option>
                           </select>
                      </div>

                      <div className="flex justify-end gap-3 mt-6">
                          <button type="button" onClick={() => setIsCreateModalOpen(false)} className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg font-medium">Cancel</button>
                          <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-sm">Schedule Class</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Attendance Report Modal */}
      {attendanceClass && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden animate-[fadeIn_0.2s_ease-out] flex flex-col max-h-[80vh]">
                  <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                      <div>
                          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Attendance Report</h2>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{attendanceClass.subjectName} • {attendanceClass.date}</p>
                      </div>
                      <button onClick={() => setAttendanceClass(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                      </button>
                  </div>
                  
                  <div className="overflow-y-auto p-0">
                      <div className="grid grid-cols-3 gap-4 p-6 bg-gray-50 dark:bg-gray-700/30 border-b border-gray-100 dark:border-gray-700">
                          <div className="text-center">
                              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Total Students</p>
                              <p className="text-2xl font-bold text-gray-800 dark:text-white">45</p>
                          </div>
                          <div className="text-center">
                              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Present</p>
                              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{attendanceClass.attendees}</p>
                          </div>
                          <div className="text-center">
                              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Absent</p>
                              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{45 - (attendanceClass.attendees || 0)}</p>
                          </div>
                      </div>

                      <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                        <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase font-medium text-gray-500 dark:text-gray-400 sticky top-0">
                            <tr>
                                <th className="px-6 py-3">Student</th>
                                <th className="px-6 py-3">Join Time</th>
                                <th className="px-6 py-3">Leave Time</th>
                                <th className="px-6 py-3 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {STUDENT_LIST.map((student, i) => {
                                const isPresent = i < (attendanceClass.attendees || 0);
                                return (
                                    <tr key={student.studentId} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-3 font-medium text-gray-900 dark:text-white flex items-center gap-3">
                                            <img src={student.avatar} className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600" alt=""/>
                                            {student.studentName}
                                        </td>
                                        <td className="px-6 py-3 font-mono text-xs">
                                            {isPresent ? `${attendanceClass.startTime}` : '-'}
                                        </td>
                                        <td className="px-6 py-3 font-mono text-xs">
                                            {isPresent ? `${attendanceClass.endTime}` : '-'}
                                        </td>
                                        <td className="px-6 py-3 text-right">
                                            {isPresent ? (
                                                <span className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 px-2 py-1 rounded text-xs font-bold">Present</span>
                                            ) : (
                                                <span className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 px-2 py-1 rounded text-xs font-bold">Absent</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                      </table>
                  </div>
                  
                  <div className="p-4 border-t border-gray-100 dark:border-gray-700 text-right bg-gray-50 dark:bg-gray-800">
                      <button className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium">Download CSV Report</button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}