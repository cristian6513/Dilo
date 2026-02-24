
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axios from 'axios';
import { User, Phone, Save } from 'lucide-react';
import iziToast from 'izitoast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function CompleteProfileModal({ userId, currentName, onComplete }) {
    const [isOpen, setIsOpen] = useState(false);
    const [formData, setFormData] = useState({ name: '', phone: '' });
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        // Only verify if we have a userId
        if (!userId) return;

        // Check if profile is complete (name and phone)
        axios.get(`${API_URL}/api/profile`, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
            .then(res => {
                const { name, phone } = res.data;
                // If missing name OR phone, show modal
                if (!name || name === 'Usuario' || !phone) {
                    setFormData({
                        name: name === 'Usuario' ? '' : name || '',
                        phone: phone || ''
                    });
                    setIsOpen(true);
                }
            })
            .catch(err => console.log("Check profile error", err));

    }, [userId]);

    useEffect(() => {
        if (currentName) {
            setFormData(prev => ({ ...prev, name: currentName }));
        }
    }, [currentName]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name.trim() || !formData.phone.trim()) {
            iziToast.warning({ title: 'Datos faltantes', message: 'Por favor completa nombre y teléfono', position: 'topRight' });
            return;
        }

        setIsLoading(true);
        try {
            await axios.put(`${API_URL}/api/profile`, formData, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });

            iziToast.success({ title: '¡Gracias!', message: 'Perfil actualizado correctamente', position: 'topRight' });
            setIsOpen(false);
            if (onComplete) onComplete();

        } catch (error) {
            iziToast.error({ title: 'Error', message: 'No se pudo guardar los datos', position: 'topRight' });
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <Card className="w-full max-w-md shadow-2xl border-2 border-primary/20 animate-in fade-in zoom-in duration-300">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                        <User size={32} className="text-primary" />
                    </div>
                    <CardTitle className="text-2xl font-bold">¡Hola! Un último paso</CardTitle>
                    <CardDescription className="text-slate-600 font-medium">
                        Para que la IA pueda tomar tus pedidos rápidamente, necesitamos tu nombre y celular de contacto.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Tu Nombre Completo</label>
                            <div className="relative">
                                <User className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                                <Input
                                    placeholder="Ej. Juan Pérez"
                                    className="pl-10"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Número de Celular</label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                                <Input
                                    type="tel"
                                    placeholder="Ej. 300 123 4567"
                                    className="pl-10"
                                    value={formData.phone}
                                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>
                            <p className="text-xs text-slate-400">Solo te contactaremos para confirmar tus pedidos.</p>
                        </div>

                        <Button type="submit" className="w-full font-bold text-lg h-12 mt-2 gap-2" disabled={isLoading}>
                            {isLoading ? "Guardando..." : "Guardar y Continuar"}
                            {!isLoading && <Save size={18} />}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
