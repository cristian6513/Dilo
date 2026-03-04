import React from 'react';
import { ArrowLeft, Lock, Eye, Database, Server, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

export default function PrivacyPage() {
    return (
        <div className="min-h-screen bg-slate-50 font-sans">
            <PageMeta
                title="Política de Privacidad"
                description="Conoce cómo Dilo protege tus datos personales de acuerdo con la Ley 1581 de 2012 de Colombia."
                canonical="https://solodilo.cloud/legal/privacy"
            />
            <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
                <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Link to="/">
                            <div className="p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors">
                                <ArrowLeft size={20} className="text-slate-600" />
                            </div>
                        </Link>
                        <span className="font-bold text-slate-800">Dilo Privacidad</span>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                <h1 className="text-3xl font-extrabold text-slate-900 mb-8">Política de Tratamiento de Datos</h1>

                <div className="grid gap-6">
                    <section className="bg-white p-6 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Database className="text-blue-500" />
                            <h2 className="text-lg font-bold">1. Recolección de Datos</h2>
                        </div>
                        <p className="text-sm text-slate-600">
                            Recolectamos información necesaria para el servicio: nombre, correo, teléfono y datos de facturación.
                            Al usar Dilo, autorizas el tratamiento de estos datos conforme a la Ley 1581 de 2012 (Colombia).
                        </p>
                    </section>

                    <section className="bg-white p-6 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Server className="text-blue-500" />
                            <h2 className="text-lg font-bold">2. Uso de Inteligencia Artificial</h2>
                        </div>
                        <p className="text-sm text-slate-600">
                            Utilizamos servicios de inteligencia artificial de terceros para procesar los mensajes. Los textos se envían de forma anónima
                            cuando es posible. No utilizamos tus datos privados para entrenar modelos públicos sin tu consentimiento explícito.
                        </p>
                    </section>

                    <section className="bg-white p-6 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Lock className="text-green-500" />
                            <h2 className="text-lg font-bold">3. Seguridad y Terceros</h2>
                        </div>
                        <p className="text-sm text-slate-600">
                            Tus pagos son procesados por <strong>Wompi</strong> (Bancolombia). Dilo no almacena números completos de tarjetas de crédito.
                            No vendemos tu información a terceros.
                        </p>
                    </section>

                    <section className="bg-white p-6 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-red-100 text-red-600 rounded-lg"><Shield size={24} className="w-6 h-6" /></div>
                            <h2 className="text-lg font-bold">4. Tus Derechos</h2>
                        </div>
                        <p className="text-sm text-slate-600">
                            Conforme a la ley, tienes derecho a conocer, actualizar y rectificar tus datos (ARCO).
                            Para ejercerlos, escribe a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 underline">contacto@solodilo.cloud</a>.
                            Daremos respuesta a tu solicitud en un plazo máximo de 10 días hábiles.
                        </p>
                    </section>

                    <div className="text-center text-sm text-slate-500 mt-6">
                        Para ejercer tus derechos de Habeas Data (conocer, actualizar o borrar), escribe a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 underline">contacto@solodilo.cloud</a>
                    </div>
                </div>
            </main>
        </div>
    );
}
