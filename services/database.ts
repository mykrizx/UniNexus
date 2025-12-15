import { User, Fee, Notification, Course, Module, Exam, ClassSession, Assignment, StudentAttendance, OnlineClass } from '../types';
import * as MockData from './mockData';

const KEYS = {
  USERS: 'uninexus_users',
  FEES: 'uninexus_fees',
  NOTIFICATIONS: 'uninexus_notifications',
  COURSES: 'uninexus_courses',
  MODULES: 'uninexus_modules',
  EXAMS: 'uninexus_exams',
  CLASSES: 'uninexus_classes',
  ASSIGNMENTS: 'uninexus_assignments',
  ONLINE_CLASSES: 'uninexus_online_classes',
  TEACHER_ATTENDANCE: 'uninexus_teacher_attendance',
  ADMIN_ATTENDANCE: 'uninexus_admin_attendance', // Map of examId -> record
};

// Generic loader
function load<T>(key: string, defaultData: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return defaultData;
    return JSON.parse(stored);
  } catch (e) {
    console.warn(`Failed to load data for key ${key}`, e);
    return defaultData;
  }
}

// Generic saver
function save<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Failed to save data for key ${key}`, e);
  }
}

export const db = {
  // Users
  getUsers: () => load<User[]>(KEYS.USERS, MockData.USERS),
  saveUsers: (users: User[]) => save(KEYS.USERS, users),
  
  // Fees
  getFees: () => load<Fee[]>(KEYS.FEES, MockData.FEES),
  saveFees: (fees: Fee[]) => save(KEYS.FEES, fees),

  // Notifications
  getNotifications: () => load<Notification[]>(KEYS.NOTIFICATIONS, MockData.MOCK_NOTIFICATIONS),
  saveNotifications: (notifications: Notification[]) => save(KEYS.NOTIFICATIONS, notifications),
  
  // Courses & Modules (Admin)
  getCourses: () => load<Course[]>(KEYS.COURSES, MockData.COURSES),
  saveCourses: (courses: Course[]) => save(KEYS.COURSES, courses),
  getModules: () => load<Module[]>(KEYS.MODULES, MockData.MODULES),
  saveModules: (modules: Module[]) => save(KEYS.MODULES, modules),

  // Exams
  getExams: () => load<Exam[]>(KEYS.EXAMS, MockData.EXAMS),
  saveExams: (exams: Exam[]) => save(KEYS.EXAMS, exams),

  // Classes (Timetable)
  getClasses: () => load<ClassSession[]>(KEYS.CLASSES, MockData.CLASSES),
  saveClasses: (classes: ClassSession[]) => save(KEYS.CLASSES, classes),

  // Online Classes
  getOnlineClasses: () => load<OnlineClass[]>(KEYS.ONLINE_CLASSES, MockData.ONLINE_CLASSES),
  saveOnlineClasses: (classes: OnlineClass[]) => save(KEYS.ONLINE_CLASSES, classes),

  // Teacher Dashboard Attendance List
  getStudentAttendance: () => load<StudentAttendance[]>(KEYS.TEACHER_ATTENDANCE, MockData.STUDENT_LIST),
  saveStudentAttendance: (list: StudentAttendance[]) => save(KEYS.TEACHER_ATTENDANCE, list),

  // Admin Exam Attendance
  // We store this as a single large object { [examId]: { [studentId]: { status, timeIn, timeOut } } }
  getAdminAttendance: () => load<Record<string, Record<string, { status: string, timeIn: string, timeOut: string }>>>(KEYS.ADMIN_ATTENDANCE, {}),
  saveAdminAttendance: (data: Record<string, Record<string, { status: string, timeIn: string, timeOut: string }>>) => save(KEYS.ADMIN_ATTENDANCE, data),
  
  // Assignments
  getAssignments: () => load<Assignment[]>(KEYS.ASSIGNMENTS, MockData.ASSIGNMENTS),
  saveAssignments: (asg: Assignment[]) => save(KEYS.ASSIGNMENTS, asg),
};
