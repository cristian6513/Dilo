import React, { useState, useEffect } from 'react';
import { ArrowLeft, Lock, Database, Server, Shield, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

export default function PrivacyPage() {
    const [dark, setDark] = useState(() => { try { return localStorage.getItem('dilo_page_dark') === 'true'; } catch { return false; } });

    useEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
        try { localStorage.setItem('dilo_page_dark', String(dark)); } catch {}
        return () => document.documentElement.classList.remove('dark');
    }, [dark]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 font-sans transition-colors duration-200">
            <PageMeta
                title="Política de Privacidad"
                description="Conoce cómo Dilo protege tus datos personales de acuerdo con la Ley 1581 de 2012 de Colombia."
                canonical="https://solodilo.cloud/legal/privacy"
            />
            <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-50 transition-colors duration-200">
                <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Link to="/">
                            <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                                <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
                            </div>
                        </Link>
                        <span className="font-bold text-slate-800 dark:text-white">Dilo Privacidad</span>
                    </div>
                    <button onClick={() => setDark(d => !d)} className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors" title="Cambiar tema">
                        {dark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-500" />}
                    </button>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-8">Política de Tratamiento de Datos</h1>

                <div className="grid gap-6">
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Database className="text-blue-500 dark:text-blue-400" />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">1. Recolección de Datos</h2>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            Recolectamos información necesaria para el servicio: nombre, correo, teléfono y datos de facturación.
                            Al usar Dilo, autorizas el tratamiento de estos datos conforme a la Ley 1581 de 2012 (Colombia).
                        </p>
                    </section>

                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Server className="text-blue-500 dark:text-blue-400" />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">2. Uso de Inteligencia Artificial</h2>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            Utilizamos servicios de inteligencia artificial de terceros para procesar los mensajes. Los textos se envían de forma anónima
                            cuando es posible. No utilizamos tus datos privados para entrenar modelos públicos sin tu consentimiento explícito.
                        </p>
                    </section>

                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Lock className="text-green-500 dark:text-green-400" />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">3. Seguridad y Terceros</h2>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            Tus pagos son procesados por <strong>Wompi</strong> (Bancolombia). Dilo no almacena números completos de tarjetas de crédito.
                            No vendemos tu información a terceros.
                        </p>
                    </section>

                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg"><Shield size={24} /></div>
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">4. Tus Derechos</h2>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            Conforme a la ley, tienes derecho a conocer, actualizar y rectificar tus datos (ARCO).
                            Para ejercerlos, escribe a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a>.
                            Daremos respuesta a tu solicitud en un plazo máximo de 10 días hábiles.
                        </p>
                    </section>

                    <div className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
                        Para ejercer tus derechos de Habeas Data escribe a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a>
                    </div>
                </div>
            </main>
        </div>
    );
}
