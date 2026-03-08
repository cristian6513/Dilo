import React, { useState, useEffect } from 'react';
import { ArrowLeft, Shield, Scale, AlertTriangle, Copyright, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

export default function TermsPage() {
    const lastUpdated = "12 de Febrero de 2026";
    const [dark, setDark] = useState(() => { try { return localStorage.getItem('dilo_page_dark') === 'true'; } catch { return false; } });

    useEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
        try { localStorage.setItem('dilo_page_dark', String(dark)); } catch {}
        return () => document.documentElement.classList.remove('dark');
    }, [dark]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 font-sans transition-colors duration-200">
            <PageMeta
                title="Términos y Condiciones"
                description="Lee los términos y condiciones de uso de Dilo, el asistente IA para negocios en Latinoamérica."
                canonical="https://solodilo.cloud/legal/terminos"
            />
            <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-50 transition-colors duration-200">
                <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Link to="/">
                            <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                                <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
                            </div>
                        </Link>
                        <span className="font-bold text-slate-800 dark:text-white">Dilo Legal</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:block">Actualizado: {lastUpdated}</span>
                        <button onClick={() => setDark(d => !d)} className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors" title="Cambiar tema">
                            {dark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-500" />}
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">Términos y Condiciones</h1>
                    <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
                        Por favor lee detenidamente. Al usar <strong>Dilo</strong>, aceptas estas reglas.
                    </p>
                </div>

                <div className="grid gap-8">
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-primary/10 text-primary rounded-lg"><Copyright size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">1. Propiedad Intelectual y Licencia</h2>
                        </div>
                        <div className="prose prose-slate text-sm text-slate-600 dark:text-slate-300">
                            <p><strong>Dilo</strong> es un servicio de Software como Servicio (SaaS). Al pagar tu suscripción, adquieres una <strong>licencia limitada, no exclusiva, intransferible y revocable</strong> para <em>usar</em> la plataforma.</p>
                            <ul className="list-disc pl-5 space-y-2 mt-4">
                                <li><strong>NO estás comprando el software:</strong> El código fuente, los algoritmos, la marca, el diseño y la tecnología detrás de Dilo son propiedad exclusiva de <strong>Dilo App</strong>.</li>
                                <li><strong>Prohibición de copia:</strong> Queda estrictamente prohibido intentar copiar, duplicar, realizar ingeniería inversa o revender el software como propio.</li>
                                <li>El pago te da derecho al <strong>acceso</strong> y al <strong>servicio</strong>, no a la propiedad del producto.</li>
                            </ul>
                        </div>
                    </section>

                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-lg"><AlertTriangle size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">2. Disponibilidad y Limitación de Responsabilidad</h2>
                        </div>
                        <div className="prose prose-slate text-sm text-slate-600 dark:text-slate-300">
                            <p>Nos esforzamos por mantener Dilo activo el 99.9% del tiempo, pero trabajamos con tecnología y proveedores externos (servicios de IA, Wompi, Servidores).</p>
                            <ul className="list-disc pl-5 space-y-2 mt-4">
                                <li><strong>Servicio "Tal cual" (As-Is):</strong> Dilo se ofrece sin garantías explícitas de funcionamiento ininterrumpido. No nos hacemos responsables por pérdidas de ingresos, oportunidades de negocio o datos derivadas de caídas del sistema, mantenimiento o fallos de terceros.</li>
                                <li><strong>Interrupciones:</strong> Nos reservamos el derecho de interrumpir el servicio temporalmente por mantenimiento o actualizaciones de seguridad.</li>
                            </ul>
                        </div>
                    </section>

                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg"><Scale size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">3. Pagos, Renovaciones y Reembolsos</h2>
                        </div>
                        <div className="prose prose-slate text-sm text-slate-600 dark:text-slate-300">
                            <p>Los pagos son procesados de forma segura a través de <strong>Wompi (Bancolombia)</strong>.</p>
                            <ul className="list-disc pl-5 space-y-2 mt-4">
                                <li><strong>Modelo Prepago:</strong> El servicio se paga por adelantado (mensualidad). Si no renuevas, el servicio se suspende y pasas al plan Gratuito automáticamente.</li>
                                <li><strong>Derecho de Retracto:</strong> Conforme a la Ley 1480 de 2011 (Colombia), tienes derecho al retracto dentro de los primeros 5 días hábiles tras la compra, <em>siempre y cuando no hayas empezado a consumir el servicio</em>. Una vez usado el servicio, no se realizan reembolsos parciales.</li>
                            </ul>
                        </div>
                    </section>

                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg"><Shield size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">4. Uso Aceptable y Bloqueos</h2>
                        </div>
                        <div className="prose prose-slate text-sm text-slate-600 dark:text-slate-300">
                            <p>Dilo utiliza Inteligencia Artificial. Está prohibido usar nuestra plataforma para:</p>
                            <ul className="list-disc pl-5 space-y-2 mt-4">
                                <li>Generar contenido ilegal, ofensivo, discriminatorio o fraudulento.</li>
                                <li>Intentar engañar a usuarios finales (Phishing).</li>
                                <li>Enviar SPAM masivo.</li>
                            </ul>
                            <p className="mt-2 font-semibold">Dilo se reserva el derecho de cancelar cualquier cuenta (sin reembolso) que viole estas normas o ponga en riesgo la integridad de nuestra plataforma.</p>
                        </div>
                    </section>

                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg"><Shield size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">5. Privacidad y Datos</h2>
                        </div>
                        <div className="prose prose-slate text-sm text-slate-600 dark:text-slate-300">
                            <p>Tu información es sagrada. Cumplimos con la normativa de Habeas Data. Para más detalles sobre cómo protegemos tu información y el uso de IA, revisa nuestra
                                <Link to="/legal/privacy" className="text-blue-600 dark:text-blue-400 font-bold hover:underline ml-1">Política de Privacidad</Link>.
                            </p>
                        </div>
                    </section>

                    <div className="text-center text-slate-500 dark:text-slate-400 text-sm mt-8">
                        ¿Dudas legales? Contáctanos en <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 hover:underline">contacto@solodilo.cloud</a>
                    </div>
                </div>
            </main>
        </div>
    );
}
