import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import StudentLogin from './pages/StudentLogin';
import JoinQueue from './pages/JoinQueue';
import TokenPage from './pages/TokenPage';
import VisitorPage from './pages/VisitorPage';
import DepartmentMap from './pages/DepartmentMap';
import FeedbackPage from './pages/FeedbackPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Student Routes */}
          <Route path="/" element={<StudentLogin />} />
          <Route path="/join" element={<JoinQueue />} />
          <Route path="/token" element={<TokenPage />} />
          <Route path="/visitor" element={<VisitorPage />} />
          <Route path="/departments" element={<DepartmentMap />} />
          <Route path="/feedback" element={<FeedbackPage />} />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/*" element={<AdminDashboard />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;