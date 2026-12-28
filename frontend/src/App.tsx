import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import ForgotPassword from "./pages/ForgotPassword";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import MyCourses from "./pages/MyCourses";
import AvailableCourses from "./pages/AvailableCourses";
import CourseLearning from "./pages/CourseLearning";
import Profile from "./pages/Profile";
import Quizzes from "./pages/Quizzes";
import StudentQuizzes from "./pages/StudentQuizzes";
import StudentQuizInstructions from "./pages/StudentQuizInstructions";
import StudentQuizAttempt from "./pages/StudentQuizAttempt";
import QuizResult from "./pages/QuizResult";
import AdminLayout from "./components/layout/AdminLayout";
import InstructorLayout from "./components/layout/InstructorLayout";
import StudentLayout from "./components/layout/StudentLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { connectSocket } from "./services/socket.service";
import "./App.css";

const AIAssistant = lazy(() => import("./pages/AIAssistant"));
const AIAnalytics = lazy(() => import("./pages/AIAnalytics"));
const StudentDashboard = lazy(() => import("./pages/Dashboard"));
const StudentProgress = lazy(() => import("./pages/StudentProgress"));
const InstructorDashboard = lazy(() => import("./pages/InstructorDashboard"));
const InstructorCourses = lazy(() => import("./pages/InstructorCourses"));
const InstructorCourseDetail = lazy(() => import("./pages/InstructorCourseDetail"));
const InstructorStudents = lazy(() => import("./pages/InstructorStudents"));
const InstructorPerformance = lazy(() => import("./pages/InstructorPerformance"));
const InstructorContent = lazy(() => import("./pages/InstructorContent"));
const InstructorMaterials = lazy(() => import("./pages/InstructorMaterials"));
const InstructorAIDrafts = lazy(() => import("./pages/InstructorAIDrafts"));
const InstructorQuizEditor = lazy(() => import("./pages/InstructorQuizEditor"));
const InstructorProfile = lazy(() => import("./pages/InstructorProfile"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminAnalytics = lazy(() => import("./pages/AdminAnalytics"));
const AdminStudents = lazy(() => import("./pages/AdminStudents"));
const AdminInstructors = lazy(() => import("./pages/AdminInstructors"));
const AdminCategories = lazy(() => import("./pages/AdminCategories"));
const AdminCourses = lazy(() => import("./pages/AdminCourses"));
const AdminCourseApprovals = lazy(() => import("./pages/AdminCourseApprovals"));
const AdminEnrollments = lazy(() => import("./pages/AdminEnrollments"));
const AdminQuizzes = lazy(() => import("./pages/AdminQuizzes"));
const AdminReports = lazy(() => import("./pages/AdminReports"));
const AdminAIContent = lazy(() => import("./pages/AdminAIContent"));
const AdminProfile = lazy(() => import("./pages/AdminProfile"));
const AdminSettings = lazy(() => import("./pages/AdminSettings"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Announcements = lazy(() => import("./pages/Announcements"));
const AdminAnnouncements = lazy(() => import("./pages/AdminAnnouncements"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const StudyPlanner = lazy(() => import("./pages/StudyPlanner"));
const Landing = lazy(() => import("./pages/Landing"));
const StudentCourseDetail = lazy(() => import("./pages/StudentCourseDetail"));
const StudentAchievements = lazy(() => import("./pages/StudentAchievements"));
const StudentCertificates = lazy(() => import("./pages/StudentCertificates"));
const StudentLeaderboard = lazy(() => import("./pages/StudentLeaderboard"));
const Loading = () => <div className="p-6 text-sm text-slate-500">Loading portal…</div>;

function LegacyLearningRedirect() {
  const { courseId } = useParams();
  const currentRole = (() => {
    try { return JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined; }
    catch { return undefined; }
  })();
  return currentRole === "student" && courseId
    ? <Navigate to={`/student/learn/${courseId}`} replace/>
    : <Navigate to="/dashboard" replace/>;
}

function LegacyQuizResultRedirect() {
  const { attemptId } = useParams();
  return attemptId
    ? <Navigate to={`/student/quiz-results/${attemptId}`} replace/>
    : <Navigate to="/student/quizzes" replace/>;
}

function LegacySearchRedirect() {
  const location = useLocation();
  return <Navigate to={`/student/search${location.search}`} replace/>;
}

function App() {
  const [role, setRole] = useState<string | undefined>(() => {
    try { return JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined; }
    catch { return undefined; }
  });
  useEffect(() => {
    const syncRole = () => {
      try { setRole(JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined); }
      catch { setRole(undefined); }
    };
    const accessToken = sessionStorage.getItem("accessToken");
    if (accessToken) connectSocket(accessToken);
    window.addEventListener("auth-change", syncRole);
    return () => window.removeEventListener("auth-change", syncRole);
  }, []);

  return <BrowserRouter><Routes>
    <Route path="/" element={<Suspense fallback={<Loading/>}><Landing role={sessionStorage.getItem("accessToken") ? role : undefined}/></Suspense>}/>
    <Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
    <Route path="/admin/login" element={<Navigate to="/login?portal=admin" replace/>}/><Route path="/instructor/login" element={<Navigate to="/login?portal=instructor" replace/>}/>
    <Route path="/verify-email" element={<VerifyEmail/>}/><Route path="/forgot-password" element={<ForgotPassword/>}/><Route path="/reset-password" element={<ResetPassword/>}/>

    <Route element={<ProtectedRoute role="admin"/>}><Route element={<AdminLayout/>}>
      <Route path="/admin/dashboard" element={<Suspense fallback={<Loading/>}><AdminDashboard/></Suspense>}/>
      <Route path="/admin/analytics" element={<Suspense fallback={<Loading/>}><AdminAnalytics/></Suspense>}/>
      <Route path="/admin/users" element={<Navigate to="/admin/students" replace/>}/>
      <Route path="/admin/students" element={<Suspense fallback={<Loading/>}><AdminStudents/></Suspense>}/>
      <Route path="/admin/instructors" element={<Suspense fallback={<Loading/>}><AdminInstructors/></Suspense>}/>
      <Route path="/admin/categories" element={<Suspense fallback={<Loading/>}><AdminCategories/></Suspense>}/>
      <Route path="/admin/courses" element={<Suspense fallback={<Loading/>}><AdminCourses/></Suspense>}/>
      <Route path="/admin/course-approvals" element={<Suspense fallback={<Loading/>}><AdminCourseApprovals/></Suspense>}/>
      <Route path="/admin/enrollments" element={<Suspense fallback={<Loading/>}><AdminEnrollments/></Suspense>}/>
      <Route path="/admin/quizzes" element={<Suspense fallback={<Loading/>}><AdminQuizzes/></Suspense>}/>
      <Route path="/admin/reports" element={<Suspense fallback={<Loading/>}><AdminReports/></Suspense>}/>
      <Route path="/admin/ai-content" element={<Suspense fallback={<Loading/>}><AdminAIContent/></Suspense>}/>
      <Route path="/admin/announcements" element={<Suspense fallback={<Loading/>}><AdminAnnouncements/></Suspense>}/>
      <Route path="/admin/notifications" element={<Suspense fallback={<Loading/>}><Notifications/></Suspense>}/>
      <Route path="/admin/profile" element={<Suspense fallback={<Loading/>}><AdminProfile/></Suspense>}/>
      <Route path="/admin/settings" element={<Suspense fallback={<Loading/>}><AdminSettings/></Suspense>}/>
    </Route></Route>

    <Route element={<ProtectedRoute role="instructor"/>}><Route element={<InstructorLayout/>}>
      <Route path="/instructor/dashboard" element={<Suspense fallback={<Loading/>}><InstructorDashboard/></Suspense>}/>
      <Route path="/instructor/courses" element={<Suspense fallback={<Loading/>}><InstructorCourses/></Suspense>}/>
      <Route path="/instructor/courses/create" element={<Suspense fallback={<Loading/>}><InstructorCourses/></Suspense>}/>
      <Route path="/instructor/courses/:courseId" element={<Suspense fallback={<Loading/>}><InstructorCourseDetail/></Suspense>}/>
      <Route path="/instructor/courses/:courseId/edit" element={<Suspense fallback={<Loading/>}><InstructorCourses/></Suspense>}/>
      <Route path="/instructor/content" element={<Suspense fallback={<Loading/>}><InstructorContent/></Suspense>}/>
      <Route path="/instructor/materials" element={<Suspense fallback={<Loading/>}><InstructorMaterials/></Suspense>}/>
      <Route path="/instructor/modules" element={<Navigate to="/instructor/content" replace/>}/>
      <Route path="/instructor/lessons" element={<Navigate to="/instructor/content" replace/>}/>
      <Route path="/instructor/quizzes" element={<Suspense fallback={<Loading/>}><Quizzes/></Suspense>}/>
      <Route path="/instructor/quizzes/create" element={<Suspense fallback={<Loading/>}><InstructorQuizEditor/></Suspense>}/>
      <Route path="/instructor/quizzes/:quizId" element={<Suspense fallback={<Loading/>}><InstructorQuizEditor readOnly/></Suspense>}/>
      <Route path="/instructor/quizzes/:quizId/edit" element={<Suspense fallback={<Loading/>}><InstructorQuizEditor/></Suspense>}/>
      <Route path="/instructor/ai-quiz-generator" element={<Suspense fallback={<Loading/>}><InstructorAIDrafts/></Suspense>}/>
      <Route path="/instructor/ai-drafts" element={<Suspense fallback={<Loading/>}><InstructorAIDrafts/></Suspense>}/>
      <Route path="/quizzes/create" element={<Navigate to="/instructor/quizzes/create" replace/>}/>
      <Route path="/quizzes/:quizId" element={<Suspense fallback={<Loading/>}><InstructorQuizEditor readOnly/></Suspense>}/>
      <Route path="/quizzes/:quizId/edit" element={<Suspense fallback={<Loading/>}><InstructorQuizEditor/></Suspense>}/>
      <Route path="/instructor/students" element={<Suspense fallback={<Loading/>}><InstructorStudents/></Suspense>}/>
      <Route path="/instructor/student-progress" element={<Suspense fallback={<Loading/>}><InstructorStudents/></Suspense>}/>
      <Route path="/instructor/performance" element={<Suspense fallback={<Loading/>}><InstructorPerformance/></Suspense>}/>
      <Route path="/instructor/announcements" element={<Suspense fallback={<Loading/>}><AdminAnnouncements/></Suspense>}/>
      <Route path="/instructor/notifications" element={<Suspense fallback={<Loading/>}><Notifications/></Suspense>}/>
      <Route path="/instructor/profile" element={<Suspense fallback={<Loading/>}><InstructorProfile/></Suspense>}/>
      <Route path="/instructor/settings" element={<Suspense fallback={<Loading/>}><InstructorProfile/></Suspense>}/>
    </Route></Route>

    <Route element={<ProtectedRoute role="student"/>}><Route element={<StudentLayout/>}>
      <Route path="/student/dashboard" element={<Suspense fallback={<Loading/>}><StudentDashboard/></Suspense>}/>
      <Route path="/student/courses" element={<AvailableCourses/>}/>
      <Route path="/student/courses/:courseId" element={<Suspense fallback={<Loading/>}><StudentCourseDetail/></Suspense>}/>
      <Route path="/student/my-courses" element={<MyCourses/>}/>
      <Route path="/student/learn/:courseId/:lessonId?" element={<CourseLearning/>}/>
      <Route path="/student/progress" element={<Suspense fallback={<Loading/>}><StudentProgress/></Suspense>}/>
      <Route path="/student/quizzes" element={<StudentQuizzes/>}/>
      <Route path="/student/quizzes/:quizId" element={<StudentQuizInstructions/>}/>
      <Route path="/student/quiz-attempts/:attemptId" element={<StudentQuizAttempt/>}/>
      <Route path="/student/quiz-results/:attemptId" element={<QuizResult/>}/>
      <Route path="/student/ai-assistant" element={<Suspense fallback={<Loading/>}><AIAssistant/></Suspense>}/>
      <Route path="/student/ai-analytics" element={<Suspense fallback={<Loading/>}><AIAnalytics/></Suspense>}/>
      <Route path="/student/achievements" element={<Suspense fallback={<Loading/>}><StudentAchievements/></Suspense>}/>
      <Route path="/student/certificates" element={<Suspense fallback={<Loading/>}><StudentCertificates/></Suspense>}/>
      <Route path="/student/leaderboard" element={<Suspense fallback={<Loading/>}><StudentLeaderboard/></Suspense>}/>
      <Route path="/student/notifications" element={<Suspense fallback={<Loading/>}><Notifications/></Suspense>}/>
      <Route path="/student/announcements" element={<Suspense fallback={<Loading/>}><Announcements/></Suspense>}/>
      <Route path="/student/study-planner" element={<Suspense fallback={<Loading/>}><StudyPlanner/></Suspense>}/>
      <Route path="/student/profile" element={<Profile/>}/>
      <Route path="/student/settings" element={<Navigate to="/student/profile" replace/>}/>
      <Route path="/student/search" element={<Suspense fallback={<Loading/>}><SearchResults/></Suspense>}/>
      <Route path="/student" element={<Navigate to="/student/dashboard" replace/>}/>
    </Route></Route>

    <Route element={<ProtectedRoute/>}>
      <Route path="/dashboard" element={role === "admin" ? <Navigate to="/admin/dashboard" replace/> : role === "instructor" ? <Navigate to="/instructor/dashboard" replace/> : <Navigate to="/student/dashboard" replace/>}/>
      <Route path="/my-courses" element={<Navigate to="/student/my-courses" replace/>}/>
      <Route path="/available-courses" element={<Navigate to="/student/courses" replace/>}/>
      <Route path="/search" element={<LegacySearchRedirect/>}/>
      <Route path="/profile" element={role === "admin" ? <Navigate to="/admin/profile" replace/> : role === "instructor" ? <Navigate to="/instructor/profile" replace/> : <Navigate to="/student/profile" replace/>}/>
      <Route path="/notifications" element={role === "admin" ? <Navigate to="/admin/notifications" replace/> : role === "instructor" ? <Navigate to="/instructor/notifications" replace/> : <Navigate to="/student/notifications" replace/>}/>
      <Route path="/announcements" element={<Navigate to="/student/announcements" replace/>}/>
      <Route path="/student-progress" element={<Navigate to="/student/progress" replace/>}/>
      <Route path="/study-planner" element={<Navigate to="/student/study-planner" replace/>}/>
      <Route path="/quizzes" element={role === "admin" ? <Navigate to="/admin/quizzes" replace/> : role === "instructor" ? <Navigate to="/instructor/quizzes" replace/> : <Navigate to="/student/quizzes" replace/>}/>
      <Route path="/quizzes/attempts/:attemptId/result" element={<LegacyQuizResultRedirect/>}/>
      <Route path="/ai-assistant" element={<Navigate to="/student/ai-assistant" replace/>}/>
      <Route path="/ai-analytics" element={<Navigate to="/student/ai-analytics" replace/>}/>
      <Route path="/courses/:courseId/learn" element={<LegacyLearningRedirect/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/login" replace/>}/>
  </Routes></BrowserRouter>;
}

export default App;
