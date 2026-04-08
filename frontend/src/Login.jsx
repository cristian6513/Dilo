import React, { useState } from 'react';
import axios from 'axios';
import iziToast from 'izitoast';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { Mail, Lock, User, Store, AlertCircle, ArrowRight, ArrowLeft, Home, Check, X } from 'lucide-react';
import PageMeta from './components/PageMeta';

export default function Login() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false); // false = Login, true = Register

  const [formData, setFormData] = useState({ email: '', password: '', role: 'ADMIN', name: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isRecovery, setIsRecovery] = useState(false); // New state for recovery mode

  // 1. AUTO-REDIRECT IF ALREADY LOGGED IN
  React.useEffect(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    if (token) {
      if (role === 'SUPER_ADMIN') {
        navigate('/super-admin');
      } else if (role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/app');
      }
    }
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e, type) => {
    e.preventDefault();
    setError('');

    // 1. Validaciones Básicas
    if (!formData.email || !formData.password) {
      iziToast.warning({
        title: 'Faltan datos',
        message: 'Por favor completa todos los campos',
        position: 'topRight'
      });
      return;
    }

    if (type === 'register') {
      // Client-side password strength validation (mirrors backend rules)
      const pw = formData.password;
      const pwErrors = [];
      if (pw.length < 8) pwErrors.push('Mínimo 8 caracteres');
      if (!/[A-Z]/.test(pw)) pwErrors.push('Una letra mayúscula');
      if (!/[a-z]/.test(pw)) pwErrors.push('Una letra minúscula');
      if (!/[0-9]/.test(pw)) pwErrors.push('Un número');
      if (!/[!@#$%^&*(),.?":{}|<>]/.test(pw)) pwErrors.push('Un carácter especial (!@#$%...)');
      if (pwErrors.length > 0) {
        iziToast.warning({
          title: 'Contraseña no válida',
          message: `Falta: ${pwErrors.join(', ')}`,
          position: 'topRight'
        });
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        iziToast.warning({
          title: 'Contraseñas no coinciden',
          message: 'Por favor verifica que las contraseñas sean iguales',
          position: 'topRight'
        });
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = type === 'register' ? `${import.meta.env.VITE_API_URL}/api/register` : `${import.meta.env.VITE_API_URL}/api/login`;
      const payload = type === 'register' ? formData : { email: formData.email, password: formData.password };

      const res = await axios.post(endpoint, payload);

      if (type === 'register') {
        iziToast.success({
          title: '¡Éxito!',
          message: 'Cuenta creada con éxito. Ahora inicia sesión.',
          position: 'topRight'
        });
        setIsSignUp(false); // Mover el slider al login
        setFormData({ ...formData, password: '' });
      } else {
        localStorage.setItem('token', res.data.access_token);
        localStorage.setItem('role', res.data.role);
        localStorage.setItem('user_id', res.data.user_id);

        // REDIRECCIONAMIENTO INTELIGENTE
        if (res.data.role === 'SUPER_ADMIN') {
          navigate('/super-admin');
        } else if (res.data.role === 'ADMIN') {
          navigate('/admin');
        } else {
          navigate('/app');
        }
      }
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || "Error de conexión o credenciales incorrectas";
      iziToast.error({
        title: 'Error de Acceso',
        message: msg,
        position: 'topRight'
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRecovery = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.email) {
      iziToast.warning({ title: 'Falta email', message: 'Ingresa tu correo para recuperar contraseña', position: 'topRight' });
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/forgot-password`, { email: formData.email });
      iziToast.success({ title: 'Correo enviado', message: 'Revisa tu bandeja de entrada', position: 'topRight' });
      setIsRecovery(false);
    } catch (_err) {
      setError('Error al enviar el correo. Verifica que el email sea correcto.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
      <PageMeta title="Iniciar Sesión" noindex />

      {/* BOTÓN VOLVER AL INICIO */}
      <div className="absolute top-4 left-4 z-50">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="text-slate-500 hover:text-orange-600 hover:bg-white/80 gap-2 font-semibold"
        >
          <Home size={20} /> Volver al Inicio
        </Button>
      </div>

      {/* CONTENEDOR PRINCIPAL */}
      <div className={cn(
        "relative bg-white rounded-2xl shadow-2xl overflow-hidden w-full max-w-[500px] md:max-w-[900px] h-[850px] md:h-[600px] flex flex-col md:flex-row",
      )}>

        {/* 1. FORMULARIO DE REGISTRO (SIGN UP) */}
        <div className={cn(
          "absolute flex flex-col items-center justify-center p-8 bg-white transition-all duration-700 ease-in-out w-full md:w-1/2",
          // Mobile: Abajo (top-1/2) | Desktop: Derecha (top-0)
          "h-1/2 top-1/2 md:h-full md:top-0",

          // Animación
          isSignUp ? "opacity-100 z-20 md:translate-x-full" : "opacity-0 z-0",
        )}>
          <form className="w-full flex flex-col items-center text-center space-y-3" onSubmit={(e) => handleSubmit(e, 'register')} noValidate>
            <h2 className="font-bold text-2xl md:text-3xl text-secondary mb-1">Crear Cuenta</h2>
            <span className="text-sm text-slate-400 mb-2">Registra tu negocio o cuenta personal</span>

            <div className="w-full relative">
              <label htmlFor="reg-name" className="sr-only">Nombre Completo</label>
              <User size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
              <Input id="reg-name" name="name" placeholder="Nombre Completo" className="pl-10 bg-slate-50 border-slate-200" value={formData.name} onChange={handleChange} />
            </div>
            <div className="w-full relative">
              <label htmlFor="reg-email" className="sr-only">Correo Electrónico</label>
              <Mail size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
              <Input id="reg-email" name="email" type="email" placeholder="Correo Electrónico" className="pl-10 bg-slate-50 border-slate-200" value={formData.email} onChange={handleChange} />
            </div>
            <div className="w-full relative">
              <label htmlFor="reg-password" className="sr-only">Contraseña</label>
              <Lock size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
              <Input id="reg-password" name="password" type="password" placeholder="Contraseña" className="pl-10 bg-slate-50 border-slate-200" value={formData.password} onChange={handleChange} />
            </div>

            {/* Password requirements checklist — only shown when typing */}
            {formData.password && (
              <div className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-left space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 mb-1">Tu contraseña debe tener:</p>
                {[
                  { ok: formData.password.length >= 8, label: 'Mínimo 8 caracteres' },
                  { ok: /[A-Z]/.test(formData.password), label: 'Una letra mayúscula' },
                  { ok: /[a-z]/.test(formData.password), label: 'Una letra minúscula' },
                  { ok: /[0-9]/.test(formData.password), label: 'Un número' },
                  { ok: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password), label: 'Un carácter especial (!@#$%...)' },
                ].map(({ ok, label }) => (
                  <div key={label} className={cn("flex items-center gap-2 text-[11px] font-medium transition-colors", ok ? "text-emerald-600" : "text-slate-400")}>
                    {ok ? <Check size={12} className="shrink-0" /> : <X size={12} className="shrink-0" />}
                    {label}
                  </div>
                ))}
              </div>
            )}

            <div className="w-full relative">
              <label htmlFor="reg-confirm" className="sr-only">Confirmar Contraseña</label>
              <Lock size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
              <Input id="reg-confirm" name="confirmPassword" type="password" placeholder="Confirmar Contraseña" className="pl-10 bg-slate-50 border-slate-200" value={formData.confirmPassword || ''} onChange={handleChange} />
            </div>

            <div className="w-full relative">
              <label htmlFor="reg-role" className="sr-only">Tipo de cuenta</label>
              <Store size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
              <select
                id="reg-role"
                name="role"
                className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 pl-10 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                value={formData.role}
                onChange={handleChange}
              >
                <option value="ADMIN">Soy Empresa (Vendedor)</option>
                <option value="CLIENT">Soy Cliente (Comprador)</option>
              </select>
            </div>

            {error && (
              <div className="w-full bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-start gap-3 text-left text-sm animate-in fade-in slide-in-from-bottom-1">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span className="font-medium leading-tight">{error}</span>
              </div>
            )}

            <Button type="submit" className="rounded-full w-full py-4 font-bold shadow-lg bg-orange-600 hover:bg-orange-700 transition-transform active:scale-95 text-white" disabled={loading}>
              {loading ? 'Creando...' : 'Registrarse'}
            </Button>
          </form>
        </div>

        {/* 2. FORMULARIO DE INICIO DE SESIÓN / RECUPERACIÓN */}
        <div className={cn(
          "absolute flex flex-col items-center justify-center p-8 bg-white transition-all duration-700 ease-in-out w-full md:w-1/2",
          // Mobile: Arriba (top-0) | Desktop: Izquierda (top-0)
          "h-1/2 top-0 md:h-full md:top-0",

          // Animación
          isSignUp ? "opacity-0 z-0" : "opacity-100 z-20",
        )}>
          {!isRecovery ? (
            <form className="w-full flex flex-col items-center text-center space-y-6" onSubmit={(e) => handleSubmit(e, 'login')} noValidate>
              {/* BADGE FASE BETA */}
              <div className="inline-flex items-center gap-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border border-blue-200 dark:border-blue-800/50">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Plataforma en Fase Beta
              </div>
              <h2 className="font-bold text-2xl md:text-3xl text-secondary mb-2">Iniciar Sesión</h2>
              <span className="text-sm text-slate-400 mb-4">Bienvenido de nuevo a Dilo</span>

              <div className="w-full relative">
                <label htmlFor="login-email" className="sr-only">Correo Electrónico</label>
                <Mail size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
                <Input id="login-email" name="email" type="email" placeholder="Correo Electrónico" className="pl-10 bg-slate-50 border-slate-200 py-6" value={formData.email} onChange={handleChange} />
              </div>
              <div className="w-full relative">
                <label htmlFor="login-password" className="sr-only">Contraseña</label>
                <Lock size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
                <Input id="login-password" name="password" type="password" placeholder="Contraseña" className="pl-10 bg-slate-50 border-slate-200 py-6" value={formData.password} onChange={handleChange} />
              </div>

              <button type="button" onClick={() => setIsRecovery(true)} className="text-orange-600 text-xs font-bold hover:underline">¿Olvidaste tu contraseña?</button>

              {error && (
                <div className="w-full bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-start gap-3 text-left text-sm animate-in fade-in slide-in-from-bottom-1">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span className="font-medium leading-tight">{error}</span>
                </div>
              )}

              <Button type="submit" className="rounded-full w-full py-6 font-bold shadow-lg bg-secondary hover:bg-blue-900 transition-transform active:scale-95 text-white" disabled={loading}>
                {loading ? 'Verificando...' : 'Ingresar'}
              </Button>
            </form>
          ) : (
            <form className="w-full flex flex-col items-center text-center space-y-6" onSubmit={handleRecovery} noValidate>
              <h2 className="font-bold text-2xl md:text-3xl text-secondary mb-2">Recuperar Contraseña</h2>
              <span className="text-sm text-slate-400 mb-4">Te enviaremos un enlace a tu correo</span>

              <div className="w-full relative">
                <label htmlFor="recovery-email" className="sr-only">Tu Correo Registrado</label>
                <Mail size={18} className="absolute left-3 top-3 text-slate-400" aria-hidden="true" />
                <Input id="recovery-email" name="email" type="email" placeholder="Tu Correo Registrado" className="pl-10 bg-slate-50 border-slate-200 py-6" value={formData.email} onChange={handleChange} />
              </div>

              {error && (
                <div className="w-full bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-start gap-3 text-left text-sm animate-in fade-in slide-in-from-bottom-1">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span className="font-medium leading-tight">{error}</span>
                </div>
              )}

              <Button type="submit" className="rounded-full w-full py-6 font-bold shadow-lg bg-orange-600 hover:bg-orange-700 transition-transform active:scale-95 text-white" disabled={loading}>
                {loading ? 'Enviando...' : 'Enviar Enlace'}
              </Button>

              <button type="button" onClick={() => setIsRecovery(false)} className="text-slate-400 text-xs font-bold hover:text-slate-600">Volver a Login</button>
            </form>
          )}
        </div>

        {/* 3. OVERLAY ANIMADO (EL PANEL DESLIZANTE) */}
        <div className={cn(
          "absolute overflow-hidden transition-all duration-700 ease-in-out z-50",
          // -- ESTILOS MÓVIL (Vertical) --
          "w-full h-1/2 left-0",
          isSignUp ? "top-0 rounded-b-[60px]" : "top-1/2 rounded-t-[60px]",

          // -- ESTILOS ESCRITORIO (Horizontal) --
          "md:top-0 md:h-full md:w-1/2",
          isSignUp ? "md:left-0 md:rounded-r-[100px] md:rounded-l-none" : "md:left-1/2 md:rounded-l-[100px] md:rounded-t-none md:rounded-b-none"
        )}>
          <div className={cn(
            "bg-gradient-to-tr from-orange-500 to-red-600 text-white relative h-[200%] w-full md:h-full md:w-[200%] transform transition-transform duration-700 ease-in-out flex flex-col md:flex-row items-center justify-center",

            // ANIMACIÓN
            // Fix: Usamos !translate-y-0 en desktop para asegurar que no hereda el -50% de mobile
            isSignUp
              ? "translate-y-0 md:translate-x-0 md:!translate-y-0"
              : "-translate-y-1/2 md:-translate-x-1/2 md:!translate-y-0"
          )}>

            {/* PANEL A: "Bienvenido de nuevo" (Visible cuando estás en Registro) */}
            <div className="flex flex-col items-center justify-center w-full h-1/2 md:w-1/2 md:h-full px-10 text-center space-y-4">
              <h2 className="font-bold text-3xl md:text-4xl">¡Hola de nuevo!</h2>
              <p className="font-light text-sm md:text-lg opacity-90">¿Ya tienes cuenta? Inicia sesión para continuar.</p>
              <button
                onClick={() => setIsSignUp(false)}
                className="border-2 border-white text-white rounded-full px-8 py-2 font-bold text-xs tracking-wider uppercase transition-all hover:bg-white hover:text-orange-500 flex items-center gap-2"
              >
                Ingresar <ArrowRight size={16} className="hidden md:block" /> <ArrowLeft size={16} className="md:hidden" />
              </button>
            </div>

            {/* PANEL B: "Hola Amigo" (Visible cuando estás en Login) */}
            <div className="flex flex-col items-center justify-center w-full h-1/2 md:w-1/2 md:h-full px-10 text-center space-y-4">
              <h2 className="font-bold text-3xl md:text-4xl">¡Hola, Amigo!</h2>
              <p className="font-light text-sm md:text-lg opacity-90">¿Eres nuevo? Registra tu cuenta y comienza el viaje.</p>
              <button
                onClick={() => setIsSignUp(true)}
                className="border-2 border-white text-white rounded-full px-8 py-2 font-bold text-xs tracking-wider uppercase transition-all hover:bg-white hover:text-orange-500 flex items-center gap-2"
              >
                Registrarse <ArrowLeft size={16} className="hidden md:block" /> <ArrowRight size={16} className="md:hidden" />
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}