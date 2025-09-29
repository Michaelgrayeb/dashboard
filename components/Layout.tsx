
import React from 'react';
import { Link, useLocation, Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';
import { HomeIcon, DatabaseIcon, BrainIcon, LogOutIcon, BuildingIcon, LayoutDashboardIcon, UsersIcon, CogIcon, BriefcaseIcon } from './icons';


const Sidebar: React.FC = () => {
    const location = useLocation();
    const navItems = [
        { path: '/', label: 'Tablero Estratégico', icon: <LayoutDashboardIcon /> },
        { path: '/financial-dashboard', label: 'Dashboard Financiero', icon: <HomeIcon /> },
        { path: '/data', label: 'Gestión de Datos', icon: <DatabaseIcon /> },
        { path: '/analysis', label: 'Análisis IA', icon: <BrainIcon /> },
        { path: '/kpi/clientes', label: 'KPIs Clientes', icon: <UsersIcon /> },
        { path: '/kpi/operacion', label: 'KPIs Operación', icon: <CogIcon /> },
        { path: '/kpi/capital_humano', label: 'KPIs Capital Humano', icon: <BriefcaseIcon /> },
        { path: '/empresas', label: 'Empresas', icon: <BuildingIcon /> },
    ];

    return (
        <div className="w-64 bg-neutral p-4 flex flex-col flex-shrink-0">
            <h1 className="text-2xl font-bold text-white mb-10">Finan<span className="text-accent">IA</span></h1>
            <nav className="flex-grow">
                <ul>
                    {navItems.map(item => (
                        <li key={item.path} className="mb-2">
                            <Link to={item.path} className={`flex items-center p-3 rounded-lg transition-colors ${location.pathname === item.path ? 'bg-secondary text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-white'}`}>
                                <span className="mr-3">{item.icon}</span>
                                {item.label}
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </div>
    );
};

const Header: React.FC = () => {
    const { user, logout } = useAuth();
    return (
        <header className="bg-neutral p-4 flex justify-end items-center flex-shrink-0">
            <div className="flex items-center">
                <span className="text-white mr-4">{user?.email} {user?.rol && `(${user.rol})`}</span>
                <button onClick={logout} className="p-2 rounded-full hover:bg-gray-700 transition-colors" title="Cerrar sesión">
                    <LogOutIcon />
                </button>
            </div>
        </header>
    );
};

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return (
        <div className="flex h-screen">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-hidden">
                <Header />
                <div className="flex-1 overflow-y-auto">
                    {children}
                </div>
            </main>
        </div>
    );
};

export const ProtectedLayout: React.FC = () => {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return <div className="h-screen w-screen flex items-center justify-center"><Spinner /></div>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/auth" />;
    }
    
    return (
        <AppLayout>
            <Outlet />
        </AppLayout>
    );
};
