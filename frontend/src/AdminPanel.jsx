import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import axios from 'axios';
import iziToast from 'izitoast';
import { Building2, LayoutDashboard, CheckCircle, ArrowLeft, ClipboardList, Settings, Clock, CheckSquare, ChefHat, LogOut, Smartphone, Bot, Code, Menu, X, Copy, Plus, Trash2, Store, Power, BarChart, Utensils, Pencil, Palette, ChevronLeft, ChevronRight, Bell, Eye, User, MapPin, Phone, CreditCard, HelpCircle, MessageCircle, Users, Sparkles, Sun, Moon, Download, TrendingUp, Camera, ImageIcon, Crown, Zap, Lock, Star, Link2, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import QRCodeLib from "react-qr-code";
const QRCode = QRCodeLib.default || QRCodeLib;

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { SimpleDialog } from "@/components/ui/simple-dialog"
import MapComponent from "@/components/MapComponent"
import OperationsBoard from "./components/OperationsBoard"
import OrderDetailModal from "./components/OrderDetailModal"
import MagicSetup from "./components/MagicSetup"
import PricingSection from "./components/Billing/PricingSection"
import { openWompiCheckout } from "./utils/wompiUtils"
import { cn } from "@/lib/utils"
import PageMeta from './components/PageMeta'

const SalesCharts = lazy(() => import('./components/SalesCharts'))

// --- DEFAULT SCHEDULE ---
const defaultSchedule = {
  Monday: { isOpen: true, start: "09:00", end: "18:00" },
  Tuesday: { isOpen: true, start: "09:00", end: "18:00" },
  Wednesday: { isOpen: true, start: "09:00", end: "18:00" },
  Thursday: { isOpen: true, start: "09:00", end: "18:00" },
  Friday: { isOpen: true, start: "09:00", end: "18:00" },
  Saturday: { isOpen: true, start: "10:00", end: "22:00" },
  Sunday: { isOpen: false, start: "10:00", end: "18:00" }
};

const DAYS_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const EMOJI_PRESETS = [
  // Comida
  '🍔', '🍕', '🌮', '🌯', '🍳', '🥗', '🍣', '🍜', '🍝', '🥩',
  '🍗', '🥞', '🍰', '🧁', '🍩', '🍦',
  // Bebidas
  '☕', '🧃', '🍺', '🍷', '🥤', '🍹',
  // Servicios
  '💇', '💆', '💅', '🧘', '🏋️',
  // Salud
  '🩺', '💉', '💊', '🦷',
  // Hospedaje
  '🏨', '🛏️', '🌄',
  // General
  '📦', '📱', '💻', '🎫', '⭐', '🌟', '💎', '🎁', '🛠️', '🚗'
];

export default function AdminPanel() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(localStorage.getItem('adminActiveTab') || 'dashboard');
  const [businesses, setBusinesses] = useState([]);
  const [selectedBizId, setSelectedBizId] = useState(null);

  /* EDIT MODAL TABS STATE */
  const [activeEditTab, setActiveEditTab] = useState('general'); // 'general' | 'rules' | 'schedule' | 'products'
  const [orders, setOrders] = useState([]);
  const [formData, setFormData] = useState({ name: '', category: 'RESTAURANTE', context_text: '', file: null });
  const [status, setStatus] = useState('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [products, setProducts] = useState([]);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productImageFile, setProductImageFile] = useState(null);
  const [productImagePreview, setProductImagePreview] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [pdfError, setPdfError] = useState(null);
  const [dateFilter, setDateFilter] = useState('all');
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(null);

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);


  const [metrics, setMetrics] = useState({
    sales_today: 0,
    bookings_tomorrow: 0,
    conversations_used: 0,
    is_bot_active: true
  });


  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ average: 0, count: 0 });
  const [broadcasts, setBroadcasts] = useState([]);
  const [dismissedBroadcasts, setDismissedBroadcasts] = useState(() => {
    const saved = localStorage.getItem('dilo_dismissed_broadcasts');
    try { return saved ? JSON.parse(saved) : []; } catch { return []; }
  });

  // Dark Mode State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('dilo_admin_dark');
    return saved === 'true';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('dilo_admin_dark', isDarkMode);
  }, [isDarkMode]);

  // Tab animation key (forces re-mount for entrance animation)
  const [tabKey, setTabKey] = useState(0);
  const switchTab = (tab) => {
    if (status === 'loading') return; // Bloquear navegación mientras la IA procesa
    setActiveTab(tab);
    setTabKey(k => k + 1);
    setIsSidebarOpen(false);
  };

  // Support Ticket State
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [sendingSupport, setSendingSupport] = useState(false);

  const handleSendSupport = async () => {
    if (!supportSubject.trim() || !supportMessage.trim()) {
      iziToast.warning({ title: 'Campos requeridos', message: 'Escribe un asunto y un mensaje' });
      return;
    }
    setSendingSupport(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/support`, {
        subject: supportSubject,
        message: supportMessage,
        business_id: selectedBizId || null,
      });
      iziToast.success({ title: '¡Enviado!', message: 'Tu reporte fue recibido. Te responderemos pronto.' });
      setSupportSubject('');
      setSupportMessage('');
      setIsSupportOpen(false);
    } catch (_err) {
      iziToast.error({ title: 'Error', message: 'No se pudo enviar el reporte' });
    } finally {
      setSendingSupport(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/reviews`);
      setReviews(res.data.reviews);
      setReviewStats({
        average: res.data.average_rating,
        count: res.data.total_reviews
      });
    } catch (err) {
      console.error("Error fetching reviews", err);
    }
  };

  useEffect(() => {
    if (activeTab === 'reviews' && selectedBizId) {
      fetchReviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, selectedBizId]);

  // Use environment variable for API URL or fallback to localhost
  const API_URL = import.meta.env.VITE_API_URL || '';

  const [isEditBusinessOpen, setIsEditBusinessOpen] = useState(false);
  const [editBizData, setEditBizData] = useState({ name: '', category: '' });

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editProfileData, setEditProfileData] = useState({ name: '', password: '' });


  const ruleCounter = React.useRef(0);
  const newRuleId = () => `rule_${++ruleCounter.current}`;
  const [rulesList, setRulesList] = useState([{ id: 'rule_0', value: '' }]);
  // Track whether rules have been initialized for the current modal open, to avoid overwriting live edits
  const _rulesInitialized = React.useRef(false);

  /* MAGIC IMPORT STATE */
  const [isMagicImportOpen, setIsMagicImportOpen] = useState(false);
  const [magicImportType, setMagicImportType] = useState('text'); // 'text' | 'pdf'
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  /* PDF SAFETY WARNING STATE */
  const [isPdfWarningOpen, setIsPdfWarningOpen] = useState(false);
  const [pdfWarningMessage, setPdfWarningMessage] = useState('');
  const fetchBroadcasts = React.useCallback(() => {
    axios.get(`${import.meta.env.VITE_API_URL}/api/broadcasts`)
      .then(res => setBroadcasts(Array.isArray(res.data) ? res.data : []))
      .catch(() => setBroadcasts([]));
  }, []);

  /* WHATSAPP CONFIG STATE */
  const [waConfig, setWaConfig] = useState(null);
  const [waForm, setWaForm] = useState({ phone_id: '', token: '', verify_token: '', enabled: false });
  const [isSavingWa, setIsSavingWa] = useState(false);

  /* TELEGRAM CONFIG STATE */
  const [tgConfig, setTgConfig] = useState(null);
  const [tgForm, setTgForm] = useState({ token: '', enabled: false });
  const [isSavingTg, setIsSavingTg] = useState(false);

  const fetchWaConfig = async () => {
    if (!selectedBizId) return;
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/whatsapp`);
      setWaConfig(res.data);
      setWaForm({
        phone_id: res.data.whatsapp_phone_id || '',
        token: '', // Never populate token for security, let user overwrite or leave empty
        verify_token: res.data.whatsapp_verify_token || '',
        enabled: res.data.whatsapp_enabled || false
      });
    } catch (err) {
      if (err.response?.status !== 403) {
        console.error("Error fetching WA config:", err);
      }
    }
  };

  const saveWaConfig = async () => {
    setIsSavingWa(true);
    try {
      // Si está habilitado, exigimos todos los campos excepto si ya tienen token guardado (has_token) y el input está vacío
      if (waForm.enabled) {
        if (!waForm.phone_id || (!waForm.token && !waConfig?.has_token) || !waForm.verify_token) {
          iziToast.error({ title: 'Error', message: 'Llena todos los campos para activar WhatsApp.' });
          setIsSavingWa(false);
          return;
        }
      }
      const res = await axios.put(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/whatsapp`, waForm);
      iziToast.success({ title: 'Éxito', message: res.data.message });
      fetchWaConfig();
    } catch (err) {
      iziToast.error({ title: 'Error', message: err.response?.data?.error || 'Error al guardar WhatsApp.' });
    }
    setIsSavingWa(false);
  };

  const fetchTgConfig = async () => {
    if (!selectedBizId) return;
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/telegram`);
      setTgConfig(res.data);
      setTgForm({ token: '', enabled: res.data.telegram_enabled || false });
    } catch (err) {
      if (err.response?.status !== 403) {
        console.error("Error fetching Telegram config:", err);
      }
    }
  };

  const saveTgConfig = async () => {
    setIsSavingTg(true);
    try {
      if (tgForm.enabled && !tgForm.token && !tgConfig?.has_token) {
        iziToast.error({ title: 'Error', message: 'El Bot Token es obligatorio para activar Telegram.' });
        setIsSavingTg(false);
        return;
      }
      const res = await axios.put(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/telegram`, tgForm);
      iziToast.success({ title: 'Éxito', message: res.data.message });
      fetchTgConfig();
    } catch (err) {
      iziToast.error({ title: 'Error', message: err.response?.data?.error || 'Error al guardar Telegram.' });
    }
    setIsSavingTg(false);
  };

  useEffect(() => {
    document.body.className = "bg-slate-50"

    axios.get(`${import.meta.env.VITE_API_URL}/api/my-businesses`)
      .then(res => {
        const list = Array.isArray(res.data) ? res.data : [];
        setBusinesses(list);
        if (list.length > 0) setSelectedBizId(list[0].id);
      })
      .catch(() => setBusinesses([]));
    // Fetch active broadcasts al montar
    fetchBroadcasts();
  }, [fetchBroadcasts]);

  useEffect(() => {
    localStorage.setItem('adminActiveTab', activeTab);
    // Recargar broadcasts al navegar a la tab de notificaciones
    if (activeTab === 'notifications') fetchBroadcasts();
    if (activeTab === 'whatsapp') fetchWaConfig();
    if (activeTab === 'telegram') fetchTgConfig();
  }, [activeTab, fetchBroadcasts, selectedBizId]);

  // M5 SEO: handled by PageMeta component in JSX (React 19 native metadata hoisting)

  useEffect(() => {
    localStorage.setItem('dilo_dismissed_broadcasts', JSON.stringify(dismissedBroadcasts));
  }, [dismissedBroadcasts]);


  useEffect(() => {
    if (!isEditBusinessOpen) {
      // Modal cerrado: resetear flag para la próxima apertura
      _rulesInitialized.current = false;
      return;
    }
    if (activeEditTab === 'rules' && !_rulesInitialized.current) {
      // Solo parsear UNA VEZ por apertura del modal
      _rulesInitialized.current = true;
      const source = editBizData.context_text || '';
      if (source) {
        const split = source.split(/\n+/)
          .map(line => line.replace(/^[-•*]\s*/, '').trim())
          .filter(line => line.length > 0);
        const withIds = split.map((text) => ({ id: newRuleId(), value: text }));
        setRulesList(withIds.length > 0 ? withIds : [{ id: newRuleId(), value: '' }]);
      } else {
        setRulesList([{ id: newRuleId(), value: '' }]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEditTab, isEditBusinessOpen]);

  const updateRulesParams = (newRules) => {
    setRulesList(newRules);
    // Sync back to context_text
    const joined = newRules.filter(r => r.value.trim()).map(r => `- ${r.value}`).join('\n');
    setEditBizData(prev => ({ ...prev, context_text: joined }));
  };

  const handleRuleChange = (index, val) => {
    const newRules = rulesList.map((r, i) => i === index ? { ...r, value: val } : r);
    updateRulesParams(newRules);
  };

  const addRule = () => updateRulesParams([...rulesList, { id: newRuleId(), value: '' }]);

  const removeRule = (index) => {
    const newRules = rulesList.filter((_, i) => i !== index);
    updateRulesParams(newRules.length ? newRules : [{ id: newRuleId(), value: '' }]);
  };

  const fetchProducts = () => {
    if (!selectedBizId) return;
    axios.get(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/products`)
      .then(res => setProducts(res.data))
      .catch(err => console.log("Error fetching products", err));
  };

  useEffect(() => {
    if (!selectedBizId) return;

    // A10: reset product modal state when switching businesses
    setEditingProduct(null);
    setIsProductModalOpen(false);
    setProductImageFile(null);
    setProductImagePreview(null);
    setProductToDelete(null);

    // M3: AbortController cancels in-flight requests on business switch or unmount
    const ctrl = new AbortController();
    const { signal } = ctrl;

    const fetchOrders = () => {
      axios.get(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/orders`, { signal })
        .then(res => setOrders(Array.isArray(res.data) ? res.data : []))
        .catch(err => {
          if (!axios.isCancel(err)) {
            console.error(err);
            iziToast.error({ title: 'Error', message: 'No se pudieron cargar los pedidos.' });
          }
        });
    };

    const fetchMetrics = () => {
      axios.get(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/metrics`, { signal })
        .then(res => setMetrics(res.data || { sales_today: 0, bookings_tomorrow: 0, conversations_used: 0, is_bot_active: true }))
        .catch(err => {
          if (!axios.isCancel(err)) {
            console.log("Error fetching metrics", err);
            iziToast.warning({ title: 'Alerta', message: 'No se cargaron las métricas.' });
          }
        });
    };

    fetchOrders();
    fetchProducts();
    fetchMetrics();
    const interval = setInterval(() => {
      if (!document.hidden) { fetchOrders(); fetchMetrics(); }
    }, 15000);

    return () => { clearInterval(interval); ctrl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBizId]);

  const toggleBot = async () => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/toggle-bot`);
      setMetrics(prev => ({ ...prev, is_bot_active: res.data.is_active }));
      iziToast.success({ title: 'Éxito', message: `Bot ${res.data.is_active ? 'ACTIVADO' : 'DESACTIVADO'}`, position: 'topRight' });
    } catch (_err) { iziToast.error({ title: 'Error', message: 'No se pudo cambiar estado del bot', position: 'topRight' }); }
  };

  const changeStatus = async (orderId, newStatus) => {
    // Optimistic update — revert on error so the UI stays consistent
    const previousOrders = orders;
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    try {
      await axios.put(`${import.meta.env.VITE_API_URL}/api/orders/${orderId}/status`, { status: newStatus });
    } catch (_err) {
      setOrders(previousOrders);
      iziToast.error({ title: 'Error', message: 'Error actualizando estado', position: 'topRight' });
    }
  };

  const performLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('adminActiveTab');
    navigate('/login');
  };

  /* PRODUCT MANAGEMENT */
  const handleSaveProduct = async () => {
    const isSuporteBiz = editBizData?.category === 'SOPORTE';
    if (!editingProduct?.name) return iziToast.error({ title: 'Error', message: 'El nombre es requerido' });
    if (!isSuporteBiz && !editingProduct?.price) return iziToast.error({ title: 'Error', message: 'Nombre y precio requeridos' });

    try {
      if (editingProduct.id) {
        await axios.put(`${import.meta.env.VITE_API_URL}/api/products/${editingProduct.id}`, {
          name: editingProduct.name,
          price: isSuporteBiz ? 0 : parseFloat(editingProduct.price),
          description: editingProduct.description,
          icon: editingProduct.icon || '📦',
          image_url: editingProduct.image_url,
          is_visible: editingProduct.is_visible !== false
        });
        // Upload image if a new file was selected
        if (productImageFile) {
          const formData = new FormData();
          formData.append('image', productImageFile);
          const imgRes = await axios.post(`${import.meta.env.VITE_API_URL}/api/products/${editingProduct.id}/image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
          editingProduct.image_url = imgRes.data.image_url;
        }
        setProducts(prev => prev.map(p => p.id === editingProduct.id ? editingProduct : p));
        iziToast.success({ title: 'Éxito', message: isSuporteBiz ? 'FAQ actualizada' : 'Producto actualizado' });
      } else {
        const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/products`, {
          name: editingProduct.name,
          price: isSuporteBiz ? 0 : parseFloat(editingProduct.price),
          description: editingProduct.description || '',
          icon: editingProduct.icon || '📦'
        });
        // Upload image if selected
        if (productImageFile && res.data.product?.id) {
          const formData = new FormData();
          formData.append('image', productImageFile);
          try {
            const imgRes = await axios.post(`${import.meta.env.VITE_API_URL}/api/products/${res.data.product.id}/image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            res.data.product.image_url = imgRes.data.image_url;
          } catch (_imgErr) { /* Image upload is optional, product was already created */ }
        }
        setProducts(prev => [...prev, res.data.product]);
        iziToast.success({ title: 'Éxito', message: isSuporteBiz ? 'FAQ creada' : 'Producto creado' });
      }

      setIsProductModalOpen(false);
      setEditingProduct(null);
      setProductImageFile(null);
      setProductImagePreview(null);
    } catch (err) {
      console.error(err);
      iziToast.error({ title: 'Error', message: 'No se pudo guardar el producto' });
    }
  };



  const handleDeleteProduct = (product) => {
    setProductToDelete(product);
  };

  const showAlert = (title, message, type = 'info') => {
    if (type === 'error') {
      iziToast.error({ title, message, position: 'topRight' });
    } else if (type === 'success') {
      iziToast.success({ title, message, position: 'topRight' });
    } else {
      iziToast.info({ title, message, position: 'topRight' });
    }
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/products/${productToDelete.id}`);
      setProducts(prev => prev.filter(p => p.id !== productToDelete.id));
      setProductToDelete(null);
      showAlert("Eliminado", "Producto eliminado correctamente", "success");
    } catch (_err) { showAlert("Error", "No se pudo eliminar el producto.", "error"); }
  };

  const _handleDeleteOrder = (order) => {
    setOrderToDelete(order);
  };

  const confirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/orders/${orderToDelete.id}`);
      setOrders(prev => prev.filter(o => o.id !== orderToDelete.id));
      setOrderToDelete(null);
    } catch (_err) {
      showAlert("Permiso Denegado", "No se pudo eliminar la orden. Verifica tus permisos.", "error");
    }
  };

  const handleMagicImport = async () => {
    const form = new FormData();
    if (magicImportType === 'text') {
      if (!importText.trim()) return iziToast.warning({ title: 'Atención', message: 'Escribe el texto del menú' });
      const blob = new Blob([importText], { type: 'text/plain' });
      form.append('file', blob, 'menu_text.txt');
    } else {
      if (!importFile) return iziToast.warning({ title: 'Atención', message: 'Sube un archivo PDF' });
      form.append('file', importFile);
    }

    setIsImporting(true); // START LOADING

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/magic-import`, form);

      iziToast.success({
        title: 'Importación Exitosa',
        message: res.data.message || 'Productos agregados correctamente'
      });

      // Refresh products
      fetchProducts();
      setIsMagicImportOpen(false);
      setImportText('');
      setImportFile(null);

    } catch (err) {
      console.error(err);
      iziToast.error({
        title: 'Error de Importación',
        message: err.response?.data?.error || 'No se pudo procesar el menú'
      });
    } finally {
      setIsImporting(false); // STOP LOADING
    }
  };

  const handleMagicCreate = async (childFormData, isForce = false) => {
    setStatus('loading');

    const data = new FormData();
    data.append('name', childFormData.name);
    data.append('category', childFormData.category);
    data.append('menu_text', childFormData.menu_text || '');
    data.append('rules_text', childFormData.rules_text || '');
    if (childFormData.address) data.append('address', childFormData.address);
    if (childFormData.latitude) data.append('latitude', childFormData.latitude);
    if (childFormData.longitude) data.append('longitude', childFormData.longitude);
    if (childFormData.schedule) data.append('schedule', JSON.stringify(childFormData.schedule));
    if (childFormData.timezone) data.append('timezone', childFormData.timezone);
    if (childFormData.currency_code) data.append('currency_code', childFormData.currency_code);
    if (childFormData.currency_symbol) data.append('currency_symbol', childFormData.currency_symbol);

    if (childFormData.file_menu) data.append('file_menu', childFormData.file_menu);
    if (childFormData.file_rules) data.append('file_rules', childFormData.file_rules);
    if (childFormData.manual_products && childFormData.manual_products.length > 0) {
      data.append('products', JSON.stringify(childFormData.manual_products));
    }

    if (childFormData.file) data.append('file', childFormData.file);

    if (isForce) data.append('force_create', 'true');

    try {
      const resSetup = await axios.post(`${import.meta.env.VITE_API_URL}/api/setup`, data, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });

      setStatus('success');
      setUploadProgress(0);
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/my-businesses`);
      setBusinesses(res.data);

      if (resSetup.data.business && resSetup.data.business.id) {
        setSelectedBizId(resSetup.data.business.id);
        setProducts(resSetup.data.products || []);
      }

      if (resSetup.data.products_extracted === false || (resSetup.data.products || []).length === 0) {
        iziToast.success({ title: '¡Negocio Creado! ✨', message: 'Tu negocio está listo. La IA no pudo extraer productos del PDF — puedes agregarlos manualmente en la pestaña Productos.', position: 'topRight', timeout: 8000 });
      } else {
        iziToast.success({ title: '¡Negocio Mágico Creado! ✨', message: `Tu menú fue importado exitosamente. ${(resSetup.data.products || []).length} productos detectados.`, position: 'topRight' });
      }
    } catch (err) {
      if (err.response && err.response.status === 409 && err.response.data.warnings) {
        // PDF image detection handling
        const warnings = err.response.data.warnings;
        let msg = "Hemos detectado que el PDF subido parece ser una imagen (o tiene muy poco texto).";
        if (warnings.includes("MENU_IMAGE")) msg += "\n- El PDF del MENÚ no tiene texto legible.";
        if (warnings.includes("RULES_IMAGE")) msg += "\n- El PDF de las REGLAS no tiene texto legible.";

        msg += "\n\nLa IA no podrá leerlo. ¿Deseas continuar de todos modos sin esa información?";

        setPdfWarningMessage(msg);
        setPendingCreationData(childFormData);
        setIsPdfWarningOpen(true);
        setStatus('idle');
        return;
      }

      console.error(err);
      setStatus('error');
      setUploadProgress(0);
      const msg = err.response?.data?.error || "Error creando negocio. Intenta de nuevo.";
      iziToast.error({ title: "Error al Crear", message: msg, position: 'topRight' });
    }
  };

  const confirmForceCreate = () => {
    if (pendingCreationData) {
      setIsPdfWarningOpen(false);
      handleMagicCreate(pendingCreationData, true);
    }
  };

  const _handleCreate = async (e) => {
    e.preventDefault();
    setStatus('loading');

    const data = new FormData();
    data.append('name', formData.name);
    data.append('category', formData.category);
    data.append('context_text', formData.context_text);
    if (formData.file) {
      data.append('file', formData.file);
    }

    try {
      const resSetup = await axios.post(`${import.meta.env.VITE_API_URL}/api/setup`, data, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });

      setStatus('success');
      setUploadProgress(0);
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/my-businesses`);
      setBusinesses(res.data);

      if (resSetup.data.business && resSetup.data.business.id) {
        setSelectedBizId(resSetup.data.business.id);
        setProducts(resSetup.data.products || []);
      }

      showAlert("¡Negocio Mágico Creado! ✨", "Tu menú ha sido importado exitosamente. Revisa los productos en la tabla.", "success");
      setFormData({ name: '', category: 'RESTAURANTE', context_text: '', file: null });
      setActiveTab('setup');

    } catch (err) {
      console.error(err);
      setStatus('error');
      setUploadProgress(0);
      const msg = err.response?.data?.error || "Error creando negocio. Intenta de nuevo.";
      showAlert("Error al Crear", msg, "error");
    }
  };

  const handleCreateManualProduct = async () => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/business/${selectedBizId}/products`, {
        name: "Nuevo Item",
        price: 0
      });
      const newProduct = res.data.product;
      setProducts(prev => [newProduct, ...prev]);
      setEditingProduct(newProduct);
    } catch (_err) {
      iziToast.error({ title: 'Error', message: 'Error al crear producto. Asegúrate de ser el dueño.', position: 'topRight' });
    }
  };

  const openEditBusinessModal = () => {
    const biz = businesses.find(b => b.id === selectedBizId);
    if (biz) {
      setEditBizData({
        name: biz.name,
        category: biz.category,
        address: biz.address || '',
        latitude: biz.latitude,
        longitude: biz.longitude,
        delivery_radius_km: biz.delivery_radius_km || 5,
        context_text: biz.raw_context || biz.context_text || '',
        schedule: (() => {
          if (!biz.schedule) return defaultSchedule;
          if (typeof biz.schedule !== 'string') return biz.schedule;
          try { return JSON.parse(biz.schedule); } catch { return defaultSchedule; }
        })(),
        brand_color: biz.brand_color || '#F97316',
        logo_url: biz.logo_url || '',
        timezone: biz.timezone || 'America/Bogota',
        currency_code: biz.currency_code || 'COP',
        currency_symbol: biz.currency_symbol || '$'
      });
      setLogoFile(null);
      setLogoPreview(null);
      setIsEditBusinessOpen(true);
    } else {
      iziToast.error({ title: 'Error', message: 'No se encontró el negocio seleccionado', position: 'topRight' });
    }
  };

  const handleUpdateBusiness = async (e) => {
    if (e) e.preventDefault();



    if (editBizData.category === 'RESTAURANTE' && !editBizData.latitude) {
      iziToast.warning({ title: 'Ubicación Requerida', message: 'Los restaurantes deben tener ubicación para gestionar domicilios.', position: 'topRight' });
      return;
    }


    if (editBizData.delivery_radius_km < 1) {
      iziToast.warning({ title: 'Cuidado', message: 'El radio de cobertura es muy pequeño (<1km).', position: 'topRight' });
    }

    try {
      let finalLogoUrl = editBizData.logo_url;
      if (logoFile) {
        const formData = new FormData();
        formData.append('logo', logoFile);
        const imgRes = await axios.post(
          `${import.meta.env.VITE_API_URL}/api/businesses/${selectedBizId}/logo`,
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        finalLogoUrl = imgRes.data.logo_url;
        setLogoFile(null);
        setLogoPreview(null);
      }
      const payload = { ...editBizData, logo_url: finalLogoUrl };
      await axios.put(`${import.meta.env.VITE_API_URL}/api/businesses/${selectedBizId}`, payload);
      // Sincronizar raw_context en el estado local para que la próxima apertura del modal lea el valor actualizado
      setBusinesses(prev => prev.map(b => b.id === selectedBizId ? { ...b, ...payload, raw_context: payload.context_text } : b));
      setEditBizData(prev => ({ ...prev, logo_url: finalLogoUrl }));
      setIsEditBusinessOpen(false);
      iziToast.success({ title: 'Actualizado', message: 'Información del negocio actualizada.', position: 'topRight' });
    } catch (_err) {
      iziToast.error({ title: 'Error', message: 'No se pudo actualizar el negocio.', position: 'topRight' });
    }
  };

  const openEditProfileModal = () => {
    axios.get(`${import.meta.env.VITE_API_URL}/api/profile`)
      .then(res => {
        setEditProfileData({ name: res.data.name || '', password: '', confirmPassword: '' });
        setIsEditProfileOpen(true);
      })
      .catch(err => {
        console.error(err);
        iziToast.warning({ title: 'Aviso', message: 'No se pudo cargar tu información. ¿Backend iniciado?', position: 'topRight' });

        setEditProfileData({ name: '', password: '', confirmPassword: '' });
        setIsEditProfileOpen(true);
      });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    if (editProfileData.password && editProfileData.password !== editProfileData.confirmPassword) {
      iziToast.warning({ title: 'Error', message: 'Las contraseñas no coinciden', position: 'topRight' });
      return;
    }

    try {
      const payload = {};
      if (editProfileData.name) payload.name = editProfileData.name;
      if (editProfileData.password) {
        payload.password = editProfileData.password;
        payload.confirm_password = editProfileData.confirmPassword;
      }

      await axios.put(`${import.meta.env.VITE_API_URL}/api/profile`, payload);
      setIsEditProfileOpen(false);
      iziToast.success({ title: 'Éxito', message: 'Perfil actualizado.', position: 'topRight' });
    } catch (_err) {
      iziToast.error({ title: 'Error', message: 'No se pudo actualizar el perfil.', position: 'topRight' });
    }
  };

  const _getStatusColor = (status) => {
    switch (status) {
      case 'CONFIRMADO': return "bg-blue-100 text-blue-700 border-blue-200";
      case 'PREPARANDO': return "bg-orange-100 text-orange-700 border-orange-200";
      case 'ENTREGADO': return "bg-green-100 text-green-700 border-green-200";
      default: return "bg-slate-100 text-slate-500 border-slate-200";
    }
  };

  const getEmbedSnippet = () => {
    if (!selectedBizId) return "Selecciona un negocio primero.";
    const scriptUrl = `${window.location.origin}/widget.js`;

    return `
<!-- DILO CHATBOT WIDGET -->
<script src="${scriptUrl}" data-business-id="${selectedBizId}"></script>
<!-- END DILO WIDGET -->
    `.trim();
  };

  const getDirectLink = () => {
    if (!selectedBizId) return "";
    return `${window.location.origin}/embed/${selectedBizId}`;
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(getEmbedSnippet());
    iziToast.success({ title: 'Copiado', message: '¡Código copiado al portapapeles!', position: 'topRight' });
  };

  // --- MEMOIZED ENTERPRISE ANALYTICS ---
  const enterpriseStats = useMemo(() => {
    if (!orders || orders.length === 0) return null;
    const customerCounts = {};
    orders.forEach(o => {
      if (o.customer_phone) customerCounts[o.customer_phone] = (customerCounts[o.customer_phone] || 0) + 1;
    });
    const totalCust = Object.keys(customerCounts).length;
    const returning = Object.values(customerCounts).filter(c => c > 1).length;
    const retentionRate = totalCust ? Math.round((returning / totalCust) * 100) : 0;

    const hourCounts = new Array(24).fill(0);
    orders.forEach(o => {
      const d = new Date((o.date || '').replace(' ', 'T'));
      if (!isNaN(d)) hourCounts[d.getHours()]++;
    });
    const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
    const peakHourStr = `${peakHour}:00 - ${peakHour + 1}:00`;

    const confirmedOrders = orders.filter(o => o.status === 'CONFIRMADO' || o.status === 'COMPLETADO' || o.status === 'ENTREGADO').length;
    const totalOrders = orders.filter(o => o.status !== 'CANCELADO').length;
    const aiEfficacy = totalOrders > 0 ? Math.round((confirmedOrders / totalOrders) * 100) : null;

    // Revenue by order type
    const revenueByType = { ORDER: 0, BOOKING: 0, QUOTE: 0, LEAD: 0 };
    orders.forEach(o => {
      if (o.status !== 'CANCELADO') revenueByType[o.type] = (revenueByType[o.type] || 0) + (o.total_amount || 0);
    });

    // Month-over-month comparison
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    let thisMonthRevenue = 0, lastMonthRevenue = 0;
    let thisMonthOrders = 0, lastMonthOrders = 0;
    orders.forEach(o => {
      if (o.status === 'CANCELADO') return;
      const d = new Date((o.date || '').replace(' ', 'T'));
      if (isNaN(d)) return;
      if (d >= thisMonthStart) { thisMonthRevenue += (o.total_amount || 0); thisMonthOrders++; }
      else if (d >= lastMonthStart && d <= lastMonthEnd) { lastMonthRevenue += (o.total_amount || 0); lastMonthOrders++; }
    });
    const revenueGrowth = lastMonthRevenue > 0
      ? Math.round(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100)
      : null;
    const ordersGrowth = lastMonthOrders > 0
      ? Math.round(((thisMonthOrders - lastMonthOrders) / lastMonthOrders) * 100)
      : null;

    // Top 5 products from items_summary parsing
    const productCounts = {};
    orders.forEach(o => {
      if (!o.items_summary || o.status === 'CANCELADO') return;
      // items_summary format: "2x Hamburguesa, 1x Coca-Cola"
      const parts = (o.items_summary || '').split(',');
      parts.forEach(part => {
        const m = part.trim().match(/^(\d+)x?\s+(.+)$/i);
        if (m) {
          const qty = parseInt(m[1], 10);
          const name = m[2].trim();
          productCounts[name] = (productCounts[name] || 0) + qty;
        }
      });
    });
    const topProducts = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    return {
      retentionRate, peakHourStr, aiEfficacy, confirmedOrders, totalOrders,
      revenueByType, revenueGrowth, ordersGrowth,
      thisMonthRevenue, lastMonthRevenue, thisMonthOrders, lastMonthOrders,
      topProducts,
    };
  }, [orders]);

  const enterpriseWeeklyData = useMemo(() => {
    if (!orders) return null;
    const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({ date: d, label: dayNames[d.getDay()] + ' ' + d.getDate(), orders: 0, revenue: 0 });
    }
    orders.forEach(o => {
      const od = new Date((o.date || '').replace(' ', 'T'));
      if (isNaN(od)) return;
      const dayEntry = days.find(d =>
        d.date.getDate() === od.getDate() &&
        d.date.getMonth() === od.getMonth() &&
        d.date.getFullYear() === od.getFullYear()
      );
      if (dayEntry) { dayEntry.orders++; dayEntry.revenue += (o.total_amount || 0); }
    });
    const totalWeekRevenue = days.reduce((s, d) => s + d.revenue, 0);
    const totalWeekOrders = days.reduce((s, d) => s + d.orders, 0);
    return { days, totalWeekRevenue, totalWeekOrders };
  }, [orders]);

  // --- MEMOIZED PRODUCT HANDLERS ---
  const handleEditProductClick = useCallback((product) => {
    setEditingProduct({ ...product });
    setIsProductModalOpen(true);
  }, []);

  return (
    <div className={cn("min-h-screen flex font-sans transition-colors duration-300", isDarkMode ? "grain-overlay bg-admin-bg-dark" : "bg-slate-50")}>
      <PageMeta
        title={businesses.find(b => b.id === selectedBizId)?.name
          ? `${businesses.find(b => b.id === selectedBizId).name} — Panel`
          : 'Panel de Control'}
        noindex
      />

      {/* MOBILE HEADER */}
      <div className="md:hidden bg-secondary text-white p-4 flex justify-between items-center fixed top-0 left-0 right-0 z-50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-white/10 rounded-lg"><Building2 size={20} /></div>
          <span className="font-bold">Dilo Admin</span>
        </div>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* OVERLAY for mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={cn(
        "fixed inset-y-0 left-0 admin-sidebar-glass text-white flex flex-col shadow-xl z-40 transition-transform duration-300 transform md:relative md:translate-x-0 w-64",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center gap-3 border-b border-white/10 mt-14 md:mt-0">
          <div className="p-2 bg-white/10 rounded-lg cursor-pointer hover:bg-white/20 transition-colors" onClick={openEditProfileModal} title="Editar mi perfil">
            <Building2 size={24} className="text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg tracking-tight">Dilo Admin</h1>
            <button onClick={openEditProfileModal} className="text-xs text-white/50 hover:text-white underline">Editar mi Perfil</button>
          </div>
        </div>

        <div className="p-4 space-y-6 flex-1 overflow-y-auto">
          {/* Business Selector */}
          <div>
            <label className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2 block">Tu Negocio</label>
            <select
              value={selectedBizId || ''}
              onChange={e => setSelectedBizId(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/40 focus:bg-white/8 transition-all appearance-none cursor-pointer"
            >
              {businesses.map(b => <option key={b.id} value={b.id} className="text-slate-900 bg-white">{b.name}</option>)}
            </select>
          </div>

          {/* Navigation */}
          <nav className="space-y-5">

            {/* --- Principal --- */}
            <div className="space-y-0.5">
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-lg transition-all",
                  activeTab === 'dashboard'
                    ? "border-l-2 border-primary bg-primary/10 text-white pl-[calc(0.75rem-2px)]"
                    : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                )}
                onClick={() => switchTab('dashboard')}
              >
                <LayoutDashboard size={17} /> Dashboard
              </Button>
            </div>

            {/* --- Operaciones --- */}
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/25 px-3 pb-1">Operaciones</p>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-lg transition-all",
                  activeTab === 'orders'
                    ? "border-l-2 border-primary bg-primary/10 text-white pl-[calc(0.75rem-2px)]"
                    : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                )}
                onClick={() => switchTab('orders')}
              >
                <ClipboardList size={17} /> Pedidos Activos
              </Button>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-lg transition-all",
                  activeTab === 'calendar'
                    ? "border-l-2 border-primary bg-primary/10 text-white pl-[calc(0.75rem-2px)]"
                    : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                )}
                onClick={() => switchTab('calendar')}
              >
                <Clock size={17} /> Calendario / Citas
              </Button>
            </div>

            {/* --- Clientes --- */}
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/25 px-3 pb-1">Clientes</p>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-lg transition-all",
                  activeTab === 'reviews'
                    ? "border-l-2 border-primary bg-primary/10 text-white pl-[calc(0.75rem-2px)]"
                    : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                )}
                onClick={() => switchTab('reviews')}
              >
                <span className="material-symbols-outlined text-[17px]">grade</span> Reseñas
              </Button>
            </div>

            {/* --- Negocio --- */}
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/25 px-3 pb-1">Negocio</p>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-lg transition-all",
                  activeTab === 'setup'
                    ? "border-l-2 border-primary bg-primary/10 text-white pl-[calc(0.75rem-2px)]"
                    : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                )}
                onClick={() => switchTab('setup')}
              >
                <Settings size={17} /> Configuración IA
              </Button>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-lg transition-all",
                  activeTab === 'export'
                    ? "border-l-2 border-primary bg-primary/10 text-white pl-[calc(0.75rem-2px)]"
                    : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                )}
                onClick={() => switchTab('export')}
              >
                <Code size={17} /> Integrar Chatbot
              </Button>
            </div>

            {/* --- Premium Features --- */}
            {(() => {
              const biz = businesses.find(b => b.id == selectedBizId);
              const isProOrEnterprise = biz?.plan_tier === 'PRO' || biz?.plan_tier === 'ENTERPRISE';
              if (!isProOrEnterprise) return null;
              return (
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/60 px-3 pb-1 flex items-center gap-1 mt-2">
                    <Crown size={12} /> Premium
                  </p>
                  <Button
                    variant="ghost"
                    className={cn(
                      "w-full justify-start gap-3 rounded-lg transition-all",
                      activeTab === 'whatsapp'
                        ? "border-l-2 border-emerald-500 bg-emerald-500/10 text-white pl-[calc(0.75rem-2px)]"
                        : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                    )}
                    onClick={() => switchTab('whatsapp')}
                  >
                    <MessageCircle size={17} className={activeTab === 'whatsapp' ? "text-emerald-400" : "text-emerald-500/70"} /> WhatsApp API
                    <span className="ml-auto text-[9px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded-full">BETA</span>
                  </Button>
                  <Button
                    variant="ghost"
                    className={cn(
                      "w-full justify-start gap-3 rounded-lg transition-all",
                      activeTab === 'telegram'
                        ? "border-l-2 border-sky-500 bg-sky-500/10 text-white pl-[calc(0.75rem-2px)]"
                        : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                    )}
                    onClick={() => switchTab('telegram')}
                  >
                    <Send size={17} className={activeTab === 'telegram' ? "text-sky-400" : "text-sky-500/70"} /> Telegram Bot
                  </Button>
                </div>
              );
            })()}

            {/* --- Sistema --- */}
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/25 px-3 pb-1">Sistema</p>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-lg relative transition-all",
                  activeTab === 'notifications'
                    ? "border-l-2 border-primary bg-primary/10 text-white pl-[calc(0.75rem-2px)]"
                    : "border-l-2 border-transparent text-white/55 hover:text-white hover:bg-white/5"
                )}
                onClick={() => switchTab('notifications')}
              >
                <Bell size={17} /> Notificaciones
                {broadcasts.filter(b => !dismissedBroadcasts.includes(b.id)).length > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-4 w-4 rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative flex items-center justify-center h-5 w-5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                      {broadcasts.filter(b => !dismissedBroadcasts.includes(b.id)).length}
                    </span>
                  </span>
                )}
              </Button>
            </div>

          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 text-white/60 hover:text-white hover:bg-white/5"
            onClick={() => setIsDarkMode(!isDarkMode)}
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            {isDarkMode ? 'Modo Claro' : 'Modo Oscuro'}
          </Button>
          <Button variant="outline" className="w-full justify-start gap-2 border-white/20 text-white hover:bg-white/10 hover:text-white bg-transparent" onClick={() => navigate('/app')}>
            <Smartphone size={16} /> Ver App Cliente
          </Button>
          <Button variant="destructive" className="w-full justify-start gap-2" onClick={() => setShowLogoutConfirm(true)}>
            <LogOut size={16} /> Cerrar Sesión
          </Button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className={cn("flex-1 p-8 overflow-y-auto mt-16 md:mt-0 transition-colors duration-300", isDarkMode ? "bg-admin-bg-dark text-white" : "bg-slate-50")}>

        {/* === ALERT BANNERS === */}
        {(() => {
          const biz = businesses.find(b => b.id == selectedBizId);
          if (!biz) return null;
          const isPro = biz.plan_tier === 'PRO';
          const isBasic = biz.plan_tier === 'BASIC';
          const isEnterprise = biz.plan_tier === 'ENTERPRISE';
          const limit = isEnterprise ? 5000 : isPro ? 2000 : 500;
          const extraMessages = biz.extra_messages || 0;
          const used = metrics.conversations_used || 0;
          const originalExtraForUI = extraMessages + Math.max(0, used - limit);
          const totalLimit = limit + originalExtraForUI;
          const usagePercent = Math.min((used / totalLimit) * 100, 100);
          const expiresAt = biz.plan_expires_at ? new Date(biz.plan_expires_at.replace(' ', 'T')) : null;
          const daysLeft = expiresAt ? Math.ceil((expiresAt - new Date()) / (1000 * 60 * 60 * 24)) : null;

          return (
            <div className="max-w-6xl mx-auto space-y-2 mb-4">
              {/* Paid Plan Expiration Warning */}
              {(isBasic || isPro || isEnterprise) && daysLeft !== null && daysLeft <= 5 && daysLeft > 0 && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 text-red-800 border-red-200 border text-sm dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">
                  <span className="text-lg">🔴</span>
                  <span className="font-medium">Tu plan {isEnterprise ? 'ENTERPRISE' : isPro ? 'PRO' : 'BÁSICO'} vence en {daysLeft} día{daysLeft !== 1 ? 's' : ''}. Renueva para no perder acceso a la IA avanzada.</span>
                </div>
              )}
              {(isBasic || isPro || isEnterprise) && daysLeft !== null && daysLeft <= 0 && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-100 border border-red-300 text-red-900 text-sm dark:bg-red-900/40 dark:border-red-800 dark:text-red-300">
                  <span className="text-lg">⛔</span>
                  <span className="font-medium">Tu plan {isEnterprise ? 'ENTERPRISE' : isPro ? 'PRO' : 'BÁSICO'} ha expirado. Tu negocio bajó a Trial.</span>
                </div>
              )}
              {/* Usage Warning (>80%) */}
              {usagePercent >= 80 && usagePercent < 100 && extraMessages === 0 && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-orange-50 border border-orange-200 text-orange-800 text-sm dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400">
                  <span className="text-lg">🟠</span>
                  <span className="font-medium">Has usado el {Math.round(usagePercent)}% de tu capacidad total. Tienes pocos mensajes restantes. Recarga o Sube de plan a tiempo.</span>
                </div>
              )}
              {/* Broadcasts */}
              {broadcasts.filter(b => !dismissedBroadcasts.includes(b.id)).map(bc => (
                <div key={bc.id} className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">📢</span>
                    <div>
                      <span className="font-bold">{bc.title}</span>
                      <span className="ml-2 text-blue-600">{bc.message}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {bc.action_url && (
                      <a href={bc.action_url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-blue-700 hover:underline">Ver →</a>
                    )}
                    <button onClick={() => setDismissedBroadcasts(prev => [...prev, bc.id])} className="text-blue-400 hover:text-blue-600">
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })()}

        {/* VIEW: DASHBOARD */}
        {activeTab === 'dashboard' && (() => {
          const biz = businesses.find(b => b.id == selectedBizId);
          const isPro = biz?.plan_tier === 'PRO';
          const isBasic = biz?.plan_tier === 'BASIC';
          const isEnterprise = biz?.plan_tier === 'ENTERPRISE';
          const limit = isEnterprise ? 5000 : isPro ? 2000 : 500;
          const extraMessages = biz?.extra_messages || 0;
          const used = metrics.conversations_used || 0;
          const originalExtraForUI = extraMessages + Math.max(0, used - limit);
          const totalLimit = limit + originalExtraForUI;
          const usagePercent = Math.min((used / totalLimit) * 100, 100);
          const recentOrders = (orders || []).slice(0, 5);

          if (!biz) {
            return (
              <div key={tabKey} className="max-w-xl mx-auto mt-12 admin-tab-enter">
                <div className={cn("rounded-2xl border p-10 text-center shadow-lg", isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200")}>
                  <img src="/mascot.png" alt="Dilo" className="w-20 h-20 mx-auto mb-4 opacity-70" width="80" height="80" loading="lazy" />
                  <h3 className={cn("text-xl font-bold mb-2", isDarkMode ? "text-white" : "text-slate-800")}>¡Bienvenido a Dilo!</h3>
                  <p className={cn("text-sm mb-6", isDarkMode ? "text-slate-400" : "text-slate-500")}>
                    Para desbloquear tu panel de control, primero crea tu negocio. Solo te tomará unos minutos y nuestra IA te ayudará a configurar todo.
                  </p>
                  <button
                    onClick={() => setActiveTab('setup')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
                  >
                    <Bot size={18} />
                    Crear mi negocio
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div key={tabKey} className="max-w-6xl mx-auto space-y-6 admin-tab-enter">
              <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 admin-stagger-1">
                <div>
                  <h2 className="text-3xl font-extrabold tracking-tight admin-header-gradient">Panel de Control</h2>
                  <p className={cn("mt-1", isDarkMode ? "text-slate-400" : "text-slate-500")}>Resumen de <span className={cn("font-semibold", isDarkMode ? "text-white" : "text-slate-700")}>{biz?.name || 'tu negocio'}</span> hoy.</p>
                </div>
                <div className={cn("flex items-center gap-3 p-2.5 rounded-xl shadow-sm border", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100")}>
                  <span className={cn("text-sm font-medium px-2", isDarkMode ? "text-slate-400" : "text-slate-600")}>Bot:</span>
                  <div className="flex items-center gap-2">
                    <span className={cn("text-xs font-bold uppercase tracking-wide", metrics.is_bot_active ? "text-green-600" : "text-slate-400")}>
                      {metrics.is_bot_active ? "Activo" : "Inactivo"}
                    </span>
                    <button
                      onClick={toggleBot}
                      className={cn("w-12 h-6 rounded-full p-1 transition-colors relative", metrics.is_bot_active ? "bg-green-500" : "bg-slate-300")}
                    >
                      <div className={cn("w-4 h-4 bg-white rounded-full shadow-md transition-transform", metrics.is_bot_active ? "translate-x-6" : "translate-x-0")}></div>
                    </button>
                  </div>
                </div>
              </header>



              {/* Dynamic Dashboard Labels */}
              {
                (() => {
                  const cat = biz?.category || 'RESTAURANTE';
                  const labels = {
                    RESTAURANTE: { sales: 'Ventas Hoy', bookings: 'Reservas', active: 'Pedidos' },
                    CITAS: { sales: 'Facturado', bookings: 'Citas Mañana', active: 'En Consulta' },
                    HOSPEDAJE: { sales: 'Ventas Extra', bookings: 'Check-ins', active: 'Huéspedes' },
                    BELLEZA: { sales: 'Ingresos', bookings: 'Agenda', active: 'En Proceso' },
                    SERVICIOS: { sales: 'Ingresos', bookings: 'Agenda', active: 'En Proceso' },
                    SOPORTE: { sales: 'Consultas', bookings: 'Resueltas', active: 'Activas' },
                    TIENDA: { sales: 'Ventas Hoy', bookings: 'Pedidos', active: 'Enviando' }
                  }[cat] || { sales: 'Ventas Hoy', bookings: 'Reservas', active: 'Pedidos' };

                  return (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 admin-stagger-2">
                      <div className={cn("rounded-xl border p-5 shadow-sm relative overflow-hidden group kpi-card kpi-card-green cursor-default", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                        <div className="absolute -top-6 -right-6 w-20 h-20 bg-green-500/10 rounded-full blur-lg group-hover:bg-green-500/20 transition-colors"></div>
                        <div className="flex items-center justify-between mb-3">
                          <span className={cn("text-xs font-semibold uppercase tracking-wider", isDarkMode ? "text-slate-500" : "text-slate-400")}>{labels.sales}</span>
                          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                            <BarChart size={16} className="text-green-600" />
                          </div>
                        </div>
                        <p className={cn("text-2xl font-bold", isDarkMode ? "text-white" : "text-slate-800")}>${metrics.sales_today?.toLocaleString() || 0}</p>
                        <p className="text-[11px] text-green-600 font-medium mt-1">Ingresos del día</p>
                      </div>

                      <div className={cn("rounded-xl border p-5 shadow-sm relative overflow-hidden group kpi-card kpi-card-blue cursor-default", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                        <div className="absolute -top-6 -right-6 w-20 h-20 bg-blue-500/10 rounded-full blur-lg group-hover:bg-blue-500/20 transition-colors"></div>
                        <div className="flex items-center justify-between mb-3">
                          <span className={cn("text-xs font-semibold uppercase tracking-wider", isDarkMode ? "text-slate-500" : "text-slate-400")}>{labels.bookings}</span>
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Clock size={16} className="text-blue-600" />
                          </div>
                        </div>
                        <p className={cn("text-2xl font-bold", isDarkMode ? "text-white" : "text-slate-800")}>{metrics.bookings_tomorrow || 0}</p>
                        <p className="text-[11px] text-blue-600 font-medium mt-1">Para mañana</p>
                      </div>

                      <div className={cn("rounded-xl border p-5 shadow-sm relative overflow-hidden group kpi-card kpi-card-purple cursor-default", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                        <div className="absolute -top-6 -right-6 w-20 h-20 bg-primary/10 rounded-full blur-lg group-hover:bg-primary/20 transition-colors"></div>
                        <div className="flex items-center justify-between mb-3">
                          <span className={cn("text-xs font-semibold uppercase tracking-wider", isDarkMode ? "text-slate-500" : "text-slate-400")}>IA Chats</span>
                          <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                            <Bot size={16} className="text-primary" />
                          </div>
                        </div>
                        <p className={cn("text-2xl font-bold", isDarkMode ? "text-white" : "text-slate-800")}>
                          {(metrics.conversations_used || 0).toLocaleString()} <span className={cn("text-sm font-normal", isDarkMode ? "text-slate-500" : "text-slate-400")}>/ {totalLimit.toLocaleString()}</span>
                        </p>
                        <div className={cn("w-full rounded-full h-1.5 mt-2", isDarkMode ? "bg-slate-700" : "bg-slate-100")}>
                          <div
                            className={cn("h-1.5 rounded-full transition-all", usagePercent > 80 ? "bg-red-500" : usagePercent > 50 ? "bg-orange-500" : "bg-primary")}
                            style={{ width: `${usagePercent}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className={cn(
                        "rounded-xl border p-5 shadow-sm relative overflow-hidden group kpi-card cursor-default",
                        isEnterprise
                          ? (isDarkMode ? "bg-indigo-900/20 border-indigo-700/40" : "bg-gradient-to-br from-indigo-50 to-blue-50 border-indigo-200")
                          : isPro
                            ? (isDarkMode ? "bg-yellow-900/20 border-yellow-700/40" : "bg-gradient-to-br from-yellow-50 to-amber-50 border-yellow-200")
                            : isBasic
                              ? (isDarkMode ? "bg-blue-900/20 border-blue-700/40" : "bg-gradient-to-br from-blue-50 to-sky-50 border-blue-200")
                              : (isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")
                      )}>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Plan</span>
                          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", isEnterprise ? "bg-indigo-200" : isPro ? "bg-yellow-200" : isBasic ? "bg-blue-200" : "bg-slate-100")}>
                            <Power size={16} className={isEnterprise ? "text-indigo-700" : isPro ? "text-yellow-700" : isBasic ? "text-blue-700" : "text-slate-500"} />
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isEnterprise && <Crown size={15} className="text-indigo-600 shrink-0" />}
                          {isPro && <Zap size={15} className="text-amber-600 shrink-0" />}
                          {isBasic && <Star size={15} className="text-blue-500 shrink-0" />}
                          <p className={cn("text-xl font-bold", isEnterprise ? "text-indigo-800 dark:text-indigo-300" : isPro ? "text-amber-800 dark:text-amber-300" : isBasic ? "text-blue-800 dark:text-blue-300" : isDarkMode ? "text-slate-200" : "text-slate-800")}>
                            {isEnterprise ? 'Enterprise' : isPro ? 'Pro' : isBasic ? 'Básico' : 'Trial'}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium mt-1">
                          {`${Math.max(limit - (metrics.conversations_used || 0), 0) + extraMessages} mensajes restantes`}
                          {extraMessages > 0 && <span className="text-green-600 font-bold ml-1">(+{extraMessages} acumulados)</span>}
                        </p>
                        {biz?.plan_expires_at && (() => {
                          const daysLeft = Math.max(0, Math.ceil((new Date(biz.plan_expires_at.replace(' ', 'T')) - new Date()) / 86400000));
                          return (
                            <p className={`text-[11px] font-medium mt-0.5 ${daysLeft <= 5 ? 'text-red-500' : daysLeft <= 10 ? 'text-amber-500' : 'text-slate-400'}`}>
                              ⏱ {daysLeft} día{daysLeft !== 1 ? 's' : ''} de plan restante{daysLeft !== 1 ? 's' : ''}
                            </p>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })()
              }

              {/* ENTERPRISE ANALYTICS */}
              {isEnterprise && enterpriseStats && (() => {
                const { retentionRate, peakHourStr, aiEfficacy, confirmedOrders, totalOrders } = enterpriseStats;
                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-950/40 dark:to-sky-950/40 rounded-xl p-4 border border-blue-100 dark:border-blue-800/30 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-3 opacity-10"><Users size={48} /></div>
                      <h4 className="text-xs font-bold text-blue-500 dark:text-blue-400 uppercase tracking-wider mb-1">Retención de Clientes</h4>
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-black text-blue-900 dark:text-blue-100">{retentionRate}%</span>
                        <span className="text-xs text-blue-600 dark:text-blue-400 mb-1 font-medium">Recurrentes</span>
                      </div>
                      <div className="w-full bg-blue-200/50 dark:bg-blue-800/30 h-1.5 rounded-full mt-3">
                        <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${retentionRate}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-800/60 dark:to-blue-950/40 rounded-xl p-4 border border-slate-100 dark:border-slate-700 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-3 opacity-10"><Clock size={48} /></div>
                      <h4 className="text-xs font-bold text-blue-500 dark:text-blue-400 uppercase tracking-wider mb-1">Hora Pico de Pedidos</h4>
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-black text-slate-800 dark:text-white">{orders.length > 0 ? peakHourStr : '--:--'}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">Basado en {orders.length} órdenes</p>
                    </div>

                    <div className="bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/40 dark:to-amber-950/40 rounded-xl p-4 border border-orange-100 dark:border-orange-800/30 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-3 opacity-10"><Sparkles size={48} /></div>
                      <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-1">Eficacia de la IA</h4>
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-black text-orange-900 dark:text-orange-100">
                          {aiEfficacy !== null ? `${aiEfficacy}%` : '--'}
                        </span>
                        <span className="text-xs text-primary mb-1 font-medium">Confirmados</span>
                      </div>
                      <p className="text-xs text-orange-600/80 dark:text-orange-400/80 mt-2">
                        {totalOrders > 0 ? `${confirmedOrders} de ${totalOrders} pedidos confirmados` : 'Sin datos aún'}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* ENTERPRISE WEEKLY CHART */}
              {isEnterprise && enterpriseWeeklyData && (() => {
                const { days, totalWeekRevenue, totalWeekOrders } = enterpriseWeeklyData;
                return (
                  <div className={cn(
                    "rounded-xl border p-5 mb-2 animate-in fade-in slide-in-from-bottom-4 duration-500",
                    isDarkMode
                      ? "bg-gradient-to-br from-slate-800/50 to-slate-900/50 border-slate-700/50"
                      : "bg-gradient-to-br from-slate-50 to-blue-50/30 border-slate-100"
                  )}>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", isDarkMode ? "bg-primary/20" : "bg-orange-100")}>
                          <TrendingUp size={20} className="text-primary" />
                        </div>
                        <div>
                          <h4 className={cn("font-bold text-sm", isDarkMode ? "text-white" : "text-slate-800")}>Actividad Semanal</h4>
                          <p className={cn("text-xs", isDarkMode ? "text-slate-400" : "text-slate-500")}>Últimos 7 días</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <p className={cn("text-xs font-medium", isDarkMode ? "text-slate-400" : "text-slate-500")}>Pedidos</p>
                          <p className={cn("text-lg font-black", isDarkMode ? "text-white" : "text-slate-800")}>{totalWeekOrders}</p>
                        </div>
                        <div>
                          <p className={cn("text-xs font-medium", isDarkMode ? "text-slate-400" : "text-slate-500")}>Ingresos</p>
                          <p className={cn("text-lg font-black", isDarkMode ? "text-emerald-400" : "text-emerald-600")}>${totalWeekRevenue.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                    <Suspense fallback={<div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">Cargando gráficos...</div>}>
                      <SalesCharts days={days} isDarkMode={isDarkMode} />
                    </Suspense>
                  </div>
                );
              })()}

              {/* ENTERPRISE: MoM COMPARISON + TOP PRODUCTS + CSV */}
              {isEnterprise && enterpriseStats && (() => {
                const { revenueGrowth, ordersGrowth, thisMonthRevenue, lastMonthRevenue, thisMonthOrders, lastMonthOrders, topProducts, revenueByType } = enterpriseStats;

                const exportCSV = () => {
                  const headers = ['ID', 'Fecha', 'Cliente', 'Teléfono', 'Tipo', 'Estado', 'Total', 'Detalle'];
                  const rows = orders.map(o => [
                    o.id, o.date || '', o.customer_name || '', o.customer_phone || '',
                    o.type || '', o.status || '', o.total_amount || 0, `"${(o.items_summary || '').replace(/"/g, '""')}"`
                  ]);
                  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
                  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a'); a.href = url; a.download = `dilo-ordenes-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click(); URL.revokeObjectURL(url);
                };

                const growthBadge = (pct) => {
                  if (pct === null) return <span className="text-xs text-slate-400">Sin comparativa</span>;
                  const up = pct >= 0;
                  return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${up ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{up ? '▲' : '▼'} {Math.abs(pct)}% vs mes anterior</span>;
                };

                return (
                  <>
                    {/* MoM Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className={cn("rounded-xl border p-4", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className={cn("text-xs font-bold uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-slate-500")}>Ingresos este mes</h4>
                          {growthBadge(revenueGrowth)}
                        </div>
                        <p className={cn("text-2xl font-black", isDarkMode ? "text-emerald-400" : "text-emerald-600")}>${thisMonthRevenue.toLocaleString()}</p>
                        <p className={cn("text-xs mt-1", isDarkMode ? "text-slate-500" : "text-slate-400")}>Mes anterior: ${lastMonthRevenue.toLocaleString()}</p>
                      </div>
                      <div className={cn("rounded-xl border p-4", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className={cn("text-xs font-bold uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-slate-500")}>Órdenes este mes</h4>
                          {growthBadge(ordersGrowth)}
                        </div>
                        <p className={cn("text-2xl font-black", isDarkMode ? "text-white" : "text-slate-800")}>{thisMonthOrders}</p>
                        <p className={cn("text-xs mt-1", isDarkMode ? "text-slate-500" : "text-slate-400")}>Mes anterior: {lastMonthOrders} órdenes</p>
                      </div>
                    </div>

                    {/* Top Products + Revenue by Type + CSV Export */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      {/* Top 5 Products */}
                      <div className={cn("rounded-xl border p-4", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                        <h4 className={cn("text-xs font-bold uppercase tracking-wider mb-3", isDarkMode ? "text-slate-400" : "text-slate-500")}>Top 5 Más Pedidos</h4>
                        {topProducts.length === 0 ? (
                          <p className="text-xs text-slate-400">Sin datos de productos aún</p>
                        ) : (
                          <div className="space-y-2">
                            {topProducts.map((p, i) => (
                              <div key={p.name} className="flex items-center gap-2">
                                <span className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0",
                                  i === 0 ? "bg-orange-500 text-white" : isDarkMode ? "bg-slate-700 text-slate-300" : "bg-slate-100 text-slate-500"
                                )}>{i + 1}</span>
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-center">
                                    <span className={cn("text-xs font-medium truncate", isDarkMode ? "text-slate-200" : "text-slate-700")}>{p.name}</span>
                                    <span className="text-xs font-bold text-orange-500 shrink-0 ml-2">{p.count}x</span>
                                  </div>
                                  <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1 mt-1">
                                    <div className="bg-orange-400 h-1 rounded-full" style={{ width: `${Math.round((p.count / topProducts[0].count) * 100)}%` }} />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Revenue by Type + CSV Export */}
                      <div className={cn("rounded-xl border p-4 flex flex-col gap-3", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                        <h4 className={cn("text-xs font-bold uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-slate-500")}>Ingresos por Tipo</h4>
                        {['ORDER', 'BOOKING', 'QUOTE'].map(type => {
                          const labels = { ORDER: '📦 Pedidos', BOOKING: '📅 Citas', QUOTE: '💬 Cotizaciones' };
                          const val = revenueByType[type] || 0;
                          const total = Object.values(revenueByType).reduce((s, v) => s + v, 0);
                          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                          return (
                            <div key={type}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className={isDarkMode ? "text-slate-300" : "text-slate-600"}>{labels[type]}</span>
                                <span className="font-bold text-slate-500">{pct}% · ${val.toLocaleString()}</span>
                              </div>
                              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
                                <div className={`h-1.5 rounded-full ${type === 'ORDER' ? 'bg-orange-400' : type === 'BOOKING' ? 'bg-blue-400' : 'bg-purple-400'}`} style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                        <button
                          onClick={exportCSV}
                          className="mt-auto flex items-center justify-center gap-2 text-xs font-bold bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg px-3 py-2 transition-colors"
                        >
                          <Download size={14} /> Exportar CSV de Órdenes
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Activity */}
                <div className={cn("lg:col-span-2 rounded-xl shadow-sm border overflow-hidden", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                  <div className={cn("px-5 py-4 border-b flex items-center justify-between", isDarkMode ? "border-slate-700" : "border-slate-100")}>
                    <h3 className={cn("font-bold flex items-center gap-2", isDarkMode ? "text-white" : "text-slate-800")}>
                      <ClipboardList size={18} className="text-orange-500" /> Actividad Reciente
                    </h3>
                    <button onClick={() => setActiveTab('orders')} className="text-xs text-blue-600 font-bold hover:underline">Ver Todo →</button>
                  </div>

                  {recentOrders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                      <img src="/mascot.png" alt="Dilo mascot" className="w-20 h-20 mb-3 empty-state-mascot opacity-60" width="80" height="80" loading="lazy" />
                      <p className="text-sm font-medium">Sin actividad aún</p>
                      <p className="text-xs text-slate-400">Los pedidos y citas aparecerán aquí.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {recentOrders.map(order => (
                        <div key={order.id} className={cn("px-5 py-3.5 flex items-center justify-between transition-colors", isDarkMode ? "hover:bg-white/5" : "hover:bg-slate-50/50")}>
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-2 h-2 rounded-full shrink-0",
                              order.status === 'CONFIRMADO' ? 'bg-blue-500' :
                                order.status === 'PREPARANDO' ? 'bg-orange-500' :
                                  order.status === 'ENTREGADO' ? 'bg-green-500' : 'bg-slate-300'
                            )}></div>
                            <div>
                              <p className={cn("text-sm font-semibold", isDarkMode ? "text-slate-200" : "text-slate-700")}>
                                {order.customer_name || 'Cliente'}
                                {order.date && <span className={cn("font-normal ml-1", isDarkMode ? "text-slate-500" : "text-slate-300")}>· Cita</span>}
                              </p>
                              <p className="text-xs text-slate-400 truncate max-w-[200px] sm:max-w-none">{order.items_summary || 'Sin detalle'}</p>
                            </div>
                          </div>
                          <div className="text-right shrink-0 ml-3">
                            <span className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full",
                              order.status === 'CONFIRMADO' ? 'bg-blue-100 text-blue-700' :
                                order.status === 'PREPARANDO' ? 'bg-orange-100 text-orange-700' :
                                  order.status === 'ENTREGADO' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                            )}>
                              {order.status || 'PENDIENTE'}
                            </span>
                            {order.total_amount && <p className="text-xs font-bold text-slate-600 mt-1">${order.total_amount.toLocaleString()}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right Panel */}
                <div className="flex flex-col gap-4">
                  <div className={cn("rounded-xl shadow-sm border p-5", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                    <h3 className={cn("font-bold mb-3 text-sm", isDarkMode ? "text-white" : "text-slate-800")}>Acciones Rápidas</h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button variant="outline" className={cn("h-16 flex flex-col gap-1.5 text-xs", isDarkMode ? "hover:bg-white/5 border-slate-700" : "hover:bg-slate-50")} onClick={() => setActiveTab('orders')}>
                        <ClipboardList size={20} className="text-orange-500" />
                        Pedidos
                      </Button>
                      <Button variant="outline" className={cn("h-16 flex flex-col gap-1.5 text-xs", isDarkMode ? "hover:bg-white/5 border-slate-700" : "hover:bg-slate-50")} onClick={() => setActiveTab('setup')}>
                        <Settings size={20} className="text-blue-500" />
                        Menú
                      </Button>
                      <Button variant="outline" className={cn("h-16 flex flex-col gap-1.5 text-xs", isDarkMode ? "hover:bg-white/5 border-slate-700" : "hover:bg-slate-50")} onClick={() => setActiveTab('calendar')}>
                        <Clock size={20} className="text-green-500" />
                        Citas
                      </Button>
                      <Button variant="outline" className={cn("h-16 flex flex-col gap-1.5 text-xs", isDarkMode ? "hover:bg-white/5 border-slate-700" : "hover:bg-slate-50")} onClick={() => setActiveTab('export')}>
                        <Code size={20} className="text-primary" />
                        Widget
                      </Button>
                    </div>
                  </div>

                  {(() => {
                    const planActive = (isBasic || isPro || isEnterprise) && biz?.plan_expires_at && new Date(biz.plan_expires_at.replace(' ', 'T')) > new Date();
                    const planDaysLeft = biz?.plan_expires_at ? Math.max(0, Math.ceil((new Date(biz.plan_expires_at.replace(' ', 'T')) - new Date()) / 86400000)) : 0;

                    if (planActive) {
                      // PLAN ACTIVE — show badge + renew button only (no downgrade)
                      const planName = isEnterprise ? 'Enterprise' : isPro ? 'Pro' : 'Básico';
                      const planPrice = isEnterprise ? 20000000 : isPro ? 11600000 : 5900000;
                      const planPriceLabel = isEnterprise ? '$200.000' : isPro ? '$116.000' : '$59.000';
                      const planKey = isEnterprise ? 'ENTERPRISE' : isPro ? 'PRO' : 'BASIC';
                      return (
                        <div className={cn(
                          "rounded-xl p-5 border",
                          isEnterprise ? "bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-200 dark:from-purple-900/20 dark:to-indigo-900/20 dark:border-purple-800/40"
                            : isPro ? "bg-gradient-to-br from-yellow-50 to-amber-50 border-yellow-200 dark:from-yellow-900/20 dark:to-amber-900/20 dark:border-yellow-800/40"
                              : "bg-gradient-to-br from-blue-50 to-sky-50 border-blue-200 dark:from-blue-900/20 dark:to-sky-900/20 dark:border-blue-800/40"
                        )}>
                          <div className="flex items-center gap-4 mb-3">
                            <div className={cn(
                              "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                              isEnterprise ? "bg-purple-200 dark:bg-purple-800/40" : isPro ? "bg-yellow-200 dark:bg-yellow-800/40" : "bg-blue-200 dark:bg-blue-800/40"
                            )}>
                              {isEnterprise ? <Crown size={18} className="text-purple-700 dark:text-purple-300" /> : isPro ? <Zap size={18} className="text-yellow-700 dark:text-yellow-300" /> : <Star size={18} className="text-blue-700 dark:text-blue-300" />}
                            </div>
                            <div>
                              <p className={cn("font-bold text-sm", isEnterprise ? "text-purple-800 dark:text-purple-200" : isPro ? "text-yellow-800 dark:text-yellow-200" : "text-blue-800 dark:text-blue-200")}>
                                Plan {planName} Activo
                              </p>
                              <p className={cn("text-xs", isEnterprise ? "text-purple-700/70 dark:text-purple-400" : isPro ? "text-yellow-700/70 dark:text-yellow-400" : "text-blue-700/70 dark:text-blue-400")}>
                                {planDaysLeft} día{planDaysLeft !== 1 ? 's' : ''} restante{planDaysLeft !== 1 ? 's' : ''} · Renueva para extender 30 días más
                              </p>
                            </div>
                          </div>
                          <Button
                            className={cn("w-full font-bold text-sm h-9", isEnterprise ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white" : isPro ? "bg-amber-600 hover:bg-amber-500 text-white" : "bg-blue-600 hover:bg-blue-500 text-white")}
                            onClick={() => openWompiCheckout(selectedBizId, planKey, planPrice)}
                            disabled={!selectedBizId}
                          >
                            🔄 Renovar {planName} ({planPriceLabel} COP)
                          </Button>
                        </div>
                      );
                    }

                    // PLAN EXPIRED or FREE — show all plans
                    return (
                      <div className="space-y-3">
                        {/* Plan Básico */}
                        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-4 text-white shadow-xl border border-blue-500/20">
                          <h3 className="font-bold text-sm mb-1 flex items-center gap-2">
                            <Star size={15} className="text-blue-400" /> Plan Básico
                          </h3>
                          <p className="text-slate-400 text-xs mb-3 leading-relaxed">
                            500 msgs/mes con IA completa. Productos ilimitados.
                          </p>
                          <Button
                            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm h-9"
                            onClick={() => openWompiCheckout(selectedBizId, 'BASIC', 5900000)}
                            disabled={!selectedBizId}
                          >
                            Activar Básico ($59.000 COP)
                          </Button>
                        </div>

                        {/* Plan Pro */}
                        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl p-4 text-white shadow-xl">
                          <h3 className="font-bold text-sm mb-1 flex items-center gap-2">
                            <Zap size={15} className="text-yellow-400" /> Plan Pro
                          </h3>
                          <p className="text-slate-400 text-xs mb-3 leading-relaxed">
                            2,000 msgs/mes · Marca propia · Imágenes en catálogo.
                          </p>
                          <Button
                            className="w-full bg-white text-slate-900 hover:bg-slate-200 font-bold text-sm h-9"
                            onClick={() => openWompiCheckout(selectedBizId, 'PRO', 11600000)}
                            disabled={!selectedBizId}
                          >
                            Actualizar a PRO ($116.000 COP)
                          </Button>
                        </div>

                        {/* Plan Enterprise */}
                        <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-xl p-4 text-white shadow-xl border border-purple-500/30">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="font-bold text-sm flex items-center gap-2">
                              <Bot size={15} className="text-purple-400" /> Enterprise
                            </h3>
                            <span className="bg-purple-500/20 text-purple-300 text-[9px] font-bold px-2 py-0.5 rounded-full">
                              MÁXIMO PODER
                            </span>
                          </div>
                          <p className="text-indigo-200 text-xs mb-3 leading-relaxed">
                            5,000 msgs/mes · Analíticas avanzadas · Soporte VIP.
                          </p>
                          <Button
                            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm h-9 shadow-lg shadow-purple-900/50"
                            onClick={() => openWompiCheckout(selectedBizId, 'ENTERPRISE', 20000000)}
                            disabled={!selectedBizId}
                          >
                            Upgrade Enterprise ($200.000 COP)
                          </Button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        })()}

        {/* VIEW: ACTIVE ORDERS (Kitchen) */}
        {
          activeTab === 'orders' && (() => {
            const biz = businesses.find(b => b.id == selectedBizId);
            const isEnterprise = biz?.plan_tier === 'ENTERPRISE';
            return (
              <div key={tabKey} className="w-full flex-1 flex flex-col overflow-hidden admin-tab-enter">
                {/* Toolbar Header (Inside view for focus) */}
                <header className="px-6 py-4 bg-white dark:bg-admin-bg-dark border-b border-slate-200 dark:border-white/5 flex items-center justify-between shrink-0">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">
                      {businesses.find(b => b.id == selectedBizId)?.category === 'RESTAURANTE' ? 'Operaciones de Cocina' : 'Gestión de Servicios'}
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">Tablero en Tiempo Real</p>
                  </div>
                  <div className="flex items-center gap-3">

                    {/* DATE FILTERS */}
                    <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-lg border border-slate-200 dark:border-white/10">
                      {[
                        { key: 'today', label: 'Hoy' },
                        { key: 'month', label: 'Mes' },
                        { key: 'year', label: 'Año' },
                        { key: 'all', label: 'Todos' }
                      ].map(({ key, label }) => (
                        <button
                          key={key}
                          onClick={() => setDateFilter(key)}
                          className={cn(
                            "px-3 py-1 text-xs font-bold uppercase rounded-md transition-all",
                            dateFilter === key
                              ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                              : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* CSV EXPORT — Enterprise only */}
                    {isEnterprise && (
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "gap-2 text-xs font-bold",
                          isDarkMode ? "border-purple-700 text-purple-300 hover:bg-purple-900/30" : "border-purple-200 text-purple-700 hover:bg-purple-50"
                        )}
                        onClick={() => {
                          const filteredOrders = (orders || []).filter(order => {
                            if (dateFilter === 'all') return true;
                            const orderDate = new Date((order.date || '').replace(' ', 'T'));
                            const now = new Date();
                            if (dateFilter === 'today') return orderDate.getDate() === now.getDate() && orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
                            if (dateFilter === 'month') return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
                            if (dateFilter === 'year') return orderDate.getFullYear() === now.getFullYear();
                            return true;
                          });
                          const headers = ['Fecha', 'Cliente', 'Teléfono', 'Items', 'Total', 'Estado'];
                          const rows = filteredOrders.map(o => [
                            o.date || '',
                            (o.customer_name || '').replace(/,/g, ' '),
                            o.customer_phone || '',
                            (o.items_summary || '').replace(/,/g, ' |'),
                            o.total_amount || 0,
                            o.status || 'PENDIENTE'
                          ]);
                          const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                          const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
                          const url = URL.createObjectURL(blob);
                          const link = document.createElement('a');
                          link.href = url;
                          link.download = `pedidos_${dateFilter}_${new Date().toISOString().slice(0, 10)}.csv`;
                          link.click();
                          URL.revokeObjectURL(url);
                          iziToast.success({ title: '✅ Exportado', message: `${filteredOrders.length} pedidos exportados a CSV`, position: 'topRight' });
                        }}
                      >
                        <Download size={14} />
                        Exportar CSV
                      </Button>
                    )}

                    <div className="h-6 w-px bg-slate-200 dark:bg-white/10 mx-2"></div>

                    <div className="flex h-8 items-center justify-center gap-x-2 rounded-full bg-primary/10 px-3 border border-primary/20">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                      </span>
                      <p className="text-primary text-xs font-bold leading-normal tracking-wider uppercase">Live</p>
                    </div>
                  </div>
                </header>

                <div className="flex-1 bg-background-light dark:bg-admin-bg-dark overflow-hidden">
                  <OperationsBoard
                    category={businesses.find(b => b.id == selectedBizId)?.category || 'RESTAURANTE'}
                    onViewDetails={(order) => setSelectedOrder(order)}
                    orders={(orders || []).filter(order => {
                      if (dateFilter === 'all') return true;
                      const orderDate = new Date((order.date || '').replace(' ', 'T'));
                      const now = new Date();

                      if (dateFilter === 'today') {
                        // Check if same day, month, and year
                        return orderDate.getDate() === now.getDate() &&
                          orderDate.getMonth() === now.getMonth() &&
                          orderDate.getFullYear() === now.getFullYear();
                      }
                      if (dateFilter === 'month') {
                        return orderDate.getMonth() === now.getMonth() &&
                          orderDate.getFullYear() === now.getFullYear();
                      }
                      if (dateFilter === 'year') {
                        return orderDate.getFullYear() === now.getFullYear();
                      }
                      return true;
                    })}
                    onUpdateStatus={changeStatus}
                  />
                </div>
              </div>
            );
          })()}


        {/* VIEW: REVIEWS */}
        {
          activeTab === 'reviews' && (
            <div className="max-w-4xl mx-auto space-y-8">
              <header>
                <h2 className="text-2xl font-bold text-slate-800">Reseñas y Calificaciones</h2>
                <p className="text-slate-500">Lo que dicen tus clientes sobre ti.</p>
              </header>

              {/* Stats Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-gradient-to-br from-yellow-50 to-orange-50 border-orange-100">
                  <CardHeader>
                    <CardTitle className="text-orange-900">Calificación Promedio</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center gap-4">
                    <span className="text-5xl font-black text-orange-500">{reviewStats.average}</span>
                    <div>
                      <div className="flex text-yellow-500 text-xl">
                        {[1, 2, 3, 4, 5].map(s => (
                          <span key={s} className="material-symbols-outlined fill-current">
                            {s <= Math.round(reviewStats.average) ? 'star' : 'star_border'}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-orange-700 font-medium">{reviewStats.count} reseñas totales</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Info Card */}
                <Card>
                  <CardHeader>
                    <CardTitle>Consejo de IA</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600">
                      Tu asistente menciona esta calificación automáticamente cuando saluda a nuevos clientes.
                      <br /><br />
                      <strong>¡Mantén tu promedio arriba de 4.5!</strong>
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Reviews Feed */}
              <div className="space-y-4">
                <h3 className="font-bold text-lg text-slate-700 dark:text-slate-200">Historial Reciente</h3>
                {reviews.length === 0 ? (
                  <div className="text-center py-14 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 flex flex-col items-center gap-3">
                    <img src="/mascot.png" alt="Dilo" className="w-16 h-16 opacity-50 empty-state-mascot" width="64" height="64" loading="lazy" />
                    <div>
                      <p className="font-semibold text-slate-600 dark:text-slate-300 text-sm">Aún sin reseñas</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-[200px] mx-auto leading-relaxed">Cuando tus clientes califiquen su experiencia, aparecerán aquí.</p>
                    </div>
                  </div>
                ) : (
                  reviews.map(r => (
                    <div key={r.id} className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col gap-3">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 font-bold uppercase">
                            {r.user.charAt(0)}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-800 dark:text-white">{r.user}</h4>
                            <p className="text-xs text-slate-400">{r.date}</p>
                          </div>
                        </div>
                        <div className="flex text-yellow-400 text-sm">
                          {[1, 2, 3, 4, 5].map(s => (
                            <span key={s}>{s <= r.rating ? '★' : '☆'}</span>
                          ))}
                        </div>
                      </div>
                      {r.comment && (
                        <p className="text-slate-600 dark:text-slate-400 italic">"{r.comment}"</p>
                      )}
                      <div className="text-xs text-slate-400 bg-slate-50 dark:bg-slate-700/50 p-2 rounded">
                        🛍️ Orden: {r.order_items}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        }


        {/* VIEW: SETUP */}
        {
          activeTab === 'setup' && (
            <div className="max-w-2xl mx-auto">
              {businesses.length === 0 && (
                <Card className="shadow-lg border-slate-200">
                  <CardHeader className="text-center pb-8 pt-8">
                    <div className="mx-auto bg-primary/10 w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-primary">
                      <Bot size={28} />
                    </div>
                    <CardTitle className="text-2xl">Crear Nuevo Bot IA</CardTitle>
                    <CardDescription>Pega tu menú y deja que la IA configure todo automáticamente.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {status === 'success' ? (
                      <div className="text-center py-10 space-y-4">
                        <div className="inline-flex bg-green-100 text-green-600 p-4 rounded-full">
                          <CheckCircle size={48} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800">¡Negocio Creado!</h3>
                        <p className="text-slate-500">Tu bot ya está listo para recibir pedidos.</p>
                        <Button onClick={() => setStatus('idle')} variant="outline">Crear otro</Button>
                      </div>
                    ) : (
                      // MAGIC SETUP UI
                      <MagicSetup
                        onSubmit={handleMagicCreate}
                        isLoading={status === 'loading'}
                        progress={uploadProgress}
                      />
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Product List (Menu Editor) */}
              {businesses.length > 0 && (
                <div className="mt-8 space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2
                        className={cn("text-2xl font-bold flex items-center gap-3 cursor-pointer transition-colors group", isDarkMode ? "text-white hover:text-blue-400" : "text-slate-800 hover:text-blue-600")}
                        onClick={openEditBusinessModal}
                        title="Haz clic para editar el nombre o categoría"
                      >
                        {businesses.find(b => b.id == selectedBizId)?.name || "Tu Negocio"}
                        <div className="bg-slate-100 dark:bg-slate-700 p-2 rounded-full group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-colors">
                          <Settings size={20} className="text-slate-400 group-hover:text-blue-600" />
                        </div>
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">Gestiona tu menú y la configuración de tu bot IA.</p>
                    </div>
                    <Button onClick={handleCreateManualProduct} size="sm" className="bg-blue-600 hover:bg-blue-700 gap-2">
                      <Plus size={16} /> Agregar Producto
                    </Button>
                  </div>

                  <div className={cn("rounded-xl shadow-sm border overflow-hidden", isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200")}>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left min-w-[500px]">
                        {(() => {
                          const _isSup = businesses.find(b => b.id == selectedBizId)?.category === 'SOPORTE';
                          return (<>
                            <thead className={cn("font-medium border-b", isDarkMode ? "bg-slate-900/50 text-slate-400 border-slate-700" : "bg-slate-50 text-slate-500 border-slate-200")}>
                              <tr>
                                <th className="px-4 py-3">{_isSup ? 'Pregunta / Tema' : 'Nombre del Producto'}</th>
                                {!_isSup && <th className="px-4 py-3 w-[120px]">Precio</th>}
                                <th className="px-4 py-3 text-right w-[150px]">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                              {products.map(product => (
                                <tr key={product.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 group product-row-premium">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      {!_isSup && (product.image_url ? (
                                        <img src={product.image_url.startsWith('/') ? `${import.meta.env.VITE_API_URL}${product.image_url}` : product.image_url} alt={product.name} width="36" height="36" loading="lazy" className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-600" />
                                      ) : (
                                        <span className="text-2xl shrink-0">{product.icon || '📦'}</span>
                                      ))}
                                      <div className="flex-1 min-w-0">
                                        <span className={cn("font-semibold block truncate", isDarkMode ? "text-slate-200" : "text-slate-700")}>{product.name}</span>
                                        {product.description && (
                                          <p className="text-xs text-slate-400 truncate max-w-[300px] mt-0.5">
                                            {product.description}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                  {!_isSup && <td className="px-4 py-3">
                                    <span className={cn("font-medium", isDarkMode ? "text-slate-300" : "text-slate-600")}>${product.price.toLocaleString()}</span>
                                  </td>}
                                  <td className="px-4 py-3 text-right">
                                    <div className="flex justify-end gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button size="sm" variant="ghost" onClick={() => handleEditProductClick(product)} className="h-8 px-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50">Editar</Button>
                                      <Button size="sm" variant="ghost" onClick={() => handleDeleteProduct(product)} className="h-8 px-2 text-red-400 hover:text-red-500 hover:bg-red-50">Borrar</Button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </>);
                        })()}
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        }

        {/* VIEW: CALENDAR */}
        {
          activeTab === 'calendar' && (() => {
            const bookings = (orders || []).filter(o => o.booking_date || o.date);
            const year = calendarMonth.getFullYear();
            const month = calendarMonth.getMonth();
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

            const getBookingsForDay = (day) => {
              return bookings.filter(b => {
                try {
                  const dateStr = b.booking_date || (b.date || '').replace(' ', 'T');
                  const d = new Date(dateStr);
                  return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
                } catch { return false; }
              }).sort((a, b) => new Date((a.booking_date || a.date || '').replace(' ', 'T')) - new Date((b.booking_date || b.date || '').replace(' ', 'T')));
            };

            const today = new Date();
            const isToday = (day) => today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;

            const selectedDayBookings = selectedCalendarDay ? getBookingsForDay(selectedCalendarDay) : [];

            const getStatusStyle = (status) => {
              switch (status) {
                case 'CONFIRMADO': return 'bg-blue-100 text-blue-700 border-blue-200';
                case 'PREPARANDO': return 'bg-orange-100 text-orange-700 border-orange-200';
                case 'ENTREGADO': return 'bg-green-100 text-green-700 border-green-200';
                default: return 'bg-slate-100 text-slate-600 border-slate-200';
              }
            };

            return (
              <div className="max-w-6xl mx-auto space-y-6">
                <header className="pb-4 border-b border-slate-200 dark:border-slate-700">
                  <h2 className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight">Agenda de Citas</h2>
                  <p className="text-slate-500 dark:text-slate-400">Visualiza las reservas confirmadas de tus servicios.</p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Calendar Grid */}
                  <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 overflow-hidden">
                    {/* Month Navigation */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                      <button
                        onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                        className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        <ChevronLeft size={20} className="text-slate-600 dark:text-slate-400" />
                      </button>
                      <div className="text-center">
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{monthNames[month]} {year}</h3>
                        <p className="text-xs text-slate-400">{bookings.filter(b => {
                          try {
                            const d = new Date((b.booking_date || b.date || '').replace(' ', 'T'));
                            return d.getFullYear() === year && d.getMonth() === month;
                          } catch { return false; }
                        }).length} citas este mes</p>
                      </div>
                      <button
                        onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                        className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        <ChevronRight size={20} className="text-slate-600 dark:text-slate-400" />
                      </button>
                    </div>

                    {/* Day Names Header */}
                    <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-700">
                      {dayNames.map(d => (
                        <div key={d} className="text-center py-2 text-xs font-bold text-slate-400 uppercase">{d}</div>
                      ))}
                    </div>

                    {/* Day Cells */}
                    <div className="grid grid-cols-7">
                      {/* Empty cells for offset */}
                      {Array.from({ length: firstDay }).map((_, i) => (
                        <div key={`empty-${i}`} className="h-20 md:h-24 border-b border-r border-slate-50 dark:border-slate-700/50 bg-slate-50/30 dark:bg-slate-900/20"></div>
                      ))}

                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const day = i + 1;
                        const dayBookings = getBookingsForDay(day);
                        const hasBookings = dayBookings.length > 0;
                        const isSelected = selectedCalendarDay === day;

                        return (
                          <button
                            key={day}
                            onClick={() => setSelectedCalendarDay(isSelected ? null : day)}
                            className={cn(
                              "h-20 md:h-24 border-b border-r border-slate-100 dark:border-slate-700 p-1.5 text-left flex flex-col transition-all relative group",
                              isSelected ? "bg-orange-50 dark:bg-orange-900/30 ring-2 ring-orange-400 ring-inset z-10" : "hover:bg-slate-50 dark:hover:bg-slate-700/50",
                              isToday(day) && !isSelected && "bg-blue-50/50 dark:bg-blue-900/20"
                            )}
                          >
                            <span className={cn(
                              "text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full",
                              isToday(day) ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-400",
                              isSelected && !isToday(day) && "text-orange-700"
                            )}>
                              {day}
                            </span>

                            {hasBookings && (
                              <div className="flex flex-wrap gap-0.5 mt-1">
                                {dayBookings.slice(0, 3).map((b, idx) => (
                                  <div
                                    key={idx}
                                    className={cn(
                                      "w-1.5 h-1.5 rounded-full",
                                      b.status === 'CONFIRMADO' ? 'bg-blue-500' :
                                        b.status === 'PREPARANDO' ? 'bg-orange-500' :
                                          b.status === 'ENTREGADO' ? 'bg-green-500' : 'bg-slate-400'
                                    )}
                                  />
                                ))}
                                {dayBookings.length > 3 && (
                                  <span className="text-[8px] text-slate-400 font-bold">+{dayBookings.length - 3}</span>
                                )}
                              </div>
                            )}

                            {hasBookings && (
                              <span className="hidden md:block text-[9px] text-slate-400 mt-auto truncate w-full">
                                {dayBookings[0].user_name || dayBookings[0].items_summary?.substring(0, 15) || 'Cita'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Detail Panel */}
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 p-5 flex flex-col">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                      <Clock size={18} className="text-orange-500" />
                      {selectedCalendarDay
                        ? `${selectedCalendarDay} de ${monthNames[month]}`
                        : 'Selecciona un día'
                      }
                    </h3>

                    {!selectedCalendarDay ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-300 py-10">
                        <Clock size={40} className="mb-3 opacity-40" />
                        <p className="text-sm">Haz clic en un día del calendario</p>
                        <p className="text-xs">para ver sus citas.</p>
                      </div>
                    ) : selectedDayBookings.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-300 py-10">
                        <CheckCircle size={40} className="mb-3 opacity-40" />
                        <p className="text-sm">Sin citas este día</p>
                      </div>
                    ) : (
                      <div className="space-y-3 overflow-y-auto flex-1">
                        {selectedDayBookings.map(booking => (
                          <div key={booking.id} className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-700 space-y-2">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-bold text-slate-800 dark:text-white text-sm">{booking.user_name || 'Cliente'}</p>
                                <p className="text-xs text-slate-400">
                                  {(() => { try { return new Date((booking.booking_date || (booking.date || '').replace(' ', 'T'))).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }); } catch { return '--:--'; } })()}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => setSelectedOrder(booking)}
                                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                  title="Ver Detalles"
                                >
                                  <Eye size={16} />
                                </button>
                                <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', getStatusStyle(booking.status))}>
                                  {booking.status}
                                </span>
                              </div>
                              {booking.items_summary && (
                                <p className="text-xs text-slate-500 leading-relaxed">{booking.items_summary}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Quick Stats */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 grid grid-cols-2 gap-3">
                      <div className="text-center p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                        <p className="text-lg font-bold text-blue-700 dark:text-blue-400">{bookings.filter(b => { try { const d = new Date((b.date || '').replace(' ', 'T')); return d.getFullYear() === year && d.getMonth() === month; } catch { return false; } }).length}</p>
                        <p className="text-[10px] text-blue-500 dark:text-blue-400 font-medium">Este Mes</p>
                      </div>
                      <div className="text-center p-2 bg-green-50 dark:bg-green-900/30 rounded-lg">
                        <p className="text-lg font-bold text-green-700 dark:text-green-400">{bookings.filter(b => b.status === 'CONFIRMADO').length}</p>
                        <p className="text-[10px] text-green-500 dark:text-green-400 font-medium">Confirmadas</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        }

        {/* VIEW: EXPORT (Embed Code) */}
        {
          activeTab === 'export' && (
            <div key={tabKey} className="max-w-4xl mx-auto space-y-6 admin-tab-enter">
              <header className={cn("pb-4 border-b", isDarkMode ? "border-slate-700" : "border-slate-200")}>
                <h2 className={cn("text-3xl font-bold tracking-tight", isDarkMode ? "text-white" : "text-slate-800")}>Integrar Chatbot</h2>
                <p className={cn(isDarkMode ? "text-slate-400" : "text-slate-500")}>Comparte tu asistente IA con el mundo.</p>
              </header>

              <div className="grid md:grid-cols-2 gap-6">
                {/* DIRECT LINK */}
                <Card className="border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader>
                    <CardTitle className="text-lg text-slate-800 dark:text-white flex items-center gap-2">
                      <span className="material-symbols-outlined text-green-600">link</span> Link Directo
                    </CardTitle>
                    <CardDescription>Tu página pública alojada en Dilo.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Input readOnly value={getDirectLink()} className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-mono text-xs" />
                      <Button variant="outline" onClick={() => { navigator.clipboard.writeText(getDirectLink()); iziToast.success({ title: 'Copiado', message: 'Link copiado' }); }}>
                        <Copy size={16} />
                      </Button>
                      <Button onClick={() => window.open(getDirectLink(), '_blank')}>
                        <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* QR CODE */}
                <Card className="border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader>
                    <CardTitle className="text-lg text-slate-800 dark:text-white flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">qr_code_2</span> Código QR
                    </CardTitle>
                    <CardDescription>Para mesas, mostrador o volantes.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center">
                    <div className="qr-print-area bg-white dark:bg-slate-700 p-4 rounded-xl border border-slate-100 dark:border-slate-600 shadow-sm mb-4">
                      {selectedBizId && (
                        <QRCode
                          value={getDirectLink()}
                          size={128}
                          level="H"
                          fgColor="#020817"
                        />
                      )}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => {
                      const qrSvg = document.querySelector('.qr-print-area svg');
                      if (!qrSvg) return;
                      const rawBizName = businesses.find(b => b.id == selectedBizId)?.name || 'Mi Negocio';
                      const bizName = rawBizName.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
                      const win = window.open('', '_blank', 'width=400,height=500');
                      win.document.write(`
                        <html><head><title>QR - ${bizName}</title>
                        <style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;font-family:system-ui,sans-serif;}
                        h2{margin-bottom:16px;color:#334155;font-size:18px;} p{color:#94a3b8;font-size:12px;margin-top:12px;}</style></head>
                        <body><h2>${bizName}</h2>${qrSvg.outerHTML}<p>Escanea para ver el menú</p></body></html>
                      `);
                      win.document.close();
                      win.onload = () => { win.print(); win.close(); };
                    }}>
                      <span className="material-symbols-outlined text-[18px] mr-2">print</span> Imprimir QR
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* EMBED CODE & IFRAME */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* WIDGET SCRIPT */}
                <Card className="bg-slate-900 text-slate-100 shadow-2xl overflow-hidden border-slate-800">
                  <CardHeader className="bg-slate-800/50 border-b border-white/5">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Code size={18} className="text-blue-400" />
                        <CardTitle className="text-lg text-white">Opción A: Widget (Boton Flotante)</CardTitle>
                      </div>
                      <Button variant="ghost" size="sm" onClick={copyToClipboard} className="text-slate-300 hover:text-white hover:bg-slate-700 gap-2">
                        <Copy size={14} /> Copiar
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 overflow-x-auto">
                    <pre className="p-6 text-sm font-mono leading-relaxed text-blue-200">
                      {getEmbedSnippet()}
                    </pre>
                    <div className="px-6 pb-4 text-xs text-slate-400">
                      Copia y pega este script en el <code>&lt;body&gt;</code> de tu sitio web.
                      Añadirá un botón flotante que abre el chat.
                    </div>
                  </CardContent>
                </Card>

                {/* IFRAME OPTION — PRO/Enterprise only */}
                {(() => {
                  const biz = businesses.find(b => b.id == selectedBizId);
                  const showIframe = biz?.plan_tier === 'PRO' || biz?.plan_tier === 'ENTERPRISE';
                  if (!showIframe) return null;
                  return (
                    <Card className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm">
                      <CardHeader className="border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/50">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <LayoutDashboard size={18} className="text-orange-500" />
                            <CardTitle className="text-lg text-slate-800 dark:text-white">Opción B: Iframe (Incrustado)</CardTitle>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => {
                            const code = `<iframe src="${window.location.origin}/embed/${selectedBizId}?mode=chat" width="400" height="600" style="border:none; border-radius:12px;"></iframe>`;
                            navigator.clipboard.writeText(code);
                            iziToast.success({ title: 'Copiado', message: 'Iframe copiado' });
                          }} className="text-slate-500 hover:text-slate-800 gap-2">
                            <Copy size={14} /> Copiar
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 space-y-4">
                        <div className="bg-slate-100 dark:bg-slate-700 p-3 rounded-lg text-xs font-mono text-slate-600 dark:text-slate-300 break-all border border-slate-200 dark:border-slate-600">
                          {`<iframe src="${window.location.origin}/embed/${selectedBizId}?mode=chat" width="400" height="600" style="border:none; border-radius:12px;"></iframe>`}
                        </div>
                        <p className="text-xs text-slate-500">
                          Usa este código para poner el chat dentro de una sección específica de tu web.
                          <br /><span className="font-semibold text-orange-600">Nota:</span> Incluye <code>?mode=chat</code> para fondo transparente y ocultar el menú.
                        </p>
                      </CardContent>
                    </Card>
                  );
                })()}
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-100 dark:border-yellow-800/40 rounded-lg p-4 flex gap-3 text-yellow-800 dark:text-yellow-300">
                <div className="mt-0.5"><Settings size={18} /></div>
                <div>
                  <h4 className="font-bold text-sm">¿Necesitas ayuda?</h4>
                  <p className="text-sm mt-1 dark:text-yellow-400/80">Si usas WordPress, Wix o Shopify, contáctanos para enviarte el plugin oficial.</p>
                </div>
              </div>
            </div>
          )
        }

        {/* VIEW: WHATSAPP PREMIUM */}
        {
          activeTab === 'whatsapp' && (() => {
            const biz = businesses.find(b => b.id == selectedBizId);
            const isProOrEnterprise = biz?.plan_tier === 'PRO' || biz?.plan_tier === 'ENTERPRISE';
            const isPlanActive = biz?.plan_expires_at && new Date(biz.plan_expires_at.replace(' ', 'T')) > new Date();

            return (
              <div className="max-w-5xl mx-auto space-y-6">
                <header className="pb-4 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <MessageCircle size={32} className="text-emerald-500" />
                    <div>
                      <h2 className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
                        WhatsApp API
                        <span className="bg-gradient-to-r from-emerald-500 to-green-600 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                          <Crown size={12} /> Exclusivo Premium
                        </span>
                        <span className="bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                          Beta
                        </span>
                      </h2>
                      <p className="text-slate-500 dark:text-slate-400 mt-1">Sincroniza el cerebro de tu IA a un número oficial de WhatsApp conectado con Meta.</p>
                    </div>
                  </div>
                </header>

                {/* Beta notice */}
                <div className="mb-5 flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25">
                  <span className="text-amber-500 text-lg shrink-0">🧪</span>
                  <div>
                    <p className="text-sm font-bold text-amber-700 dark:text-amber-400">Funcionalidad en Beta</p>
                    <p className="text-xs text-amber-600 dark:text-amber-500 mt-0.5">WhatsApp Business API está en pruebas activas. Si encuentras algún error o comportamiento inesperado, por favor repórtalo — tu feedback nos ayuda a mejorarlo.</p>
                  </div>
                </div>

                {!isProOrEnterprise || !isPlanActive ? (
                  <div className="text-center py-16 px-4 bg-white dark:bg-slate-800/40 rounded-xl border border-dashed border-emerald-500/30">
                    <Crown size={48} className="mx-auto text-emerald-500 mb-4 drop-shadow-sm" />
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Función Premium</h3>
                    <p className="max-w-md mx-auto text-slate-500 dark:text-slate-400 text-sm mb-6">
                      La integración avanzada con WhatsApp Business API está disponible únicamente para usuarios de los planes PRO y Enterprise.
                    </p>
                    <Button onClick={() => switchTab('billing')} className="bg-emerald-600 hover:bg-emerald-500 shadow-md">
                      Ver planes y mejorar
                    </Button>
                  </div>
                ) : (
                  <Card className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-emerald-900/30 shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                    <div className="h-1.5 bg-gradient-to-r from-emerald-400 to-green-600"></div>
                    <CardHeader className="border-b border-slate-100 dark:border-emerald-900/20 bg-white dark:bg-slate-800/40 pb-4">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2 rounded-xl text-emerald-600 dark:text-emerald-400 shadow-sm">
                            <Smartphone size={20} />
                          </div>
                          <div>
                            <CardTitle className="text-lg text-slate-800 dark:text-white leading-none mb-1">Conexión con Meta Developers</CardTitle>
                            <p className="text-xs font-normal text-slate-500 dark:text-slate-400">Ingresa las credenciales de tu aplicación de WhatsApp.</p>
                          </div>
                        </div>
                        {waConfig && (
                          <div className="flex items-center gap-2 text-xs">
                            Sincronización:
                            <span className={cn("px-2.5 py-1 rounded-full font-bold shadow-sm", waConfig.whatsapp_enabled ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400")}>
                              {waConfig.whatsapp_enabled ? 'En línea y Activa' : 'Pausada'}
                            </span>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                        {/* Left: Instructions */}
                        <div className="space-y-4">
                          <div className="prose prose-sm dark:prose-invert prose-p:leading-snug bg-white/50 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                            <h4 className="font-bold text-slate-800 dark:text-slate-200 m-0 mb-3 flex items-center gap-2">
                              <CheckCircle size={16} className="text-emerald-500" />
                              Requisitos Previos
                            </h4>
                            <ol className="pl-4 text-slate-600 dark:text-slate-300 space-y-1">
                              <li>Crea una app en <a href="https://developers.facebook.com/" target="_blank" rel="noreferrer" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">Meta for Developers</a>.</li>
                              <li>Añade el producto <strong>WhatsApp</strong> a tu aplicación empresarial.</li>
                              <li>Añade un número de teléfono en la configuración de la API.</li>
                              <li>Genera un Token de Acceso Permanente.</li>
                            </ol>
                          </div>

                          <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 rounded-xl shadow-inner relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-2 opacity-5">
                              <Link2 size={64} />
                            </div>
                            <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2 z-10 relative">
                              <Link2 size={16} className="text-blue-500" /> URL del Webhook
                            </h5>
                            <div className="flex items-center gap-2 z-10 relative">
                              <code className="flex-1 bg-white dark:bg-slate-800 px-3 py-2 rounded-lg text-xs font-mono text-slate-800 dark:text-slate-200 shadow-sm border border-slate-200 dark:border-slate-700 select-all overflow-hidden text-ellipsis whitespace-nowrap">
                                {waConfig?.webhook_url || "Cargando..."}
                              </code>
                              <Button variant="outline" size="sm" className="h-9 shrink-0 gap-2 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => {
                                if (waConfig?.webhook_url) {
                                  navigator.clipboard.writeText(waConfig.webhook_url);
                                  iziToast.success({ title: 'Copiado', message: 'URL del Webhook copiada' });
                                }
                              }}><Copy size={14} /> Copiar</Button>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 leading-relaxed z-10 relative">
                              Pega esta URL en el panel de Meta al configurar el Webhook y usa el "Verify Token" que definas en el formulario de al lado. Asegúrate de suscribirte al evento <strong>messages</strong>.
                            </p>
                          </div>
                        </div>

                        {/* Right: Form */}
                        <div className="space-y-5 bg-white dark:bg-slate-900/60 p-5 md:p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-md">
                          <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm border-b border-slate-100 dark:border-slate-800 pb-2">Credenciales de Acceso</h4>

                          <div className="space-y-4">
                            <div>
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 block">Phone Number ID <span className="text-red-500 font-normal">*</span></label>
                              <Input
                                className="h-10 text-sm bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus-visible:ring-emerald-500"
                                placeholder="Ej. 104561239845"
                                value={waForm.phone_id}
                                onChange={e => setWaForm({ ...waForm, phone_id: e.target.value })}
                              />
                            </div>

                            <div>
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 flex items-center justify-between">
                                <span>Access Token <span className="text-red-500 font-normal">*</span></span>
                                {waConfig?.has_token && <span className="text-[10px] text-emerald-600 font-bold bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 rounded-full shadow-sm">Guardado de forma segura</span>}
                              </label>
                              <Input
                                type="password"
                                className="h-10 text-sm bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus-visible:ring-emerald-500 font-mono tracking-widest placeholder:tracking-normal"
                                placeholder={waConfig?.has_token ? "(Déjalo vacío para mantener el actual)" : "EAALxxxxx..."}
                                value={waForm.token}
                                onChange={e => setWaForm({ ...waForm, token: e.target.value })}
                              />
                            </div>

                            <div>
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 block">Verify Token <span className="text-red-500 font-normal">*</span></label>
                              <Input
                                className="h-10 text-sm bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus-visible:ring-emerald-500"
                                placeholder="Crea una contraseña secreta"
                                value={waForm.verify_token}
                                onChange={e => setWaForm({ ...waForm, verify_token: e.target.value })}
                              />
                              <p className="text-[10px] text-slate-400 mt-1">Este token lo inventas tú para asegurar la conexión con Meta.</p>
                            </div>

                            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg border border-slate-100 dark:border-slate-700/50">
                                <Switch
                                  id="wa-enable"
                                  checked={waForm.enabled}
                                  onCheckedChange={v => setWaForm({ ...waForm, enabled: v })}
                                />
                                <label htmlFor="wa-enable" className="text-sm font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                                  Habilitar Respuestas IA
                                </label>
                              </div>
                              <Button
                                onClick={saveWaConfig}
                                disabled={isSavingWa}
                                className="h-10 w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all active:scale-95 px-6"
                              >
                                {isSavingWa ? (
                                  <><span className="animate-spin mr-2">⟳</span> Validando...</>
                                ) : (
                                  'Guardar Configuración'
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            );
          })()
        }

        {/* VIEW: TELEGRAM BOT */}
        {
          activeTab === 'telegram' && (() => {
            const biz = businesses.find(b => b.id == selectedBizId);
            const isProOrEnterprise = biz?.plan_tier === 'PRO' || biz?.plan_tier === 'ENTERPRISE';
            const isPlanActive = biz?.plan_expires_at && new Date(biz.plan_expires_at.replace(' ', 'T')) > new Date();

            return (
              <div className="max-w-5xl mx-auto space-y-6">
                <header className="pb-4 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <Send size={32} className="text-sky-500" />
                    <div>
                      <h2 className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
                        Telegram Bot
                        <span className="bg-gradient-to-r from-sky-500 to-blue-600 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm ml-2">
                          <Crown size={12} /> Exclusivo Premium
                        </span>
                      </h2>
                      <p className="text-slate-500 dark:text-slate-400 mt-1">Conecta tu IA a un bot de Telegram. El webhook se registra automáticamente al guardar.</p>
                    </div>
                  </div>
                </header>

                {!isProOrEnterprise || !isPlanActive ? (
                  <div className="text-center py-16 px-4 bg-white dark:bg-slate-800/40 rounded-xl border border-dashed border-sky-500/30">
                    <Crown size={48} className="mx-auto text-sky-500 mb-4 drop-shadow-sm" />
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Función Premium</h3>
                    <p className="max-w-md mx-auto text-slate-500 dark:text-slate-400 text-sm mb-6">
                      La integración con Telegram Bot está disponible únicamente para usuarios de los planes PRO y Enterprise.
                    </p>
                    <Button onClick={() => switchTab('billing')} className="bg-sky-600 hover:bg-sky-500 shadow-md">
                      Ver planes y mejorar
                    </Button>
                  </div>
                ) : (
                  <Card className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-sky-900/30 shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                    <div className="h-1.5 bg-gradient-to-r from-sky-400 to-blue-600"></div>
                    <CardHeader className="border-b border-slate-100 dark:border-sky-900/20 bg-white dark:bg-slate-800/40 pb-4">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <div className="bg-sky-100 dark:bg-sky-900/30 p-2 rounded-xl text-sky-600 dark:text-sky-400 shadow-sm">
                            <Send size={20} />
                          </div>
                          <div>
                            <CardTitle className="text-lg text-slate-800 dark:text-white leading-none mb-1">Conexión con Telegram BotFather</CardTitle>
                            <p className="text-xs font-normal text-slate-500 dark:text-slate-400">Ingresa el token de tu bot de Telegram.</p>
                          </div>
                        </div>
                        {tgConfig && (
                          <div className="flex items-center gap-2 text-xs">
                            Sincronización:
                            <span className={cn("px-2.5 py-1 rounded-full font-bold shadow-sm", tgConfig.telegram_enabled ? "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-400" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400")}>
                              {tgConfig.telegram_enabled ? 'En línea y Activa' : 'Pausada'}
                            </span>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                        {/* Left: Instructions */}
                        <div className="space-y-4">
                          <div className="prose prose-sm dark:prose-invert prose-p:leading-snug bg-white/50 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                            <h4 className="font-bold text-slate-800 dark:text-slate-200 m-0 mb-3 flex items-center gap-2">
                              <CheckCircle size={16} className="text-sky-500" />
                              Cómo crear tu bot
                            </h4>
                            <ol className="pl-4 text-slate-600 dark:text-slate-300 space-y-1">
                              <li>Abre Telegram y busca <strong>@BotFather</strong>.</li>
                              <li>Envía el comando <code>/newbot</code> y sigue las instrucciones.</li>
                              <li>Copia el <strong>Bot Token</strong> que te entrega BotFather.</li>
                              <li>Pégalo en el formulario y guarda. El webhook se registra solo.</li>
                            </ol>
                          </div>

                          {tgConfig?.telegram_bot_username && (
                            <div className="bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800/40 p-4 rounded-xl">
                              <p className="text-xs font-bold text-sky-700 dark:text-sky-400 mb-1">Bot activo</p>
                              <a
                                href={`https://t.me/${tgConfig.telegram_bot_username}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sky-600 dark:text-sky-300 font-mono font-bold hover:underline"
                              >
                                @{tgConfig.telegram_bot_username}
                              </a>
                            </div>
                          )}

                          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 p-3 rounded-xl">
                            <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
                              <strong>Nota:</strong> Telegram, WhatsApp y el chat web comparten el mismo pool de mensajes mensuales. Si activas los 3 canales, el cupo se consume más rápido.
                            </p>
                          </div>
                        </div>

                        {/* Right: Form */}
                        <div className="space-y-5 bg-white dark:bg-slate-900/60 p-5 md:p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-md">
                          <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm border-b border-slate-100 dark:border-slate-800 pb-2">Credenciales del Bot</h4>

                          <div className="space-y-4">
                            <div>
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 flex items-center justify-between">
                                <span>Bot Token <span className="text-red-500 font-normal">*</span></span>
                                {tgConfig?.has_token && <span className="text-[10px] text-sky-600 font-bold bg-sky-100 dark:bg-sky-900/40 px-2 py-0.5 rounded-full shadow-sm">Guardado de forma segura</span>}
                              </label>
                              <Input
                                type="password"
                                className="h-10 text-sm bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus-visible:ring-sky-500 font-mono tracking-widest placeholder:tracking-normal"
                                placeholder={tgConfig?.has_token ? "(Déjalo vacío para mantener el actual)" : "1234567890:ABCdef..."}
                                value={tgForm.token}
                                onChange={e => setTgForm({ ...tgForm, token: e.target.value })}
                              />
                            </div>

                            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg border border-slate-100 dark:border-slate-700/50">
                                <Switch
                                  id="tg-enable"
                                  checked={tgForm.enabled}
                                  onCheckedChange={v => setTgForm({ ...tgForm, enabled: v })}
                                />
                                <label htmlFor="tg-enable" className="text-sm font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                                  Habilitar Respuestas IA
                                </label>
                              </div>
                              <Button
                                onClick={saveTgConfig}
                                disabled={isSavingTg}
                                className="h-10 w-full sm:w-auto bg-sky-600 hover:bg-sky-500 text-white shadow-md transition-all active:scale-95 px-6"
                              >
                                {isSavingTg ? (
                                  <><span className="animate-spin mr-2">⟳</span> Validando...</>
                                ) : (
                                  'Guardar Configuración'
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            );
          })()
        }

        {/* VIEW: NOTIFICATIONS */}
        {
          activeTab === 'notifications' && (
            <div className="max-w-4xl mx-auto space-y-6">
              <header className="pb-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <div>
                  <h2 className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-3">
                    <Bell size={28} className="text-blue-500" /> Notificaciones
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 mt-1">Anuncios y novedades de Dilo</p>
                </div>

                {dismissedBroadcasts.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDismissedBroadcasts([]);
                      localStorage.removeItem('dilo_dismissed_broadcasts');
                      iziToast.info({ title: 'Historial', message: 'Notificaciones restauradas' });
                    }}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                  >
                    <Eye size={16} className="mr-2" /> Ver historial oculto
                  </Button>
                )}
              </header>

              {broadcasts.filter(b => !dismissedBroadcasts.includes(b.id)).length === 0 ? (
                <div className="text-center py-20 flex flex-col items-center gap-3">
                  <img src="/mascot.png" alt="Dilo" className="w-16 h-16 opacity-40 empty-state-mascot" width="64" height="64" loading="lazy" />
                  <div>
                    <h3 className="font-semibold text-slate-600 dark:text-slate-300 text-sm">Todo tranquilo</h3>
                    <p className="text-xs text-slate-400 mt-1">Sin notificaciones nuevas por ahora.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {broadcasts.filter(b => !dismissedBroadcasts.includes(b.id)).map(bc => (
                    <Card key={bc.id} className="border-blue-100 dark:border-blue-900/30 bg-gradient-to-r from-blue-50/80 to-white dark:from-blue-900/20 dark:to-slate-800 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-4 flex-1 min-w-0">
                            <div className="shrink-0 w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center mt-0.5">
                              <span className="text-lg">📢</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-slate-800 dark:text-white text-base">{bc.title}</h3>
                              <p className="text-slate-600 dark:text-slate-400 text-sm mt-1 leading-relaxed">{bc.message}</p>
                              <div className="flex items-center gap-3 mt-3">
                                {bc.action_url && (
                                  <a href={bc.action_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline">
                                    Ver más →
                                  </a>
                                )}
                                {bc.created_at && (
                                  <span className="text-xs text-slate-400">
                                    {new Date(bc.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => setDismissedBroadcasts(prev => [...prev, bc.id])}
                            className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            title="Descartar"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )
        }

      </main >

      {/* CONFIRM LOGOUT */}
      < SimpleDialog
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title="¿Cerrar Sesión?"
        description="Tendrás que ingresar tus credenciales nuevamente."
        confirmText="Salir"
        onConfirm={performLogout}
      />

      {/* DELETE PRODUCT CONFIRM */}
      < SimpleDialog
        isOpen={!!productToDelete}
        onClose={() => setProductToDelete(null)}
        title="¿Borrar Producto?"
        description={productToDelete ? `Eliminarás "${productToDelete.name}" del menú.` : ''}
        confirmText="Borrar"
        onConfirm={confirmDeleteProduct}
      />

      {/* DELETE ORDER CONFIRM */}
      < SimpleDialog
        isOpen={!!orderToDelete}
        onClose={() => setOrderToDelete(null)}
        title="¿Borrar Orden?"
        description={orderToDelete ? `Esta acción no se puede deshacer.` : ''}
        confirmText="Borrar Orden"
        onConfirm={confirmDeleteOrder}
      />

      {/* ORDER DETAILS MODAL */}
      < OrderDetailModal
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        order={selectedOrder}
        category={businesses.find(b => b.id == selectedBizId)?.category || 'RESTAURANTE'}
      />

      {/* PDF ERROR MODAL */}
      < SimpleDialog
        isOpen={!!pdfError}
        onClose={() => setPdfError(null)}
        title="⚠️ PDF No Legible"
        description={pdfError}
        confirmText="Entendido"
        onConfirm={() => setPdfError(null)}
      />

      {/* EDIT BUSINESS MODAL */}
      <Dialog open={isEditBusinessOpen} onOpenChange={setIsEditBusinessOpen}>
        <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden bg-slate-50 dark:bg-slate-900 gap-0">
          <DialogHeader className="p-6 pb-4 bg-white dark:bg-slate-800 border-b dark:border-slate-700 shrink-0">
            <DialogTitle className="text-xl font-bold flex items-center gap-2 text-slate-800 dark:text-white">
              <Store className="text-dilo-coral" /> Editar Negocio
            </DialogTitle>
            <DialogDescription className="hidden">Edición de negocio</DialogDescription>
          </DialogHeader>

          {/* Mobile Tab Bar */}
          <div className="flex md:hidden overflow-x-auto border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 shrink-0 px-2 py-1.5 gap-1 scrollbar-hide">
            {[
              { key: 'general', label: 'General', icon: <Building2 size={14} />, color: 'text-dilo-coral' },
              { key: 'regional', label: 'Regional', icon: <span className="material-symbols-outlined text-[14px]">public</span>, color: 'text-blue-600' },
              { key: 'rules', label: 'Reglas', icon: <Bot size={14} />, color: 'text-blue-600' },
              { key: 'schedule', label: 'Horarios', icon: <Clock size={14} />, color: 'text-green-600' },
              { key: 'products', label: editBizData?.category === 'SOPORTE' ? 'FAQ / Recursos' : 'Menú', icon: <Utensils size={14} />, color: 'text-orange-600' },
              { key: 'brand', label: 'Marca', icon: <Palette size={14} />, color: 'text-primary' },
              { key: 'billing', label: 'Facturación', icon: <CreditCard size={14} />, color: 'text-green-600' },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveEditTab(tab.key)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-all shrink-0",
                  activeEditTab === tab.key
                    ? `bg-white dark:bg-slate-700 ${tab.color} shadow-sm ring-1 ring-slate-200 dark:ring-slate-600`
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-white/5"
                )}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* SIDEBAR NAVIGATION (Desktop) */}
            <div className="w-64 bg-slate-50 dark:bg-slate-800/50 border-r border-slate-200 dark:border-slate-700 p-3 flex flex-col gap-1 overflow-y-auto hidden md:flex shrink-0">
              <button
                onClick={() => setActiveEditTab('general')}
                className={cn("text-left px-3 py-2.5 rounded-md text-sm font-medium transition-all flex items-center gap-3", activeEditTab === 'general' ? "bg-white dark:bg-slate-700 text-dilo-coral shadow-sm ring-1 ring-slate-200 dark:ring-slate-600" : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-slate-300")}
              >
                <Building2 size={16} /> General
              </button>
              <button
                onClick={() => setActiveEditTab('regional')}
                className={cn("text-left px-3 py-2.5 rounded-md text-sm font-medium transition-all flex items-center gap-3", activeEditTab === 'regional' ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600" : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-slate-300")}
              >
                <span className="material-symbols-outlined text-[18px]">public</span> Regional
              </button>
              <button
                onClick={() => setActiveEditTab('billing')}
                className={cn("text-left px-3 py-2.5 rounded-md text-sm font-medium transition-all flex items-center gap-3", activeEditTab === 'billing' ? "bg-white dark:bg-slate-700 text-green-600 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600" : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-slate-300")}
              >
                <CreditCard size={16} /> Facturación
              </button>
              <button
                onClick={() => setActiveEditTab('rules')}
                className={cn("text-left px-3 py-2.5 rounded-md text-sm font-medium transition-all flex items-center gap-3", activeEditTab === 'rules' ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600" : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-slate-300")}
              >
                <Bot size={16} /> Reglas IA
              </button>
              <button
                onClick={() => setActiveEditTab('schedule')}
                className={cn("text-left px-3 py-2.5 rounded-md text-sm font-medium transition-all flex items-center gap-3", activeEditTab === 'schedule' ? "bg-white dark:bg-slate-700 text-green-600 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600" : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-slate-300")}
              >
                <Clock size={16} /> Horarios
              </button>
              <button
                onClick={() => setActiveEditTab('products')}
                className={cn("text-left px-3 py-2.5 rounded-md text-sm font-medium transition-all flex items-center gap-3", activeEditTab === 'products' ? "bg-white dark:bg-slate-700 text-orange-600 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600" : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-slate-300")}
              >
                <Utensils size={16} /> {editBizData?.category === 'SOPORTE' ? 'FAQ / Recursos' : 'Menú / Productos'}
              </button>
              <button
                onClick={() => setActiveEditTab('brand')}
                className={cn("text-left px-3 py-2.5 rounded-md text-sm font-medium transition-all flex items-center gap-3", activeEditTab === 'brand' ? "bg-white dark:bg-slate-700 text-primary shadow-sm ring-1 ring-slate-200 dark:ring-slate-600" : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-slate-300")}
              >
                <Palette size={16} /> Marca / Colores
              </button>
            </div>

            {/* CONTENT AREA */}
            <div className="flex-1 p-6 overflow-y-auto bg-white dark:bg-slate-900 relative">

              {/* TAB: REGIONAL */}
              {activeEditTab === 'regional' && (
                <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 rounded-lg p-4 flex gap-3">
                    <div className="p-2 bg-blue-100/50 dark:bg-blue-800/30 rounded-lg h-fit"><span className="material-symbols-outlined text-blue-600 dark:text-blue-400">public</span></div>
                    <div>
                      <h4 className="font-bold text-blue-900 dark:text-blue-300 text-sm">Configuración Regional</h4>
                      <p className="text-xs text-blue-700/80 dark:text-blue-400/80 mt-1">Define la zona horaria y la moneda de tu negocio para que la IA funcione correctamente.</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium dark:text-slate-300">Zona Horaria</label>
                      <select
                        value={editBizData.timezone || 'America/Bogota'}
                        onChange={(e) => setEditBizData({ ...editBizData, timezone: e.target.value })}
                        className="w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 dark:text-white rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      >
                        <option value="America/Bogota">🇨🇴 Bogotá (GMT-5)</option>
                        <option value="America/Mexico_City">🇲🇽 Ciudad de México (GMT-6)</option>
                        <option value="America/Lima">🇵🇪 Lima (GMT-5)</option>
                        <option value="America/Santiago">🇨🇱 Santiago (GMT-4)</option>
                        <option value="America/Argentina/Buenos_Aires">🇦🇷 Buenos Aires (GMT-3)</option>
                        <option value="America/New_York">🇺🇸 New York (GMT-5)</option>
                        <option value="Europe/Madrid">🇪🇸 Madrid (GMT+1)</option>
                      </select>
                      <p className="text-xs text-slate-400">Determina "hoy", "mañana" y horarios de apertura.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium dark:text-slate-300">Moneda (Código)</label>
                        <select
                          value={editBizData.currency_code || 'COP'}
                          onChange={(e) => {
                            const symbolMap = { COP: '$', USD: '$', EUR: '€', MXN: '$', ARS: '$', CLP: '$', PEN: 'S/' };
                            setEditBizData({ ...editBizData, currency_code: e.target.value, currency_symbol: symbolMap[e.target.value] || '$' });
                          }}
                          className="w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 dark:text-white rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="COP">Peso Colombiano (COP)</option>
                          <option value="USD">Dólar (USD)</option>
                          <option value="EUR">Euro (EUR)</option>
                          <option value="MXN">Peso Mexicano (MXN)</option>
                          <option value="ARS">Peso Argentino (ARS)</option>
                          <option value="CLP">Peso Chileno (CLP)</option>
                          <option value="PEN">Sol Peruano (PEN)</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium dark:text-slate-300">Símbolo</label>
                        <Input
                          value={editBizData.currency_symbol || '$'}
                          onChange={(e) => setEditBizData({ ...editBizData, currency_symbol: e.target.value })}
                          className="text-center font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: BILLING */}
              {activeEditTab === 'billing' && (
                <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
                  <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex gap-3">
                    <div className="p-2 bg-green-100/50 rounded-lg h-fit"><CreditCard className="text-green-600" size={20} /></div>
                    <div>
                      <h4 className="font-bold text-green-900 text-sm">Suscripción y Pagos</h4>
                      <p className="text-xs text-green-700/80 mt-1">Gestiona tu plan y actualiza cuando lo necesites.</p>
                    </div>
                  </div>

                  <PricingSection
                    businessId={selectedBizId}
                    currentPlan={businesses.find(b => b.id === selectedBizId)?.plan_tier}
                  />
                </div>
              )}

              {/* TAB: GENERAL */}
              {activeEditTab === 'general' && (
                <div className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nombre del Negocio</label>
                      <Input
                        value={editBizData.name}
                        onChange={(e) => setEditBizData({ ...editBizData, name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Categoría</label>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        value={editBizData.category}
                        onChange={(e) => setEditBizData({ ...editBizData, category: e.target.value })}
                      >
                        <option value="RESTAURANTE">Restaurante 🍔</option>
                        <option value="HOSPEDAJE">Hospedaje / Hotel 🏨</option>
                        <option value="SALUD">Salud / Citas 🩺</option>
                        <option value="BELLEZA">Belleza & Estética 💅</option>
                        <option value="SERVICIOS">Servicios Profesionales 🔧</option>
                        <option value="SOPORTE">Soporte / FAQ 💬</option>
                        <option value="TIENDA">Tienda / Retail 🛍️</option>
                        <option value="OTRO">Otro Servicio 📦</option>
                        {/* Backward compat for businesses created with 'CITAS' */}
                        {editBizData.category === 'CITAS' && <option value="CITAS">Consultorio / Citas (Legado)</option>}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Dirección</label>
                    <Input
                      value={editBizData.address || ''}
                      onChange={(e) => setEditBizData({ ...editBizData, address: e.target.value })}
                      placeholder="Ej: Calle 123 # 45-67"
                    />
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-medium">Ubicación (Mapa)</label>
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">Radio: {editBizData.delivery_radius_km} km</span>
                    </div>

                    <div className="h-[280px] border rounded-lg overflow-hidden relative shadow-sm ring-4 ring-slate-50">
                      <MapComponent
                        initialLat={editBizData.latitude}
                        initialLng={editBizData.longitude}
                        onLocationSelect={(pos) => setEditBizData({ ...editBizData, latitude: pos.lat, longitude: pos.lng })}
                        height="100%"
                        immediateUpdate={true}
                        radiusKm={editBizData.delivery_radius_km}
                      />
                    </div>
                    <div className="flex items-center gap-4 px-1">
                      <span className="text-xs font-medium">Cobertura:</span>
                      <input
                        type="range" min="1" max="20" step="1"
                        aria-label={`Radio de cobertura: ${editBizData.delivery_radius_km} km`}
                        className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        value={editBizData.delivery_radius_km}
                        onChange={(e) => setEditBizData({ ...editBizData, delivery_radius_km: parseInt(e.target.value) })}
                      />
                      <div className="flex items-center gap-1 min-w-[70px]">
                        <input
                          type="number"
                          min="1" max="50"
                          className="w-12 h-8 text-center text-sm border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                          value={editBizData.delivery_radius_km}
                          onChange={(e) => setEditBizData({ ...editBizData, delivery_radius_km: parseInt(e.target.value) || 1 })}
                        />
                        <span className="text-xs text-slate-500">km</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: RULES */}
              {activeEditTab === 'rules' && (
                <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200 h-full flex flex-col">
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 rounded-lg p-4 flex gap-3 shrink-0">
                    <div className="p-2 bg-blue-100/50 dark:bg-blue-800/30 rounded-lg h-fit"><Bot className="text-blue-600 dark:text-blue-400" size={20} /></div>
                    <div>
                      <h4 className="font-bold text-blue-900 dark:text-blue-300 text-sm">Cerebro del Bot</h4>
                      <p className="text-xs text-blue-700/80 dark:text-blue-400/80 mt-1 leading-relaxed">
                        Define las "leyes" de tu negocio. La IA usará esto para responder preguntas de clientes.
                        <br />Ej: "No se permite fumar", "Check-out a las 11AM", "No hacemos devoluciones".
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col min-h-0">
                    <label className="text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">Reglas y FAQs</label>
                    <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                      {rulesList.map((rule, idx) => (
                        <div key={rule.id} className="flex gap-2 items-center group animate-in slide-in-from-left-2 duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                          <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-800/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                            {idx + 1}
                          </div>
                          <input
                            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 dark:text-white px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all shadow-sm"
                            value={rule.value}
                            onChange={(e) => handleRuleChange(idx, e.target.value)}
                            placeholder="Escribe una regla o pregunta frecuente..."
                            autoFocus={idx === rulesList.length - 1 && idx > 0}
                          />
                          <button
                            onClick={() => removeRule(idx)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            title="Eliminar regla"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}

                      <button
                        onClick={addRule}
                        className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 px-3 py-2 rounded-lg transition-colors w-fit mt-2"
                      >
                        <Plus size={16} /> Agregar Regla
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: SCHEDULE */}
              {activeEditTab === 'schedule' && (
                <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium dark:text-slate-300">
                      {editBizData.category === 'HOSPEDAJE' ? 'Horarios del Hotel' : 'Configuración Semanal'}
                    </label>
                    <Badge variant="outline" className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800">Visible para Clientes</Badge>
                  </div>

                  {editBizData.category === 'HOSPEDAJE' ? (
                    // ── HOSPEDAJE: solo Check-in / Check-out ──────────────────
                    <div className="space-y-3 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
                      {[{ key: 'checkin', label: 'Check-in', default: '15:00' }, { key: 'checkout', label: 'Check-out', default: '12:00' }].map(({ key, label, default: def }) => {
                        const scheduleObj = typeof editBizData.schedule === 'object' && editBizData.schedule !== null ? editBizData.schedule : {};
                        const time = scheduleObj[key]?.start || def;
                        return (
                          <div key={key} className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 shadow-sm rounded-lg hover:border-dilo-coral/30 transition-colors">
                            <span className="font-bold text-sm text-slate-700 dark:text-slate-200 min-w-[120px]">{label}</span>
                            <input
                              type="time"
                              value={time}
                              onChange={(e) => {
                                const newSchedule = { ...(typeof editBizData.schedule === 'object' && editBizData.schedule !== null ? editBizData.schedule : {}) };
                                newSchedule[key] = { start: e.target.value };
                                setEditBizData({ ...editBizData, schedule: newSchedule });
                              }}
                              className="border dark:border-slate-600 rounded px-2 py-1 text-sm bg-slate-50 dark:bg-slate-700 dark:text-white focus:bg-white dark:focus:bg-slate-600 transition-colors outline-none focus:ring-1 focus:ring-dilo-coral"
                            />
                          </div>
                        );
                      })}
                      <p className="text-xs text-slate-400 pt-1">Los hoteles atienden 24/7. Solo configura las horas de ingreso y salida.</p>
                    </div>
                  ) : (
                    // ── OTROS NEGOCIOS: semana normal ─────────────────────────
                    <div className="space-y-3 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
                      {DAYS_ORDER.map(day => {
                        const scheduleObj = typeof editBizData.schedule === 'object' && editBizData.schedule !== null ? editBizData.schedule : defaultSchedule;
                        const times = scheduleObj[day] || { isOpen: false, start: '09:00', end: '18:00' };
                        return (
                          <div key={day} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 shadow-sm rounded-lg hover:border-dilo-coral/30 transition-colors gap-2">
                            <div className="flex items-center gap-3 min-w-[140px]">
                              <div className="relative flex items-center">
                                <input
                                  type="checkbox"
                                  checked={times.isOpen}
                                  onChange={(e) => {
                                    const newSchedule = { ...(typeof editBizData.schedule === 'object' && editBizData.schedule !== null ? editBizData.schedule : defaultSchedule) };
                                    if (!newSchedule[day]) newSchedule[day] = {};
                                    newSchedule[day] = { ...newSchedule[day], isOpen: e.target.checked };
                                    setEditBizData({ ...editBizData, schedule: newSchedule });
                                  }}
                                  className="peer h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                                />
                              </div>
                              <span className="capitalize font-bold text-sm text-slate-700 dark:text-slate-200">
                                {day === 'Monday' ? 'Lunes' : day === 'Tuesday' ? 'Martes' : day === 'Wednesday' ? 'Miércoles' : day === 'Thursday' ? 'Jueves' : day === 'Friday' ? 'Viernes' : day === 'Saturday' ? 'Sábado' : 'Domingo'}
                              </span>
                            </div>
                            {times.isOpen ? (
                              <div className="flex items-center gap-2">
                                <input type="time" value={times.start} onChange={(e) => {
                                  const newSchedule = { ...(typeof editBizData.schedule === 'object' && editBizData.schedule !== null ? editBizData.schedule : defaultSchedule) };
                                  newSchedule[day] = { ...times, start: e.target.value };
                                  setEditBizData({ ...editBizData, schedule: newSchedule });
                                }} className="border dark:border-slate-600 rounded px-2 py-1 text-sm bg-slate-50 dark:bg-slate-700 dark:text-white focus:bg-white dark:focus:bg-slate-600 transition-colors outline-none focus:ring-1 focus:ring-dilo-coral" />
                                <span className="text-slate-300">-</span>
                                <input type="time" value={times.end} onChange={(e) => {
                                  const newSchedule = { ...(typeof editBizData.schedule === 'object' && editBizData.schedule !== null ? editBizData.schedule : defaultSchedule) };
                                  newSchedule[day] = { ...times, end: e.target.value };
                                  setEditBizData({ ...editBizData, schedule: newSchedule });
                                }} className="border dark:border-slate-600 rounded px-2 py-1 text-sm bg-slate-50 dark:bg-slate-700 dark:text-white focus:bg-white dark:focus:bg-slate-600 transition-colors outline-none focus:ring-1 focus:ring-dilo-coral" />
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 font-medium italic px-2 bg-slate-100 dark:bg-slate-700 rounded-full">Cerrado</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: PRODUCTS */}
              {activeEditTab === 'products' && (
                <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col h-full">
                  <div className="flex justify-between items-center shrink-0">
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-white">
                        {editBizData?.category === 'SOPORTE' ? 'FAQ / Base de Conocimiento' : 'Menú Digital'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {editBizData?.category === 'SOPORTE'
                          ? 'Agrega preguntas frecuentes y recursos que el bot usará para responder.'
                          : 'Gestiona los productos que ven tus clientes.'}
                      </p>
                    </div>
                    <Button size="sm" onClick={() => setIsProductModalOpen(true)} className="gap-2 bg-slate-900 text-white hover:bg-slate-800">
                      <Plus size={16} /> {editBizData?.category === 'SOPORTE' ? 'Nueva FAQ' : 'Nuevo'}
                    </Button>
                  </div>

                  {/* Magic Import Toolbar */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-3 rounded-lg border border-blue-100 dark:border-blue-800/40 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
                      <div className="p-1.5 bg-white dark:bg-slate-700 rounded-md shadow-sm"><Bot size={16} /></div>
                      <span className="text-xs font-semibold">
                        {editBizData?.category === 'SOPORTE'
                          ? '¿Tienes un documento con preguntas frecuentes?'
                          : '¿Tienes el menú en PDF o Texto?'}
                      </span>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setIsMagicImportOpen(true)} className="bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 border-blue-200 dark:border-blue-700 h-8 text-xs">
                      Importar con IA
                    </Button>
                  </div>
                  {/* End of Magic Import Toolbar */}

                  <div className="border dark:border-slate-700 rounded-lg overflow-hidden flex-1 overflow-y-auto bg-white dark:bg-slate-800/50 shadow-sm">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium border-b dark:border-slate-700 sticky top-0 z-10">
                        <tr>
                          {editBizData?.category !== 'SOPORTE' && <th className="px-4 py-3 bg-slate-50 dark:bg-slate-800 w-14 text-center">📷</th>}
                          <th className="px-4 py-3 bg-slate-50 dark:bg-slate-800">{editBizData?.category === 'SOPORTE' ? 'Pregunta / Tema' : 'Producto'}</th>
                          {editBizData?.category !== 'SOPORTE' && <th className="px-4 py-3 text-right bg-slate-50 dark:bg-slate-800">Precio</th>}
                          <th className="px-4 py-3 text-right bg-slate-50 dark:bg-slate-800">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {products.length > 0 ? (
                          products.map(product => (
                            <tr key={product.id} className={`hover:bg-slate-50 dark:hover:bg-white/5 group transition-colors ${product.is_visible === false ? 'opacity-50' : ''}`}>
                              {editBizData?.category !== 'SOPORTE' && (
                                <td className="px-4 py-3 text-center">
                                  <button
                                    onClick={() => { setEditingProduct(product); setIsProductModalOpen(true); }}
                                    className="text-2xl hover:scale-125 transition-transform cursor-pointer"
                                    title="Click para cambiar emoji"
                                  >{product.image_url ? (
                                    <img
                                      src={product.image_url.startsWith('/')
                                        ? `${import.meta.env.VITE_API_URL}${product.image_url}`
                                        : product.image_url}
                                      alt={product.name}
                                      className="w-9 h-9 rounded-lg object-cover"
                                    />
                                  ) : (
                                    <span className="text-3xl">{product.icon || '📦'}</span>
                                  )}</button>
                                </td>
                              )}
                              <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                                <div className="flex items-center gap-2">
                                  {product.name}
                                  {product.is_visible === false && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                                      {editBizData?.category === 'SOPORTE' ? 'Inactiva' : 'Agotado'}
                                    </span>
                                  )}
                                </div>
                                {product.description && <p className="text-[10px] text-slate-400 font-normal truncate max-w-[200px]">{product.description}</p>}
                              </td>
                              {editBizData?.category !== 'SOPORTE' && (
                                <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300 font-mono">${product.price.toLocaleString()}</td>
                              )}
                              <td className="px-4 py-3 text-right">
                                {editingProduct?.id === product.id ? (
                                  <div className="flex justify-end gap-2">
                                    <Button size="sm" onClick={handleSaveProduct} className="h-7 px-2 bg-green-600 hover:bg-green-700">Guardar</Button>
                                    <Button size="sm" variant="ghost" onClick={() => setEditingProduct(null)} className="h-7 px-2 text-slate-400">Cancelar</Button>
                                  </div>
                                ) : (
                                  <div className="flex justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                                    <button
                                      onClick={() => { setEditingProduct(product); setIsProductModalOpen(true); }}
                                      className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 rounded-md transition-colors" title="Editar">
                                      <Pencil size={15} />
                                    </button>
                                    <button
                                      onClick={() => { setProductToDelete(product); }}
                                      className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 rounded-md transition-colors" title="Eliminar">
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" className="px-4 py-12 text-center text-slate-400">
                              <div className="flex flex-col items-center gap-2">
                                <div className="p-3 bg-slate-100 dark:bg-slate-700 rounded-full"><Utensils className="text-slate-300 dark:text-slate-500" size={24} /></div>
                                <p className="font-medium">Tu menú está vacío</p>
                                <p className="text-xs">Agrega productos para empezar a vender.</p>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB: BRAND */}
              {activeEditTab === 'brand' && (
                <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
                  <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/40 rounded-lg p-4 flex gap-3">
                    <div className="p-2 bg-orange-100/50 dark:bg-orange-800/30 rounded-lg h-fit"><Palette className="text-primary" size={20} /></div>
                    <div>
                      <h4 className="font-bold text-orange-900 dark:text-orange-200 text-sm">Personalización de Marca</h4>
                      <p className="text-xs text-orange-700/80 dark:text-orange-400/80 mt-1 leading-relaxed">
                        Personaliza los colores y el logo de tu chatbot. Los clientes verán tu marca en lugar de Dilo.
                        <br /><span className="font-semibold">Solo Plan PRO.</span> En el plan gratuito el chat lleva la marca Dilo.
                      </p>
                    </div>
                  </div>

                  {/* Lock notice for FREE plan */}
                  {(() => {
                    const _biz = businesses.find(b => b.id == selectedBizId);
                    const _tier = _biz?.plan_tier || 'FREE';
                    const _exp = _biz?.plan_expires_at;
                    const _active = !_exp || new Date(_exp.replace(' ', 'T')) > new Date();
                    const _locked = _tier === 'FREE' || _tier === 'BASIC' || !_active;
                    return _locked ? (
                      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-lg p-4 text-center">
                        <p className="text-sm font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-center gap-1.5"><Lock size={13} /> Requiere plan PRO o ENTERPRISE</p>
                        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">La marca propia (logo y colores) está disponible desde el plan PRO. Actualiza para eliminar la marca DILO.</p>
                      </div>
                    ) : null;
                  })()}

                  {/* Color + Logo — visually locked for FREE/BASIC plans */}
                  <div className={cn("space-y-6", (() => { const _b = businesses.find(b => b.id == selectedBizId); const _t = _b?.plan_tier || 'FREE'; const _e = _b?.plan_expires_at; const _ok = !_e || new Date(_e.replace(' ', 'T')) > new Date(); return (_t === 'FREE' || _t === 'BASIC' || !_ok) ? 'pointer-events-none opacity-40 select-none' : ''; })())}>

                    {/* Color Picker */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Color Principal</label>
                      <div className="flex items-center gap-4 p-3 border border-slate-100 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                        <div className="relative group cursor-pointer">
                          <div
                            className="w-16 h-16 rounded-xl shadow-sm border-4 border-white dark:border-slate-700 ring-1 ring-slate-200 dark:ring-slate-600 flex items-center justify-center transition-transform group-hover:scale-105"
                            style={{ backgroundColor: editBizData.brand_color || '#F97316' }}
                          >
                            <Palette size={24} className="text-white/80 drop-shadow-md" />
                          </div>
                          <input
                            type="color"
                            value={editBizData.brand_color || '#F97316'}
                            onChange={(e) => setEditBizData({ ...editBizData, brand_color: e.target.value })}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            title="Haz clic para personalizar"
                          />
                        </div>

                        <div className="flex-1">
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Personalizar Color</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight mb-2">
                            Haz clic en el cuadro de color para elegir un tono personalizado si no te gustan los predeterminados.
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded text-slate-500 dark:text-slate-300">
                              {editBizData.brand_color || '#F97316'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Colors */}
                      <div className="flex gap-2 flex-wrap">
                        {['#F97316', '#EF4444', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B', '#0EA5E9'].map(color => (
                          <button
                            key={color}
                            onClick={() => setEditBizData({ ...editBizData, brand_color: color })}
                            className={cn("w-8 h-8 rounded-full border-2 transition-transform hover:scale-110", editBizData.brand_color === color ? "border-slate-800 dark:border-white scale-110" : "border-slate-200 dark:border-slate-600")}
                            style={{ backgroundColor: color }}
                            title={color}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Logo Upload */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Logo del negocio</label>

                      {/* File Upload Zone */}
                      <div className="flex items-center gap-4">
                        <label className="cursor-pointer group relative">
                          <div className="w-20 h-20 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center overflow-hidden hover:border-primary transition-colors">
                            {logoPreview || editBizData.logo_url ? (
                              <img
                                src={logoPreview || editBizData.logo_url}
                                alt="Logo"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Camera size={24} className="text-slate-400 group-hover:text-primary transition-colors" />
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) {
                                setLogoFile(file);
                                setLogoPreview(URL.createObjectURL(file));
                              }
                            }}
                          />
                        </label>
                        <div className="text-xs text-slate-400 space-y-1">
                          <p>Haz clic para subir</p>
                          <p>PNG, JPG o WebP · máx. 2MB</p>
                          <p>Recomendado: cuadrado 256×256px</p>
                        </div>
                      </div>

                      {/* URL alternative */}
                      <div className="space-y-1">
                        <p className="text-xs text-slate-400">O usa una URL externa:</p>
                        <Input
                          value={editBizData.logo_url || ''}
                          onChange={(e) => {
                            setEditBizData({ ...editBizData, logo_url: e.target.value });
                            setLogoPreview(null);
                            setLogoFile(null);
                          }}
                          placeholder="https://tu-dominio.com/logo.png"
                        />
                      </div>
                    </div>
                  </div>{/* end color+logo lock wrapper */}

                  {/* Live Preview */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Vista Previa del Chat</label>
                    <div className="border rounded-xl overflow-hidden shadow-lg max-w-xs">
                      {/* Preview Header */}
                      <div className="p-3 flex items-center gap-2 text-white" style={{ backgroundColor: editBizData.brand_color || '#F97316' }}>
                        {editBizData.logo_url ? (
                          <img src={editBizData.logo_url} alt="Logo" className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                            <Bot size={16} />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-bold">{editBizData.name || 'Tu Negocio'}</p>
                          <div className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span>
                            <span className="text-[9px] opacity-80">En línea</span>
                          </div>
                        </div>
                      </div>
                      {/* Preview Messages */}
                      <div className="p-3 bg-slate-50 dark:bg-slate-800 space-y-2">
                        <div className="bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs p-2 rounded-xl rounded-tl-none border dark:border-slate-600 shadow-sm max-w-[85%]">¡Hola! ¿Qué deseas pedir?</div>
                        <div className="text-white text-xs p-2 rounded-xl rounded-tr-none ml-auto max-w-[75%]" style={{ backgroundColor: editBizData.brand_color || '#F97316' }}>Quiero ver el menú</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

          <DialogFooter className="p-4 border-t dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0">
            <div className="flex justify-between w-full items-center">
              <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest hidden sm:inline-block">
                MODO EDICIÓN: {activeEditTab === 'general' ? 'GENERAL' : activeEditTab}
              </span>
              <div className="flex gap-2 w-full sm:w-auto justify-end">
                <Button variant="outline" onClick={() => setIsEditBusinessOpen(false)}>Cancelar</Button>
                <Button onClick={handleUpdateBusiness} className="bg-dilo-coral hover:bg-dilo-coral/90 text-white min-w-[120px] shadow-lg shadow-dilo-coral/20">
                  {activeEditTab === 'products' ? 'Cerrar' : 'Guardar Cambios'}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT PROFILE MODAL */}
      < SimpleDialog
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        title="Mi Perfil"
        description={
          < div className="space-y-4 py-4" >
            <div className="space-y-2">
              <label className="text-sm font-medium">Tu Nombre</label>
              <Input
                value={editProfileData.name}
                onChange={(e) => setEditProfileData({ ...editProfileData, name: e.target.value })}
                placeholder="Nombre del administrador"
              />
            </div>
            <hr className="border-slate-100" />
            <div className="space-y-2">
              <label className="text-sm font-medium">Nueva Contraseña (Opcional)</label>
              <Input
                type="password"
                value={editProfileData.password}
                onChange={(e) => setEditProfileData({ ...editProfileData, password: e.target.value })}
                placeholder="Dejar en blanco para no cambiar"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Confirmar Contraseña</label>
              <Input
                type="password"
                value={editProfileData.confirmPassword}
                onChange={(e) => setEditProfileData({ ...editProfileData, confirmPassword: e.target.value })}
                placeholder="Repite la nueva contraseña"
                disabled={!editProfileData.password}
              />
            </div>
          </div >
        }
        confirmText="Actualizar Perfil"
        onConfirm={handleUpdateProfile}
      />

      {/* PDF WARNING DIALOG */}
      <SimpleDialog
        isOpen={isPdfWarningOpen}
        onClose={() => setIsPdfWarningOpen(false)}
        title="⚠️ Advertencia de PDF"
        description={
          <div className="whitespace-pre-line text-slate-600">
            {pdfWarningMessage}
          </div>
        }
        confirmText="Continuar de todos modos"
        onConfirm={confirmForceCreate}
      />

      {/* PRODUCT MODAL (Create/Edit) */}
      {(() => {
        const _isSuporteBiz = editBizData?.category === 'SOPORTE';
        return (
      <SimpleDialog
        isOpen={isProductModalOpen}
        onClose={() => { setIsProductModalOpen(false); setEditingProduct(null); }}
        title={editingProduct?.id
          ? (_isSuporteBiz ? 'Editar FAQ' : 'Editar Producto')
          : (_isSuporteBiz ? 'Nueva FAQ' : 'Nuevo Producto')}
        description={
          <div className="space-y-4 py-4">
            <div className="flex gap-4">
              {!_isSuporteBiz && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Icono</label>
                  <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 flex items-center justify-center text-3xl">
                    {editingProduct?.icon || '📦'}
                  </div>
                </div>
              )}
              <div className="space-y-2 flex-1">
                <label className="text-sm font-medium">{_isSuporteBiz ? 'Pregunta o Tema' : 'Nombre del Producto'}</label>
                <Input
                  value={editingProduct?.name || ''}
                  onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder={_isSuporteBiz ? 'Ej: ¿Cómo puedo contactarlos?' : 'Ej: Hamburguesa Doble'}
                />
              </div>
            </div>
            {!_isSuporteBiz && <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase">Elige un emoji</label>
              <div className="grid grid-cols-10 gap-1.5 p-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 max-h-28 overflow-y-auto">
                {EMOJI_PRESETS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, icon: emoji })}
                    className={cn(
                      "text-xl w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm hover:scale-110 transition-all",
                      (editingProduct?.icon || '📦') === emoji ? "bg-white dark:bg-slate-700 shadow-sm ring-2 ring-blue-400 scale-110" : ""
                    )}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>}
            {!_isSuporteBiz && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Precio</label>
                <Input
                  type="number"
                  value={editingProduct?.price || ''}
                  onChange={e => setEditingProduct({ ...editingProduct, price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">{_isSuporteBiz ? 'Respuesta' : 'Descripción (Opcional)'}</label>
              <Input
                value={editingProduct?.description || ''}
                onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                placeholder={_isSuporteBiz ? 'Escribe la respuesta a esta pregunta...' : 'Ingredientes, detalles...'}
              />
            </div>
            {/* VISIBILITY TOGGLE */}
            {editingProduct?.id && (
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${editingProduct?.is_visible !== false ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                    <Eye size={16} className={editingProduct?.is_visible !== false ? 'text-green-600' : 'text-red-500'} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {editingProduct?.is_visible !== false
                        ? (_isSuporteBiz ? 'FAQ Activa' : 'Producto Activo')
                        : (_isSuporteBiz ? 'FAQ Oculta' : 'Producto Oculto')}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {editingProduct?.is_visible !== false
                        ? (_isSuporteBiz ? 'Disponible para el bot' : 'Visible en menú y disponible para el bot')
                        : (_isSuporteBiz ? 'El bot no usará esta FAQ' : 'No aparece en el menú ni el bot lo ofrece')}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={editingProduct?.is_visible !== false}
                  onCheckedChange={v => setEditingProduct({ ...editingProduct, is_visible: v })}
                />
              </div>
            )}
            {/* IMAGE UPLOAD - PRO/Enterprise only, hidden for SOPORTE */}
            {(() => {
              const biz = businesses.find(b => b.id == selectedBizId);
              const canUploadImage = (biz?.plan_tier === 'PRO' || biz?.plan_tier === 'ENTERPRISE') && biz?.category !== 'SOPORTE';
              if (!canUploadImage) return null;
              return (
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Camera size={14} className="text-primary" />
                    Foto del Producto
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-primary dark:bg-primary/20 dark:text-orange-300">
                      {biz?.plan_tier}
                    </span>
                  </label>
                  {(productImagePreview || editingProduct?.image_url) ? (
                    <div className="relative group w-full">
                      <img
                        src={productImagePreview || (editingProduct?.image_url?.startsWith('/') ? `${import.meta.env.VITE_API_URL}${editingProduct.image_url}` : editingProduct?.image_url)}
                        alt="Preview"
                        className="w-full h-32 object-cover rounded-xl border-2 border-slate-200 dark:border-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => { setProductImageFile(null); setProductImagePreview(null); setEditingProduct({ ...editingProduct, image_url: null }); }}
                        className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-28 bg-slate-50 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                      <ImageIcon size={24} className="text-slate-400 mb-1" />
                      <span className="text-xs text-slate-400">Arrastra o haz clic para subir</span>
                      <span className="text-[10px] text-slate-300 mt-0.5">PNG, JPG, WebP (máx 5MB)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            if (file.size > 5 * 1024 * 1024) {
                              showAlert("Archivo muy pesado", "La imagen no puede pesar más de 5MB.", "warning");
                              e.target.value = null;
                              return;
                            }
                            setProductImageFile(file);
                            setProductImagePreview(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              );
            })()}
          </div>
        }
        confirmText="Guardar"
        onConfirm={handleSaveProduct}
      />
        );
      })()}

      {/* MAGIC IMPORT MODAL */}
      {(() => {
        const _isSuporteBiz = editBizData?.category === 'SOPORTE';
        return (
      <SimpleDialog
        isOpen={isMagicImportOpen}
        onClose={() => { if (!isImporting) setIsMagicImportOpen(false); }}
        title={_isSuporteBiz ? 'Importar FAQ con IA' : 'Importar Menú con IA'}
        isLoading={isImporting}
        preventAutoClose={true}
        description={
          isImporting ? (
            <div className="flex flex-col items-center py-6 gap-4">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 border-4 border-blue-100 dark:border-blue-900 rounded-full" />
                <div className="absolute inset-0 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Bot className="text-blue-500" size={22} />
                </div>
              </div>
              <div className="text-center">
                <p className="font-semibold text-slate-700 dark:text-slate-200">Analizando con IA...</p>
                <p className="text-xs text-slate-400 mt-1">
                  {_isSuporteBiz ? 'Extrayendo preguntas y respuestas' : 'Extrayendo productos y precios del menú'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  onClick={() => setMagicImportType('text')}
                  className={cn("flex-1 py-1.5 text-sm font-medium rounded-md transition-all", magicImportType === 'text' ? "bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
                >Texto / Pegar</button>
                <button
                  onClick={() => setMagicImportType('pdf')}
                  className={cn("flex-1 py-1.5 text-sm font-medium rounded-md transition-all", magicImportType === 'pdf' ? "bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
                >Subir PDF</button>
              </div>

              {magicImportType === 'text' ? (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-slate-400">
                    {_isSuporteBiz ? 'Pega tus preguntas frecuentes aquí' : 'Pega tu menú aquí'}
                  </label>
                  <textarea
                    className="w-full h-32 p-3 text-sm border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none bg-white dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder:text-slate-500"
                    placeholder={_isSuporteBiz
                      ? '¿Cómo puedo contactarlos? → Escríbenos a contacto@...\n¿Cuáles son los horarios? → Atendemos de lunes a viernes...'
                      : 'Ej: Hamburguesa $15.000, Perro Caliente $12.000...'}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                  />
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 flex flex-col items-center text-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors relative">
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setImportFile(e.target.files[0])}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400 rounded-full flex items-center justify-center mb-3">
                    <Bot size={24} />
                  </div>
                  <p className="font-medium text-slate-700 dark:text-slate-200">
                    {importFile ? importFile.name : (_isSuporteBiz ? 'Sube tu documento de FAQ en PDF' : 'Sube tu Menú en PDF')}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {_isSuporteBiz ? 'La IA extraerá preguntas y respuestas.' : 'La IA extraerá productos y precios.'}
                  </p>
                </div>
              )}
            </div>
          )
        }
        confirmText="Analizar e Importar"
        onConfirm={handleMagicImport}
      />
        );
      })()}

      {/* ===== FLOATING SUPPORT BUTTON ===== */}
      <button
        onClick={() => setIsSupportOpen(true)}
        className="fixed bottom-24 right-5 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-red-600 text-white shadow-lg shadow-primary/30 flex items-center justify-center hover:scale-110 hover:shadow-xl transition-all duration-200 group"
        title="¿Necesitas ayuda?"
      >
        <HelpCircle size={26} className="group-hover:rotate-12 transition-transform" />
      </button>

      {/* Support Dialog */}
      <SimpleDialog
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
        title="Reportar un Problema"
        description={
          <div className="space-y-4 py-2">
            <p className="text-sm text-slate-400">Cuéntanos qué pasó y te ayudaremos lo antes posible.</p>
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1 block flex items-center gap-1.5">
                <MessageCircle size={14} /> Asunto
              </label>
              <Input
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder="Ej. Error al cargar productos"
                className="bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1 block">Descripción</label>
              <textarea
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Describe el problema con detalle..."
                rows={4}
                className="w-full rounded-lg px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>
          </div>
        }
        confirmText={sendingSupport ? 'Enviando...' : '📩 Enviar Reporte'}
        onConfirm={handleSendSupport}
      />

    </div >
  );
}