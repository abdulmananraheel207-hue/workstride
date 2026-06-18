import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ProfilePage from "./pages/ProfilePage";
import Navbar from "./components/Layout/Navbar";
import Sidebar from "./components/Layout/Sidebar";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import TasksPage from "./pages/TasksPage";
import HierarchyPage from "./pages/HierarchyPage";
import HierarchyBuilderPage from "./pages/HierarchyBuilderPage";
import DashboardPage from "./pages/DashboardPage";
import { AuthProvider, useAuth } from "./context/AuthContext";
import MyNotesPage from "./pages/MyNotes";
import Announcements from "./pages/Announcements";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailsPage from "./pages/ProjectDetailsPage";
import ChatPage from "./pages/ChatPage"; // Add this import

import './App.css';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" />;
};

const AppLayout = ({ children }) => {
  return (
    <div className="app-layout">
      <Navbar />
      <div className="main-layout">
        <Sidebar />
        <main className="main-content">
          {children}
        </main>
      </div>
      {/* Remove ChatWidget from here */}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Private Routes with Layout */}
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <DashboardPage />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/tasks"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <TasksPage />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/hierarchy"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <HierarchyPage />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/hierarchy/create"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <HierarchyBuilderPage />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/mynotes"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <MyNotesPage />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/announcements"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <Announcements />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            {/* Add Chat Page Route */}
            <Route
              path="/chat"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <ChatPage /> {/* This is your new chat page */}
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <ProfilePage />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/projects"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <ProjectsPage />
                  </AppLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/projects/:projectId"
              element={
                <PrivateRoute>
                  <AppLayout>
                    <ProjectDetailsPage />
                  </AppLayout>
                </PrivateRoute>
              }
            />

            {/* Default Redirect */}
            <Route path="/" element={<Navigate to="/dashboard" />} />
          </Routes>
          <ToastContainer position="top-right" />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;