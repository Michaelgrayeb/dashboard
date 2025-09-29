
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import { Alert, Button, Card, Input, Select, Spinner } from '../components/ui';

export const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<'cliente' | 'admin'>('cliente');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Helper function for the login process
      const doLogin = async () => {
        const urlEncodedData = new URLSearchParams();
        urlEncodedData.append('username', email);
        urlEncodedData.append('password', password);
        const { access_token } = await api.loginUser(urlEncodedData);
        await login(access_token);
        navigate('/');
      };

      if (isLogin) {
        await doLogin();
      } else {
        await api.registerUser({ email, password, rol, empresa_ids: [] });
        await doLogin(); // Auto-login after successful registration
      }
    } catch (err: any) {
      setError(err.message || 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-100">
      <Card className="w-full max-w-md">
        <h2 className="text-3xl font-bold text-center text-white mb-6">
          {isLogin ? 'Iniciar Sesión' : 'Registrarse'}
        </h2>
        {error && <Alert message={error} type="error" />}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block mb-2 text-sm font-medium text-gray-400">Email</label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-sm font-medium text-gray-400">Contraseña</label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {!isLogin && (
            <div className="mb-6">
              <label className="block mb-2 text-sm font-medium text-gray-400">Rol</label>
              <Select value={rol} onChange={(e) => setRol(e.target.value as 'cliente' | 'admin')}>
                <option value="cliente">Cliente</option>
                <option value="admin">Admin</option>
              </Select>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Spinner /> : (isLogin ? 'Entrar' : 'Crear Cuenta')}
          </Button>
        </form>
        <p className="mt-6 text-center text-gray-400">
          {isLogin ? '¿No tienes cuenta?' : '¿Ya tienes una cuenta?'}
          <button onClick={() => setIsLogin(!isLogin)} className="text-accent hover:underline ml-2">
            {isLogin ? 'Regístrate' : 'Inicia Sesión'}
          </button>
        </p>
      </Card>
    </div>
  );
};
