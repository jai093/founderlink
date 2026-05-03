import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { FirebaseProvider } from './components/FirebaseProvider';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';

// Screens
import { Auth } from './screens/Auth';
import { Dashboard } from './screens/Dashboard';
import { Events } from './screens/Events';
import { Nearby } from './screens/Nearby';
import { Profile } from './screens/Profile';
import { Admin } from './screens/Admin';
import { VerificationPending } from './screens/VerificationPending';
import { Network } from './screens/Network';
import { Notifications } from './screens/Notifications';
import { CollaborationBoard } from './screens/CollaborationBoard';
import { Feed } from './screens/Feed';
import { Messages } from './screens/Messages';
import { Chat } from './screens/Chat';

export default function App() {
  return (
    <FirebaseProvider>
      <Router>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          
          <Route path="/verification-pending" element={
            <ProtectedRoute>
              <VerificationPending />
            </ProtectedRoute>
          } />

          <Route path="/" element={
            <ProtectedRoute>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/events" element={
            <ProtectedRoute>
              <Layout><Events /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/nearby" element={
            <ProtectedRoute>
              <Layout><Nearby /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/network" element={
            <ProtectedRoute>
              <Layout><Network /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/feed" element={
            <ProtectedRoute>
              <Layout><Feed /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/messages" element={
            <ProtectedRoute>
              <Layout><Messages /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/chat/:chatId" element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          } />

          <Route path="/collaboration" element={
            <ProtectedRoute>
              <Layout><CollaborationBoard /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <Layout><Profile /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/notifications" element={
            <ProtectedRoute>
              <Layout><Notifications /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute requireAdmin>
              <Layout><Admin /></Layout>
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
      <Toaster position="top-center" theme="dark" richColors />
    </FirebaseProvider>
  );
}
