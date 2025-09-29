
import React, { useState, useMemo, useEffect } from 'react';
import { FinancialData, Analysis, AnalysisContent, DetailedAnalysisItem, SortConfig, SortDirection } from '../types';
import * as api from '../services/api';
import { Card, Button, Select, Spinner, Alert, MultiSelectDropdown } from '../components/ui';
import { TrendingUpIcon, TrendingDownIcon, LightbulbIcon } from '../components/icons';


const AnalysisResultDisplay: React.FC<{ analysis: AnalysisContent }> = ({ analysis }) => {
    
    const getTrendIcon = (item: DetailedAnalysisItem) => {
        const variation = item.variacion_porcentaje.toLowerCase();
        const observation = item.observacion.toLowerCase();
        if (variation.includes('+') || variation.includes('ganancia') || observation.includes('positiv') || observation.includes('mejora')) {
            return <TrendingUpIcon />;
        }
        if (variation.includes('-') || variation.includes('pérdida') || observation.includes('negativ') || observation.includes('caída') || observation.includes('alerta')) {
            return <TrendingDownIcon />;
        }
        return null;
    };

    const getTrendColor = (item: DetailedAnalysisItem) => {
        const variation = item.variacion_porcentaje.toLowerCase();
        const observation = item.observacion.toLowerCase();
        if (variation.includes('+') || variation.includes('ganancia') || observation.includes('positiv') || observation.includes('mejora')) {
            return 'text-success';
        }
        if (variation.includes('-') || variation.includes('pérdida') || observation.includes('negativ') || observation.includes('caída') || observation.includes('alerta')) {
            return 'text-error';
        }
        return 'text-gray-400';
    };
    
    return (
        <Card className="animate-fade-in">
            <h3 className="text-2xl font-bold text-white mb-2">{analysis.titulo}</h3>
            <p className="text-gray-400 mb-6 italic">{analysis.resumen_ejecutivo}</p>

            <div className="mb-6">
                <h4 className="text-xl font-semibold text-white mb-4 border-b border-gray-700 pb-2">Análisis Detallado</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {analysis.analisis_detallado.map((item, index) => (
                        <Card key={index} className="bg-gray-900/50 flex flex-col">
                            <div className="flex justify-between items-start">
                                <p className="font-semibold text-accent pr-2">{item.indicador}</p>
                                <span className={getTrendColor(item)}>
                                    {getTrendIcon(item)}
                                </span>
                            </div>
                            <div className="flex-grow">
                                <p className="text-2xl font-bold my-2">{item.valor_actual}</p>
                                <p className={`text-sm font-semibold ${getTrendColor(item)}`}>{item.variacion_porcentaje}</p>
                                <p className="text-sm text-gray-400 mt-2">{item.observacion}</p>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>

            <div>
                <h4 className="text-xl font-semibold text-white mb-4 border-b border-gray-700 pb-2">Recomendaciones</h4>
                 <ul className="space-y-3">
                    {analysis.recomendaciones.map((rec, index) => (
                        <li key={index} className="flex items-start">
                            <span className="text-accent mr-3 mt-1 flex-shrink-0"><LightbulbIcon /></span>
                            <span className="text-gray-300">{rec}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </Card>
    );
};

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

type SortableDataKey = keyof FinancialData | 'empresa';

export const AnalysisPage: React.FC = () => {
    const [data, setData] = useState<FinancialData[]>([]);
    const [selectedDataIds, setSelectedDataIds] = useState<Set<string>>(new Set());
    const [prompt, setPrompt] = useState('Compara la utilidad neta de estos periodos.');
    const [analysisResult, setAnalysisResult] = useState<Analysis | null>(null);
    const [history, setHistory] = useState<Analysis[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'fecha_valor', direction: 'descending' });
    const [selectedFilterCompanies, setSelectedFilterCompanies] = useState<string[]>([]);
    const [selectedFilterYear, setSelectedFilterYear] = useState<string>('all');
    
    const analysisTableHeaders: (Omit<React.ComponentProps<'th'>, 'key'> & { key: SortableDataKey, label: string, numeric: boolean, sortable?: boolean })[] = [
        { key: 'empresa', label: 'Empresa', numeric: false, sortable: true },
        { key: 'fecha_valor', label: 'Fecha', numeric: false, sortable: true },
        { key: 'ventas', label: 'Ventas', numeric: true, sortable: true },
        { key: 'costos', label: 'Costos', numeric: true, sortable: true },
        { key: 'gastos', label: 'Gastos', numeric: true, sortable: true },
        { key: 'utilidad_neta', label: 'Utilidad Neta', numeric: true, sortable: true },
        { key: 'ingresos_netos', label: 'Ingresos Netos', numeric: true, sortable: true },
        { key: 'utilidad_antes_de_impuestos', label: 'U. Antes de Imp.', numeric: true, sortable: true },
        { key: 'activo_corriente', label: 'Activo Corriente', numeric: true, sortable: true },
        { key: 'total_de_activos', label: 'Activos Totales', numeric: true, sortable: true },
        { key: 'pasivo_corriente', label: 'Pasivo Corriente', numeric: true, sortable: true },
        { key: 'total_de_pasivos', label: 'Pasivos Totales', numeric: true, sortable: true },
        { key: 'inventario', label: 'Inventario', numeric: true, sortable: true },
        { key: 'capital_contable', label: 'Capital Contable', numeric: true, sortable: true },
        { key: 'cuentas_cobrar', label: 'Ctas. por Cobrar', numeric: true, sortable: true },
        { key: 'cuentas_pagar', label: 'Ctas. por Pagar', numeric: true, sortable: true },
        { key: 'inversion', label: 'Inversión', numeric: true, sortable: true },
    ];
    
    const availableYears = useMemo(() => {
        const years = new Set(data.map(d => new Date(d.fecha_valor).getFullYear()));
        // Fix for arithmetic operation error: Explicitly cast sort parameters to numbers.
        return ['all', ...[...years].sort((a, b) => Number(b) - Number(a))];
    }, [data]);
    
    const availableCompanies = useMemo(() => {
        const companies = new Set(data.map(d => d.empresa || d.empresa_id));
        return Array.from(companies).sort();
    }, [data]);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [financialData, analysisHistory] = await Promise.all([
                    api.getFinancialData(),
                    api.getAnalysisHistory()
                ]);
                const validatedData = financialData.filter(d => d.estado === 'validado');
                setData(validatedData);
                const initialCompanies = Array.from(new Set(validatedData.map(d => d.empresa || d.empresa_id)));
                setSelectedFilterCompanies(initialCompanies);
                setHistory(analysisHistory.sort((a,b) => new Date(b.fecha_registro).getTime() - new Date(a.fecha_registro).getTime()));
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const requestSort = (key: SortableDataKey) => {
        let direction: SortDirection = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const filteredAndSortedData = useMemo(() => {
        let displayData = [...data];

        if (selectedFilterYear !== 'all') {
            displayData = displayData.filter(d => new Date(d.fecha_valor).getFullYear() === parseInt(selectedFilterYear));
        }

        if (selectedFilterCompanies.length > 0) {
             displayData = displayData.filter(d => selectedFilterCompanies.includes(d.empresa || d.empresa_id));
        }
        
        if (sortConfig.key) {
             displayData.sort((a, b) => {
                let aValue: any;
                let bValue: any;
                if (sortConfig.key === 'empresa') {
                    aValue = a.empresa || a.empresa_id || '';
                    bValue = b.empresa || b.empresa_id || '';
                } else {
                    aValue = a[sortConfig.key as keyof FinancialData];
                    bValue = b[sortConfig.key as keyof FinancialData];
                }
                if (aValue === null || aValue === undefined) aValue = '';
                if (bValue === null || bValue === undefined) bValue = '';
                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        
        return displayData;
    }, [data, sortConfig, selectedFilterCompanies, selectedFilterYear]);

    const handleSelect = (id: string) => {
        setSelectedDataIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };

    const handleGenerateAnalysis = async () => {
        if (selectedDataIds.size === 0 || !prompt) {
            setError('Por favor, seleccione datos y escriba un prompt.');
            return;
        }
        setLoading(true);
        setError('');
        setAnalysisResult(null);
        try {
            const result = await api.generateAnalysis(Array.from(selectedDataIds), prompt);
            setAnalysisResult(result);
            setHistory(prev => [result, ...prev.filter(h => h.id !== result.id)].sort((a,b) => new Date(b.fecha_registro).getTime() - new Date(a.fecha_registro).getTime()));
            setSelectedDataIds(new Set(result.dato_ids));
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleHistoryClick = (histItem: Analysis) => {
        setAnalysisResult(histItem);
        setSelectedDataIds(new Set(histItem.dato_ids));
    };
    
    return (
        <div className="p-6 space-y-6">
            <h2 className="text-3xl font-bold text-white">Análisis con IA</h2>
            {error && <Alert message={error} type="error" />}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 flex flex-col">
                    <h3 className="text-xl font-bold mb-4 text-white">1. Seleccione Datos Validados</h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 flex-shrink-0">
                        <MultiSelectDropdown
                            label="Empresa"
                            options={availableCompanies}
                            selectedOptions={selectedFilterCompanies}
                            onChange={setSelectedFilterCompanies}
                        />
                        <div>
                            <label className="block mb-1 text-sm font-medium text-gray-400">Año</label>
                            <Select value={selectedFilterYear} onChange={e => setSelectedFilterYear(e.target.value)}>
                                {availableYears.map(year => (
                                    <option key={year} value={year}>{year === 'all' ? 'Todos los Años' : year}</option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="overflow-auto max-h-[26rem]">
                        <table className="w-full text-left table-auto">
                           <thead className="bg-gray-800 sticky top-0 z-10">
                               <tr>
                                   <th className="p-2 w-10 sticky left-0 bg-gray-800 z-20"></th>
                                   {analysisTableHeaders.map(header => (
                                       <th key={header.key} 
                                           className={`p-2 whitespace-nowrap ${header.numeric ? 'text-right' : 'text-left'} ${header.sortable ? 'cursor-pointer hover:bg-gray-700' : ''}`}
                                           onClick={() => header.sortable && requestSort(header.key as SortableDataKey)}
                                        >
                                           {header.label}
                                            {sortConfig.key === header.key && (
                                                <span className="ml-2">
                                                    {sortConfig.direction === 'ascending' ? '▲' : '▼'}
                                                </span>
                                            )}
                                       </th>
                                   ))}
                               </tr>
                           </thead>
                           <tbody className="relative z-0">
                                {filteredAndSortedData.map(d => {
                                    const isSelected = selectedDataIds.has(d.id);
                                    const isHighlighted = analysisResult?.dato_ids.includes(d.id);
                                    return (
                                       <tr key={d.id} className={`border-b border-gray-700 hover:bg-neutral transition-colors ${isHighlighted ? 'bg-secondary/40' : ''}`}>
                                           <td className={`p-2 sticky left-0 z-10 ${isHighlighted ? 'bg-secondary/40' : 'bg-neutral'}`}>
                                               <input 
                                                    type="checkbox" 
                                                    checked={isSelected} 
                                                    onChange={() => handleSelect(d.id)}
                                                    className="h-4 w-4 rounded bg-gray-700 border-gray-600 text-accent focus:ring-accent"
                                               />
                                           </td>
                                           {analysisTableHeaders.map(header => (
                                               <td key={`${d.id}-${header.key}`} className={`p-2 whitespace-nowrap ${header.numeric ? 'text-right font-mono' : 'text-left'}`}>
                                                    {(() => {
                                                       const value = d[header.key as keyof FinancialData];
                                                       if (header.key === 'empresa') return d.empresa || '--';
                                                       if (header.key === 'fecha_valor' && typeof value === 'string') return formatDate(value);
                                                       if (value === null || value === undefined) return 'N/A';
                                                       if (header.numeric && typeof value === 'number') return formatNumber(value);
                                                       return String(value);
                                                   })()}
                                               </td>
                                           ))}
                                       </tr>
                                    );
                                })}
                           </tbody>
                        </table>
                    </div>
                </Card>
                
                <Card>
                    <h3 className="text-xl font-bold mb-4 text-white">Historial de Análisis</h3>
                    <div className="max-h-[26rem] overflow-y-auto space-y-2">
                         {history.length > 0 ? history.map(h => (
                            <div 
                                key={h.id} 
                                className={`p-3 bg-gray-900 rounded cursor-pointer border-2 transition-colors ${analysisResult?.id === h.id ? 'border-accent' : 'border-transparent hover:border-gray-700'}`}
                                onClick={() => handleHistoryClick(h)}
                            >
                                <p className="font-semibold truncate">{h.prompt}</p>
                                <p className="text-xs text-gray-400">{new Date(h.fecha_registro).toLocaleString()}</p>
                            </div>
                        )) : (
                            <p className="text-gray-500 text-center py-4">No hay análisis previos.</p>
                        )}
                    </div>
                </Card>
            </div>
            
            <Card>
                <h3 className="text-xl font-bold mb-4 text-white">2. Escriba su Consulta</h3>
                <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-700 rounded-md p-2 h-24"
                    placeholder="Ej: Compara el ROA entre los periodos seleccionados y destaca tendencias."
                ></textarea>
                 <Button onClick={handleGenerateAnalysis} disabled={loading || selectedDataIds.size === 0} className="mt-4">
                    {loading ? 'Generando...' : 'Generar Análisis'}
                </Button>
            </Card>

            {(loading && !analysisResult) && <div className="py-10"><Spinner /></div>}

            {analysisResult && (
                <AnalysisResultDisplay analysis={analysisResult.analysis_content} />
            )}
        </div>
    );
};
