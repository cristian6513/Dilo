import React, { useState, useEffect } from 'react';
import { ArrowLeft, Lock, Database, Server, Shield, Sun, Moon, Globe, Cookie, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

export default function PrivacyPage() {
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
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:block">Actualizado: {lastUpdated}</span>
                        <button onClick={() => setDark(d => !d)} className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors" title="Cambiar tema">
                            {dark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-500" />}
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                <div className="text-center mb-10">
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-3">Política de Tratamiento de Datos</h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Cumplimos con la Ley 1581 de 2012, el Decreto 1377 de 2013 y el Estatuto del Consumidor (Ley 1480 de 2011).</p>
                </div>

                <div className="grid gap-6">

                    {/* 1. Responsable */}
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Shield className="text-slate-500 dark:text-slate-400" size={20} />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">1. Responsable del Tratamiento</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">
                            <p><strong>Nombre:</strong> Dilo App (persona natural)</p>
                            <p><strong>NIT / Cédula:</strong> Disponible bajo solicitud a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a></p>
                            <p><strong>Domicilio:</strong> Bogotá, Distrito Capital, Colombia</p>
                            <p><strong>Correo:</strong> <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a></p>
                        </div>
                    </section>

                    {/* 2. Recolección */}
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Database className="text-blue-500 dark:text-blue-400" size={20} />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">2. Datos que Recolectamos y su Finalidad</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
                            <p>Recolectamos únicamente la información necesaria para prestar el servicio:</p>
                            <ul className="list-disc pl-5 space-y-1 mt-2">
                                <li><strong>Datos de registro:</strong> nombre, correo electrónico y contraseña — para crear y gestionar tu cuenta.</li>
                                <li><strong>Datos de facturación:</strong> procesados exclusivamente por Wompi (Bancolombia); Dilo no almacena números de tarjeta.</li>
                                <li><strong>Datos de uso:</strong> mensajes del chatbot, historial de conversaciones — para operar el asistente de IA.</li>
                                <li><strong>Datos técnicos:</strong> dirección IP, tipo de navegador — para seguridad y diagnóstico.</li>
                            </ul>
                            <p className="mt-2">Al usar Dilo, autorizas el tratamiento de estos datos conforme a la Ley 1581 de 2012 (Colombia).</p>
                        </div>
                    </section>

                    {/* 3. IA y Transferencia Internacional */}
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Globe className="text-purple-500 dark:text-purple-400" size={20} />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">3. Inteligencia Artificial y Transferencia Internacional</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
                            <p>Conforme al <strong>artículo 26 de la Ley 1581 de 2012</strong>, te informamos que transferimos datos a proveedores en el exterior:</p>
                            <ul className="list-disc pl-5 space-y-2 mt-2">
                                <li>
                                    <strong>OpenAI, Inc. (Estados Unidos):</strong> Los mensajes de tus usuarios son procesados por modelos de IA de OpenAI para generar respuestas. OpenAI actúa como encargado del tratamiento y está sujeto a su propia <a href="https://openai.com/policies/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 underline">política de privacidad</a>. Los textos se envían sin información de identificación directa cuando es posible. <strong>OpenAI no usa los datos de la API para entrenar sus modelos públicos.</strong>
                                </li>
                                <li>
                                    <strong>Google Analytics (Google LLC, Estados Unidos):</strong> Usamos Google Analytics para medir el tráfico del sitio web de forma agregada y anónima (sin almacenar IPs completas).
                                </li>
                            </ul>
                            <p className="mt-2">No vendemos tus datos a terceros ni los compartimos con fines comerciales distintos a los aquí descritos.</p>
                        </div>
                    </section>

                    {/* 4. Cookies */}
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Cookie className="text-amber-500 dark:text-amber-400" size={20} />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">4. Uso de Cookies</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
                            <p>Utilizamos cookies y almacenamiento local del navegador para:</p>
                            <ul className="list-disc pl-5 space-y-1 mt-2">
                                <li><strong>Sesión de usuario:</strong> token JWT almacenado en <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded text-xs">localStorage</code> para mantenerte autenticado.</li>
                                <li><strong>Preferencias:</strong> modo oscuro y otras configuraciones visuales guardadas localmente en tu dispositivo.</li>
                                <li><strong>Analítica (Google Analytics):</strong> cookies de seguimiento de sesión para estadísticas agregadas de uso del sitio. Puedes optar por no ser rastreado activando "Do Not Track" en tu navegador.</li>
                            </ul>
                            <p className="mt-2">No usamos cookies de publicidad ni retargeting de terceros.</p>
                        </div>
                    </section>

                    {/* 5. Conservación */}
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Clock className="text-teal-500 dark:text-teal-400" size={20} />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">5. Plazo de Conservación de Datos</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">
                            <ul className="list-disc pl-5 space-y-1">
                                <li><strong>Cuenta activa:</strong> tus datos se conservan mientras tengas una cuenta registrada.</li>
                                <li><strong>Cuenta eliminada:</strong> los datos se eliminan de nuestros sistemas en un plazo máximo de <strong>30 días</strong> tras la solicitud de eliminación, salvo obligación legal de retención (ej. registros contables por 5 años según el Código de Comercio colombiano).</li>
                                <li><strong>Historial de chat:</strong> las últimas 20 interacciones se conservan para contexto del bot; el historial más antiguo se descarta automáticamente.</li>
                            </ul>
                        </div>
                    </section>

                    {/* 6. Seguridad */}
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <Lock className="text-green-500 dark:text-green-400" size={20} />
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">6. Seguridad</h2>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            Implementamos medidas técnicas y organizacionales para proteger tus datos: cifrado HTTPS en tránsito, contraseñas almacenadas con hash seguro (bcrypt), tokens de API cifrados en reposo, y acceso restringido a datos de producción. Dilo no almacena números completos de tarjetas de crédito.
                        </p>
                    </section>

                    {/* 7. Derechos ARCO */}
                    <section className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg"><Shield size={20} /></div>
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">7. Tus Derechos (ARCO)</h2>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
                            <p>Conforme a la Ley 1581 de 2012, tienes derecho a:</p>
                            <ul className="list-disc pl-5 space-y-1 mt-2">
                                <li><strong>Acceder</strong> a los datos personales que tenemos sobre ti.</li>
                                <li><strong>Rectificar</strong> datos inexactos o desactualizados.</li>
                                <li><strong>Cancelar</strong> (eliminar) tu cuenta y datos asociados.</li>
                                <li><strong>Oponerte</strong> al tratamiento de tus datos para fines específicos.</li>
                            </ul>
                            <p className="mt-2">Para ejercer estos derechos, escribe a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a> con el asunto "Habeas Data". Responderemos en un plazo máximo de <strong>10 días hábiles</strong>.</p>
                            <p className="mt-1">Si consideras que tu solicitud no fue atendida, puedes presentar una queja ante la <strong>Superintendencia de Industria y Comercio (SIC)</strong> de Colombia.</p>
                        </div>
                    </section>

                    <div className="text-center text-sm text-slate-500 dark:text-slate-400 mt-2">
                        Para ejercer tus derechos de Habeas Data escribe a <a href="mailto:contacto@solodilo.cloud" className="text-blue-600 dark:text-blue-400 underline">contacto@solodilo.cloud</a>
                    </div>
                </div>
            </main>
        </div>
    );
}
