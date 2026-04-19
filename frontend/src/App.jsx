import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import BookingPage from './pages/BookingPage';
import ConfirmationPage from './pages/ConfirmationPage';
import GuestManagePage from './pages/GuestManagePage';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './pages/dashboard/DashboardLayout';
import TodayView from './pages/dashboard/TodayView';
import AllReservations from './pages/dashboard/AllReservations';
import TablesConfig from './pages/dashboard/TablesConfig';
import SlotsConfig from './pages/dashboard/SlotsConfig';
import StaffConfig from './pages/dashboard/StaffConfig';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Guest routes */}
          <Route path="/" element={<BookingPage />} />
          <Route path="/confirmation/:id" element={<ConfirmationPage />} />
          <Route path="/manage" element={<GuestManagePage />} />

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />

          {/* Staff / admin dashboard */}
          <Route path="/dashboard" element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
            <Route index element={<Navigate to="today" replace />} />
            <Route path="today" element={<TodayView />} />
            <Route path="reservations" element={<AllReservations />} />
            <Route path="tables" element={<TablesConfig />} />
            <Route path="slots" element={<SlotsConfig />} />
            <Route path="staff" element={<StaffConfig />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
