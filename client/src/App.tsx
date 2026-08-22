import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { PaymentsList } from './pages/PaymentsList';
import { PaymentDetail } from './pages/PaymentDetail';
import { ProvidersList } from './pages/ProvidersList';
import { RoutingRules } from './pages/RoutingRules';
import { Login } from './pages/Login';
import { Sandbox } from './pages/Sandbox';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 overflow-auto p-8">
        {children}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/payments" element={<ProtectedRoute><PaymentsList /></ProtectedRoute>} />
          <Route path="/payments/:id" element={<ProtectedRoute><PaymentDetail /></ProtectedRoute>} />
          <Route path="/providers" element={<ProtectedRoute><ProvidersList /></ProtectedRoute>} />
          <Route path="/routing" element={<ProtectedRoute><RoutingRules /></ProtectedRoute>} />
          <Route path="/sandbox" element={<ProtectedRoute><Sandbox /></ProtectedRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
