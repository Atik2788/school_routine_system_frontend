import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Sidebar from './pages/Sidebar';
import AddTeacher from './pages/AddTeacher';
import TeacherList from './pages/TeacherList';
import SettingsPage from './pages/Settings';
import TeacherDetails from './pages/TeacherDetails';
import DeletedTeachers from './pages/DeletedTeachers';
import RoutineMaker from './pages/RoutineMaker';
import SubjectManagement from './pages/SubjectManagement';
import MonthlyRoutine from './pages/MonthlyRoutine';
import DailyRoutine from './pages/DailyRoutine';

// 1. Protected Route Guard: Only blocks the page content if not logged in
const ProtectedRoute = ({ children }) => {
  const user = localStorage.getItem('user');
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// 2. Public Route Guard: For Login page
const PublicRoute = ({ children }) => {
  const user = localStorage.getItem('user');
  if (user) {
    return <Navigate to="/" replace />;
  }
  return children;
};

function App() {
  return (
    <BrowserRouter>
      {/* মেইন লেআউট কন্টেইনার: এখানে সাইডবার সব সময় বামে থাকবে */}
      <div className="flex bg-[#0f172a] min-h-screen w-full">
        
        {/* সাইডবার সবার জন্যই রেন্ডার হবে, লগইন থাকুক বা না থাকুক */}
        <Sidebar />
        
        {/* ডান পাশের মেইন কন্টেন্ট এরিয়া */}
        <div className="flex-1 h-screen overflow-auto">
          <main className="p-8">
            <Routes>
              {/* ==========================================
                  PUBLIC ROUTINE PAGE (লগইন ছাড়াও দেখা যাবে)
                  ========================================== */}
              <Route path="/view-routine" element={<MonthlyRoutine />} />

              {/* Public Auth Route */}
              <Route 
                path="/login" 
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                } 
              />
              
              {/* Protected Admin Routes */}
              <Route 
                path="/" 
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/make-routine" 
                element={
                  <ProtectedRoute>
                    <RoutineMaker />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/daily-routine" 
                element={
                  <ProtectedRoute>
                    <DailyRoutine />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/add-teacher" 
                element={
                  <ProtectedRoute>
                    <AddTeacher />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/sub-management" 
                element={
                  <ProtectedRoute>
                    <SubjectManagement />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/teachers-list" 
                element={
                  <ProtectedRoute>
                    <TeacherList />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/setting" 
                element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/deleted-teacher" 
                element={
                  <ProtectedRoute>
                    <DeletedTeachers />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/teachers/:id" 
                element={
                  <ProtectedRoute>
                    <TeacherDetails />
                  </ProtectedRoute>
                } 
              />

              {/* Redirect any unknown route */}
              <Route path="*" element={<Navigate to="/view-routine" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;