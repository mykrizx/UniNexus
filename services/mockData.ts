import { Role, User, ClassSession, Exam, Fee, StudentAttendance, ExamStatus, Assignment, OnlineClass, Course, Module, Notification } from '../types';

// Helper to get LOCAL date string YYYY-MM-DD to match the dashboard's local time filtering
const getLocalDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper to get relative date string (e.g., -1 for yesterday, +14 for 2 weeks from now)
const getRelativeDateString = (daysOffset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const now = new Date();
const todayStr = getLocalDateString();
const realDay = now.toLocaleDateString('en-US', { weekday: 'long' });
const activeDay = ['Saturday', 'Sunday'].includes(realDay) ? 'Monday' : realDay;

// Helper to format time as HH:MM
const formatTime = (date: Date) => {
  return date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
};

// Generate dynamic times relative to NOW
const getRelativeTime = (hoursOffset: number) => {
  const d = new Date();
  d.setHours(d.getHours() + hoursOffset);
  return d;
};

// Time setups for Exams AND Classes
const timeMinus3 = getRelativeTime(-3);
const timeMinus1 = getRelativeTime(-1);
const timeNowMinus15m = getRelativeTime(0); timeNowMinus15m.setMinutes(timeNowMinus15m.getMinutes() - 15);
const timeNowPlus1h45m = getRelativeTime(2); timeNowPlus1h45m.setMinutes(timeNowPlus1h45m.getMinutes() - 15); // Duration approx 2h
const timePlus2 = getRelativeTime(2);
const timePlus4 = getRelativeTime(4);
const timePlus5 = getRelativeTime(5);
const timePlus7 = getRelativeTime(7);


// Mock Users
export const USERS: User[] = [
  {
    id: 's1',
    name: 'Alex Rivera',
    email: 'student@uni.edu',
    role: Role.STUDENT,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    course: 'Diploma in Information Technology',
    intake: '202401',
    isBlocked: false
  },
  {
    id: 's2',
    name: 'Maria Garcia',
    email: 'maria@uni.edu',
    role: Role.STUDENT,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria',
    course: 'Diploma in Information Technology',
    intake: '202401',
    isBlocked: false
  },
  {
    id: 's3',
    name: 'John Doe',
    email: 'john@uni.edu',
    role: Role.STUDENT,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
    course: 'Diploma in Information Technology',
    intake: '202309', // Different Intake
    isBlocked: false
  },
  {
    id: 't1',
    name: 'Dr. Sarah Connor',
    email: 'teacher@uni.edu',
    role: Role.TEACHER,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    isBlocked: false
  },
  {
    id: 'a1',
    name: 'Admin System',
    email: 'admin@uni.edu',
    role: Role.ADMIN,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin',
    isBlocked: false
  }
];

export const MOCK_NOTIFICATIONS: Notification[] = [
    { id: 'n1', type: 'system', message: 'System maintenance scheduled for Sunday 2AM.', date: '2024-03-10', isRead: true },
    { id: 'n2', type: 'alert', message: 'Students have outstanding fees over 90 days.', date: 'Today', isRead: false, action: 'view_debtors' },
];

// Mock Classes - Dynamic to ensure we see Active/Upcoming features
export const CLASSES: ClassSession[] = [
  {
    id: 'c1',
    subjectCode: 'IT101',
    subjectName: 'Intro to Programming',
    instructor: 'Dr. Sarah Connor',
    dayOfWeek: activeDay, 
    startTime: formatTime(timeMinus3), // Completed
    endTime: formatTime(timeMinus1),
    room: 'Lab 3',
    color: 'bg-blue-600',
    attendanceStatus: 'Present'
  },
  {
    id: 'c2',
    subjectCode: 'IT102',
    subjectName: 'Web Development',
    instructor: 'Prof. John Smith',
    dayOfWeek: activeDay,
    startTime: formatTime(timeNowMinus15m), // LIVE NOW
    endTime: formatTime(timeNowPlus1h45m),
    room: 'Lab 1',
    color: 'bg-emerald-600',
    attendanceStatus: 'Pending' // User needs to check in
  },
  {
    id: 'c3',
    subjectCode: 'IT103',
    subjectName: 'Database Systems',
    instructor: 'Dr. Emily White',
    dayOfWeek: activeDay,
    startTime: formatTime(timePlus2), // Upcoming
    endTime: formatTime(timePlus4),
    room: 'Lecture Hall A',
    color: 'bg-purple-600',
    attendanceStatus: 'Pending'
  },
  {
    id: 'c4',
    subjectCode: 'IT104',
    subjectName: 'Networking Basics',
    instructor: 'Mr. Alan Turing',
    dayOfWeek: activeDay,
    startTime: formatTime(timePlus5), // Later Upcoming
    endTime: formatTime(timePlus7),
    room: 'Net Lab',
    color: 'bg-orange-600',
    attendanceStatus: 'Pending'
  }
];

// Mock Exams
export const EXAMS: Exam[] = [
  {
    id: 'e1',
    subjectCode: 'IT105',
    subjectName: 'Cyber Security',
    course: 'Diploma in Information Technology',
    intake: '202401',
    date: todayStr,
    startTime: formatTime(timeMinus3),
    endTime: formatTime(timeMinus1),
    duration: '2 Hours',
    venue: 'Lab 2',
    seatNumber: 'L2-15',
    attendanceStatus: 'Present',
    type: 'Final'
  },
  {
    id: 'e2',
    subjectCode: 'IT101',
    subjectName: 'Programming Fundamentals',
    course: 'Diploma in Information Technology',
    intake: '202401',
    date: todayStr,
    startTime: formatTime(timeNowMinus15m),
    endTime: formatTime(timeNowPlus1h45m),
    duration: '2 Hours',
    venue: 'Grand Hall',
    seatNumber: 'GH-45',
    attendanceStatus: 'Present',
    type: 'Mock'
  },
  {
    id: 'e3',
    subjectCode: 'IT201',
    subjectName: 'Data Structures',
    course: 'Diploma in Information Technology',
    intake: '202401',
    date: getRelativeDateString(-1), // Yesterday (Dynamic)
    startTime: '10:00',
    endTime: '12:00',
    duration: '2 Hours',
    venue: 'Exam Hall B',
    seatNumber: 'B-12',
    attendanceStatus: 'Pending',
    type: 'Final'
  },
  {
    id: 'e4',
    subjectCode: 'IT301',
    subjectName: 'Advanced Database',
    course: 'Diploma in Information Technology',
    intake: '202401',
    date: getRelativeDateString(14), // 2 Weeks Future (Dynamic)
    startTime: '10:00',
    endTime: '12:00',
    duration: '2 Hours',
    venue: 'Lab 4',
    seatNumber: 'L4-01',
    attendanceStatus: 'Pending',
    type: 'Final'
  }
];

// Mock Fees - Defined per student to ensure isolation
export const FEES: Fee[] = [
  // Alex (s1) - Clean Record
  {
    id: 'f1_s1',
    studentId: 's1',
    description: 'Semester 1 Tuition Fee',
    amount: 2500.00,
    dueDate: '2024-03-01',
    status: 'Paid'
  },
  {
    id: 'f2_s1',
    studentId: 's1',
    description: 'Library Deposit',
    amount: 100.00,
    dueDate: '2024-03-01',
    status: 'Paid'
  },

  // Maria (s2) - Has Outstanding
  {
    id: 'f1_s2',
    studentId: 's2',
    description: 'Semester 1 Tuition Fee',
    amount: 2500.00,
    dueDate: '2024-03-01',
    status: 'Paid'
  },
  {
    id: 'f2_s2',
    studentId: 's2',
    description: 'Semester 2 Tuition Fee',
    amount: 2500.00,
    dueDate: '2024-08-01',
    status: 'Outstanding'
  },

  // John (s3) - Has Overdue
  {
    id: 'f1_s3',
    studentId: 's3',
    description: 'Semester 1 Tuition Fee',
    amount: 2500.00,
    dueDate: '2024-03-01',
    status: 'Paid'
  },
  {
    id: 'f2_s3',
    studentId: 's3',
    description: 'Semester 2 Tuition Fee',
    amount: 2500.00,
    dueDate: '2024-08-01',
    status: 'Outstanding'
  },
  {
    id: 'f3_s3',
    studentId: 's3',
    description: 'Late Payment Penalty',
    amount: 50.00,
    dueDate: '2024-08-10',
    status: 'Overdue'
  }
];

// Mock Assignments
export const ASSIGNMENTS: Assignment[] = [
  { 
    id: 'a1', 
    subjectCode: 'IT101', 
    title: 'Python Calculator Project', 
    dueDate: 'Next Monday', 
    status: 'Pending',
    description: 'Create a scientific calculator application using Python. The calculator should be able to handle basic arithmetic as well as trigonometric functions.',
    parts: [
      { id: 'p1', title: 'Requirement Document', description: 'Upload a PDF detailing the features and user stories.' },
      { id: 'p2', title: 'Source Code', description: 'Submit the .py files or a link to your GitHub repository.' }
    ],
    grading: [
      { criteria: 'Core Functionality', maxMarks: 50 },
      { criteria: 'Code Cleanliness', maxMarks: 30 },
      { criteria: 'Documentation', maxMarks: 20 }
    ]
  },
  { 
    id: 'a2', 
    subjectCode: 'IT102', 
    title: 'Responsive Portfolio Website', 
    dueDate: 'Next Friday', 
    status: 'Pending',
    description: 'Design and code a personal portfolio website. It must be fully responsive and accessible on mobile, tablet, and desktop devices.',
    parts: [
      { id: 'p1', title: 'Design Mockups', description: 'Figma or Adobe XD export (PDF/PNG).' },
      { id: 'p2', title: 'Website Files', description: 'Zip folder containing HTML, CSS, and JS files.' }
    ],
    grading: [
      { criteria: 'Responsiveness', maxMarks: 40 },
      { criteria: 'Visual Design', maxMarks: 40 },
      { criteria: 'Semantics', maxMarks: 20 }
    ]
  },
  { 
    id: 'a3', 
    subjectCode: 'IT201', 
    title: 'Binary Tree Implementation', 
    dueDate: 'Yesterday', 
    status: 'Late',
    description: 'Implement a Binary Search Tree (BST) in Java with methods for insertion, deletion, and traversal (in-order, pre-order, post-order).',
    parts: [
      { id: 'p1', title: 'Java Project', description: 'Exported Eclipse/IntelliJ project folder.' },
      { id: 'p2', title: 'Performance Report', description: 'Analysis of time complexity for your operations.' }
    ],
    grading: [
      { criteria: 'Correctness', maxMarks: 60 },
      { criteria: 'Efficiency', maxMarks: 30 },
      { criteria: 'Comments', maxMarks: 10 }
    ]
  },
  { 
    id: 'a4', 
    subjectCode: 'IT105', 
    title: 'Security Audit Report', 
    dueDate: 'In 2 weeks', 
    status: 'Pending',
    description: 'Conduct a security audit of the provided sample network architecture. Identify vulnerabilities and propose mitigation strategies.',
    parts: [
      { id: 'p1', title: 'Audit Report', description: 'Comprehensive PDF report.' },
      { id: 'p2', title: 'Presentation Slides', description: 'PowerPoint slides for a 10-minute presentation.' }
    ],
    grading: [
      { criteria: 'Vulnerability Analysis', maxMarks: 40 },
      { criteria: 'Proposed Solutions', maxMarks: 40 },
      { criteria: 'Presentation Quality', maxMarks: 20 }
    ]
  },
];

// Mock Online Classes
export const ONLINE_CLASSES: OnlineClass[] = [
  {
    id: 'oc1',
    subjectCode: 'IT102',
    subjectName: 'Web Development',
    topic: 'Advanced CSS Layouts (Grid & Flexbox)',
    instructorName: 'Prof. John Smith',
    date: todayStr,
    startTime: formatTime(timeNowMinus15m),
    endTime: formatTime(timeNowPlus1h45m),
    status: 'Live',
    meetLink: 'https://meet.google.com/abc-defg-hij',
    attendees: 24
  },
  {
    id: 'oc2',
    subjectCode: 'IT103',
    subjectName: 'Database Systems',
    topic: 'Normalization Forms 1NF-3NF',
    instructorName: 'Dr. Emily White',
    date: todayStr,
    startTime: formatTime(timePlus2),
    endTime: formatTime(timePlus4),
    status: 'Upcoming',
    meetLink: 'https://meet.google.com/xyz-uvwx-yz',
    attendees: 0
  },
  {
    id: 'oc3',
    subjectCode: 'IT101',
    subjectName: 'Intro to Programming',
    topic: 'Loops and Conditions Review',
    instructorName: 'Dr. Sarah Connor',
    date: getRelativeDateString(-1),
    startTime: '10:00',
    endTime: '12:00',
    status: 'Completed',
    meetLink: '#',
    recordingUrl: 'https://youtube.com/watch?v=mockrecording',
    attendees: 42
  },
];

// Mock Student Attendance List for Teachers
export const STUDENT_LIST: StudentAttendance[] = [
  { studentId: 's1', studentName: 'Alex Rivera', status: 'Present', isSuspicious: false, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex' },
  { studentId: 's2', studentName: 'Maria Garcia', status: 'Present', isSuspicious: false, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria' },
  { studentId: 's3', studentName: 'John Doe', status: 'Late', isSuspicious: false, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John' },
  { studentId: 's4', studentName: 'Alice Smith', status: 'Absent', isSuspicious: false, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice' },
  { studentId: 's5', studentName: 'Bob Johnson', status: 'Present', isSuspicious: false, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob' },
];

// Mock Courses
export const COURSES: Course[] = [
  { id: 'crs_1', code: 'DIT', name: 'Diploma in Information Technology', faculty: 'School of Computing', enrolledStudents: 450, status: 'Active' },
  { id: 'crs_2', code: 'BBA', name: 'Bachelor of Business Administration', faculty: 'School of Business', enrolledStudents: 320, status: 'Active' },
  { id: 'crs_3', code: 'BME', name: 'Bachelor of Mechanical Engineering', faculty: 'School of Engineering', enrolledStudents: 180, status: 'Active' },
  { id: 'crs_4', code: 'DGD', name: 'Diploma in Graphic Design', faculty: 'School of Arts', enrolledStudents: 120, status: 'Active' },
];

// Mock Modules for DIT
export const MODULES: Module[] = [
  { id: 'm1', courseId: 'crs_1', code: 'IT101', name: 'Intro to Programming', credits: 4, leadInstructor: 'Dr. Sarah Connor', intakes: ['202401', '202309'] },
  { id: 'm2', courseId: 'crs_1', code: 'IT102', name: 'Web Development', credits: 3, leadInstructor: 'Prof. John Smith', intakes: ['202401', '202309'] },
  { id: 'm3', courseId: 'crs_1', code: 'IT103', name: 'Database Systems', credits: 4, leadInstructor: 'Dr. Emily White', intakes: ['202401'] },
  { id: 'm4', courseId: 'crs_1', code: 'IT104', name: 'Networking Basics', credits: 3, leadInstructor: 'Mr. Alan Turing', intakes: ['202401', '202305'] },
  { id: 'm5', courseId: 'crs_2', code: 'BA101', name: 'Business Fundamentals', credits: 3, leadInstructor: 'Dr. Biz Man', intakes: ['202401'] },
];