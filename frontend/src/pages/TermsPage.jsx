import React, { useState, useEffect } from 'react';
import { ArrowLeft, Shield, Scale, AlertTriangle, Copyright, Sun, Moon, User, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

export default function TermsPage() {
    const lastUpdated = "7 de Marzo de 2026";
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

                    {/* 1. Identificación del Prestador */}
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg"><User size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">1. Identificación del Prestador del Servicio</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
                            <p>Conforme al artículo 50 de la Ley 1480 de 2011 (Estatuto del Consumidor), te informamos:</p>
                            <ul className="list-disc pl-5 space-y-1 mt-2">
                                <li><strong>Razón social:</strong> Dilo App (persona natural)</li>
                                <li><strong>NIT / Cédula:</strong> Disponible bajo solicitud a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a></li>
                                <li><strong>Domicilio:</strong> Bogotá, Distrito Capital, Colombia</li>
                                <li><strong>Correo de contacto:</strong> <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a></li>
                                <li><strong>Sitio web:</strong> https://solodilo.cloud</li>
                            </ul>
                        </div>
                    </section>

                    {/* 2. Propiedad Intelectual */}
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-primary/10 text-primary rounded-lg"><Copyright size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">2. Propiedad Intelectual y Licencia</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3">
                            <p><strong>Dilo</strong> es un servicio de Software como Servicio (SaaS). Al pagar tu suscripción, adquieres una <strong>licencia limitada, no exclusiva, intransferible y revocable</strong> para <em>usar</em> la plataforma.</p>
                            <ul className="list-disc pl-5 space-y-2">
                                <li><strong>NO estás comprando el software:</strong> El código fuente, los algoritmos, la marca, el diseño y la tecnología detrás de Dilo son propiedad exclusiva de <strong>Dilo App</strong>.</li>
                                <li><strong>Prohibición de copia:</strong> Queda estrictamente prohibido intentar copiar, duplicar, realizar ingeniería inversa o revender el software como propio.</li>
                                <li>El pago te da derecho al <strong>acceso</strong> y al <strong>servicio</strong>, no a la propiedad del producto.</li>
                            </ul>
                        </div>
                    </section>

                    {/* 3. Disponibilidad */}
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-lg"><AlertTriangle size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">3. Disponibilidad y Limitación de Responsabilidad</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3">
                            <p>Nos esforzamos por mantener Dilo activo el 99.9% del tiempo, pero trabajamos con tecnología y proveedores externos (servicios de IA, Wompi, servidores).</p>
                            <ul className="list-disc pl-5 space-y-2">
                                <li><strong>Servicio "Tal cual" (As-Is):</strong> Dilo se ofrece sin garantías explícitas de funcionamiento ininterrumpido. No nos hacemos responsables por pérdidas de ingresos, oportunidades de negocio o datos derivadas de caídas del sistema, mantenimiento o fallos de terceros.</li>
                                <li><strong>Interrupciones:</strong> Nos reservamos el derecho de interrumpir el servicio temporalmente por mantenimiento o actualizaciones de seguridad.</li>
                            </ul>
                        </div>
                    </section>

                    {/* 4. Pagos */}
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg"><Scale size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">4. Pagos, Renovaciones y Reembolsos</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3">
                            <p>Los pagos son procesados de forma segura a través de <strong>Wompi (Bancolombia)</strong>.</p>
                            <ul className="list-disc pl-5 space-y-2">
                                <li><strong>Modelo Prepago:</strong> El servicio se paga por adelantado (mensualidad). Si no renuevas, el servicio se suspende y pasas al plan Gratuito automáticamente.</li>
                                <li><strong>Derecho de Retracto (Art. 47, Ley 1480/2011):</strong> Tienes derecho al retracto dentro de los primeros 5 días hábiles tras la compra, <em>siempre y cuando no hayas empezado a consumir el servicio</em>. Una vez usado el servicio, no se realizan reembolsos parciales.</li>
                                <li><strong>Reversión del pago (Art. 51, Ley 1480/2011):</strong> En caso de fraude o pago no autorizado, puedes solicitar la reversión directamente a través de tu banco o de Wompi.</li>
                            </ul>
                        </div>
                    </section>

                    {/* 5. Uso Aceptable */}
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg"><Shield size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">5. Uso Aceptable y Bloqueos</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3">
                            <p>Dilo utiliza Inteligencia Artificial. Está prohibido usar nuestra plataforma para:</p>
                            <ul className="list-disc pl-5 space-y-2">
                                <li>Generar contenido ilegal, ofensivo, discriminatorio o fraudulento.</li>
                                <li>Intentar engañar a usuarios finales (Phishing).</li>
                                <li>Enviar SPAM masivo.</li>
                            </ul>
                            <p className="font-semibold">Dilo se reserva el derecho de cancelar cualquier cuenta (sin reembolso) que viole estas normas o ponga en riesgo la integridad de nuestra plataforma.</p>
                        </div>
                    </section>

                    {/* 6. Privacidad */}
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg"><Shield size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">6. Privacidad y Datos</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300">
                            <p>Tu información es sagrada. Cumplimos con la normativa de Habeas Data (Ley 1581 de 2012 y Decreto 1377 de 2013). Para más detalles, revisa nuestra
                                <Link to="/legal/privacy" className="text-blue-600 dark:text-blue-400 font-bold hover:underline ml-1">Política de Privacidad</Link>.
                            </p>
                        </div>
                    </section>

                    {/* 7. Modificaciones */}
                    <section className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm dark:shadow-none border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg"><Bell size={24} /></div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">7. Modificación de los Términos</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
                            <p>Nos reservamos el derecho de modificar estos términos en cualquier momento. Cuando esto ocurra:</p>
                            <ul className="list-disc pl-5 space-y-1 mt-2">
                                <li>Publicaremos la nueva versión en esta misma URL con la fecha de actualización visible.</li>
                                <li>Notificaremos a los usuarios activos por correo electrónico con al menos <strong>15 días de anticipación</strong> antes de que los cambios entren en vigor.</li>
                                <li>El uso continuado del servicio tras la fecha efectiva implica la aceptación de los nuevos términos.</li>
                            </ul>
                        </div>
                    </section>

                    {/* 8. Legislación */}
                    <section className="bg-slate-100 dark:bg-slate-800/60 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            <strong>Legislación aplicable:</strong> Estos términos se rigen por las leyes de la República de Colombia, en particular la Ley 1480 de 2011 (Estatuto del Consumidor), la Ley 527 de 1999 (Comercio Electrónico) y la Ley 1581 de 2012 (Protección de Datos). Cualquier controversia se resolverá ante los jueces competentes de Bogotá, D.C.
                        </p>
                    </section>

                    <div className="text-center text-slate-500 dark:text-slate-400 text-sm mt-4">
                        ¿Dudas legales? Contáctanos en <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 hover:underline">contacto@solodilo.cloud</a>
                    </div>
                </div>
            </main>
        </div>
    );
}
