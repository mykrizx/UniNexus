import React, { useState, useEffect, useRef } from 'react';
import { User, OnlineClass, Role } from '../types';

interface MeetingRoomProps {
  user: User;
  classSession: OnlineClass;
  onLeave: () => void;
}

interface Message {
  id: string;
  sender: string;
  text: string;
  time: string;
  isSelf: boolean;
}

export default function MeetingRoom({ user, classSession, onLeave }: MeetingRoomProps) {
  // New State for Lobby
  const [hasJoined, setHasJoined] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  // Defaults set to TRUE (OFF) for privacy
  const [isMuted, setIsMuted] = useState(true);
  const [isVideoOff, setIsVideoOff] = useState(true);
  
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [permissionError, setPermissionError] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'chat' | 'people'>('chat');
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'System', text: `Welcome to ${classSession.subjectName}. Class started.`, time: '10:00', isSelf: false },
    { id: '2', sender: 'Prof. John Smith', text: 'Please turn on your cameras everyone.', time: '10:02', isSelf: false },
    { id: '3', sender: 'Maria Garcia', text: 'Can you hear me?', time: '10:05', isSelf: false },
  ]);
  const [newMessage, setNewMessage] = useState('');
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  // Initialize Camera
  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      // Check if mediaDevices is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          console.error("Media Devices API not supported");
          setPermissionError(true);
          if (!isVideoOff) setIsVideoOff(true); 
          return;
      }

      try {
        if (!isVideoOff) {
          setPermissionError(false);
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          setLocalStream(stream);
        } else {
            // Stop tracks if we turned video off
            if (localStream) {
                localStream.getTracks().forEach(t => t.stop());
                setLocalStream(null);
            }
        }
      } catch (err) {
        console.error("Error accessing media devices:", err);
        setPermissionError(true);
        setIsVideoOff(true); 
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isVideoOff]);

  // Sync Local Stream to Ref (Handling Re-renders/Re-parenting)
  useEffect(() => {
      if (localVideoRef.current && localStream) {
          localVideoRef.current.srcObject = localStream;
      }
  }, [localStream, isScreenSharing, user.role, hasJoined]); // Dependencies that might change layout

  // Handle Screen Share Stream
  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  const toggleMute = () => setIsMuted(!isMuted);
  const toggleVideo = () => {
      if (permissionError && isVideoOff) {
         setPermissionError(false);
      }
      setIsVideoOff(!isVideoOff);
  };
  const toggleSidebar = () => setShowSidebar(!showSidebar);

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
        // Stop sharing
        if (screenStream) {
            screenStream.getTracks().forEach(track => track.stop());
            setScreenStream(null);
        }
        setIsScreenSharing(false);
    } else {
        // Start sharing
        try {
            // @ts-ignore
            if (!navigator.mediaDevices?.getDisplayMedia) {
                alert("Screen sharing is not supported in this browser.");
                return;
            }
            const stream = await navigator.mediaDevices!.getDisplayMedia({ video: true, audio: true });
            setScreenStream(stream);
            setIsScreenSharing(true);
            
            const track = stream.getVideoTracks()[0];
            if (track) {
                track.onended = () => {
                    setScreenStream(null);
                    setIsScreenSharing(false);
                };
            }
        } catch (err) {
            console.error("Error starting screen share:", err);
            setIsScreenSharing(false);
        }
    }
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const msg: Message = {
      id: Date.now().toString(),
      sender: user.name,
      text: newMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSelf: true
    };

    setMessages([...messages, msg]);
    setNewMessage('');
  };

  const handleJoinSession = () => {
      // Teachers join immediately as host
      if (user.role === Role.TEACHER) {
          setHasJoined(true);
          return;
      }

      setIsJoining(true);
      // Simulate "Asking for permission..." delay for students
      setTimeout(() => {
          setIsJoining(false);
          setHasJoined(true);
      }, 2000);
  };

  // --- LOBBY VIEW ---
  if (!hasJoined) {
      return (
        <div className="fixed inset-0 z-50 bg-[#1a1a1a] text-white flex items-center justify-center p-4">
            <div className="bg-[#252525] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
                {/* Left: Preview */}
                <div className="flex-1 p-6 flex flex-col items-center justify-center bg-black/20">
                    <div className="w-full aspect-video bg-gray-900 rounded-xl overflow-hidden relative mb-6 border border-gray-800 shadow-inner">
                        <video 
                            ref={localVideoRef} 
                            autoPlay 
                            muted 
                            playsInline 
                            className={`w-full h-full object-cover transform scale-x-[-1] ${isVideoOff ? 'hidden' : ''}`} 
                        />
                        {isVideoOff && (
                            <div className="w-full h-full flex items-center justify-center bg-gray-800">
                                {permissionError ? (
                                    <div className="text-center">
                                        <svg className="w-10 h-10 text-red-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                                        <p className="text-sm text-red-400">Camera blocked</p>
                                    </div>
                                ) : (
                                    <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center text-3xl font-bold text-gray-400">
                                        {user.name.charAt(0)}
                                    </div>
                                )}
                            </div>
                        )}
                        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4">
                            <button 
                                onClick={toggleMute}
                                className={`p-3 rounded-full transition-all shadow-lg ${isMuted ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-white'}`}
                            >
                                {isMuted ? (
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
                                ) : (
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                                )}
                            </button>
                            <button 
                                onClick={toggleVideo}
                                className={`p-3 rounded-full transition-all shadow-lg ${isVideoOff ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-white'}`}
                            >
                                {isVideoOff ? (
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
                                ) : (
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                                )}
                            </button>
                        </div>
                    </div>
                    <p className="text-sm text-gray-400">Check your audio and video before joining.</p>
                </div>

                {/* Right: Details & Action */}
                <div className="flex-1 p-8 flex flex-col justify-center border-l border-gray-700 bg-[#252525]">
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold mb-2">{classSession.subjectName}</h2>
                        <div className="flex items-center text-gray-400 text-sm gap-2">
                             <span className="bg-blue-900/50 text-blue-300 px-2 py-0.5 rounded text-xs font-bold">{classSession.subjectCode}</span>
                             <span>with {classSession.instructorName}</span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {isJoining ? (
                             <button disabled className="w-full py-4 rounded-xl bg-gray-600 text-white font-bold text-lg flex items-center justify-center cursor-wait">
                                 <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                 Asking for permission...
                             </button>
                        ) : (
                            <button 
                                onClick={handleJoinSession}
                                className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg transition-all transform hover:scale-[1.02] shadow-xl"
                            >
                                {user.role === Role.TEACHER ? 'Join Class' : 'Ask to Join'}
                            </button>
                        )}
                        <button 
                            onClick={onLeave}
                            className="w-full py-3 rounded-xl border border-gray-600 text-gray-400 hover:text-white hover:bg-gray-700 font-medium transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
      );
  }

  // --- MAIN MEETING VIEW ---
  const ParticipantsList = () => (
    <div className="space-y-4">
      {/* Instructor Row in Sidebar - Only show if current user is NOT the instructor */}
      {user.role !== Role.TEACHER && (
      <div className="flex items-center justify-between">
        <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-3 border border-blue-300">
               {classSession.instructorName.charAt(0)}
            </div>
            <div>
                <p className="text-sm font-bold text-gray-200">{classSession.instructorName}</p>
                <p className="text-xs text-gray-400">Host</p>
            </div>
        </div>
        <div className="flex gap-2">
            <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"></path></svg>
        </div>
      </div>
      )}
      
      {/* Self Row in Sidebar */}
      <div className="flex items-center justify-between bg-gray-700/30 p-2 rounded-lg">
        <div className="flex items-center">
            <img src={user.avatar} className="w-8 h-8 rounded-full mr-3 border border-gray-500" alt="Me" />
            <div>
                <p className="text-sm font-bold text-gray-200">{user.name} (You{user.role === Role.TEACHER ? ' - Host' : ''})</p>
            </div>
        </div>
        <div className="flex gap-2">
            {isMuted ? (
                <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
            ) : (
                <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"></path></svg>
            )}
        </div>
      </div>

      {/* Other Mock Participants */}
      {['Maria Garcia', 'Alice Smith', 'Bob Johnson', 'Student 4', 'Student 5'].slice(0, showSidebar ? 3 : 5).map((name, i) => (
         <div key={i} className="flex items-center justify-between">
            <div className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mr-3 text-xs bg-gray-600 text-gray-300`}>
                    {name.charAt(0)}
                </div>
                <p className="text-sm text-gray-300">{name}</p>
            </div>
             <div className="flex gap-2">
                <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
            </div>
         </div>
      ))}
    </div>
  );

  const visibleStudents = user.role === Role.TEACHER 
    ? (showSidebar ? [1,2,3,4,5] : [1,2,3,4,5,6]) 
    : (showSidebar ? [1,2,3,4] : [1,2,3,4,5]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1a1a] text-white flex flex-col h-screen overflow-hidden">
      
      {/* Top Bar */}
      <div className="h-16 bg-[#252525] flex items-center justify-between px-6 border-b border-gray-700 shrink-0">
         <div>
            <h2 className="font-bold text-lg">{classSession.subjectName}</h2>
            <div className="flex items-center text-xs text-gray-400 gap-2">
                <span className="bg-red-600 text-white px-1.5 rounded text-[10px] font-bold animate-pulse">REC</span>
                <span>{classSession.topic}</span>
                <span>•</span>
                <span>{classSession.startTime} - {classSession.endTime}</span>
            </div>
         </div>
         <div className="flex items-center gap-4 text-sm font-medium">
             <div className="flex -space-x-2">
                 <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-xs border-2 border-[#252525]">A</div>
                 <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-xs border-2 border-[#252525]">M</div>
                 <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-xs border-2 border-[#252525]">+22</div>
             </div>
             <span className="text-gray-400">24 Attendees</span>
         </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Video Stage */}
        <div className="flex-1 flex flex-col p-4 relative transition-all duration-300">
            
            {/* Spotlight (Instructor/Shared Screen) */}
            <div className="flex-1 bg-black rounded-xl overflow-hidden relative mb-4 flex items-center justify-center border border-gray-800">
                 
                 {isScreenSharing ? (
                    <>
                        <div className="absolute top-4 left-4 bg-blue-600 px-3 py-1 rounded text-sm font-medium flex items-center gap-2 z-10 shadow-lg">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
                            You are sharing your screen
                        </div>
                        <video 
                            ref={screenVideoRef}
                            autoPlay 
                            muted // Always mute local screen share playback
                            playsInline 
                            className="w-full h-full object-contain bg-black"
                        />
                    </>
                 ) : user.role === Role.TEACHER ? (
                     // --- TEACHER HOST VIEW ---
                     <>
                        <div className="absolute top-4 left-4 bg-black/50 px-3 py-1 rounded text-sm font-medium flex items-center gap-2 z-10">
                             <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                             {user.name} (Host)
                         </div>
                         
                         {/* Spotlight Mute Icon */}
                         {isMuted && (
                            <div className="absolute bottom-4 right-4 bg-red-600/90 p-2.5 rounded-full z-10 shadow-lg">
                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
                            </div>
                         )}
                         
                         <video 
                             ref={localVideoRef} 
                             autoPlay 
                             muted 
                             playsInline 
                             className={`w-full h-full object-cover transform scale-x-[-1] ${isVideoOff ? 'hidden' : ''}`} 
                         />
                         {isVideoOff && (
                             <div className="w-full h-full flex items-center justify-center bg-gray-800">
                                <div className="text-center">
                                    {permissionError ? (
                                         <>
                                            <svg className="w-20 h-20 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                                            <p className="text-xl text-red-400 font-bold">Camera Access Denied</p>
                                         </>
                                    ) : (
                                        <>
                                            <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center text-5xl font-bold text-gray-500 mx-auto mb-4">
                                                {user.name.charAt(0)}
                                            </div>
                                            <p className="text-gray-500 text-lg">Camera is off</p>
                                        </>
                                    )}
                                </div>
                             </div>
                         )}
                     </>
                 ) : (
                    // --- STUDENT VIEW of Remote Instructor ---
                    <>
                         <div className="absolute top-4 left-4 bg-black/50 px-3 py-1 rounded text-sm font-medium flex items-center gap-2">
                             <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                             {classSession.instructorName} (Host)
                         </div>
                         {/* Mock Instructor Video */}
                         <div className="w-full h-full flex items-center justify-center bg-gray-800">
                              <div className="text-center">
                                   <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center text-4xl font-bold text-gray-500 mx-auto mb-4">
                                       {classSession.instructorName.charAt(0)}
                                   </div>
                                   <p className="text-gray-500">Camera is off</p>
                              </div>
                         </div>
                    </>
                 )}
            </div>

            {/* Participants Strip */}
            <div className="h-40 flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
                {/* Local User Strip Item - Show if I'm a student OR if I'm a teacher screen sharing (so I can see myself) */}
                {(user.role !== Role.TEACHER || isScreenSharing) && (
                <div className="w-60 bg-gray-800 rounded-xl overflow-hidden relative shrink-0 border-2 border-blue-500/50">
                    <video 
                        ref={localVideoRef} 
                        autoPlay 
                        muted 
                        playsInline 
                        className={`w-full h-full object-cover transform scale-x-[-1] ${isVideoOff ? 'hidden' : ''}`} 
                    />
                    {isVideoOff && (
                        <div className="w-full h-full flex items-center justify-center bg-gray-800 relative group">
                             {permissionError ? (
                                 <div className="text-center p-2">
                                     <svg className="w-8 h-8 text-red-500 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                                     <p className="text-xs text-red-400 font-bold">Access Denied</p>
                                 </div>
                             ) : (
                                <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center font-bold text-lg">
                                    {user.name.charAt(0)}
                                </div>
                             )}
                        </div>
                    )}
                    <div className="absolute bottom-2 left-2 text-xs font-bold bg-black/60 px-2 py-0.5 rounded">You</div>
                    {/* Local User Strip Mute Icon */}
                    {isMuted && (
                        <div className="absolute bottom-2 right-2 bg-red-600/90 p-1.5 rounded-full z-10">
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
                        </div>
                    )}
                </div>
                )}

                {/* Mock Others */}
                {visibleStudents.map((i) => (
                    <div key={i} className="w-60 bg-gray-800 rounded-xl overflow-hidden relative shrink-0 flex items-center justify-center animate-[fadeIn_0.3s_ease-out]">
                        <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-lg text-white/50">
                             S{i}
                        </div>
                        <div className="absolute bottom-2 left-2 text-xs font-bold bg-black/60 px-2 py-0.5 rounded">Student {i}</div>
                        {/* Simulate mute for specific mock students */}
                        {(i === 2 || i === 5) && (
                            <div className="absolute bottom-2 right-2 bg-red-600/90 p-1.5 rounded-full z-10">
                                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>

        {/* Right Sidebar */}
        {showSidebar && (
            <div className="w-80 bg-[#252525] border-l border-gray-700 flex flex-col animate-[slideLeft_0.2s_ease-out] shadow-xl">
                <div className="flex border-b border-gray-700">
                    <button 
                        onClick={() => setSidebarTab('chat')}
                        className={`flex-1 py-3 text-sm font-bold ${sidebarTab === 'chat' ? 'text-blue-400 border-b-2 border-blue-400' : 'text-gray-400 hover:text-gray-200'}`}
                    >
                        Chat
                    </button>
                    <button 
                        onClick={() => setSidebarTab('people')}
                        className={`flex-1 py-3 text-sm font-bold ${sidebarTab === 'people' ? 'text-blue-400 border-b-2 border-blue-400' : 'text-gray-400 hover:text-gray-200'}`}
                    >
                        People (25)
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                    {sidebarTab === 'chat' ? (
                        <div className="space-y-4">
                            {messages.map((msg) => (
                                <div key={msg.id} className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}`}>
                                    <div className="flex items-baseline gap-2 mb-1">
                                        <span className="text-xs font-bold text-gray-300">{msg.sender}</span>
                                        <span className="text-[10px] text-gray-500">{msg.time}</span>
                                    </div>
                                    <div className={`px-3 py-2 rounded-lg text-sm max-w-[90%] break-words ${msg.isSelf ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-gray-700 text-gray-200 rounded-tl-none'}`}>
                                        {msg.text}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <ParticipantsList />
                    )}
                </div>

                {sidebarTab === 'chat' && (
                    <div className="p-4 bg-[#1f1f1f] border-t border-gray-700">
                        <form onSubmit={sendMessage} className="relative">
                            <input 
                                type="text" 
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder="Send a message..." 
                                className="w-full bg-gray-700 text-white text-sm rounded-full py-2.5 pl-4 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button type="submit" className="absolute right-2 top-1.5 p-1 text-gray-400 hover:text-blue-400">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                            </button>
                        </form>
                    </div>
                )}
            </div>
        )}
      </div>

      {/* Bottom Control Bar */}
      <div className="h-20 bg-[#252525] border-t border-gray-700 flex items-center justify-between px-8 shrink-0 relative z-20">
          {/* Left info (Time) */}
          <div className="text-white font-mono text-sm hidden md:block w-32">
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>

          {/* Center Controls */}
          <div className="flex items-center gap-4">
              <button 
                  onClick={toggleMute}
                  className={`p-3 rounded-full transition-all ${isMuted ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-white'}`}
                  title={isMuted ? "Unmute" : "Mute"}
              >
                  {isMuted ? (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
                  ) : (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                  )}
              </button>

              <button 
                  onClick={toggleVideo}
                  className={`p-3 rounded-full transition-all ${isVideoOff ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-white'}`}
                  title={isVideoOff ? (permissionError ? "Camera Access Denied" : "Turn Camera On") : "Turn Camera Off"}
              >
                  {isVideoOff ? (
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
                  ) : (
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                  )}
              </button>

              <button 
                  onClick={toggleScreenShare}
                  className={`p-3 rounded-full transition-all ${isScreenSharing ? 'bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400 ring-offset-2 ring-offset-[#252525]' : 'bg-gray-700 hover:bg-gray-600 text-white'}`}
                  title={isScreenSharing ? "Stop Sharing Screen" : "Share Screen"}
              >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
              </button>
              
              <button 
                  onClick={onLeave}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-full font-bold flex items-center gap-2 transition-all hover:scale-105 shadow-lg"
              >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                  Leave
              </button>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3 w-32 justify-end">
              <button 
                  onClick={toggleSidebar}
                  className={`p-2 rounded-lg transition-colors ${showSidebar ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}
                  title={showSidebar ? "Close Sidebar" : "Open Sidebar"}
              >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
              </button>
              <button className="p-2 text-gray-400 hover:bg-gray-700 rounded-lg">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg>
              </button>
          </div>

      </div>
    </div>
  );
}