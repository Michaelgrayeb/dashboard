import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Kpi, KpiValue, Perspective, ALL_PERIODICITIES, KpiPeriodicity, KpiTrend, Empresa } from '../types';
import * as api from '../services/api';
import { Card, Select, Button, Input, Spinner, Alert, Modal } from '../components/ui';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

const formatDate = (dateString: string): string => {
    if (!dateString) return '';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
        return dateString;
    }
};

const perspectiveMap: Record<Perspective, { title: string }> = {
    clientes: { title: 'Perspectiva de Clientes' },
    operacion: { title: 'Perspectiva de Operación' },
    capital_humano: { title: 'Perspectiva de Capital Humano' },
};

const defaultKpisByPerspective: Record<string, Array<Partial<Omit<Kpi, 'id' | 'empresa_id' | 'es_predeterminado'>>>> = {
    clientes: [
        { nombre: 'Net Promoter Score (NPS)', unidad: 'NPS', periodicidad: 'Trimestral', tendencia: 'ascendente', perspectiva: 'clientes' },
        { nombre: 'Tasa de Retención de Clientes', unidad: '%', periodicidad: 'Mensual', tendencia: 'ascendente', perspectiva: 'clientes' },
        { nombre: 'Costo de Adquisición de Cliente (CAC)', unidad: 'USD', periodicidad: 'Mensual', tendencia: 'descendente', perspectiva: 'clientes' },
        { nombre: 'Customer Lifetime Value (CLV)', unidad: 'USD', periodicidad: 'Anual', tendencia: 'ascendente', perspectiva: 'clientes' },
    ],
    operacion: [
        { nombre: 'Tiempo de Ciclo de Pedido', unidad: 'días', periodicidad: 'Mensual', tendencia: 'descendente', perspectiva: 'operacion' },
        { nombre: 'Tasa de Defectos de Producción', unidad: '%', periodicidad: 'Mensual', tendencia: 'descendente', perspectiva: 'operacion' },
        { nombre: 'Overall Equipment Effectiveness (OEE)', unidad: '%', periodicidad: 'Mensual', tendencia: 'ascendente', perspectiva: 'operacion' },
        { nombre: 'Tasa de Cumplimiento de Pedidos', unidad: '%', periodicidad: 'Mensual', tendencia: 'ascendente', perspectiva: 'operacion' },
    ],
    capital_humano: [
        { nombre: 'Índice de Rotación de Personal', unidad: '%', periodicidad: 'Trimestral', tendencia: 'descendente', perspectiva: 'capital_humano' },
        { nombre: 'Índice de Satisfacción del Empleado', unidad: '%', periodicidad: 'Anual', tendencia: 'ascendente', perspectiva: 'capital_humano' },
        { nombre: 'Horas de Capacitación por Empleado', unidad: 'horas', periodicidad: 'Trimestral', tendencia: 'ascendente', perspectiva: 'capital_humano' },
        { nombre: 'Tasa de Absentismo Laboral', unidad: '%', periodicidad: 'Mensual', tendencia: 'descendente', perspectiva: 'capital_humano' },
    ]
};


export const KpiDashboardPage: React.FC = () => {
    const { perspective } = useParams<{ perspective: Perspective }>();
    const { user } = useAuth();

    const [kpis, setKpis] = useState<Kpi[]>([]);
    const [empresas, setEmpresas] = useState<Empresa[]>([]);
    const [selectedKpiId, setSelectedKpiId] = useState<string | null>(null);
    const [kpiValues, setKpiValues] = useState<KpiValue[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [modalError, setModalError] = useState('');
    const [newKpiData, setNewKpiData] = useState<Partial<Omit<Kpi, 'id'>>>({
        nombre: '',
        descripcion: '',
        unidad: '',
        periodicidad: 'Mensual',
        tendencia: 'ascendente',
        perspectiva: perspective,
    });
    const [selectedEmpresaIdForCreation, setSelectedEmpresaIdForCreation] = useState('');
    const [templateSelection, setTemplateSelection] = useState('');
    
    const [newValueData, setNewValueData] = useState<{ valor: string, fecha_valor: string }>({
        valor: '',
        fecha_valor: new Date().toISOString().split('T')[0]
    });

    const defaultKpisForCurrentPerspective = (perspective && defaultKpisByPerspective[perspective]) || [];
    
    useEffect(() => {
        const fetchUserCompanies = async () => {
            if (user && user.empresa_ids.length > 0) {
                try {
                    const userEmpresas = await api.getEmpresas();
                    setEmpresas(userEmpresas);
                    if (userEmpresas.length > 0) {
                        setSelectedEmpresaIdForCreation(userEmpresas[0].id);
                    }
                } catch (err: any) {
                    setError(`Error al cargar empresas: ${err.message}`);
                }
            }
        };
        fetchUserCompanies();
    }, [user]);

    if (user && user.empresa_ids.length === 0) {
        return (
            <div className="p-6 space-y-6">
                <h2 className="text-3xl font-bold text-white">
                    {perspective && perspectiveMap[perspective] ? perspectiveMap[perspective].title : 'Dashboard de KPIs'}
                </h2>
                <Card className="text-center py-12">
                    <h3 className="text-xl font-bold text-white mb-4">No estás asociado a ninguna empresa</h3>
                    <p className="text-gray-400">
                        Para poder definir y visualizar KPIs, primero debes crear o unirte a una empresa.
                    </p>
                    <Link to="/empresas">
                        <Button className="mt-6">Ir a Gestión de Empresas</Button>
                    </Link>
                </Card>
            </div>
        );
    }

    const openCreateModal = () => {
        setNewKpiData({
            nombre: '',
            descripcion: '',
            unidad: '',
            periodicidad: 'Mensual',
            tendencia: 'ascendente',
            perspectiva: perspective,
        });
        if (empresas.length > 0) {
            setSelectedEmpresaIdForCreation(empresas[0].id);
        }
        setTemplateSelection('');
        setModalError('');
        setIsCreateModalOpen(true);
    };

    const closeCreateModal = () => {
        setModalError('');
        setIsCreateModalOpen(false);
    };

    useEffect(() => {
        const fetchKpisForPerspective = async () => {
            if (!user || user.empresa_ids.length === 0 || !perspective) {
                setLoading(false);
                return;
            }

            setLoading(true);
            setError('');
            try {
                const kpisPromises = user.empresa_ids.map(id => api.getKpis(id));
                const kpisByCompany = await Promise.all(kpisPromises);
                const allKpis = kpisByCompany.flat();
                
                const perspectiveKpis = allKpis.filter(k => k.perspectiva === perspective);
                setKpis(perspectiveKpis);

                const firstKpiId = perspectiveKpis[0]?.id || null;
                setSelectedKpiId(firstKpiId);

                if (!firstKpiId) {
                    setKpiValues([]);
                    setLoading(false);
                }
            } catch (err: any) {
                setError(err.message);
                setLoading(false);
            }
        };

        fetchKpisForPerspective();
    }, [user, perspective]);

    useEffect(() => {
        const fetchValuesForSelectedKpi = async () => {
            if (!selectedKpiId) {
                setKpiValues([]);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError('');
            try {
                const values = await api.getKpiValues(selectedKpiId);
                setKpiValues(values.sort((a,b) => new Date(a.fecha_valor).getTime() - new Date(b.fecha_valor).getTime()));
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchValuesForSelectedKpi();
    }, [selectedKpiId]);
    
    const selectedKpi = useMemo(() => kpis.find(k => k.id === selectedKpiId), [kpis, selectedKpiId]);
    
    const handleCreateKpi = async () => {
        setModalError('');
        if (!selectedEmpresaIdForCreation || !perspective) {
            setModalError("Debe seleccionar una empresa. Por favor, recargue la página si no aparecen opciones.");
            return;
        }
        if (!newKpiData.nombre || !newKpiData.unidad) {
            setModalError('Nombre y Unidad son campos requeridos.');
            return;
        }
        try {
            const payload = { ...newKpiData, perspectiva: perspective, empresa_id: selectedEmpresaIdForCreation };
            const createdKpi = await api.createKpi(payload as any);
            setKpis(prev => [...prev, createdKpi]);
            setSelectedKpiId(createdKpi.id);
            closeCreateModal();
        } catch (err: any) {
            setModalError(err.message);
        }
    };
    
    const handleAddValue = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedKpiId || !newValueData.valor || !newValueData.fecha_valor || !selectedKpi) {
            setError('Por favor, complete el valor y la fecha.');
            return;
        }
        try {
            setError('');
            const payload = {
                kpi_id: selectedKpiId,
                empresa_id: selectedKpi.empresa_id,
                valor: parseFloat(newValueData.valor),
                fecha_valor: new Date(newValueData.fecha_valor).toISOString()
            };
            const createdValue = await api.createKpiValue(payload);
            setKpiValues(prev => [...prev, createdValue].sort((a,b) => new Date(a.fecha_valor).getTime() - new Date(b.fecha_valor).getTime()));
            setNewValueData({ valor: '', fecha_valor: new Date().toISOString().split('T')[0] });
        } catch(err: any) {
            setError(err.message);
        }
    }

    if (!perspective || !perspectiveMap[perspective]) {
        return <Alert message="Perspectiva no válida." type="error" />;
    }

    return (
        <div className="p-6 space-y-6">
            <Modal
                isOpen={isCreateModalOpen}
                onClose={closeCreateModal}
                onConfirm={handleCreateKpi}
                title="Definir Nuevo KPI"
            >
                <div className="space-y-4">
                    {modalError && <Alert message={modalError} type="error" />}
                    <div>
                        <label htmlFor="kpi-empresa" className="block mb-1 text-sm font-medium text-gray-400">Empresa</label>
                        <Select 
                            id="kpi-empresa"
                            value={selectedEmpresaIdForCreation}
                            onChange={e => setSelectedEmpresaIdForCreation(e.target.value)}
                            disabled={empresas.length === 0}
                            required
                        >
                            {empresas.length === 0 ? (
                                <option disabled>Cargando empresas...</option>
                            ) : (
                                empresas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)
                            )}
                        </Select>
                    </div>
                    {defaultKpisForCurrentPerspective.length > 0 && (
                        <div>
                            <label className="block mb-1 text-sm font-medium text-gray-400">Cargar desde plantilla</label>
                            <Select
                                value={templateSelection}
                                onChange={(e) => {
                                    const selectedKpiName = e.target.value;
                                    setTemplateSelection(selectedKpiName);
                                    const kpiTemplate = defaultKpisForCurrentPerspective.find(k => k.nombre === selectedKpiName);

                                    if (kpiTemplate) {
                                        setNewKpiData(prev => ({
                                            ...prev,
                                            nombre: kpiTemplate.nombre || '',
                                            unidad: kpiTemplate.unidad || '',
                                            periodicidad: kpiTemplate.periodicidad || 'Mensual',
                                            tendencia: kpiTemplate.tendencia || 'ascendente',
                                            descripcion: kpiTemplate.descripcion || '',
                                        }));
                                    } else if (selectedKpiName === '') {
                                        setNewKpiData(prev => ({
                                            ...prev,
                                            nombre: '',
                                            unidad: '',
                                            descripcion: '',
                                            periodicidad: 'Mensual',
                                            tendencia: 'ascendente',
                                        }));
                                    }
                                }}
                                aria-label="Cargar KPI desde plantilla"
                            >
                                <option value="">Seleccionar predeterminado...</option>
                                {defaultKpisForCurrentPerspective.map(kpi => (
                                    <option key={kpi.nombre} value={kpi.nombre}>{kpi.nombre}</option>
                                ))}
                            </Select>
                        </div>
                    )}
                    <div>
                        <label htmlFor="kpi-nombre" className="block mb-1 text-sm font-medium text-gray-400">Nombre del KPI</label>
                        <Input id="kpi-nombre" placeholder="ej: Tasa de Retención" value={newKpiData.nombre} onChange={e => setNewKpiData({...newKpiData, nombre: e.target.value})} />
                    </div>
                     <div>
                        <label htmlFor="kpi-unidad" className="block mb-1 text-sm font-medium text-gray-400">Unidad</label>
                        <Input id="kpi-unidad" placeholder="ej: %, USD, días" value={newKpiData.unidad} onChange={e => setNewKpiData({...newKpiData, unidad: e.target.value})} />
                    </div>
                     <div>
                        <label htmlFor="kpi-periodicidad" className="block mb-1 text-sm font-medium text-gray-400">Periodicidad de Medición</label>
                        <Select id="kpi-periodicidad" value={newKpiData.periodicidad} onChange={e => setNewKpiData({...newKpiData, periodicidad: e.target.value as KpiPeriodicity})}>
                            {ALL_PERIODICITIES.map(p => <option key={p} value={p}>{p}</option>)}
                        </Select>
                    </div>
                     <div>
                        <label htmlFor="kpi-tendencia" className="block mb-1 text-sm font-medium text-gray-400">Tendencia Ideal</label>
                        <Select id="kpi-tendencia" value={newKpiData.tendencia} onChange={e => setNewKpiData({...newKpiData, tendencia: e.target.value as KpiTrend})}>
                            <option value="ascendente">Ascendente (mejor si sube)</option>
                            <option value="descendente">Descendente (mejor si baja)</option>
                        </Select>
                    </div>
                     <div>
                        <label htmlFor="kpi-descripcion" className="block mb-1 text-sm font-medium text-gray-400">Descripción (opcional)</label>
                        <textarea 
                            id="kpi-descripcion"
                            placeholder="Breve explicación del indicador"
                            className="w-full bg-gray-900 border border-gray-700 rounded-md p-2 h-24"
                            value={newKpiData.descripcion}
                            onChange={e => setNewKpiData({...newKpiData, descripcion: e.target.value})}
                        ></textarea>
                    </div>
                </div>
            </Modal>
            
            <h2 className="text-3xl font-bold text-white">{perspectiveMap[perspective].title}</h2>
            {error && <Alert message={error} type="error" />}

            <Card>
                <div className="flex justify-between items-center">
                    <div className="flex-grow max-w-md">
                        <label className="block mb-1 text-sm font-medium text-gray-400">Seleccionar KPI</label>
                        <Select value={selectedKpiId || ''} onChange={(e) => setSelectedKpiId(e.target.value)} disabled={kpis.length === 0}>
                            {kpis.length === 0 && <option>No hay KPIs definidos</option>}
                            {kpis.map(kpi => <option key={kpi.id} value={kpi.id}>{kpi.nombre}</option>)}
                        </Select>
                    </div>
                    <Button onClick={openCreateModal} className="self-end">Definir Nuevo KPI</Button>
                </div>
                {selectedKpi && (
                    <div className="mt-4 pt-4 border-t border-gray-700 text-sm">
                        <p><span className="font-semibold text-gray-400">Unidad:</span> {selectedKpi.unidad}</p>
                        <p><span className="font-semibold text-gray-400">Periodicidad:</span> {selectedKpi.periodicidad}</p>
                        <p><span className="font-semibold text-gray-400">Tendencia Ideal:</span> {selectedKpi.tendencia}</p>
                        {selectedKpi.descripcion && <p className="mt-2 text-gray-400">{selectedKpi.descripcion}</p>}
                    </div>
                )}
            </Card>

            {loading ? <Spinner /> : selectedKpiId ? (
                <>
                    <Card>
                         <h3 className="text-xl font-bold mb-4">Evolución del Indicador</h3>
                         <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={kpiValues.map(v => ({...v, fecha: formatDate(v.fecha_valor)}))}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                <XAxis dataKey="fecha" stroke="#9ca3af"/>
                                <YAxis stroke="#9ca3af" />
                                <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}/>
                                <Legend />
                                <Line type="monotone" dataKey="valor" name={selectedKpi?.nombre} stroke="#3b82f6" />
                            </LineChart>
                        </ResponsiveContainer>
                    </Card>

                    <Card>
                        <h3 className="text-xl font-bold mb-4">Registrar y Ver Valores</h3>
                        <form onSubmit={handleAddValue} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 pb-4 border-b border-gray-700">
                             <Input 
                                type="number" 
                                step="any" 
                                placeholder="Valor"
                                value={newValueData.valor}
                                onChange={e => setNewValueData({...newValueData, valor: e.target.value})}
                                required
                            />
                            <Input 
                                type="date"
                                value={newValueData.fecha_valor}
                                onChange={e => setNewValueData({...newValueData, fecha_valor: e.target.value})}
                                required
                            />
                            <Button type="submit">Agregar Valor</Button>
                        </form>

                        <div className="overflow-auto max-h-80">
                            <table className="w-full text-left">
                                <thead className="bg-gray-800 sticky top-0">
                                    <tr>
                                        <th className="p-3">Fecha</th>
                                        <th className="p-3 text-right">Valor ({selectedKpi?.unidad})</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {kpiValues.map(val => (
                                        <tr key={val.id} className="border-b border-gray-700">
                                            <td className="p-3">{formatDate(val.fecha_valor)}</td>
                                            <td className="p-3 text-right font-mono">{val.valor.toLocaleString('es-MX', {maximumFractionDigits: 2})}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </>
            ) : <Card><p className="text-center text-gray-400">Seleccione un KPI o cree uno nuevo para empezar.</p></Card>}
        </div>
    );
};