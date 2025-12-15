import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import AdminDashboard from './components/AdminDashboard';
import Settings from './components/Settings';
import PaymentPage from './components/PaymentPage';
import OnlineClassStudent from './components/OnlineClassStudent';
import OnlineClassTeacher from './components/OnlineClassTeacher';
import { User, Role, Fee, Notification } from './types';
import { db } from './services/database';

function App() {
  // Initialize state from Database
  const [users, setUsers] = useState<User[]>(() => db.getUsers());
  const [fees, setFees] = useState<Fee[]>(() => db.getFees());
  const [notifications, setNotifications] = useState<Notification[]>(() => db.getNotifications());
  
  // Lifted Attendance State (Map of examId -> record)
  const [adminAttendance, setAdminAttendance] = useState(() => db.getAdminAttendance());

  const [user, setUser] = useState<User | null>(null);
  const [blockedUser, setBlockedUser] = useState<User | null>(null); // For handling the blocked view
  const [isBlockAcknowledged, setIsBlockAcknowledged] = useState(false); // Track if user has seen the block alert
  
  const [currentView, setCurrentView] = useState<'dashboard' | 'online-classes' | 'settings' | 'payment' | 'notifications'>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [fontSize, setFontSize] = useState<'Small' | 'Medium' | 'Large'>('Medium');

  const [selectedFee, setSelectedFee] = useState<Fee | null>(null);

  // Admin Navigation State
  const [adminViewMode, setAdminViewMode] = useState<'debtors' | null>(null);
  const [adminTargetStudentId, setAdminTargetStudentId] = useState<string | null>(null);
  const [showDebtorsModal, setShowDebtorsModal] = useState(false);

  // Persistence Effects
  useEffect(() => {
    db.saveUsers(users);
  }, [users]);

  useEffect(() => {
    db.saveFees(fees);
  }, [fees]);

  useEffect(() => {
    db.saveNotifications(notifications);
  }, [notifications]);

  useEffect(() => {
    db.saveAdminAttendance(adminAttendance);
  }, [adminAttendance]);

  // Apply dark mode class to the wrapper
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Apply font size scaling to the root element
  useEffect(() => {
    const root = document.documentElement;
    switch (fontSize) {
      case 'Small':
        root.style.fontSize = '14px';
        break;
      case 'Large':
        root.style.fontSize = '18px';
        break;
      case 'Medium':
      default:
        root.style.fontSize = '16px';
        break;
    }
  }, [fontSize]);

  // --- Login & Blocking Logic ---

  const handleLogin = (loggedInUser: User) => {
      // Find the user in our state to ensure we get the latest blocked status
      const liveUser = users.find(u => u.id === loggedInUser.id) || loggedInUser;
      
      if (liveUser.isBlocked) {
          setBlockedUser(liveUser);
          setIsBlockAcknowledged(false); // Reset acknowledgement on new login attempt
      } else {
          setUser(liveUser);
      }
  };

  const handleBlockedLogin = (blockedUserAttempt: User) => {
      setBlockedUser(blockedUserAttempt);
      setIsBlockAcknowledged(false); // Reset acknowledgement on new login attempt
  };

  const handleLogout = () => {
    setUser(null);
    setBlockedUser(null);
    setIsBlockAcknowledged(false);
    setCurrentView('dashboard');
    setIsMobileMenuOpen(false);
  };

  // --- Payment Logic (Normal & Blocked) ---

  const handlePayFee = (fee: Fee) => {
    setSelectedFee(fee);
    // If user is logged in normally, switch view. If blocked, view logic handles it.
    if (user) setCurrentView('payment');
  };

  const handlePaymentSuccess = () => {
    if (selectedFee) {
        setFees(prev => prev.map(f => f.id === selectedFee.id ? { ...f, status: 'Paid' } : f));
        
        // Add Notification for Admin
        const payerName = user ? user.name : (blockedUser ? blockedUser.name : 'Unknown Student');
        const payerId = user ? user.id : (blockedUser ? blockedUser.id : undefined);
        
        const newNotif: Notification = {
            id: `pay_${Date.now()}`,
            type: 'payment',
            message: `${payerName} has paid ${selectedFee.description}.`,
            date: 'Just Now',
            relatedStudentId: payerId,
            isRead: false
        };
        setNotifications(prev => [newNotif, ...prev]);
    }

    alert("Payment Successful!");
    
    // If this was a blocked user paying
    if (blockedUser) {
        alert("Admin has been notified. Your account will be unblocked shortly.");
        // We stay on the blocked view, but reset selected fee to show list again
        setSelectedFee(null);
    } else {
        setSelectedFee(null);
        setCurrentView('settings');
    }
  };

  const handlePaymentCancel = () => {
    setSelectedFee(null);
    if (user) setCurrentView('settings');
  };

  // --- Admin Actions ---

  const handleUnblockUser = (studentId: string) => {
      if (window.confirm("Unblock this student?")) {
          setUsers(prev => prev.map(u => u.id === studentId ? { ...u, isBlocked: false } : u));
          // Also mark notification as read/handled
          setNotifications(prev => prev.map(n => n.relatedStudentId === studentId ? { ...n, isRead: true } : n));
      }
  };

  const handleNotificationClick = (notif: Notification) => {
      if (notif.action === 'view_debtors') {
          setShowDebtorsModal(true);
      }
  };

  const getDebtors = () => {
      return users.filter(u => u.role === Role.STUDENT).map(u => {
          const studentFees = fees.filter(f => f.studentId === u.id);
          const totalDue = studentFees
              .filter(f => f.status !== 'Paid')
              .reduce((acc, curr) => acc + curr.amount, 0);
          return { ...u, totalDue };
      }).filter(u => u.totalDue > 0).sort((a, b) => b.totalDue - a.totalDue);
  };

  const handleBlockAllDebtors = () => {
      const debtors = getDebtors();
      if (debtors.length === 0) return;
      
      const hasUnblocked = debtors.some(u => !u.isBlocked);
      const action = hasUnblocked ? "BLOCK" : "UNBLOCK";
      
      if (window.confirm(`Are you sure you want to ${action} all ${debtors.length} students with outstanding fees?`)) {
          const idsToUpdate = new Set(debtors.map(u => u.id));
          setUsers(prev => prev.map(u => 
              idsToUpdate.has(u.id) ? { ...u, isBlocked: hasUnblocked } : u
          ));
      }
  };

  const handleViewDebtorProfile = (studentId: string) => {
      setShowDebtorsModal(false);
      setAdminTargetStudentId(studentId);
      // If we are already on dashboard, force re-render or ensure props update triggers effect
      if (currentView !== 'dashboard') {
          setCurrentView('dashboard');
      }
  };

  const handleReportSubmission = (data: { type: string; studentId: string; description: string; isUrgent: boolean; examId?: string }) => {
      const studentName = users.find(u => u.id === data.studentId)?.name || 'Unknown Student';
      
      // 1. Create Notification
      const newNotif: Notification = {
          id: `rpt_${Date.now()}`,
          type: 'alert',
          message: `${data.isUrgent ? '[URGENT] ' : ''}${data.type}: ${studentName} - ${data.description}`,
          date: 'Just Now',
          isRead: false,
          relatedStudentId: data.studentId
      };
      setNotifications(prev => [newNotif, ...prev]);

      // 2. Update Exam Attendance Status (if linked to an exam)
      if (data.examId && data.studentId) {
          let newStatus = '';
          if (['Cheating/Malpractice', 'Disruptive Behavior'].includes(data.type)) {
              newStatus = 'Investigate';
          } else if (data.type === 'Medical Emergency') {
              newStatus = 'MC';
          }

          if (newStatus) {
              setAdminAttendance(prev => {
                  const examData = prev[data.examId!] || {};
                  const studentRecord = examData[data.studentId] || { status: 'Pending', timeIn: '-', timeOut: '-' };
                  
                  return {
                      ...prev,
                      [data.examId!]: {
                          ...examData,
                          [data.studentId]: {
                              ...studentRecord,
                              status: newStatus
                          }
                      }
                  };
              });
          }
      }

      alert("Report submitted to Admin. Attendance status updated.");
  };

  // --- Render Logic ---

  // 1. Blocked User View (Special Workflow)
  if (blockedUser) {
      // Step 1: Notification / Acknowledge Modal
      if (!isBlockAcknowledged) {
          return (
              <div className="min-h-screen bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-4 animate-[fadeIn_0.3s_ease-out]">
                  <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl max-w-md w-full text-center border-t-4 border-red-600 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-red-700"></div>
                      <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                      </div>
                      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Access Denied</h1>
                      <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
                          Your account has been temporarily blocked due to outstanding school fees. You must settle your dues to regain access to the portal.
                      </p>
                      
                      <div className="space-y-3">
                          <button 
                              onClick={() => setIsBlockAcknowledged(true)}
                              className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg hover:shadow-red-500/30 transition-all transform hover:-translate-y-0.5 flex items-center justify-center"
                          >
                              Acknowledge & Proceed to Payment
                              <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                          </button>
                          
                          <button 
                              onClick={handleLogout}
                              className="w-full py-3 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white text-sm font-medium transition-colors"
                          >
                              Return to Login
                          </button>
                      </div>
                  </div>
              </div>
          );
      }

      // Step 2: Payment Page
      const blockedUserFees = fees.filter(f => f.studentId === blockedUser.id);
      
      return (
          <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-4 animate-[slideUp_0.3s_ease-out]">
              <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-lg w-full border border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
                      <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                          <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                          Settlement Required
                      </h1>
                      <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Sign Out</button>
                  </div>

                  {selectedFee ? (
                      <PaymentPage 
                          fee={selectedFee} 
                          onSuccess={handlePaymentSuccess} 
                          onCancel={() => setSelectedFee(null)} // Go back to list instead of logging out
                      />
                  ) : (
                      <div className="space-y-6">
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                              Please select an outstanding fee to pay. Once payment is confirmed by the admin, your account will be reactivated.
                          </p>

                          <div className="space-y-3">
                              {blockedUserFees.filter(f => f.status === 'Outstanding' || f.status === 'Overdue').map(fee => (
                                  <div key={fee.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-blue-400 transition-colors group">
                                      <div>
                                          <p className="font-bold text-gray-800 dark:text-white">{fee.description}</p>
                                          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-1">
                                              <span className={`mr-2 ${fee.status === 'Overdue' ? 'text-red-500 font-bold' : ''}`}>{fee.status}</span>
                                              <span>• Due: {fee.dueDate}</span>
                                          </div>
                                      </div>
                                      <div className="text-right">
                                          <p className="font-mono font-bold text-lg text-gray-900 dark:text-white mb-1">${fee.amount}</p>
                                          <button 
                                              onClick={() => handlePayFee(fee)}
                                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-4 py-2 rounded-lg font-bold shadow-sm transition-transform active:scale-95"
                                          >
                                              Pay
                                          </button>
                                      </div>
                                  </div>
                              ))}
                              
                              {blockedUserFees.filter(f => f.status === 'Outstanding' || f.status === 'Overdue').length === 0 && (
                                  <div className="text-center py-8 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-100 dark:border-green-900">
                                      <svg className="w-12 h-12 text-green-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                      <p className="text-green-800 dark:text-green-300 font-bold">No outstanding fees!</p>
                                      <p className="text-green-600 dark:text-green-400 text-sm mt-1">Your account is pending admin reactivation.</p>
                                  </div>
                              )}
                          </div>
                      </div>
                  )}
              </div>
          </div>
      );
  }

  // 2. Login View
  if (!user) {
    return <Login onLogin={handleLogin} users={users} onBlockedLogin={handleBlockedLogin} />;
  }

  // 3. Main App Views
  const renderContent = () => {
    if (currentView === 'payment' && selectedFee) {
        return (
            <PaymentPage 
                fee={selectedFee} 
                onSuccess={handlePaymentSuccess} 
                onCancel={handlePaymentCancel} 
            />
        );
    }

    if (currentView === 'notifications' && user.role === Role.ADMIN) {
        return (
            <div className="animate-[fadeIn_0.3s_ease-out] max-w-4xl mx-auto">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-800 dark:text-white">Notifications</h2>
                        <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded-full">{notifications.filter(n => !n.isRead).length} New</span>
                    </div>
                    <div className="divide-y divide-gray-100 dark:divide-gray-700">
                        {notifications.length === 0 ? (
                            <div className="p-8 text-center text-gray-500">No notifications.</div>
                        ) : (
                            notifications.map(notif => (
                                <div 
                                    key={notif.id} 
                                    onClick={() => handleNotificationClick(notif)}
                                    className={`p-6 flex items-start gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${!notif.isRead ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''} ${notif.action ? 'cursor-pointer group' : ''}`}
                                >
                                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${!notif.isRead ? 'bg-blue-600' : 'bg-transparent'} ${notif.type === 'alert' ? 'bg-red-500' : ''}`}></div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-start">
                                            <p className={`font-medium text-sm ${notif.action ? 'text-blue-700 dark:text-blue-300 group-hover:underline' : 'text-gray-900 dark:text-white'}`}>
                                                {notif.message}
                                            </p>
                                            <span className="text-xs text-gray-400 whitespace-nowrap ml-4">{notif.date}</span>
                                        </div>
                                        {notif.type === 'payment' && notif.relatedStudentId && (
                                            <div className="mt-3">
                                                {/* Check if student is still blocked to show button */}
                                                {users.find(u => u.id === notif.relatedStudentId)?.isBlocked ? (
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (notif.relatedStudentId) handleUnblockUser(notif.relatedStudentId);
                                                        }}
                                                        className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-md font-medium shadow-sm transition-colors flex items-center gap-1"
                                                    >
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                                                        Unblock Account
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-green-600 font-medium flex items-center">
                                                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                                        Account Unblocked
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        );
    }

    if (currentView === 'settings') {
        // Filter fees so students only see their own in settings
        const userFees = fees.filter(f => f.studentId === user.id);
        
        return (
            <Settings 
                user={user} 
                currentTheme={theme} 
                setTheme={setTheme} 
                fontSize={fontSize}
                setFontSize={setFontSize}
                fees={userFees} // PASS FILTERED FEES
                onPayFee={handlePayFee}
            />
        );
    }

    if (currentView === 'online-classes') {
        if (user.role === Role.STUDENT) {
            return <OnlineClassStudent user={user} />;
        } else if (user.role === Role.TEACHER) {
            return <OnlineClassTeacher user={user} />;
        } else {
            return <div className="p-8 text-center text-gray-500">Not available for Admin</div>;
        }
    }

    // Dashboard View
    switch (user.role) {
      case Role.STUDENT:
        return <StudentDashboard user={user} />;
      case Role.TEACHER:
        return <TeacherDashboard user={user} onReportSubmit={handleReportSubmission} />;
      case Role.ADMIN:
        return (
            <AdminDashboard 
                user={user} 
                users={users} 
                setUsers={setUsers}
                notifications={notifications}
                fees={fees} // Pass ALL fees to admin so they can see everyone
                allAttendanceData={adminAttendance} // Pass lifted state
                setAllAttendanceData={setAdminAttendance} // Pass setter
                initialView={adminViewMode}
                initialStudentId={adminTargetStudentId}
                onClearInitialView={() => {
                    setAdminViewMode(null);
                    setAdminTargetStudentId(null);
                }}
            />
        );
      default:
        return <div>Unknown Role</div>;
    }
  };

  const handleNavClick = (view: 'dashboard' | 'online-classes' | 'settings' | 'notifications') => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
  };

  const scrollToSection = (id: string) => {
    if (currentView !== 'dashboard') {
        setCurrentView('dashboard');
        setTimeout(() => {
            const element = document.getElementById(id);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 100);
    } else {
        const element = document.getElementById(id);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <div className={`min-h-screen flex flex-col md:flex-row transition-colors duration-200 ${theme === 'dark' ? 'dark bg-gray-900' : 'bg-gray-50'} text-gray-900 dark:text-gray-100 font-sans`}>
      
      {/* Mobile Header with Hamburger */}
      <div className="md:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center sticky top-0 z-30">
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 focus:outline-none"
        >
          {isMobileMenuOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
          )}
        </button>
        <span className="text-xl font-bold text-blue-800 dark:text-blue-400 tracking-tight">UniNexus</span>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col shadow-xl md:shadow-sm transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center px-6 border-b border-gray-100 dark:border-gray-700 hidden md:flex">
           <span className="text-2xl font-bold text-blue-800 dark:text-blue-400 tracking-tight">UniNexus</span>
        </div>

        <nav className="flex-1 p-4 space-y-2">
            <div>
              <button 
                  onClick={() => handleNavClick('dashboard')}
                  className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'dashboard' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              >
                  <span className="mr-3 text-lg">🏠</span> Dashboard
              </button>
              
              {/* Sub-categories */}
              {user.role === Role.STUDENT && currentView === 'dashboard' && (
                <div className="ml-9 mt-1 space-y-1 border-l-2 border-gray-100 dark:border-gray-700 pl-2">
                    <button onClick={() => scrollToSection('section-today')} className="block w-full text-left px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-md transition-colors">Today's Classes</button>
                    <button onClick={() => scrollToSection('section-exams')} className="block w-full text-left px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-md transition-colors">Exam Schedule</button>
                    <button onClick={() => scrollToSection('section-assignments')} className="block w-full text-left px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-md transition-colors">Assignments</button>
                </div>
              )}
            </div>

            {(user.role === Role.STUDENT || user.role === Role.TEACHER) && (
                <button 
                    onClick={() => handleNavClick('online-classes')}
                    className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'online-classes' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                >
                    <span className="mr-3 text-lg">💻</span> Online Classes
                </button>
            )}

            {/* Admin Notifications Link */}
            {user.role === Role.ADMIN && (
                <button 
                    onClick={() => handleNavClick('notifications')}
                    className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'notifications' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                >
                    <span className="mr-3 text-lg">🔔</span> Notifications
                    {notifications.some(n => !n.isRead) && <span className="ml-auto w-2 h-2 bg-red-500 rounded-full"></span>}
                </button>
            )}

             <button 
                onClick={() => handleNavClick('settings')}
                className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'settings' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
            >
                <span className="mr-3 text-lg">⚙️</span> Settings
            </button>
        </nav>

        <div className="p-4 border-t border-gray-100 dark:border-gray-700">
            <div className="flex items-center mb-4 px-2 p-2 rounded-lg">
                <img src={user.avatar} className="w-8 h-8 rounded-full mr-2 bg-gray-100 dark:bg-gray-600" alt="Avatar"/>
                <div className="overflow-hidden">
                    <p className="text-sm font-bold truncate text-gray-900 dark:text-gray-100">{user.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.role}</p>
                </div>
            </div>
            <button 
                onClick={handleLogout}
                className="w-full text-center py-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors"
            >
                Sign Out
            </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto h-[calc(100vh-64px)] md:h-screen p-4 md:p-8 bg-gray-50 dark:bg-gray-900 relative">
        <div className="max-w-6xl mx-auto">
             {renderContent()}
        </div>
      </main>

      {/* Debtors Modal */}
      {showDebtorsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col border border-gray-200 dark:border-gray-700">
                  <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 rounded-t-xl">
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                          <span className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-2 rounded-lg mr-3 shadow-sm">💰</span>
                          Outstanding Fees Report
                      </h2>
                      <button onClick={() => setShowDebtorsModal(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                      </button>
                  </div>
                  
                  <div className="overflow-y-auto p-0 flex-1">
                      {getDebtors().length === 0 ? (
                          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
                              <svg className="w-16 h-16 mx-auto mb-4 text-green-500 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                              <p className="text-lg font-medium">No outstanding debts!</p>
                              <p className="text-sm">All students are up to date with payments.</p>
                          </div>
                      ) : (
                          <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                              <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 uppercase font-medium text-xs sticky top-0 z-10">
                                  <tr>
                                      <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800">Student</th>
                                      <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800 text-right">Total Due</th>
                                      <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800 text-right">Status</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                  {getDebtors().map(debtor => (
                                      <tr 
                                        key={debtor.id} 
                                        onClick={() => handleViewDebtorProfile(debtor.id)}
                                        className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer group"
                                      >
                                          <td className="px-6 py-4 flex items-center gap-3">
                                              <img src={debtor.avatar} alt="" className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600" />
                                              <div>
                                                  <p className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{debtor.name}</p>
                                                  <p className="text-xs text-gray-500 dark:text-gray-400">{debtor.course} • {debtor.intake}</p>
                                              </div>
                                          </td>
                                          <td className="px-6 py-4 text-right font-mono font-bold text-red-600 dark:text-red-400">
                                              ${debtor.totalDue.toFixed(2)}
                                          </td>
                                          <td className="px-6 py-4 text-right">
                                              <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${debtor.isBlocked ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300'}`}>
                                                  {debtor.isBlocked ? 'Blocked' : 'Active'}
                                              </span>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      )}
                  </div>
                  
                  <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex justify-between items-center rounded-b-xl">
                      <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                          Total Outstanding: <span className="text-gray-900 dark:text-white font-bold">${getDebtors().reduce((acc, curr) => acc + curr.totalDue, 0).toFixed(2)}</span>
                      </span>
                      <div className="flex gap-2">
                          <button 
                              onClick={handleBlockAllDebtors}
                              className={`px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors ${
                                  getDebtors().some(u => !u.isBlocked) 
                                  ? 'bg-red-600 hover:bg-red-700 text-white' 
                                  : 'bg-green-600 hover:bg-green-700 text-white'
                              }`}
                          >
                              {getDebtors().some(u => !u.isBlocked) ? 'Block All Outstanding' : 'Unblock All'}
                          </button>
                          <button onClick={() => setShowDebtorsModal(false)} className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium shadow-sm transition-colors">
                              Close Report
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}

export default App;