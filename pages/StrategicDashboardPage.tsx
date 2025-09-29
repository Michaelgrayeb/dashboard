
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FinancialData, KpiValue, Perspective } from '../types';
import * as api from '../services/api';
import { Card, Spinner, Alert } from '../components/ui';
import { HomeIcon, UsersIcon, CogIcon, BriefcaseIcon, TrendingUpIcon, TrendingDownIcon } from '../components/icons';

const formatValue = (value: number, unit: string = ''): string => {
    if (value === undefined || value === null) return 'N/A';
    const formatted = value.toLocaleString('es-MX', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
    if (unit === '%') return `${formatted}%`;
    if (unit === 'USD') return `$${formatted}`;
    return formatted;
};

const PerspectiveCard: React.FC<{ title: string, link: string, icon: React.ReactNode, data: any, isLoading: boolean }> = ({ title, link, icon, data, isLoading }) => {
    
    const getTrendIcon = (kpi: any) => {
        if (!kpi || kpi.tendencia === undefined) return null;
        // This is a placeholder for future trend calculation logic
        const isPositive = true; 
        if (kpi.tendencia === 'ascendente') {
            return isPositive ? <TrendingUpIcon /> : <TrendingDownIcon />;
        }
        if (kpi.tendencia === 'descendente') {
            return isPositive ? <TrendingDownIcon /> : <TrendingUpIcon />;
        }
        return null;
    }

    return (
        <Link to={link}>
            <Card className="h-full flex flex-col hover:bg-secondary/50 transition-colors duration-200 hover:border-accent border-2 border-transparent">
                <div className="flex items-center text-accent mb-4">
                    <div className="mr-3">{icon}</div>
                    <h3 className="text-xl font-bold text-white">{title}</h3>
                </div>
                {isLoading ? <Spinner /> : (
                    <div className="space-y-3 flex-grow">
                        {data && data.length > 0 ? data.map((item: any, index: number) => (
                            <div key={index} className="flex justify-between items-baseline">
                                <span className="text-gray-400 text-sm truncate pr-2">{item.name}</span>
                                <div className="flex items-center">
                                    <span className={`font-bold text-lg ${item.color || 'text-white'}`}>{item.value}</span>
                                    <span className={`ml-2 ${item.color || 'text-gray-400'}`}>{item.trendIcon}</span>
                                </div>
                            </div>
                        )) : (
                            <div className="flex items-center justify-center h-full text-gray-500">
                                <p>No hay datos disponibles.</p>
                            </div>
                        )}
                    </div>
                )}
            </Card>
        </Link>
    );
};


export const StrategicDashboardPage: React.FC = () => {
    const { user } = useAuth();
    const [financialData, setFinancialData] = useState<FinancialData[]>([]);
    const [kpiData, setKpiData] = useState<KpiValue[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!user || !user.empresa_ids.length) {
            setLoading(false);
            return;
        }

        const loadData = async () => {
            setLoading(true);
            setError('');
            try {
                const empresaId = user.empresa_ids[0];
                const [finData, kpiVal] = await Promise.all([
                    api.getFinancialData(),
                    api.getLatestKpiValues(empresaId)
                ]);
                
                const validatedFinData = finData.filter(d => d.estado === 'validado' && user.empresa_ids.includes(d.empresa_id));
                setFinancialData(validatedFinData);
                setKpiData(kpiVal);

            } catch (err: any) {
                setError(err.message);
                // Set empty arrays on error to avoid breaking the memoized calculations
                setFinancialData([]);
                setKpiData([]);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [user]);
    
    const summaryData = useMemo(() => {
        const getKpiSummary = (perspective: Perspective) => {
            return kpiData
                .filter(val => val.kpi?.perspectiva === perspective)
                .slice(0, 2) // Max 2 KPIs per card
                .map(val => ({
                    name: val.kpi?.nombre || 'N/A',
                    value: formatValue(val.valor, val.kpi?.unidad),
                    trendIcon: val.kpi?.tendencia === 'ascendente' ? <TrendingUpIcon /> : <TrendingDownIcon />,
                    color: val.kpi?.tendencia === 'ascendente' ? 'text-success' : 'text-error' // Simplified logic
                }));
        };

        const latestFinancial = financialData.length > 0 
            ? [...financialData].sort((a,b) => new Date(b.fecha_valor).getTime() - new Date(a.fecha_valor).getTime())[0]
            : null;
        
        const financial = latestFinancial ? [
            { name: 'Ingresos Netos', value: formatValue(latestFinancial.ingresos_netos || 0, 'USD'), trendIcon: <TrendingUpIcon />, color: 'text-success'},
            { name: 'Utilidad Neta', value: formatValue(latestFinancial.utilidad_neta || 0, 'USD'), trendIcon: <TrendingUpIcon />, color: 'text-success'},
        ] : [];
        
        return {
            financiera: financial,
            clientes: getKpiSummary('clientes'),
            operacion: getKpiSummary('operacion'),
            capital_humano: getKpiSummary('capital_humano'),
        }

    }, [financialData, kpiData]);

    return (
        <div className="p-6 space-y-6">
            <h2 className="text-3xl font-bold text-white">Tablero de Mando Integral (Balanced Scorecard)</h2>
            
            {error && <Alert message={error} type="error" />}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                <PerspectiveCard 
                    title="Financiera"
                    link="/financial-dashboard"
                    icon={<HomeIcon />}
                    data={summaryData.financiera}
                    isLoading={loading}
                />
                 <PerspectiveCard 
                    title="Clientes"
                    link="/kpi/clientes"
                    icon={<UsersIcon />}
                    data={summaryData.clientes}
                    isLoading={loading}
                />
                 <PerspectiveCard 
                    title="Procesos (Operación)"
                    link="/kpi/operacion"
                    icon={<CogIcon />}
                    data={summaryData.operacion}
                    isLoading={loading}
                />
                 <PerspectiveCard 
                    title="Aprendizaje (Capital Humano)"
                    link="/kpi/capital_humano"
                    icon={<BriefcaseIcon />}
                    data={summaryData.capital_humano}
                    isLoading={loading}
                />
            </div>
             <Card>
                <h3 className="text-xl font-bold text-white mb-2">Bienvenido a su Tablero Estratégico</h3>
                <p className="text-gray-400">
                    Este tablero le ofrece una vista consolidada del rendimiento de su organización desde cuatro perspectivas críticas. 
                    Haga clic en cualquiera de las tarjetas de arriba para explorar los detalles, analizar tendencias y gestionar los indicadores clave de rendimiento (KPIs) de cada área.
                </p>
            </Card>
        </div>
    );
};
