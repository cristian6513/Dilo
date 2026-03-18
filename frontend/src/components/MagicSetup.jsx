import { useState } from 'react';
import { cn } from "@/lib/utils";
import MapComponent from './MapComponent';
import { Plus, Trash2, FileText, Type, List, Bot } from 'lucide-react';

const InputModeSelector = ({ mode, setMode }) => (
    <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg mb-4">
        <button
            type="button"
            onClick={() => setMode('pdf')}
            className={cn("flex-1 py-1.5 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-2", mode === 'pdf' ? "bg-white dark:bg-slate-600 text-dilo-coral shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
        >
            <FileText size={14} /> PDF
        </button>
        <button
            type="button"
            onClick={() => setMode('text')}
            className={cn("flex-1 py-1.5 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-2", mode === 'text' ? "bg-white dark:bg-slate-600 text-blue-600 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
        >
            <Type size={14} /> Texto
        </button>
        <button
            type="button"
            onClick={() => setMode('manual')}
            className={cn("flex-1 py-1.5 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-2", mode === 'manual' ? "bg-white dark:bg-slate-600 text-green-600 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
        >
            <List size={14} /> Manual
        </button>
    </div>
);

export default function MagicSetup({ onSubmit, isLoading, progress }) {
    const defaultSchedule = {
        Monday: { isOpen: true, start: "09:00", end: "18:00" },
        Tuesday: { isOpen: true, start: "09:00", end: "18:00" },
        Wednesday: { isOpen: true, start: "09:00", end: "18:00" },
        Thursday: { isOpen: true, start: "09:00", end: "18:00" },
        Friday: { isOpen: true, start: "09:00", end: "18:00" },
        Saturday: { isOpen: true, start: "10:00", end: "22:00" },
        Sunday: { isOpen: false, start: "10:00", end: "18:00" }
    };

    const [formData, setFormData] = useState({
        name: '',
        category: 'RESTAURANTE',
        timezone: 'America/Bogota',
        currency_symbol: '$',
        currency_code: 'COP',
        menu_text: '',
        rules_text: '',
        address: '',
        latitude: null,
        longitude: null,
        file_menu: null, // Specific file
        file_rules: null, // Specific file
        schedule: defaultSchedule,
        manual_products: [], // Array of {name, price}
        manual_rules: [] // Array of strings? Or separate logic. Let's append to rules_text for now or generic list. Use text for simplicity in backend logic or new structured field? 
        // Backend handles 'raw_context' as text. So for manual rules, we'll join them into rules_text on submit.
    });

    // Modes
    const [menuMode, setMenuMode] = useState('text'); // 'pdf' | 'text' | 'manual'
    const [rulesMode, setRulesMode] = useState('text'); // 'pdf' | 'text' | 'manual'

    // Manual States (Local before merge)
    const [manualProducts, setManualProducts] = useState([{ name: '', price: '' }]);
    const [manualRules, setManualRules] = useState(['']);

    const handleAddProduct = () => setManualProducts([...manualProducts, { name: '', price: '' }]);
    const handleRemoveProduct = (index) => setManualProducts(manualProducts.filter((_, i) => i !== index));
    const handleManualProductChange = (index, field, value) => {
        const newProds = manualProducts.map((p, i) => i === index ? { ...p, [field]: value } : p);
        setManualProducts(newProds);
    };

    const handleAddRule = () => setManualRules([...manualRules, '']);
    const handleRemoveRule = (index) => setManualRules(manualRules.filter((_, i) => i !== index));
    const handleManualRuleChange = (index, value) => {
        const newRules = [...manualRules];
        newRules[index] = value;
        setManualRules(newRules);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Prepare final data
        const finalData = { ...formData }; // Clone

        // Process Menu Mode
        if (menuMode === 'manual') {
            finalData.manual_products = manualProducts.filter(p => p.name.trim() !== ''); // Filter empty
            finalData.menu_text = ''; // Clear text if manual
            finalData.file_menu = null;
        } else if (menuMode === 'pdf') {
            // file_menu is already set in formData
            finalData.menu_text = '';
            finalData.manual_products = [];
        }

        // Process Rules Mode
        if (rulesMode === 'manual') {
            finalData.rules_text = manualRules.filter(r => r.trim() !== '').join('\n- ');
            if (finalData.rules_text) finalData.rules_text = "- " + finalData.rules_text; // Add first bullet
            finalData.file_rules = null;
        } else if (rulesMode === 'pdf') {
            // file_rules already set
            finalData.rules_text = '';
        }

        onSubmit(finalData);
    };

    return (
        <div className="flex flex-col flex-grow w-full max-w-md mx-auto relative px-5 pb-28 z-10" >

            {/* FULL-SCREEN LOADING OVERLAY — bloquea toda la pantalla mientras la IA procesa */}
            {isLoading && (
                <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-6 px-8">
                    {/* Spinner con ícono central */}
                    <div className="relative w-24 h-24">
                        <div className="absolute inset-0 border-4 border-white/10 rounded-full" />
                        <div className="absolute inset-0 border-4 border-dilo-coral border-t-transparent rounded-full animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Bot className="text-dilo-coral" size={32} />
                        </div>
                    </div>

                    {/* Texto */}
                    <div className="text-center">
                        <p className="font-bold text-white text-lg">Procesando con IA</p>
                        <p className="text-white/60 text-sm mt-1">Analizando tu menú, extrayendo productos y configurando el bot...</p>
                    </div>

                    {/* Barra de progreso */}
                    {progress > 0 && (
                        <div className="w-64">
                            <div className="flex justify-between text-xs text-white/50 mb-1">
                                <span>Subiendo archivo</span>
                                <span>{progress}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-dilo-coral rounded-full transition-all duration-300"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                        </div>
                    )}

                    <p className="text-white/30 text-xs">Por favor espera, esto puede tomar unos segundos...</p>
                </div>
            )}

            <div className="relative flex flex-col items-center mb-8 mt-2">
                <h2 className="text-text-main tracking-tight text-[28px] font-bold leading-tight text-center pt-4">
                    Configura tu Bot
                </h2>
                <p className="text-text-muted text-sm font-normal leading-normal pt-2 text-center max-w-[320px]">
                    Elige cómo quieres cargar tu menú y tus reglas.
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                {/* BUSINESS NAME */}
                <div className="relative group mb-6">
                    <label className="block text-xs font-bold text-dilo-coral uppercase tracking-widest mb-2 ml-1">Nombre del Negocio</label>
                    <div className="relative flex items-center input-focus-anim rounded-2xl">
                        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl light-glass-icon flex items-center justify-center z-20">
                            <span className="material-symbols-outlined text-dilo-coral" style={{ fontSize: '24px' }}>storefront</span>
                        </div>
                        <input
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full pl-14 pr-4 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl text-text-main dark:text-white placeholder-slate-300 dark:placeholder-slate-500 focus:outline-none focus:border-dilo-coral focus:ring-1 focus:ring-dilo-coral/50 shadow-soft-lift transition-all font-body tracking-wide text-base"
                            placeholder="ej. Dilo Pizza Express"
                            type="text"
                        />
                    </div>
                </div>

                {/* CATEGORY */}
                <div className="relative group mb-6">
                    <label className="block text-xs font-bold text-dilo-coral uppercase tracking-widest mb-2 ml-1">Categoría</label>
                    <div className="relative flex items-center input-focus-anim rounded-xl">
                        <div className="absolute left-3 z-10 w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-700 border border-slate-100 dark:border-slate-600 flex items-center justify-center shadow-sm">
                            <span className="material-symbols-outlined text-dilo-coral" style={{ fontSize: '18px' }}>category</span>
                        </div>
                        <select
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            className="w-full pl-14 pr-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl text-text-main dark:text-white focus:outline-none focus:border-dilo-coral focus:ring-1 focus:ring-dilo-coral/50 transition-all text-sm font-body shadow-sm appearance-none"
                        >
                            <option value="RESTAURANTE">Restaurante 🍔</option>
                            <option value="HOSPEDAJE">Hospedaje / Hotel 🏨</option>
                            <option value="SALUD">Salud / Citas 🩺</option>
                            <option value="BELLEZA">Belleza & Estética 💅</option>
                            <option value="SERVICIOS">Servicios Profesionales 🔧</option>
                            <option value="SOPORTE">Soporte / FAQ 💬</option>
                            <option value="TIENDA">Tienda / Retail 🛍️</option>
                            <option value="OTRO">Otro Servicio 📦</option>
                        </select>
                    </div>
                </div>

                {/* REGIONAL SETTINGS — oculto para SOPORTE (no maneja precios) */}
                {formData.category !== 'SOPORTE' && (
                <div className="relative group mb-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm">
                    <label className="block text-xs font-bold text-dilo-coral uppercase tracking-widest mb-3 ml-1 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">public</span> Configuración Regional
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Zona Horaria</label>
                            <select
                                value={formData.timezone}
                                onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                                className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-dilo-coral"
                            >
                                <option value="America/Bogota">🇨🇴 Bogotá (GMT-5)</option>
                                <option value="America/Mexico_City">🇲🇽 CDMX (GMT-6)</option>
                                <option value="America/Lima">🇵🇪 Lima (GMT-5)</option>
                                <option value="America/Santiago">🇨🇱 Santiago (GMT-4)</option>
                                <option value="America/Argentina/Buenos_Aires">🇦🇷 Buenos Aires (GMT-3)</option>
                                <option value="America/New_York">🇺🇸 New York (GMT-5)</option>
                                <option value="Europe/Madrid">🇪🇸 Madrid (GMT+1)</option>
                            </select>
                        </div>
                        <div className="flex gap-2">
                            <div className="flex-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Moneda</label>
                                <select
                                    value={formData.currency_code}
                                    onChange={(e) => {
                                        const symbolMap = { COP: '$', USD: '$', EUR: '€', MXN: '$', ARS: '$', CLP: '$', PEN: 'S/' };
                                        setFormData({ ...formData, currency_code: e.target.value, currency_symbol: symbolMap[e.target.value] || '$' });
                                    }}
                                    className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-dilo-coral"
                                >
                                    <option value="COP">COP</option>
                                    <option value="USD">USD</option>
                                    <option value="EUR">EUR</option>
                                    <option value="MXN">MXN</option>
                                    <option value="ARS">ARS</option>
                                    <option value="CLP">CLP</option>
                                    <option value="PEN">PEN</option>
                                </select>
                            </div>
                            <div className="w-16">
                                <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Símbolo</label>
                                <input
                                    type="text"
                                    value={formData.currency_symbol}
                                    onChange={(e) => setFormData({ ...formData, currency_symbol: e.target.value })}
                                    className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-center text-slate-700 dark:text-slate-200 focus:outline-none focus:border-dilo-coral"
                                />
                            </div>
                        </div>
                    </div>
                </div>
                )}

                {/* 1. SECCIÓN MENÚ */}
                <div className="relative mb-8 group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm">
                    <label className="block text-xs font-bold text-dilo-coral uppercase tracking-widest mb-3 ml-1">
                        {formData.category === 'RESTAURANTE' ? '1. Menú / Carta' : formData.category === 'SOPORTE' ? '1. Base de Conocimiento (opcional)' : '1. Lista de Servicios'}
                    </label>

                    <InputModeSelector mode={menuMode} setMode={setMenuMode} label="Menú" />

                    {/* PDF MODE */}
                    {menuMode === 'pdf' && (
                        <div className="border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-xl p-6 flex flex-col items-center text-center hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors relative cursor-pointer">
                            <input
                                type="file"
                                accept=".pdf"
                                className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                onChange={(e) => setFormData({ ...formData, file_menu: e.target.files[0] })}
                            />
                            <div className="w-10 h-10 bg-red-50 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center mb-2">
                                <FileText size={20} />
                            </div>
                            <p className="font-medium text-slate-700 dark:text-slate-200 text-sm">
                                {formData.file_menu ? formData.file_menu.name : (formData.category === 'SOPORTE' ? 'Sube tu documento de FAQ (PDF)' : 'Sube tu Menú (PDF)')}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">
                                {formData.category === 'SOPORTE' ? 'La IA extraerá preguntas y respuestas.' : 'La IA leerá los productos automáticamente.'}
                            </p>
                        </div>
                    )}

                    {/* TEXT MODE */}
                    {menuMode === 'text' && (
                        <textarea
                            value={formData.menu_text}
                            onChange={(e) => setFormData({ ...formData, menu_text: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl text-text-main dark:text-white placeholder-slate-300 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-100 resize-none p-3 min-h-[100px] text-sm"
                            placeholder={formData.category === 'SOPORTE'
                                ? '¿Cómo puedo contactarlos? → Escríbenos a contacto@...\n¿Cuáles son los horarios? → Atendemos de lunes a viernes...'
                                : 'Pega aquí el texto de tu menú...'}
                        />
                    )}

                    {/* MANUAL MODE */}
                    {menuMode === 'manual' && (
                        <div className="space-y-2">
                            {manualProducts.map((prod, idx) => (
                                <div key={idx} className="flex gap-2 items-center">
                                    <input
                                        placeholder={formData.category === 'SOPORTE' ? 'Pregunta o tema...' : 'Nombre (ej. Pizza)'}
                                        className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm dark:text-white dark:placeholder-slate-500 focus:outline-none focus:border-green-400"
                                        value={prod.name}
                                        onChange={e => handleManualProductChange(idx, 'name', e.target.value)}
                                    />
                                    {formData.category !== 'SOPORTE' && (
                                        <input
                                            type="number"
                                            placeholder="Precio"
                                            className="w-24 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm dark:text-white dark:placeholder-slate-500 focus:outline-none focus:border-green-400"
                                            value={prod.price}
                                            onChange={e => handleManualProductChange(idx, 'price', e.target.value)}
                                        />
                                    )}
                                    {manualProducts.length > 1 && (
                                        <button type="button" onClick={() => handleRemoveProduct(idx)} className="text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
                                    )}
                                </div>
                            ))}
                            <button type="button" onClick={handleAddProduct} className="text-xs font-bold text-green-600 flex items-center gap-1 mt-2 hover:bg-green-50 dark:hover:bg-green-900/20 px-2 py-1 rounded-md transition-colors">
                                <Plus size={14} /> {formData.category === 'SOPORTE' ? 'Agregar Pregunta' : 'Agregar Producto'}
                            </button>
                        </div>
                    )}
                </div>

                {/* 2. SECCIÓN REGLAS */}
                <div className="relative mb-8 group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm">
                    <label className="block text-xs font-bold text-blue-500 uppercase tracking-widest mb-3 ml-1">
                        2. Reglas del Negocio / FAQs
                    </label>

                    <InputModeSelector mode={rulesMode} setMode={setRulesMode} label="Reglas" />

                    {/* PDF MODE */}
                    {rulesMode === 'pdf' && (
                        <div className="border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-xl p-6 flex flex-col items-center text-center hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors relative cursor-pointer">
                            <input
                                type="file"
                                accept=".pdf"
                                className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                onChange={(e) => setFormData({ ...formData, file_rules: e.target.files[0] })}
                            />
                            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-full flex items-center justify-center mb-2">
                                <FileText size={20} />
                            </div>
                            <p className="font-medium text-slate-700 dark:text-slate-200 text-sm">{formData.file_rules ? formData.file_rules.name : "Sube tus Reglas (PDF)"}</p>
                            <p className="text-[10px] text-slate-400 mt-1">Manuales de convivencia, políticas, etc.</p>
                        </div>
                    )}

                    {/* TEXT MODE */}
                    {rulesMode === 'text' && (
                        <textarea
                            value={formData.rules_text}
                            onChange={(e) => setFormData({ ...formData, rules_text: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl text-text-main dark:text-white placeholder-slate-300 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-100 resize-none p-3 min-h-[100px] text-sm"
                            placeholder="Ej: No fumar, Check-out 11AM..."
                        />
                    )}

                    {/* MANUAL MODE */}
                    {rulesMode === 'manual' && (
                        <div className="space-y-2">
                            {manualRules.map((rule, idx) => (
                                <div key={idx} className="flex gap-2 items-center">
                                    <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-[10px] font-bold text-blue-600 dark:text-blue-400 shrink-0">{idx + 1}</div>
                                    <input
                                        placeholder="Escribe una regla o pregunta frecuente..."
                                        className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm dark:text-white dark:placeholder-slate-500 focus:outline-none focus:border-blue-400"
                                        value={rule}
                                        onChange={e => handleManualRuleChange(idx, e.target.value)}
                                    />
                                    {manualRules.length > 1 && (
                                        <button type="button" onClick={() => handleRemoveRule(idx)} className="text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
                                    )}
                                </div>
                            ))}
                            <button type="button" onClick={handleAddRule} className="text-xs font-bold text-blue-600 flex items-center gap-1 mt-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 px-2 py-1 rounded-md transition-colors">
                                <Plus size={14} /> Agregar Regla
                            </button>
                        </div>
                    )}
                </div>

                {/* SCHEDULE CONFIG (NEW UI) */}
                <div className="relative group mb-6 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 bg-white dark:bg-slate-800 shadow-soft-lift">
                    <label className="block text-xs font-bold text-dilo-coral uppercase tracking-widest mb-3 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">schedule</span>
                        {formData.category === 'HOSPEDAJE' ? 'Horarios del Hotel' : 'Horarios de Atención'}
                    </label>

                    {formData.category === 'HOSPEDAJE' ? (
                        // ── HOSPEDAJE: solo Check-in / Check-out ──────────────
                        <div className="space-y-3">
                            {[{ key: 'checkin', label: 'Check-in', def: '15:00' }, { key: 'checkout', label: 'Check-out', def: '12:00' }].map(({ key, label, def }) => (
                                <div key={key} className="flex items-center justify-between text-xs border-b border-slate-50 dark:border-slate-700/50 pb-2 last:border-0 last:pb-0">
                                    <span className="font-medium text-slate-600 dark:text-slate-300">{label}</span>
                                    <input
                                        type="time"
                                        className="w-24 h-7 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded px-1 text-xs text-slate-700 dark:text-slate-200 focus:border-dilo-coral outline-none"
                                        value={formData.schedule?.[key]?.start || def}
                                        onChange={e => {
                                            const newSchedule = { ...formData.schedule };
                                            newSchedule[key] = { start: e.target.value };
                                            setFormData({ ...formData, schedule: newSchedule });
                                        }}
                                    />
                                </div>
                            ))}
                            <p className="text-[10px] text-slate-400 pt-1">Los hoteles atienden 24/7. Solo configura las horas de ingreso y salida.</p>
                        </div>
                    ) : (
                        // ── OTROS NEGOCIOS: semana normal ─────────────────────
                        <div className="space-y-3 h-40 overflow-y-auto pr-1 scrollbar-hide">
                            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                                <div key={day} className="flex items-center justify-between text-xs border-b border-slate-50 dark:border-slate-700/50 pb-2 last:border-0 last:pb-0">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            className="accent-dilo-coral rounded-sm w-4 h-4 cursor-pointer"
                                            checked={formData.schedule?.[day]?.isOpen ?? true}
                                            onChange={e => {
                                                const newSchedule = { ...formData.schedule };
                                                newSchedule[day] = { ...(newSchedule[day] || { isOpen: true, start: "09:00", end: "18:00" }), isOpen: e.target.checked };
                                                setFormData({ ...formData, schedule: newSchedule });
                                            }}
                                        />
                                        <span className="font-medium text-slate-600 dark:text-slate-300">
                                            {day === 'Monday' ? 'Lunes' : day === 'Tuesday' ? 'Martes' : day === 'Wednesday' ? 'Miércoles' : day === 'Thursday' ? 'Jueves' : day === 'Friday' ? 'Viernes' : day === 'Saturday' ? 'Sábado' : 'Domingo'}
                                        </span>
                                    </div>
                                    {formData.schedule?.[day]?.isOpen ? (
                                        <div className="flex items-center gap-1">
                                            <input
                                                type="time"
                                                className="w-20 h-7 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded px-1 text-xs text-slate-700 dark:text-slate-200 focus:border-dilo-coral outline-none"
                                                value={formData.schedule?.[day]?.start || '09:00'}
                                                onChange={e => {
                                                    const newSchedule = { ...formData.schedule };
                                                    newSchedule[day] = { ...newSchedule[day], start: e.target.value };
                                                    setFormData({ ...formData, schedule: newSchedule });
                                                }}
                                            />
                                            <span className="text-slate-300">-</span>
                                            <input
                                                type="time"
                                                className="w-20 h-7 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded px-1 text-xs text-slate-700 dark:text-slate-200 focus:border-dilo-coral outline-none"
                                                value={formData.schedule?.[day]?.end || '18:00'}
                                                onChange={e => {
                                                    const newSchedule = { ...formData.schedule };
                                                    newSchedule[day] = { ...newSchedule[day], end: e.target.value };
                                                    setFormData({ ...formData, schedule: newSchedule });
                                                }}
                                            />
                                        </div>
                                    ) : (
                                        <span className="text-slate-300 text-[10px] italic pr-2">Cerrado</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* LOCATION — oculto para SOPORTE (no tiene local físico) */}
                {formData.category !== 'SOPORTE' && (
                <div className="relative group mb-10">
                    <label className="block text-xs font-bold text-dilo-coral uppercase tracking-widest mb-2 ml-1">Ubicación</label>

                    {/* Manual Address Input */}
                    <div className="relative flex items-center input-focus-anim rounded-xl mb-4">
                        <div className="absolute left-3 z-10 w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-700 border border-slate-100 dark:border-slate-600 flex items-center justify-center shadow-sm">
                            <span className="material-symbols-outlined text-dilo-coral" style={{ fontSize: '18px' }}>location_on</span>
                        </div>
                        <input
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            className="w-full pl-14 pr-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl text-text-main dark:text-white placeholder-slate-300 dark:placeholder-slate-500 focus:outline-none focus:border-dilo-coral focus:ring-1 focus:ring-dilo-coral/50 transition-all text-sm font-body shadow-sm"
                            placeholder="Escribe la dirección, ciudad o barrio..."
                            type="text"
                        />
                    </div>
                    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-soft-lift">
                        <MapComponent
                            initialLat={4.6097}
                            initialLng={-74.0817}
                            onLocationSelect={(pos) => setFormData({ ...formData, latitude: pos.lat, longitude: pos.lng })}
                            height="200px"
                        />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 ml-1">
                        {formData.latitude ? `Seleccionado: ${formData.latitude.toFixed(4)}, ${formData.longitude.toFixed(4)}` : "Toca el mapa para fijar la ubicación del local."}
                    </p>
                </div>
                )}

                {/* SUBMIT BUTTON */}
                <div className="sticky bottom-4 w-full flex justify-center z-40 mt-4">
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="px-8 h-12 bg-gradient-to-r from-dilo-coral to-[#ff8a65] hover:from-[#f4511e] hover:to-[#ff7043] text-white font-bold rounded-full flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed text-sm"
                    >
                        <span className="material-symbols-outlined text-[20px]">rocket_launch</span>
                        <span>Inicializar IA</span>
                    </button>
                </div>

            </form>
        </div >
    );
}
