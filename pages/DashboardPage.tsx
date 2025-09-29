
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { FinancialData, Ratios, Empresa, Meta } from '../types';
import * as api from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Card, Select, Spinner, Alert, MultiSelectDropdown, Input } from '../components/ui';


interface IndicatorConfig {
  key: string;
  name: string;
  unit: '$' | '%' | 'float';
  higherIsBetter: boolean;
  cumulativeMethod: 'sum' | 'average';
}

const ALL_INDICATORS: IndicatorConfig[] = [
    { key: 'ingresos_netos', name: 'Ingresos Netos', unit: '$', higherIsBetter: true, cumulativeMethod: 'sum' },
    { key: 'porcentaje_costo_ventas', name: '% Costo de Venta', unit: '%', higherIsBetter: false, cumulativeMethod: 'average' },
    { key: 'porcentaje_gastos', name: '% Gastos', unit: '%', higherIsBetter: false, cumulativeMethod: 'average' },
    { key: 'porcentaje_utilidad_antes_impuestos', name: '% Utilidad antes de Impuestos', unit: '%', higherIsBetter: true, cumulativeMethod: 'average' },
    { key: 'razon_corriente', name: 'Razón Corriente', unit: 'float', higherIsBetter: true, cumulativeMethod: 'average' },
    { key: 'prueba_acida', name: 'Prueba Ácida', unit: 'float', higherIsBetter: true, cumulativeMethod: 'average' },
    { key: 'porcentaje_deuda_a_capital', name: '% Deuda/Capital', unit: '%', higherIsBetter: false, cumulativeMethod: 'average' },
    { key: 'porcentaje_roa', name: '% ROA', unit: '%', higherIsBetter: true, cumulativeMethod: 'average' },
    { key: 'dias_de_inventario', name: 'Días de Inventario', unit: 'float', higherIsBetter: false, cumulativeMethod: 'average' },
    { key: 'dias_cuentas_por_cobrar', name: 'Días de Cuentas por Cobrar', unit: 'float', higherIsBetter: false, cumulativeMethod: 'average' },
];

const getIndicatorValue = (data: FinancialData, indicatorKey: string): number | undefined => {
    if (data.ratios && indicatorKey in data.ratios) {
        return data.ratios[indicatorKey as keyof Ratios];
    }
    if (indicatorKey in data) {
        const value = data[indicatorKey as keyof FinancialData];
        return typeof value === 'number' ? value : undefined;
    }
    return undefined;
};

const MONTH_NAMES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const formatNumber = (value: number | null | undefined): string => {
    if (value === null || value === undefined) {
        return '0.00';
    }
    return value.toLocaleString('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

const formatDate = (dateString: string): string => {
    if (!dateString) return '';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return dateString;
        }
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    } catch (e) {
        return dateString;
    }
};

export const DashboardPage: React.FC = () => {
    const { user } = useAuth();
    const [allData, setAllData] = useState<FinancialData[]>([]);
    const [dataWithRatios, setDataWithRatios] = useState<FinancialData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedIndicator, setSelectedIndicator] = useState<string>('ingresos_netos');
    const [viewType, setViewType] = useState<'year-month' | 'company' | 'all-years'>('year-month');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
    const [metas, setMetas] = useState<Meta[]>([]);
    const [editingGoal, setEditingGoal] = useState<{ dataRow: FinancialData; value: string } | null>(null);
    
    const selectedIndicatorConfig = useMemo(() => {
        return ALL_INDICATORS.find(i => i.key === selectedIndicator) || ALL_INDICATORS[0];
    }, [selectedIndicator]);

    const availableYears = useMemo(() => {
        const years = new Set(allData.map(d => new Date(d.fecha_valor).getFullYear()));
        // Fix for arithmetic operation error: Explicitly cast sort parameters to numbers.
        return [...years].sort((a, b) => Number(b) - Number(a));
    }, [allData]);
    
    const availableCompanies = useMemo(() => {
        const companies = new Set(allData.map(d => d.empresa || d.empresa_id));
        return Array.from(companies).sort();
    }, [allData]);

    useEffect(() => {
        // Set all companies as selected by default when they become available
        if (availableCompanies.length > 0) {
            setSelectedCompanies(availableCompanies);
        }
    }, [availableCompanies]);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError('');
            try {
                const rawData = await api.getFinancialData();
                const validatedData = rawData.filter(d => d.estado === 'validado');
                setAllData(validatedData);

                if(validatedData.length > 0) {
                    const ratiosData = await api.calculateRatios(validatedData.map(d => d.id));
                    setDataWithRatios(ratiosData);
                    
                    const companyIds = [...new Set(validatedData.map(d => d.empresa_id))];
                    const metasPromises = companyIds.map(id => api.getMetasByEmpresa(id));
                    const metasByCompany = await Promise.all(metasPromises);
                    setMetas(metasByCompany.flat());

                } else {
                    setDataWithRatios([]);
                    setMetas([]);
                }
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        
        if (user) {
            loadData();
        }
    }, [user]);
    
    const handleSaveGoal = async (dataRow: FinancialData, value: string) => {
        const numericValue = parseFloat(value);
        if (isNaN(numericValue)) {
            setError('El valor de la meta debe ser un número.');
            setEditingGoal(null);
            return;
        }

        setError('');

        const date = new Date(dataRow.fecha_valor);
        const anio = date.getFullYear();
        const mes = date.getMonth() + 1;
        
        const existingMeta = metas.find(m => 
            m.empresa_id === dataRow.empresa_id &&
            m.indicador === selectedIndicator &&
            m.anio === anio &&
            m.mes === mes
        );

        try {
            if (existingMeta) {
                const updatedMeta = await api.updateMeta(existingMeta.id, { valor: numericValue });
                setMetas(metas.map(m => m.id === updatedMeta.id ? updatedMeta : m));
            } else {
                const newMetaPayload = {
                    empresa_id: dataRow.empresa_id,
                    indicador: selectedIndicator,
                    anio,
                    mes,
                    valor: numericValue
                };
                const newMeta = await api.createMeta(newMetaPayload);
                setMetas(prevMetas => [...prevMetas, newMeta]);
            }
        } catch(err: any) {
            setError(err.message || 'Error al guardar la meta.');
        } finally {
            setEditingGoal(null);
        }
    };
    
    const chartData = useMemo(() => {
        if (!dataWithRatios.length) return { main: [], cumulative: [], table: [] };
        
        const companyFilteredData = dataWithRatios.filter(d => 
            selectedCompanies.includes(d.empresa || d.empresa_id)
        );

        const sortTableData = (data: FinancialData[]) => 
            [...data].sort((a, b) => new Date(a.fecha_valor).getTime() - new Date(b.fecha_valor).getTime());

        let filteredData = companyFilteredData;

        const aggregate = (records: FinancialData[]) => {
            if (records.length === 0) return { real: 0, meta: 0 };
            
            const sumReal = records.reduce((acc, curr) => acc + (getIndicatorValue(curr, selectedIndicator) || 0), 0);
            
            const sumMeta = records.reduce((acc, curr) => {
                const date = new Date(curr.fecha_valor);
                const anio = date.getFullYear();
                const mes = date.getMonth() + 1;
                const meta = metas.find(m => 
                    m.empresa_id === curr.empresa_id &&
                    m.indicador === selectedIndicator &&
                    m.anio === anio &&
                    m.mes === mes
                );
                return acc + (meta?.valor || 0);
            }, 0);
            
            if (selectedIndicatorConfig.cumulativeMethod === 'average') {
                 return {
                    real: records.length > 0 ? sumReal / records.length : 0,
                    meta: records.length > 0 ? sumMeta / records.length : 0
                };
            }
            return { real: sumReal, meta: sumMeta };
        };

        if (viewType === 'year-month') {
            const dataForYear = filteredData.filter(d => new Date(d.fecha_valor).getFullYear() === selectedYear);
            const monthlyData = Array.from({ length: 12 }, (_, i) => {
                const monthRecords = dataForYear.filter(d => new Date(d.fecha_valor).getMonth() === i);
                const aggregated = aggregate(monthRecords);
                return {
                    name: MONTH_NAMES[i],
                    ...aggregated
                };
            });
            
            const cumulativeData = [];
            let cumulativeRecords: FinancialData[] = [];
            for(let i=0; i < 12; i++) {
                const monthRecords = dataForYear.filter(d => new Date(d.fecha_valor).getMonth() === i);
                cumulativeRecords.push(...monthRecords);
                const aggregated = aggregate(cumulativeRecords);
                cumulativeData.push({
                    name: MONTH_NAMES[i],
                    ...aggregated
                });
            }

            return { main: monthlyData, cumulative: cumulativeData, table: sortTableData(dataForYear) };
        }
        
        if (viewType === 'company') {
            const companyData = selectedCompanies.map(companyName => {
                const companyRecords = filteredData.filter(d => (d.empresa || d.empresa_id) === companyName);
                const aggregated = aggregate(companyRecords);
                return { name: companyName, ...aggregated };
            });
            return { main: companyData, cumulative: [], table: sortTableData(filteredData) };
        }

        if (viewType === 'all-years') {
            const sortedYearsForChart = [...availableYears].sort((a, b) => a - b);
            const yearData = sortedYearsForChart.map(year => {
                const yearRecords = filteredData.filter(d => new Date(d.fecha_valor).getFullYear() === year);
                const aggregated = aggregate(yearRecords);
                return { name: String(year), ...aggregated };
            });
            return { main: yearData, cumulative: [], table: sortTableData(filteredData) };
        }

        return { main: [], cumulative: [], table: sortTableData(filteredData) };

    }, [dataWithRatios, selectedIndicator, selectedIndicatorConfig, viewType, selectedYear, availableYears, metas, selectedCompanies]);
    
    const mainChartTitle = {
        'year-month': `Análisis Mensual (${selectedYear})`,
        'company': 'Análisis por Empresa',
        'all-years': 'Análisis Anual General'
    }[viewType];

    const getComplianceColor = (percentage: number) => {
        if (percentage >= 100) return 'text-success';
        if (percentage >= 80) return 'text-yellow-400';
        return 'text-error';
    };
    
    const valueFormatter = (value: number) => {
        if (selectedIndicatorConfig.unit === '$') {
            return `$${formatNumber(value)}`;
        }
        if (selectedIndicatorConfig.unit === '%') {
            return `${formatNumber(value)}%`;
        }
        return formatNumber(value);
    };
    
    const axisFormatter = (value: number): string => {
        if (typeof value !== 'number' || value === 0) return '0';
        
        let formattedValue;
        const absValue = Math.abs(value);
        if (absValue >= 1e9) formattedValue = `${(value / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
        else if (absValue >= 1e6) formattedValue = `${(value / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
        else if (absValue >= 1e3) formattedValue = `${(value / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
        else formattedValue = String(value.toFixed(0));

        if (selectedIndicatorConfig.unit === '$') return `$${formattedValue}`;
        if (selectedIndicatorConfig.unit === '%') return `${formattedValue}%`;
        return formattedValue;
    };


    if (loading) return <Spinner />;
    if (error) return <Alert message={error} type="error" />;
    
    if (!loading && allData.length === 0) {
        return (
            <div className="p-6 space-y-6">
                <h2 className="text-3xl font-bold text-white">Dashboard de Indicadores</h2>
                <Card className="mt-6 text-center py-12">
                     <h3 className="text-xl font-bold text-white mb-2">No hay datos para mostrar</h3>
                    <p className="text-gray-400">Por favor, vaya a la sección de 'Gestión de Datos' para validar algunos registros financieros.</p>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <h2 className="text-3xl font-bold text-white">Dashboard de Indicadores</h2>
            
            <Card>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-400">Indicador</label>
                        <Select value={selectedIndicator} onChange={(e) => setSelectedIndicator(e.target.value)}>
                            {ALL_INDICATORS.map(ind => <option key={ind.key} value={ind.key}>{ind.name}</option>)}
                        </Select>
                    </div>
                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-400">Vista</label>
                        <Select value={viewType} onChange={(e) => setViewType(e.target.value as any)}>
                            <option value="year-month">Año-Mes</option>
                            <option value="company">Por Empresa</option>
                            <option value="all-years">Todos los Años</option>
                        </Select>
                    </div>
                    <div>
                        {viewType === 'year-month' && (
                            <>
                                <label className="block mb-1 text-sm font-medium text-gray-400">Año</label>
                                <Select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
                                    {availableYears.length > 0 ? (
                                        availableYears.map(year => <option key={year} value={year}>{year}</option>)
                                     ) : (
                                        <option>{new Date().getFullYear()}</option>
                                     )}
                                </Select>
                            </>
                        )}
                    </div>
                     <div>
                        <MultiSelectDropdown
                            label="Empresas"
                            options={availableCompanies}
                            selectedOptions={selectedCompanies}
                            onChange={setSelectedCompanies}
                        />
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className={viewType !== 'year-month' ? 'lg:col-span-2' : ''}>
                    <h3 className="text-xl font-bold mb-4">{mainChartTitle}</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={chartData.main}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                            <XAxis dataKey="name" stroke="#9ca3af"/>
                            <YAxis stroke="#9ca3af" tickFormatter={axisFormatter} />
                            <Tooltip
                                cursor={{ fill: 'rgba(107, 114, 128, 0.1)' }}
                                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                                formatter={(value: any) => valueFormatter(value)}
                            />
                            <Legend />
                            <Bar dataKey="real" fill="#3b82f6" name="Real" />
                            <Bar dataKey="meta" fill="#8b5cf6" name="Meta" />
                        </BarChart>
                    </ResponsiveContainer>
                </Card>
                {viewType === 'year-month' && chartData.cumulative.length > 0 && (
                    <Card>
                        <h3 className="text-xl font-bold mb-4">Acumulado del Año ({selectedYear})</h3>
                         <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={chartData.cumulative}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                <XAxis dataKey="name" stroke="#9ca3af"/>
                                <YAxis stroke="#9ca3af" tickFormatter={axisFormatter} />
                                <Tooltip
                                    cursor={{ stroke: 'rgba(107, 114, 128, 0.5)' }}
                                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                                    formatter={(value: any) => valueFormatter(value)}
                                />
                                <Legend />
                                <Line type="monotone" dataKey="real" stroke="#3b82f6" name="Acumulado Real" />
                                <Line type="monotone" dataKey="meta" stroke="#8b5cf6" name="Acumulado Meta" strokeDasharray="5 5" />
                            </LineChart>
                        </ResponsiveContainer>
                    </Card>
                )}
            </div>

            <Card>
                <h3 className="text-xl font-bold mb-4">Tabla de Datos Detallada</h3>
                 <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-800">
                            <tr>
                                <th className="p-3">Empresa</th>
                                <th className="p-3">Fecha</th>
                                <th className="p-3 text-right">Real ({selectedIndicatorConfig.name})</th>
                                <th className="p-3 text-right">Meta</th>
                                <th className="p-3 text-right">% Cumplimiento</th>
                            </tr>
                        </thead>
                        <tbody>
                            {chartData.table.map(d => {
                                const realValue = getIndicatorValue(d, selectedIndicator);
                                
                                const date = new Date(d.fecha_valor);
                                const anio = date.getFullYear();
                                const mes = date.getMonth() + 1;
                                const meta = metas.find(m => 
                                    m.empresa_id === d.empresa_id &&
                                    m.indicador === selectedIndicator &&
                                    m.anio === anio &&
                                    m.mes === mes
                                );
                                const goalValue = meta?.valor;

                                let compliance = null;
                                if (realValue !== undefined && goalValue && goalValue !== 0) {
                                    if(selectedIndicatorConfig.higherIsBetter) {
                                        compliance = (realValue / goalValue) * 100;
                                    } else {
                                        compliance = (goalValue / realValue) * 100;
                                    }
                                }

                                const isEditing = editingGoal?.dataRow.id === d.id;
                                
                                return (
                                <tr key={d.id} className="border-b border-gray-700 hover:bg-neutral">
                                    <td className="p-3">{d.empresa || '--'}</td>
                                    <td className="p-3">{formatDate(d.fecha_valor)}</td>
                                    <td className="p-3 text-right font-mono">{realValue !== undefined ? valueFormatter(realValue) : 'N/A'}</td>
                                    <td className="p-1 text-right">
                                        {isEditing ? (
                                            <Input
                                                type="number"
                                                value={editingGoal.value}
                                                onChange={(e) => setEditingGoal({ ...editingGoal, value: e.target.value })}
                                                onBlur={() => handleSaveGoal(editingGoal.dataRow, editingGoal.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        handleSaveGoal(editingGoal.dataRow, editingGoal.value);
                                                    }
                                                     if (e.key === 'Escape') {
                                                        setEditingGoal(null);
                                                    }
                                                }}
                                                autoFocus
                                                className="text-right"
                                            />
                                        ) : (
                                            <span 
                                                className="p-2 block w-full h-full cursor-pointer hover:bg-gray-700 rounded-md"
                                                onClick={() => setEditingGoal({ dataRow: d, value: String(goalValue || '') })}
                                            >
                                                {goalValue !== undefined ? valueFormatter(goalValue) : <span className="text-gray-500">N/A</span>}
                                            </span>
                                        )}
                                    </td>
                                    <td className={`p-3 text-right font-bold ${compliance !== null ? getComplianceColor(compliance) : 'text-gray-500'}`}>
                                        {compliance !== null ? `${compliance.toFixed(1)}%` : 'N/A'}
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};
