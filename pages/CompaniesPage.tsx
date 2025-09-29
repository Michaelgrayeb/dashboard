
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Empresa } from '../types';
import * as api from '../services/api';
import { Card, Button, Input, Alert, Spinner } from '../components/ui';

export const CompaniesPage: React.FC = () => {
    const { user, refreshUser } = useAuth();
    const [empresas, setEmpresas] = useState<Empresa[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    
    // Form state
    const [joinId, setJoinId] = useState('');
    const [newNombre, setNewNombre] = useState('');
    const [newIndustria, setNewIndustria] = useState('');
    const [formLoading, setFormLoading] = useState(false);

    const fetchEmpresas = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = await api.getEmpresas();
            setEmpresas(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEmpresas();
    }, [fetchEmpresas]);
    
    const handleJoinSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormLoading(true);
        setError('');
        setSuccess('');
        try {
            await api.joinEmpresa(joinId);
            setSuccess('Te has unido a la empresa exitosamente.');
            setJoinId('');
            await fetchEmpresas();
            await refreshUser(); // Refresh user context
        } catch (err: any) {
            setError(err.message);
        } finally {
            setFormLoading(false);
        }
    };
    
    const handleCreateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormLoading(true);
        setError('');
        setSuccess('');
        try {
            await api.createEmpresa({ nombre: newNombre, industria: newIndustria });
            setSuccess('Empresa creada exitosamente.');
            setNewNombre('');
            setNewIndustria('');
            await fetchEmpresas();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setFormLoading(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            <h2 className="text-3xl font-bold text-white">Gestión de Empresas</h2>
            
            {(error || success) && (
                <div className="flex-shrink-0">
                    {error && <Alert message={error} type="error" />}
                    {success && <Alert message={success} type="success" />}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card>
                    <h3 className="text-xl font-bold mb-4 text-white">Unirse a una Empresa</h3>
                    <form onSubmit={handleJoinSubmit} className="space-y-4">
                        <div>
                            <label>ID de la Empresa</label>
                            <Input value={joinId} onChange={(e) => setJoinId(e.target.value)} placeholder="Pegue el ID de la empresa aquí" required />
                        </div>
                        <Button type="submit" disabled={formLoading}>{formLoading ? 'Uniéndose...' : 'Unirse a Empresa'}</Button>
                    </form>
                </Card>

                {user?.rol === 'admin' && (
                    <Card>
                        <h3 className="text-xl font-bold mb-4 text-white">Crear Nueva Empresa</h3>
                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            <div>
                                <label>Nombre de la Empresa</label>
                                <Input value={newNombre} onChange={(e) => setNewNombre(e.target.value)} required />
                            </div>
                             <div>
                                <label>Industria</label>
                                <Input value={newIndustria} onChange={(e) => setNewIndustria(e.target.value)} required />
                            </div>
                            <Button type="submit" disabled={formLoading}>{formLoading ? 'Creando...' : 'Crear Empresa'}</Button>
                        </form>
                    </Card>
                )}
            </div>

            <Card>
                <h3 className="text-xl font-bold mb-4 text-white">Mis Empresas</h3>
                {loading ? <Spinner/> : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                           <thead className="bg-gray-800">
                               <tr>
                                   <th className="p-3">Nombre</th>
                                   <th className="p-3">Industria</th>
                                   <th className="p-3">ID (para compartir)</th>
                               </tr>
                           </thead>
                           <tbody>
                               {empresas.length > 0 ? empresas.map(e => (
                                   <tr key={e.id} className="border-b border-gray-700 hover:bg-neutral">
                                       <td className="p-3 font-semibold">{e.nombre}</td>
                                       <td className="p-3">{e.industria}</td>
                                       <td className="p-3 font-mono text-gray-400">{e.id}</td>
                                   </tr>
                               )) : (
                                <tr>
                                    <td colSpan={3} className="text-center p-6 text-gray-400">
                                        No estás asociado a ninguna empresa.
                                    </td>
                                </tr>
                               )}
                           </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </div>
    );
};
