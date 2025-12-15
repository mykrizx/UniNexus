import React, { useState } from 'react';
import { User, OnlineClass } from '../types';
import { db } from '../services/database';
import MeetingRoom from './MeetingRoom';

interface OnlineClassStudentProps {
  user: User;
}

export default function OnlineClassStudent({ user }: OnlineClassStudentProps) {
  const [classes] = useState<OnlineClass[]>(() => db.getOnlineClasses());
  const [activeMeeting, setActiveMeeting] = useState<OnlineClass | null>(null);

  const handleJoinClass = (cls: OnlineClass) => {
    if (cls.status === 'Live') {
      setActiveMeeting(cls);
    }
  };

  const handleWatchRecording = (cls: OnlineClass) => {
    if (cls.recordingUrl) {
       window.open(cls.recordingUrl, '_blank');
    } else {
        alert("Recording not available yet.");
    }
  };

  if (activeMeeting) {
      return <MeetingRoom user={user} classSession={activeMeeting} onLeave={() => setActiveMeeting(null)} />;
  }

  return (
    <div className="animate-[fadeIn_0.3s_ease-out] space-y-6">
       <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">Online Classes</h1>
        <p className="opacity-80">Join live sessions or watch recordings of past lectures.</p>
      </div>

      <div className="space-y-4">
        {classes.length === 0 ? (
           <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
               <p className="text-gray-500">No online classes scheduled.</p>
           </div>
        ) : classes.map(cls => (
            <div 
                key={cls.id}
                className={`bg-white dark:bg-gray-800 rounded-xl p-6 border transition-all ${
                    cls.status === 'Live' 
                    ? 'border-red-400 dark:border-red-500 shadow-md ring-1 ring-red-100 dark:ring-red-900/20' 
                    : cls.status === 'Completed'
                    ? 'border-gray-200 dark:border-gray-700 opacity-90'
                    : 'border-blue-200 dark:border-blue-800'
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
                                 {cls.status === 'Live' && <span className="w-2 h-2 bg-red-600 rounded-full inline-block mr-1.5 align-middle"></span>}
                                 {cls.status}
                             </span>
                             <span className="text-sm font-mono text-gray-500 dark:text-gray-400">{cls.subjectCode}</span>
                         </div>
                         <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{cls.subjectName}</h3>
                         <p className="text-gray-700 dark:text-gray-300 font-medium mb-1">{cls.topic}</p>
                         <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                             <span className="flex items-center"><svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>{cls.instructorName}</span>
                             <span className="flex items-center"><svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>{cls.date}</span>
                             <span className="flex items-center"><svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>{cls.startTime} - {cls.endTime}</span>
                         </div>
                    </div>

                    <div className="flex-shrink-0 w-full md:w-auto">
                        {cls.status === 'Live' && (
                            <button 
                                onClick={() => handleJoinClass(cls)}
                                className="w-full md:w-auto px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-lg hover:shadow-red-500/30 transition-all flex items-center justify-center transform hover:scale-105"
                            >
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                                Join Class Now
                            </button>
                        )}
                        {cls.status === 'Upcoming' && (
                            <button disabled className="w-full md:w-auto px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 font-medium rounded-lg cursor-not-allowed border border-gray-200 dark:border-gray-600 flex items-center justify-center">
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                Starts at {cls.startTime}
                            </button>
                        )}
                        {cls.status === 'Completed' && (
                            <button 
                                onClick={() => handleWatchRecording(cls)}
                                className="w-full md:w-auto px-6 py-3 bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 font-bold rounded-lg border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all flex items-center justify-center"
                            >
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                Watch Recording
                            </button>
                        )}
                    </div>
                </div>
            </div>
        ))}
      </div>
    </div>
  );
}