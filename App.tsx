
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DataPage } from './pages/DataPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { Spinner } from './components/ui';
import { ProtectedLayout } from './components/Layout';
import { StrategicDashboardPage } from './pages/StrategicDashboardPage';
import { KpiDashboardPage } from './pages/KpiDashboardPage';

function App() {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return <div className="h-screen w-screen flex items-center justify-center"><Spinner /></div>;
    }

    return (
        <Routes>
            <Route path="/auth" element={isAuthenticated ? <Navigate to="/" /> : <AuthPage />} />

            <Route element={<ProtectedLayout />}>
                <Route path="/" element={<StrategicDashboardPage />} />
                <Route path="/financial-dashboard" element={<DashboardPage />} />
                <Route path="/data" element={<DataPage />} />
                <Route path="/analysis" element={<AnalysisPage />} />
                <Route path="/empresas" element={<CompaniesPage />} />
                <Route path="/kpi/:perspective" element={<KpiDashboardPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
}

export default App;
