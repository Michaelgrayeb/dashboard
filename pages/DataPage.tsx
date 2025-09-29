
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { FinancialData, Empresa, SortConfig, SortDirection } from '../types';
import * as api from '../services/api';
import { Card, Button, Input, Select, Alert, Modal, Spinner, MultiSelectDropdown } from '../components/ui';

const DataUploadForm: React.FC<{ onDataUploaded: () => void }> = ({ onDataUploaded }) => {
    const [formData, setFormData] = useState<Partial<FinancialData>>({
        fecha_valor: new Date().toISOString().split('T')[0],
        empresa_id: '',
        utilidad_neta: 0,
        estado: 'pendiente'
    });
    const [excelFile, setExcelFile] = useState<File | null>(null);
    const [selectedEmpresaId, setSelectedEmpresaId] = useState('');
    const [empresas, setEmpresas] = useState<Empresa[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    
    useEffect(() => {
        const fetchEmpresas = async () => {
            try {
                const fetchedEmpresas = await api.getEmpresas();
                setEmpresas(fetchedEmpresas);
                if (fetchedEmpresas.length > 0) {
                    setSelectedEmpresaId(fetchedEmpresas[0].id);
                }
            } catch (err: any) {
                setError('No se pudo cargar la lista de empresas.');
            }
        };
        fetchEmpresas();
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) : value }));
    };

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            const dataToSubmit = {
                ...formData,
                fecha_valor: new Date(formData.fecha_valor!).toISOString(),
                empresa_id: selectedEmpresaId
            };
            await api.createFinancialData(dataToSubmit);
            setSuccess('Dato financiero creado exitosamente.');
            onDataUploaded();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleExcelSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!excelFile || !selectedEmpresaId) {
            setError('Por favor, seleccione una empresa y un archivo.');
            return;
        }
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            const uploadData = new FormData();
            uploadData.append('file', excelFile);
            uploadData.append('empresa_id', selectedEmpresaId);
            const response = await api.uploadExcelData(uploadData);
            
            const { registros_creados, errores, message } = response;
            
            if (errores && errores.length > 0) {
                setError(`Se encontraron los siguientes errores:\n\n${errores.join('\n')}`);
            }

            if (registros_creados > 0) {
                setSuccess(`Carga finalizada. Se crearon ${registros_creados} nuevos registros.`);
                onDataUploaded();
            } else if (!errores || errores.length === 0) {
                setSuccess(message);
            }

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const formFields: { key: keyof FinancialData, label: string }[] = [
      { key: 'ventas', label: 'Ventas' },
      { key: 'costos', label: 'Costos' },
      { key: 'gastos', label: 'Gastos' },
      { key: 'utilidad_neta', label: 'Utilidad Neta' },
      { key: 'ingresos_netos', label: 'Ingresos Netos' },
      { key: 'utilidad_antes_de_impuestos', label: 'Utilidad antes de Impuestos' },
      { key: 'activo_corriente', label: 'Activo Corriente' },
      { key: 'total_de_activos', label: 'Total de Activos' },
      { key: 'pasivo_corriente', label: 'Pasivo Corriente' },
      { key: 'total_de_pasivos', label: 'Total de Pasivos' },
      { key: 'inventario', label: 'Inventario' },
      { key: 'capital_contable', label: 'Capital Contable' },
      { key: 'cuentas_cobrar', label: 'Cuentas por Cobrar' },
      { key: 'cuentas_pagar', label: 'Cuentas por Pagar' },
      { key: 'inversion', label: 'Inversión' },
    ];


    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
                <h3 className="text-xl font-bold mb-4 text-white">Subida Manual</h3>
                {error && <Alert message={error} type="error" />}
                {success && <Alert message={success} type="success" />}
                <form onSubmit={handleManualSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                             <label>Empresa</label>
                            <Select value={selectedEmpresaId} onChange={e => setSelectedEmpresaId(e.target.value)} required>
                                {empresas.length === 0 && <option disabled>No hay empresas</option>}
                                {empresas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                            </Select>
                        </div>
                        <div>
                            <label>Fecha</label>
                            <Input type="date" name="fecha_valor" value={formData.fecha_valor?.toString().split('T')[0]} onChange={handleInputChange} required />
                        </div>
                        {formFields.map(field => (
                             <div key={field.key}>
                                <label className="capitalize">{field.label}</label>
                                <Input type="number" step="0.01" name={field.key} onChange={handleInputChange} />
                            </div>
                        ))}
                    </div>
                    <Button type="submit" disabled={loading || empresas.length === 0}>{loading ? 'Guardando...' : 'Guardar Dato'}</Button>
                </form>
            </Card>
            <Card>
                <h3 className="text-xl font-bold mb-4 text-white">Subida por Excel</h3>
                 {error && !success && <Alert message={error} type="error" />}
                 {success && <Alert message={success} type="success" />}
                 <form onSubmit={handleExcelSubmit} className="space-y-4">
                    <div>
                        <label>Empresa</label>
                         <Select value={selectedEmpresaId} onChange={e => setSelectedEmpresaId(e.target.value)} required>
                            {empresas.length === 0 && <option disabled>No hay empresas</option>}
                            {empresas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                        </Select>
                    </div>
                    <div>
                        <label>Archivo (.xlsx)</label>
                        <Input type="file" accept=".xlsx" onChange={(e) => setExcelFile(e.target.files ? e.target.files[0] : null)} required />
                    </div>
                    <Button type="submit" disabled={loading || empresas.length === 0}>{loading ? 'Subiendo...' : 'Subir Excel'}</Button>
                </form>
            </Card>
        </div>
    );
};

type SortableDataKey = keyof FinancialData | 'empresa' | 'acciones';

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

export const DataPage: React.FC = () => {
    const [data, setData] = useState<FinancialData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showUpload, setShowUpload] = useState(false);
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'fecha_valor', direction: 'descending' });
    const [editingCell, setEditingCell] = useState<{ rowId: string; columnKey: SortableDataKey } | null>(null);
    const [editingValue, setEditingValue] = useState<string | number>('');
    const [selectedIds, setSelectedIds] = useState(new Set<string>());
    const [isBulkLoading, setIsBulkLoading] = useState(false);
    const [modalState, setModalState] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => {},
        confirmVariant: 'primary' as 'primary' | 'danger',
        confirmText: 'Confirmar'
    });
    
    const [selectedFilterCompanies, setSelectedFilterCompanies] = useState<string[]>([]);
    const [selectedFilterYear, setSelectedFilterYear] = useState<string>('all');

    const closeModal = () => {
        setModalState({ isOpen: false, title: '', message: '', onConfirm: () => {}, confirmVariant: 'primary', confirmText: 'Confirmar' });
    };

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const financialData = await api.getFinancialData();
            setData(financialData);
            setError('');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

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
        if (availableCompanies.length > 0 && selectedFilterCompanies.length === 0) {
            setSelectedFilterCompanies(availableCompanies);
        }
    }, [availableCompanies, selectedFilterCompanies]);


    const handleEditStart = (row: FinancialData, columnKey: SortableDataKey) => {
        const nonEditable: SortableDataKey[] = ['id', 'usuario_registro', 'estado', 'acciones', 'empresa', 'ratios', 'fecha_registro'];
        if (nonEditable.includes(columnKey) || row.estado === 'validado') return;

        setEditingCell({ rowId: row.id, columnKey });
        const value = row[columnKey as keyof FinancialData];
        
        if (typeof value === 'object' && value !== null) {
            return;
        }

        const valueToSet = value === null || value === undefined ? '' : value;

        if (typeof valueToSet === 'string' || typeof valueToSet === 'number') {
            setEditingValue(valueToSet);
        }
    };

    const handleEditCancel = () => {
        setEditingCell(null);
        setEditingValue('');
    };

    const handleEditSave = async () => {
        if (!editingCell) return;
        const { rowId, columnKey } = editingCell;
        const originalData = data.find(d => d.id === rowId);
        if (!originalData) {
            handleEditCancel();
            return;
        }
        const originalValue = originalData[columnKey as keyof FinancialData];
        let finalValue: any = editingValue;
        if (typeof originalValue === 'number') {
            finalValue = parseFloat(String(editingValue));
            if (isNaN(finalValue)) {
                setError(`Valor inválido para ${columnKey}. Debe ser un número.`);
                handleEditCancel();
                return;
            }
        }
        if (finalValue === originalValue) {
            handleEditCancel();
            return;
        }
        try {
            setError('');
            const payload = { [columnKey]: finalValue };
            await api.updateFinancialData(rowId, payload);
            await fetchData();
        } catch (err: any) {
            setError(err.message);
        } finally {
            handleEditCancel();
        }
    };

    const filteredAndSortedData = useMemo(() => {
        let displayData = [...data];

        if (selectedFilterYear !== 'all') {
            displayData = displayData.filter(d => new Date(d.fecha_valor).getFullYear() === parseInt(selectedFilterYear));
        }

        if (selectedFilterCompanies.length > 0) {
             displayData = displayData.filter(d => selectedFilterCompanies.includes(d.empresa || d.empresa_id));
        }
        
        if (sortConfig.key && sortConfig.key !== 'acciones') {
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

    const requestSort = (key: SortableDataKey) => {
        let direction: SortDirection = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const handleDelete = (id: string, name: string | undefined) => {
        setModalState({
            isOpen: true,
            title: 'Confirmar Eliminación',
            message: `¿Estás seguro de que quieres eliminar este registro de "${name || id}"? Esta acción es irreversible.`,
            onConfirm: () => performDelete(id),
            confirmVariant: 'danger',
            confirmText: 'Eliminar'
        });
    };

    const performDelete = async (id: string) => {
        try {
            setError('');
            await api.deleteFinancialData(id);
            await fetchData();
        } catch (err: any) {
            setError(err.message);
        } finally {
            closeModal();
        }
    };
    
    const handleStatusChange = async (id: string, newStatus: 'pendiente' | 'validado' | 'archivado') => {
        try {
            setError('');
            await api.updateFinancialData(id, { estado: newStatus });
            await fetchData();
        } catch (err: any) {
            setError(err.message);
        }
    };

    // --- Bulk Actions ---
    const handleSelectRow = (id: string) => {
        setSelectedIds(prev => {
            const newSelection = new Set(prev);
            if (newSelection.has(id)) {
                newSelection.delete(id);
            } else {
                newSelection.add(id);
            }
            return newSelection;
        });
    };

    const isAllSelected = useMemo(() => {
        if (filteredAndSortedData.length === 0) return false;
        const pageIds = new Set(filteredAndSortedData.map(d => d.id));
        return Array.from(pageIds).every(id => selectedIds.has(id));
    }, [filteredAndSortedData, selectedIds]);

    const handleSelectAll = () => {
        if (isAllSelected) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredAndSortedData.map(d => d.id)));
        }
    };
    
    const handleBulkValidate = () => {
        // Fix for argument type error: Use spread syntax for better type inference from Set to Array, ensuring `idsToValidate` is `string[]`.
        const idsToValidate = [...selectedIds].filter(id => {
            const item = data.find(d => d.id === id);
            return item && item.estado !== 'validado';
        });

        if (idsToValidate.length === 0) {
            setError('Todos los registros seleccionados ya están validados o no hay registros para validar.');
            return;
        }
        
        setModalState({
            isOpen: true,
            title: 'Confirmar Validación Masiva',
            message: `¿Estás seguro de que quieres validar ${idsToValidate.length} registros seleccionados?`,
            onConfirm: () => performBulkValidate(idsToValidate),
            confirmVariant: 'primary',
            confirmText: 'Validar'
        });
    };

    const performBulkValidate = async (idsToValidate: string[]) => {
        setIsBulkLoading(true);
        setError('');
        try {
            await Promise.all(idsToValidate.map(id => api.updateFinancialData(id, { estado: 'validado' })));
            await fetchData();
            setSelectedIds(new Set());
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsBulkLoading(false);
            closeModal();
        }
    };

    const handleBulkDelete = () => {
        if (selectedIds.size === 0) return;
        setModalState({
            isOpen: true,
            title: 'Confirmar Eliminación Masiva',
            message: `¿Estás seguro de que quieres eliminar permanentemente ${selectedIds.size} registros?`,
            onConfirm: performBulkDelete,
            confirmVariant: 'danger',
            confirmText: 'Eliminar Selección'
        });
    };
    
    const performBulkDelete = async () => {
        setIsBulkLoading(true);
        setError('');
        // Fix for argument type error: Use spread syntax for better type inference from Set to Array, ensuring `idsToDelete` is `string[]`.
        const idsToDelete = [...selectedIds];
        try {
            await Promise.all(idsToDelete.map(id => api.deleteFinancialData(id)));
            await fetchData();
            setSelectedIds(new Set());
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsBulkLoading(false);
            closeModal();
        }
    };

    if (loading && data.length === 0) return <Spinner />;

    const tableHeaders = [
        { key: 'empresa', label: 'Empresa', numeric: false, sortable: true },
        { key: 'fecha_valor', label: 'Fecha Valor', numeric: false, sortable: true },
        { key: 'fecha_registro', label: 'Fecha Registro', numeric: false, sortable: true },
        { key: 'usuario_registro', label: 'Usuario Registro', numeric: false },
        { key: 'utilidad_neta', label: 'Utilidad Neta', numeric: true },
        { key: 'cuentas_cobrar', label: 'Cuentas por Cobrar', numeric: true },
        { key: 'cuentas_pagar', label: 'Cuentas por Pagar', numeric: true },
        { key: 'ingresos_netos', label: 'Ingresos Netos', numeric: true },
        { key: 'inversion', label: 'Inversión', numeric: true },
        { key: 'ventas', label: 'Ventas', numeric: true },
        { key: 'costos', label: 'Costos', numeric: true },
        { key: 'gastos', label: 'Gastos', numeric: true },
        { key: 'utilidad_antes_de_impuestos', label: 'Utilidad Antes de Impuestos', numeric: true },
        { key: 'activo_corriente', label: 'Activo Corriente', numeric: true },
        { key: 'total_de_activos', label: 'Total de Activos', numeric: true },
        { key: 'pasivo_corriente', label: 'Pasivo Corriente', numeric: true },
        { key: 'total_de_pasivos', label: 'Total de Pasivos', numeric: true },
        { key: 'inventario', label: 'Inventario', numeric: true },
        { key: 'capital_contable', label: 'Capital Contable', numeric: true },
        { key: 'industria', label: 'Industria', numeric: false },
        { key: 'estado', label: 'Estado', numeric: false },
        { key: 'acciones', label: 'Acciones', numeric: false, sortable: false },
    ];


    return (
        <div className="p-6 flex flex-col h-full gap-6">
            <Modal
                isOpen={modalState.isOpen}
                onClose={closeModal}
                onConfirm={modalState.onConfirm}
                title={modalState.title}
                confirmText={modalState.confirmText}
                confirmVariant={modalState.confirmVariant}
            >
                <p>{modalState.message}</p>
            </Modal>
            
            <div className="flex-shrink-0 flex justify-between items-center">
                <h2 className="text-3xl font-bold text-white">Gestión de Datos Financieros</h2>
                <Button onClick={() => setShowUpload(!showUpload)}>
                    {showUpload ? 'Ocultar Formularios' : 'Cargar Nuevos Datos'}
                </Button>
            </div>

            {error && <Alert message={error} type="error" />}
            {showUpload && <div className="flex-shrink-0"><DataUploadForm onDataUploaded={fetchData} /></div>}
            
            <Card className="flex-1 flex flex-col min-h-0">
                <h3 className="text-xl font-bold text-white mb-4">Datos Registrados</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 pb-4 border-b border-gray-700">
                    <div className="md:col-span-2">
                        <MultiSelectDropdown
                            label="Filtrar por Empresa"
                            options={availableCompanies}
                            selectedOptions={selectedFilterCompanies}
                            onChange={setSelectedFilterCompanies}
                        />
                    </div>
                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-400">Filtrar por Año</label>
                        <Select value={selectedFilterYear} onChange={e => setSelectedFilterYear(e.target.value)}>
                            {availableYears.map(year => (
                                <option key={year} value={year}>{year === 'all' ? 'Todos los Años' : year}</option>
                            ))}
                        </Select>
                    </div>
                </div>

                 <div className="flex-shrink-0 mb-4">
                    {selectedIds.size > 0 && (
                        <div className="mt-4 p-4 bg-gray-800 rounded-md flex items-center justify-between">
                            <span className="text-white font-semibold">{selectedIds.size} seleccionados</span>
                            <div className="flex gap-4">
                                <Button onClick={handleBulkValidate} disabled={isBulkLoading}>
                                    {isBulkLoading ? 'Validando...' : 'Validar Selección'}
                                </Button>
                                <Button variant="danger" onClick={handleBulkDelete} disabled={isBulkLoading}>
                                    {isBulkLoading ? 'Eliminando...' : 'Eliminar Selección'}
                                </Button>
                            </div>
                        </div>
                    )}
                 </div>
                <div className="overflow-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-800 sticky top-0 z-10">
                            <tr>
                                <th className="p-3">
                                    <input 
                                        type="checkbox"
                                        className="h-4 w-4 rounded bg-gray-700 border-gray-600 text-accent focus:ring-accent"
                                        checked={isAllSelected}
                                        onChange={handleSelectAll}
                                        aria-label="Seleccionar todo"
                                    />
                                </th>
                               {tableHeaders.map(header => (
                                    <th key={header.key} 
                                        className={`p-3 whitespace-nowrap ${header.numeric ? 'text-right' : 'text-left'} ${header.sortable ? 'cursor-pointer hover:bg-gray-700' : ''}`}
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
                        <tbody>
                            {filteredAndSortedData.map(d => {
                                const isSelected = selectedIds.has(d.id);
                                const isRowValidated = d.estado === 'validado';
                                
                                return (
                                <tr key={d.id} className={`border-b border-gray-700 ${isSelected ? 'bg-secondary/30' : 'hover:bg-neutral'}`}>
                                    <td className="p-3">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4 rounded bg-gray-700 border-gray-600 text-accent focus:ring-accent"
                                            checked={isSelected}
                                            onChange={() => handleSelectRow(d.id)}
                                            aria-label={`Seleccionar fila ${d.id}`}
                                        />
                                    </td>
                                    {tableHeaders.map(header => {
                                        const columnKey = header.key as SortableDataKey;
                                        const isEditing = editingCell?.rowId === d.id && editingCell?.columnKey === columnKey;
                                        const canEdit = !isRowValidated && !['usuario_registro', 'empresa', 'id', 'ratios', 'estado', 'acciones', 'fecha_registro'].includes(header.key);
                                        
                                        if (header.key === 'acciones') {
                                            return (
                                                <td key={`${d.id}-actions`} className="p-3 whitespace-nowrap">
                                                    <Button variant="danger" onClick={() => handleDelete(d.id, d.empresa)}>Eliminar</Button>
                                                </td>
                                            );
                                        }
                                        
                                        if (header.key === 'estado') {
                                             return (
                                                <td key={`${d.id}-status`} className="p-3 whitespace-nowrap">
                                                    <Select className="w-40" value={d.estado} onChange={(e) => handleStatusChange(d.id, e.target.value as any)} disabled={isRowValidated}>
                                                        <option value="pendiente">Pendiente</option>
                                                        <option value="validado">Validado</option>
                                                        <option value="archivado">Archivado</option>
                                                    </Select>
                                                </td>
                                            );
                                        }

                                        return (
                                            <td 
                                                key={`${d.id}-${header.key}`} 
                                                className={`p-0 whitespace-nowrap ${header.numeric ? 'text-right' : 'text-left'} ${canEdit ? 'cursor-pointer' : ''}`}
                                                onDoubleClick={() => canEdit && handleEditStart(d, columnKey)}
                                                title={canEdit ? "Doble clic para editar" : ""}
                                            >
                                                {isEditing && canEdit ? (
                                                    <Input
                                                        type={header.key === 'fecha_valor' ? 'date' : 'text'}
                                                        value={
                                                            header.key === 'fecha_valor' && typeof editingValue === 'string'
                                                            ? new Date(editingValue).toISOString().split('T')[0]
                                                            : editingValue
                                                        }
                                                        onChange={(e) => setEditingValue(e.target.value)}
                                                        onBlur={handleEditSave}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') handleEditSave();
                                                            if (e.key === 'Escape') handleEditCancel();
                                                        }}
                                                        autoFocus
                                                        className={`w-full h-full p-3 m-0 rounded-none border-2 border-accent ${header.numeric ? 'text-right' : 'text-left'}`}
                                                    />
                                                ) : (
                                                    <span className="p-3 block w-full h-full">
                                                        {(() => {
                                                            const value = d[columnKey as keyof FinancialData];
                                                            if (header.key === 'empresa') return d.empresa || '--';
                                                            if ((header.key === 'fecha_valor' || header.key === 'fecha_registro') && value) return formatDate(value as string);
                                                            if (value === null || value === undefined) return 'N/A';
                                                            if (header.numeric) return formatNumber(value as number);
                                                            return String(value);
                                                        })()}
                                                    </span>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};
