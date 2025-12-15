
export enum Role {
  STUDENT = 'STUDENT',
  TEACHER = 'TEACHER',
  ADMIN = 'ADMIN'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  course?: string; // For students
  intake?: string; // For students
  isBlocked?: boolean; // New field for account status
}

export interface Notification {
  id: string;
  type: 'payment' | 'system' | 'alert';
  message: string;
  date: string;
  relatedStudentId?: string; // To allow quick unblocking
  isRead: boolean;
  action?: string; // Optional action identifier e.g. 'view_debtors'
}

export interface ClassSession {
  id: string;
  subjectCode: string;
  subjectName: string;
  instructor: string;
  dayOfWeek: string; // "Monday", "Tuesday", etc.
  startTime: string;
  endTime: string;
  room: string;
  color: string; // Tailwind color class for header
  attendanceStatus?: 'Present' | 'Absent' | 'Pending'; // New field
}

export enum ExamStatus {
  COMPLETED = 'Completed',
  ONGOING = 'Ongoing',
  TODAY = 'Today',
  UPCOMING = 'Upcoming'
}

export interface Exam {
  id: string;
  subjectCode: string;
  subjectName: string;
  course: string;
  intake: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  duration: string;
  venue: string;
  seatNumber: string;
  signInTime?: string;
  signOutTime?: string;
  signInDate?: string;
  attendanceStatus: 'Present' | 'Absent' | 'Pending';
  type?: 'Final' | 'Mock';
}

export interface StudentAttendance {
  studentId: string;
  studentName: string;
  status: 'Present' | 'Absent' | 'Late';
  isSuspicious: boolean;
  avatar: string;
}

export interface Fee {
  id: string;
  studentId: string; // Link fee to specific student
  description: string;
  amount: number;
  dueDate: string;
  status: 'Paid' | 'Outstanding' | 'Overdue';
}

export interface AssignmentPart {
  id: string;
  title: string;
  description: string;
}

export interface GradingCriteria {
  criteria: string;
  maxMarks: number;
  earnedMarks?: number;
}

export interface Assignment {
  id: string;
  subjectCode: string;
  title: string;
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Late' | 'Graded';
  description: string;
  parts: AssignmentPart[];
  grading: GradingCriteria[];
}

export interface OnlineClass {
  id: string;
  subjectCode: string;
  subjectName: string;
  topic: string;
  instructorName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'Upcoming' | 'Live' | 'Completed';
  meetLink: string;
  recordingUrl?: string;
  attendees?: number;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  faculty: string;
  enrolledStudents: number;
  status: 'Active' | 'Inactive';
}

export interface Module {
  id: string;
  courseId: string;
  code: string;
  name: string;
  credits: number;
  leadInstructor: string;
  intakes: string[]; // List of intake IDs taking this module (e.g. ['202401', '202309'])
}