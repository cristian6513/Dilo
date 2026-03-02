import React, { useState } from 'react';
import axios from 'axios';
import iziToast from 'izitoast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Lock, AlertCircle, CheckCircle } from 'lucide-react';
import PageMeta from './components/PageMeta';

const API_URL = import.meta.env.VITE_API_URL || '';

export default function ResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    const [formData, setFormData] = useState({ newPassword: '', confirmPassword: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.newPassword !== formData.confirmPassword) {
            setError('Las contraseñas no coinciden');
            return;
        }

        // Client-side validation
        if (formData.newPassword.length < 8) {
            setError('La contraseña debe tener al menos 8 caracteres');
            return;
        }
        if (!/\d/.test(formData.newPassword)) {
            setError('La contraseña debe tener al menos un número');
            return;
        }
        if (!/[A-Z]/.test(formData.newPassword)) {
            setError('La contraseña debe tener al menos una mayúscula');
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_URL}/api/reset-password`, {
                token: token,
                new_password: formData.newPassword
            });

            setSuccess(true);
            iziToast.success({
                title: '¡Éxito!',
                message: 'Contraseña actualizada correctamente. Redirigiendo...',
                position: 'topRight'
            });

            setTimeout(() => navigate('/login'), 3000);

        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || 'Error al restablecer la contraseña. El enlace puede haber expirado.');
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md w-full">
                    <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">Enlace inválido</h1>
                    <p className="text-slate-600 mb-6">No se encontró un token válido. Por favor solicita un nuevo enlace de recuperación.</p>
                    <Button onClick={() => navigate('/login')} className="w-full rounded-full">Ir al Login</Button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
            <PageMeta title="Restablecer Contraseña" noindex />
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden w-full max-w-md p-8 flex flex-col items-center text-center">

                {success ? (
                    <>
                        <CheckCircle className="w-16 h-16 text-green-500 mb-4 animate-in zoom-in" />
                        <h1 className="text-2xl font-bold text-slate-800 mb-2">¡Contraseña Restablecida!</h1>
                        <p className="text-slate-600 mb-6">Tu contraseña ha sido actualizada. Ya puedes iniciar sesión con tus nuevas credenciales.</p>
                        <Button onClick={() => navigate('/login')} className="w-full rounded-full bg-green-600 hover:bg-green-700">Iniciar Sesión Ahora</Button>
                    </>
                ) : (
                    <form className="w-full flex flex-col items-center space-y-6" onSubmit={handleSubmit}>
                        <h1 className="font-bold text-2xl text-secondary">Nueva Contraseña</h1>
                        <p className="text-slate-500 text-sm">Ingresa tu nueva contraseña para recuperar el acceso a tu cuenta.</p>

                        <div className="w-full relative text-left">
                            <p className="text-xs text-slate-500 mb-1 ml-1">Requisitos: 8 caracteres, 1 mayúscula, 1 número.</p>
                        </div>

                        <div className="w-full relative">
                            <Lock size={18} className="absolute left-3 top-3 text-slate-400" />
                            <Input
                                name="newPassword"
                                type="password"
                                placeholder="Nueva Contraseña"
                                className="pl-10 bg-slate-50 border-slate-200 py-6"
                                value={formData.newPassword}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="w-full relative">
                            <Lock size={18} className="absolute left-3 top-3 text-slate-400" />
                            <Input
                                name="confirmPassword"
                                type="password"
                                placeholder="Confirmar Nueva Contraseña"
                                className="pl-10 bg-slate-50 border-slate-200 py-6"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {error && (
                            <div className="w-full bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-start gap-3 text-left text-sm animate-in fade-in slide-in-from-bottom-1">
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                <span className="font-medium leading-tight">{error}</span>
                            </div>
                        )}

                        <Button type="submit" className="rounded-full w-full py-6 font-bold shadow-lg bg-orange-600 hover:bg-orange-700 transition-transform active:scale-95 text-white" disabled={loading}>
                            {loading ? 'Actualizando...' : 'Cambiar Contraseña'}
                        </Button>
                    </form>
                )}
            </div>
        </div>
    );
}
