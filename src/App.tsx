import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ChatBot from "@/components/ChatBot";
import ScrollToTop from "@/components/ScrollToTop";
import Index from "./pages/Index";
import About from "./pages/About";
import Services from "./pages/Services";
import Contact from "./pages/Contact";
import Feedbacks from "./pages/Feedbacks";
import AuthLogin from "./pages/AuthLogin";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import TraineeRegister from "./pages/TraineeRegister";
import VerifyEmail from "./pages/VerifyEmail";
import SetPassword from "./pages/SetPassword";
import Profile from "./pages/Profile";
import DashboardRouter from "./components/DashboardRouter";
import { getAuthToken } from "@/lib/auth";
import NotFound from "./pages/NotFound";
import TrainingHome from "./routes/index";
import TrainingCourses from "./routes/courses";
import TrainingCourseDetails from "./routes/course-details";
import CourseWaitlist from "./routes/course-waitlist";
import MyWaitlist from "./routes/my-waitlist";
import AuditLogs from "./routes/audit-logs";
import TrainingDashboard from "./routes/dashboard";
import TraineeTrainingDetails from "./routes/trainee-training-details";
import TrainingVerify from "./routes/verify";
import TrainingAdmin from "./routes/admin";
import TrainingTrainer from "./routes/trainer";
import TrainingBulkCertificateIssuance from "./routes/certificate-management";
import { AuthProvider } from "./context/AuthContext";
import PublicVerification from "./routes/public-verification";
import ProtectedRoute from "./components/ProtectedRoute";
import UserManagement from "./routes/user-management";
import CourseManagement from "./routes/course-management";
import CourseCreation from "./routes/course-creation";
import CourseDetail from "./routes/course-creation-details";
import OrganizationManagement from "./routes/organization-management";
import OrganizationCreation from "./routes/organization-creation";
import OrganizationDetails from "./routes/organization-details";
import EngagementManagement from "./routes/engagement-management";
import EngagementCreation from "./routes/engagement-creation";
import EngagementDetails from "./routes/engagement-details";
import EngagementInvoicePage from "./routes/engagement-invoice";
import TrainingBatches from "./routes/training-batches";
import CourseWaitlistAdmin from "./routes/course-waitlist-admin";
import TrainingBatchCreation from "./routes/training-batch-creation";
import TrainingBatchDetails from "./routes/training-batch-details";
import Trainees from "./routes/trainees";
import TraineeCreation from "./routes/trainee-creation";

const queryClient = new QueryClient();

const TRAINEE_ROLES = ["TRAINEE", "STUDENT"];

// Dev-only route to preview the ErrorBoundary fallback. Never ships to prod.
const DevErrorPreview = () => {
  throw new Error("Dev error preview — this is what the error boundary catches.");
};

const AppRoutes = () => {
  const location = useLocation();
  const isEmailVerificationPage = location.pathname === "/auth/verify-email" || location.pathname === "/auth/set-password" || location.pathname === "/auth/forgot-password" || location.pathname === "/auth/reset-password";
  const usesTrainingShell = location.pathname.startsWith("/training") || location.pathname === "/profile" || location.pathname.startsWith("/pay");
  const showNavbar = !usesTrainingShell;
  const showFooter = showNavbar && !isEmailVerificationPage;

  return (
    <>
      <ScrollToTop />
      {showNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/feedbacks" element={<Feedbacks />} />
        <Route path="/auth/login" element={<AuthLogin />} />
        <Route path="/auth/register" element={<TraineeRegister />} />
        <Route path="/auth/verify-email" element={<VerifyEmail />} />
        <Route path="/auth/set-password" element={<SetPassword />} />
        <Route path="/auth/forgot-password" element={<ForgotPassword />} />
        <Route path="/auth/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<TraineeRegister />} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/courses" element={<TrainingCourses />} />
        <Route path="/courses/:courseId" element={<TrainingCourseDetails />} />
        <Route path="/courses/:courseId/waitlist" element={<CourseWaitlist />} />
        <Route path="/training" element={<TrainingHome />} />
        <Route path="/training/courses" element={<ProtectedRoute><TrainingCourses /></ProtectedRoute>} />
        <Route path="/training/courses/:courseId" element={<ProtectedRoute><TrainingCourseDetails /></ProtectedRoute>} />
        <Route path="/training/courses/:courseId/waitlist" element={<ProtectedRoute><CourseWaitlist /></ProtectedRoute>} />
        <Route path="/training/my-waitlist" element={<ProtectedRoute><MyWaitlist /></ProtectedRoute>} />
        {/* Generic entry-point: redirects to the correct dashboard for the logged-in role */}
        <Route path="/training/home" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />
        {/* Trainee dashboard — canonical URL. /training/dashboard kept as alias for old links. */}
        <Route path="/training/trainee-dashboard" element={<ProtectedRoute allowedRoles={TRAINEE_ROLES}><TrainingDashboard /></ProtectedRoute>} />
        <Route path="/training/dashboard" element={<ProtectedRoute allowedRoles={TRAINEE_ROLES}><TrainingDashboard /></ProtectedRoute>} />
        <Route path="/training/trainee-dashboard/:courseId" element={<ProtectedRoute allowedRoles={TRAINEE_ROLES}><TraineeTrainingDetails /></ProtectedRoute>} />
        <Route path="/training/trainer-dashboard" element={<ProtectedRoute allowedRoles={["TRAINER"]}><TrainingTrainer /></ProtectedRoute>} />
        <Route path="/training/admin" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TrainingAdmin /></ProtectedRoute>} />
        <Route path="/training/certificate-management" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TrainingBulkCertificateIssuance /></ProtectedRoute>} />
        <Route path="/training/user-management" element={<ProtectedRoute allowedRoles={["ADMIN"]}><UserManagement /></ProtectedRoute>} />
        <Route path="/training/trainees/create" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TraineeCreation /></ProtectedRoute>} />
        <Route path="/training/trainees" element={<ProtectedRoute allowedRoles={["ADMIN"]}><Trainees /></ProtectedRoute>} />
        <Route path="/training/course-management" element={<ProtectedRoute allowedRoles={["ADMIN"]}><CourseManagement /></ProtectedRoute>} />
        <Route path="/training/course-creation" element={<ProtectedRoute allowedRoles={["ADMIN"]}><CourseCreation /></ProtectedRoute>} />
        <Route path="/training/course-creation-details" element={<ProtectedRoute allowedRoles={["ADMIN"]}><CourseDetail /></ProtectedRoute>} />
        <Route path="/training/course/:courseId" element={<ProtectedRoute allowedRoles={["ADMIN"]}><CourseDetail /></ProtectedRoute>} />
        <Route path="/training/organization-management" element={<ProtectedRoute allowedRoles={["ADMIN"]}><OrganizationManagement /></ProtectedRoute>} />
        <Route path="/training/organization-management/:organizationId" element={<ProtectedRoute allowedRoles={["ADMIN"]}><OrganizationDetails /></ProtectedRoute>} />
        <Route path="/training/organization-management/create" element={<ProtectedRoute allowedRoles={["ADMIN"]}><OrganizationCreation /></ProtectedRoute>} />
        <Route path="/training/organization-management/create-details" element={<ProtectedRoute allowedRoles={["ADMIN"]}><OrganizationCreation /></ProtectedRoute>} />
        <Route path="/training/engagement-management" element={<ProtectedRoute allowedRoles={["ADMIN"]}><EngagementManagement /></ProtectedRoute>} />
        <Route path="/training/engagement-management/:engagementId" element={<ProtectedRoute allowedRoles={["ADMIN"]}><EngagementDetails /></ProtectedRoute>} />
        <Route path="/training/engagement-creation" element={<ProtectedRoute allowedRoles={["ADMIN"]}><EngagementCreation /></ProtectedRoute>} />
        <Route path="/pay/invoice/:reference" element={<EngagementInvoicePage />} />
        <Route path="/training/batches" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TrainingBatches /></ProtectedRoute>} />
        <Route path="/training/audit-logs" element={<ProtectedRoute allowedRoles={["ADMIN"]}><AuditLogs /></ProtectedRoute>} />
        <Route path="/training/waitlist" element={<ProtectedRoute allowedRoles={["ADMIN"]}><CourseWaitlistAdmin /></ProtectedRoute>} />
        <Route path="/training/batches/create" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TrainingBatchCreation /></ProtectedRoute>} />
        <Route path="/training/batches/:batchId" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TrainingBatchDetails /></ProtectedRoute>} />
        <Route path="/training/verify" element={<TrainingVerify />} />
        <Route path="/public-verification" element={<PublicVerification />} />
        <Route path="*" element={<NotFound />} />
        {import.meta.env.DEV && <Route path="/dev/error" element={<DevErrorPreview />} />}
      </Routes>
      {showFooter && <Footer />}
      {!usesTrainingShell && !getAuthToken() && <ChatBot />}
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner position="top-right" closeButton />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
