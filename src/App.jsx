import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FeaturesProvider, useFeatures } from './context/FeaturesContext';
import Layout from './components/Layout';
import { Skeleton } from './components/Skeleton';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Report from './pages/Report';
import MapPage from './pages/MapPage';
import MyIssues from './pages/MyIssues';
import IssueDetail from './pages/IssueDetail';
import Admin from './pages/Admin';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="space-y-3" role="status" aria-label="Checking session">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <span className="sr-only">Checking session…</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute() {
  const { isEnabled } = useFeatures();
  if (!isEnabled('adminBasic') && !isEnabled('admin') && !isEnabled('analytics')) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center ">
        <p className="text-muted">Admin dashboard is not enabled for this phase.</p>
      </div>
    );
  }
  return <Admin />;
}

export default function App() {
  return (
    <FeaturesProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="map" element={<MapPage />} />
              <Route path="issues/:id" element={<IssueDetail />} />
              <Route
                path="report"
                element={
                  <Protected>
                    <Report />
                  </Protected>
                }
              />
              <Route
                path="my-issues"
                element={
                  <Protected>
                    <MyIssues />
                  </Protected>
                }
              />
              <Route path="admin" element={<AdminRoute />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </FeaturesProvider>
  );
}
