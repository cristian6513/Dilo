import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import iziToast from 'izitoast'
import { Button } from "@/components/ui/button"
import { SimpleDialog } from "@/components/ui/simple-dialog"
import { Input } from "@/components/ui/input"
import MapComponent from './components/MapComponent'
import PageMeta from './components/PageMeta'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const API_URL = import.meta.env.VITE_API_URL || ''

function SuperAdminPanel() {
  // Navigation State
  const [activeTab, setActiveTab] = useState(localStorage.getItem('superAdminActiveTab') || 'overview') // 'overview', 'businesses', 'users', 'settings', 'broadcasts', 'support'

  const [broadcasts, setBroadcasts] = useState([])
  const [newBroadcast, setNewBroadcast] = useState({ title: '', message: '', action_url: '' })

  const [businesses, setBusinesses] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedBusiness, setSelectedBusiness] = useState(null)
  const navigate = useNavigate()

  // Modal states for editing
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState({ name: '', category: '', location: null })

  // New Business state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newBusiness, setNewBusiness] = useState({ name: '', category: 'RESTAURANTE', ownerEmail: '', location: { lat: 4.711, lng: -74.0721 } })

  // Delete Business State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [businessToDelete, setBusinessToDelete] = useState(null)

  // Delete User State
  const [deleteUserModalOpen, setDeleteUserModalOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState(null)

  // Profile Edit State
  const [profile, setProfile] = useState({ name: '', password: '' });
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Support Tickets
  const [tickets, setTickets] = useState([]);

  // Edit User State
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editUserRaw, setEditUserRaw] = useState(null);
  const [editUserForm, setEditUserForm] = useState({ plan: 'FREE', days: 30 });

  // Search/filter state
  const [bizSearch, setBizSearch] = useState('');
  const [bizPlanFilter, setBizPlanFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');

  // Quick plan edit for business
  const [bizPlanForm, setBizPlanForm] = useState({ plan: 'FREE', days: 30 });

  const handleUpdateBizPlan = async (bizId) => {
    try {
      const token = localStorage.getItem('token');
      // Find owner user id for this business
      const biz = businesses.find(b => b.id === bizId);
      const ownerUser = users.find(u => u.email === biz?.owner);
      if (!ownerUser) { iziToast.warning({ title: 'Error', message: 'No se encontró el usuario dueño' }); return; }
      await axios.put(`${API_URL}/api/super-admin/users/${ownerUser.id}/plan`,
        { plan: bizPlanForm.plan, days: Number(bizPlanForm.days) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      iziToast.success({ title: 'Listo', message: `Plan actualizado a ${bizPlanForm.plan}` });
      setShowEditModal(false);
      fetchBusinesses();
      fetchUsers();
    } catch (err) {
      iziToast.error({ title: 'Error', message: err.response?.data?.error || 'No se pudo actualizar el plan' });
    }
  };

  // Avoid re-fetching on every tab change
  const hasFetched = useRef(false);

  // Broadcast CRUD
  const fetchBroadcasts = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await axios.get(`${API_URL}/api/super-admin/broadcasts`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setBroadcasts(res.data)
    } catch (err) {
      console.error('Error fetching broadcasts', err)
    }
  }

  const handleCreateBroadcast = async () => {
    if (!newBroadcast.title || !newBroadcast.message) {
      iziToast.warning({ title: 'Campos requeridos', message: 'Título y mensaje son obligatorios' })
      return
    }
    try {
      const token = localStorage.getItem('token')
      await axios.post(`${API_URL}/api/super-admin/broadcasts`, newBroadcast, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setNewBroadcast({ title: '', message: '', action_url: '' })
      fetchBroadcasts()
      iziToast.success({ title: 'Listo', message: 'Broadcast creado' })
    } catch (err) {
      iziToast.error({ title: 'Error', message: 'No se pudo crear el broadcast' })
    }
  }

  const handleToggleBroadcast = async (id) => {
    try {
      const token = localStorage.getItem('token')
      await axios.put(`${API_URL}/api/super-admin/broadcasts/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchBroadcasts()
    } catch (err) {
      iziToast.error({ title: 'Error', message: 'No se pudo actualizar' })
    }
  }

  const handleDeleteBroadcast = async (id) => {
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`${API_URL}/api/super-admin/broadcasts/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchBroadcasts()
      iziToast.success({ title: 'Listo', message: 'Broadcast eliminado' })
    } catch (err) {
      iziToast.error({ title: 'Error', message: 'No se pudo eliminar' })
    }
  }

  // Support Ticket CRUD
  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await axios.get(`${API_URL}/api/super-admin/tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setTickets(res.data)
    } catch (err) {
      console.error('Error fetching tickets', err)
    }
  }

  const toggleTicketStatus = async (id) => {
    try {
      const token = localStorage.getItem('token')
      await axios.put(`${API_URL}/api/super-admin/tickets/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchTickets()
      iziToast.success({ title: 'Listo', message: 'Estado del ticket actualizado' })
    } catch (err) {
      iziToast.error({ title: 'Error', message: 'No se pudo actualizar el ticket' })
    }
  }

  const fetchBusinesses = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await axios.get(`${API_URL}/api/super-admin/businesses`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setBusinesses(res.data)
      setLoading(false)
    } catch (error) {
      console.error(error)
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await axios.get(`${API_URL}/api/super-admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setUsers(res.data)
    } catch (error) {
      console.error(error)
      iziToast.error({ title: 'Error', message: 'No se pudieron cargar usuarios' })
    }
  }

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    fetchBusinesses()
    const token = localStorage.getItem('token')
    if (token) {
      fetchUsers()
      axios.get(`${API_URL}/api/profile`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setProfile(prev => ({ ...prev, name: res.data.name })))
        .catch(err => console.error("Error loading profile", err));
    }
  }, []) // Fetch once on mount

  // Persist active tab
  useEffect(() => {
    localStorage.setItem('superAdminActiveTab', activeTab)
    if (activeTab === 'broadcasts') fetchBroadcasts();
    if (activeTab === 'support') fetchTickets();
  }, [activeTab])

  const confirmDeleteBusiness = async () => {
    if (!businessToDelete) return

    try {
      const token = localStorage.getItem('token')
      await axios.delete(`${API_URL}/api/super-admin/businesses/${businessToDelete.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      iziToast.success({ title: 'Éxito', message: 'Negocio eliminado permanentemente' })
      setDeleteModalOpen(false)
      setBusinessToDelete(null)
      fetchBusinesses()
    } catch (error) {
      console.error(error)
      const msg = error.response?.data?.error || 'No se pudo eliminar el negocio'
      iziToast.error({ title: 'Error', message: msg })
    }
  }

  const handleDeleteClick = (biz) => {
    setBusinessToDelete(biz)
    setDeleteModalOpen(true)
  }

  const handleEditClick = (biz) => {
    setSelectedBusiness(biz)
    setEditForm({ name: biz.name, category: biz.category, location: biz.location })
    setBizPlanForm({ plan: biz.plan_tier || 'FREE', days: 30 })
    setShowEditModal(true)
  }

  const handleUpdateBusiness = async () => {
    try {
      const token = localStorage.getItem('token')
      const payload = {
        name: editForm.name,
        category: editForm.category,
        latitude: editForm.location?.lat,
        longitude: editForm.location?.lng
      }
      await axios.put(`${API_URL}/api/businesses/${selectedBusiness.id}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      })
      iziToast.success({ title: 'Éxito', message: 'Negocio actualizado' })
      setShowEditModal(false)
      fetchBusinesses()
    } catch (error) {
      iziToast.error({ title: 'Error', message: 'No se pudo actualizar' })
    }
  }

  const handleCreateBusiness = async () => {
    if (!newBusiness.name || !newBusiness.category || !newBusiness.ownerEmail) {
      iziToast.warning({ title: 'Falta información', message: 'Nombre, categoría y correo de dueño son requeridos' });
      return;
    }
    try {
      const token = localStorage.getItem('token')
      const payload = {
        name: newBusiness.name,
        category: newBusiness.category,
        owner_email: newBusiness.ownerEmail,
        latitude: newBusiness.location?.lat,
        longitude: newBusiness.location?.lng
      };
      await axios.post(`${API_URL}/api/super-admin/businesses`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      iziToast.success({ title: 'Éxito', message: 'Negocio creado correctamente' });
      setShowCreateModal(false);
      setNewBusiness({ name: '', category: 'RESTAURANTE', ownerEmail: '', location: { lat: 4.711, lng: -74.0721 } });
      fetchBusinesses();
    } catch (error) {
      iziToast.error({ title: 'Error', message: error.response?.data?.error || 'Error al crear negocio' });
    }
  };

  const handleUpdateProfile = async () => {
    if (!profile.name) return iziToast.warning({ title: 'Error', message: 'El nombre es requerido' });
    setLoadingProfile(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/profile`, profile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      iziToast.success({ title: 'Éxito', message: 'Perfil actualizado' });
      setProfile(prev => ({ ...prev, password: '' })); // Clear password field
    } catch (error) {
      iziToast.error({ title: 'Error', message: 'No se pudo actualizar el perfil' });
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleBanUser = async (userId, currentStatus) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/super-admin/users/${userId}/ban`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      iziToast.success({ title: 'Éxito', message: `Usuario ${currentStatus ? 'desactivado' : 'activado'}` });
      fetchUsers();
    } catch (error) {
      iziToast.error({ title: 'Error', message: 'No se pudo cambiar estado del usuario' });
    }
  };

  const handleUpdateUserPlan = async (userId, newPlan, days = null) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/super-admin/users/${userId}/plan`, { plan: newPlan, days: days }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      iziToast.success({ title: 'Éxito', message: `Plan actualizado a ${newPlan}` });
      setShowEditUserModal(false);
      fetchUsers();
    } catch (error) {
      iziToast.error({ title: 'Error', message: 'No se pudo actualizar el plan' });
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/api/super-admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      iziToast.success({ title: 'Eliminado', message: 'Usuario eliminado permanentemente' });
      setDeleteUserModalOpen(false);
      setUserToDelete(null);
      fetchUsers();
    } catch (error) {
      iziToast.error({ title: 'Error', message: 'No se pudo eliminar el usuario' });
    }
  };

  return (
    <div className="dark bg-admin-bg-dark min-h-screen relative flex flex-col overflow-hidden text-white">
      <PageMeta title="Super Admin" noindex />
      {/* Top App Bar */}
      <div className="flex items-center justify-between p-4 pb-2 bg-admin-bg-light dark:bg-admin-bg-dark border-b border-gray-200 dark:border-gray-800 sticky top-0 z-50">
        <button
          onClick={() => { fetchBusinesses(); fetchUsers(); iziToast.info({ title: 'Actualizado', message: 'Datos recargados', position: 'topRight', timeout: 1500 }); }}
          className="flex size-10 items-center justify-center rounded-full hover:bg-gray-800 transition-colors"
          title="Recargar datos"
        >
          <span className="material-symbols-outlined text-gray-400 text-[22px]">refresh</span>
        </button>
        <h2 className="text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center text-slate-900 dark:text-white">
          Dilo Control Center
        </h2>
        <div className="flex w-12 items-center justify-end">
          <button onClick={() => setActiveTab('settings')} className="flex size-10 items-center justify-center overflow-hidden rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
            <span className="material-symbols-outlined text-slate-900 dark:text-white text-[24px]">account_circle</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col gap-4 pb-20 overflow-y-auto">

        {/* --- OVERVIEW TAB --- */}
        {activeTab === 'overview' && (() => {
          const totalConversations = businesses.reduce((sum, b) => sum + (b.conversations_count || 0), 0);
          const freeBusinesses = businesses.filter(b => !b.plan_tier || b.plan_tier === 'FREE').length;
          const basicBusinesses = businesses.filter(b => b.plan_tier === 'BASIC').length;
          const proBusinesses = businesses.filter(b => b.plan_tier === 'PRO').length;
          const enterpriseBusinesses = businesses.filter(b => b.plan_tier === 'ENTERPRISE').length;
          const paidBusinesses = basicBusinesses + proBusinesses + enterpriseBusinesses;
          const mrr = basicBusinesses * 59000 + proBusinesses * 116000 + enterpriseBusinesses * 200000;
          const activeBots = businesses.filter(b => b.is_bot_active).length;
          const bannedUsers = users.filter(u => !u.is_active).length;
          const proUsers = users.filter(u => u.is_pro).length;
          const topBusinesses = [...businesses].sort((a, b) => (b.conversations_count || 0) - (a.conversations_count || 0)).slice(0, 5);
          const recentUsers = [...users]
            .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
            .slice(0, 5);

          const categoryLabels = { RESTAURANTE: '🍔 Restaurante', SALUD: '🩺 Salud', HOSPEDAJE: '🏨 Hospedaje', SERVICIOS: '💇 Servicios', CITAS: '📅 Citas', SOPORTE: '💬 Soporte', OTRO: '📦 Otro' };
          const categoryData = Object.entries(
            businesses.reduce((acc, b) => { const c = b.category || 'OTRO'; acc[c] = (acc[c] || 0) + 1; return acc; }, {})
          ).map(([cat, count]) => ({ name: categoryLabels[cat] || cat, count }))
            .sort((a, b) => b.count - a.count);

          return (
            <>
              {/* Header */}
              <div className="px-4 pt-6 pb-2">
                <div className="flex items-center gap-2 mb-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                  </span>
                  <p className="text-green-400 text-xs font-bold tracking-wider uppercase">Sistema Operativo</p>
                </div>
                <div className="flex justify-between items-end">
                  <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">
                    Control Center
                  </h1>
                  <Button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-admin-primary hover:bg-blue-600 text-white text-sm"
                  >
                    + Negocio
                  </Button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 px-4">
                <div className="flex flex-col gap-1.5 rounded-xl p-4 bg-admin-surface border border-gray-800 relative overflow-hidden">
                  <div className="absolute -top-4 -right-4 w-16 h-16 bg-blue-500/10 rounded-full blur-lg"></div>
                  <span className="material-symbols-outlined text-blue-400 text-[20px]">storefront</span>
                  <p className="text-gray-400 text-[11px] font-medium uppercase tracking-wider">Negocios</p>
                  <p className="text-white text-2xl font-bold">{businesses.length}</p>
                </div>
                <div className="flex flex-col gap-1.5 rounded-xl p-4 bg-admin-surface border border-gray-800 relative overflow-hidden">
                  <div className="absolute -top-4 -right-4 w-16 h-16 bg-blue-500/10 rounded-full blur-lg"></div>
                  <span className="material-symbols-outlined text-blue-400 text-[20px]">group</span>
                  <p className="text-gray-400 text-[11px] font-medium uppercase tracking-wider">Usuarios</p>
                  <p className="text-white text-2xl font-bold">{users.length}</p>
                </div>
                <div className="flex flex-col gap-1.5 rounded-xl p-4 bg-admin-surface border border-gray-800 relative overflow-hidden">
                  <div className="absolute -top-4 -right-4 w-16 h-16 bg-green-500/10 rounded-full blur-lg"></div>
                  <span className="material-symbols-outlined text-green-400 text-[20px]">chat</span>
                  <p className="text-gray-400 text-[11px] font-medium uppercase tracking-wider">Chats IA</p>
                  <p className="text-white text-2xl font-bold">{totalConversations.toLocaleString()}</p>
                </div>
                <div className="flex flex-col gap-1.5 rounded-xl p-4 bg-admin-surface border border-gray-800 relative overflow-hidden">
                  <div className="absolute -top-4 -right-4 w-16 h-16 bg-yellow-500/10 rounded-full blur-lg"></div>
                  <span className="material-symbols-outlined text-yellow-400 text-[20px]">verified</span>
                  <p className="text-gray-400 text-[11px] font-medium uppercase tracking-wider">De Pago</p>
                  <p className="text-white text-2xl font-bold">{paidBusinesses}</p>
                </div>
                <div className="flex flex-col gap-1.5 rounded-xl p-4 bg-admin-surface border border-green-900/40 relative overflow-hidden col-span-2 sm:col-span-1">
                  <div className="absolute -top-4 -right-4 w-16 h-16 bg-green-500/10 rounded-full blur-lg"></div>
                  <span className="material-symbols-outlined text-green-400 text-[20px]">payments</span>
                  <p className="text-gray-400 text-[11px] font-medium uppercase tracking-wider">MRR</p>
                  <p className="text-green-400 text-2xl font-bold">${(mrr / 1000).toFixed(0)}K</p>
                  <p className="text-gray-500 text-[10px]">${mrr.toLocaleString()} COP/mes</p>
                </div>
              </div>

              {/* Plan Distribution + Bot Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-4">
                {/* Plan Distribution */}
                <div className="bg-admin-surface rounded-xl p-4 border border-gray-800">
                  <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">Distribución de Planes</p>
                  <div className="space-y-2.5">
                    {[
                      { label: 'Trial (Gratis)', count: freeBusinesses, color: 'bg-slate-500' },
                      { label: 'Básico', count: basicBusinesses, color: 'bg-blue-500' },
                      { label: 'PRO', count: proBusinesses, color: 'bg-yellow-500' },
                      { label: 'Enterprise', count: enterpriseBusinesses, color: 'bg-purple-500' },
                    ].map(({ label, count, color }) => (
                      <div key={label}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-gray-300 font-medium">{label}</span>
                          <span className="text-gray-400 font-mono">{count}</span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-1.5">
                          <div className={`${color} h-1.5 rounded-full transition-all`} style={{ width: `${businesses.length ? (count / businesses.length * 100) : 0}%` }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-gray-500 text-[10px] mt-3">Conversión a pago: {businesses.length ? Math.round(paidBusinesses / businesses.length * 100) : 0}%</p>
                </div>

                {/* System Health */}
                <div className="bg-admin-surface rounded-xl p-4 border border-gray-800">
                  <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">Estado del Sistema</p>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500"></span>
                        <span className="text-gray-300 text-xs">Bots Activos</span>
                      </div>
                      <span className="text-white text-xs font-bold">{activeBots} / {businesses.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                        <span className="text-gray-300 text-xs">Usuarios PRO</span>
                      </div>
                      <span className="text-white text-xs font-bold">{proUsers}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${bannedUsers > 0 ? 'bg-red-500' : 'bg-green-500'}`}></span>
                        <span className="text-gray-300 text-xs">Usuarios Baneados</span>
                      </div>
                      <span className={`text-xs font-bold ${bannedUsers > 0 ? 'text-red-400' : 'text-white'}`}>{bannedUsers}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Category Distribution */}
              {categoryData.length > 0 && (
                <div className="px-4">
                  <div className="bg-admin-surface rounded-xl p-4 border border-gray-800">
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">Negocios por Categoría</p>
                    <ResponsiveContainer width="100%" height={categoryData.length * 36}>
                      <BarChart layout="vertical" data={categoryData} margin={{ top: 0, right: 36, left: 0, bottom: 0 }}>
                        <XAxis type="number" hide />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={120} />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', fontSize: '12px', color: '#e2e8f0' }} formatter={v => [`${v} negocios`]} />
                        <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={18} fill="#3b82f6">
                          {categoryData.map((_, i) => (
                            <Cell key={i} fill={['#3b82f6','#10b981','#f59e0b','#8b5cf6','#ef4444'][i % 5]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Top Businesses — horizontal bar chart */}
              <div className="px-4">
                <div className="bg-admin-surface rounded-xl border border-gray-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                    <p className="text-white font-bold text-sm flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-admin-primary">trending_up</span>
                      Top Negocios por Actividad
                    </p>
                    <button onClick={() => setActiveTab('businesses')} className="text-admin-primary text-xs font-bold hover:underline">Ver Todos</button>
                  </div>
                  {topBusinesses.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <span className="material-symbols-outlined text-[36px] mb-2 opacity-30">storefront</span>
                      <p className="text-xs">Sin negocios aún</p>
                    </div>
                  ) : (
                    <div className="px-2 py-3">
                      <ResponsiveContainer width="100%" height={topBusinesses.length * 44}>
                        <BarChart
                          layout="vertical"
                          data={[...topBusinesses].reverse().map(b => ({ name: b.name.length > 18 ? b.name.slice(0, 18) + '…' : b.name, chats: b.conversations_count || 0, tier: b.plan_tier || 'FREE' }))}
                          margin={{ top: 0, right: 40, left: 0, bottom: 0 }}
                        >
                          <XAxis type="number" hide />
                          <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={110} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', fontSize: '12px', color: '#e2e8f0' }}
                            formatter={(value, _, props) => [`${value.toLocaleString()} chats`, props.payload.tier]}
                          />
                          <Bar dataKey="chats" radius={[0, 4, 4, 0]} maxBarSize={20}>
                            {[...topBusinesses].reverse().map((biz) => (
                              <Cell key={biz.id} fill={
                                biz.plan_tier === 'ENTERPRISE' ? '#8b5cf6' :
                                biz.plan_tier === 'PRO' ? '#f59e0b' :
                                biz.plan_tier === 'BASIC' ? '#3b82f6' : '#475569'
                              } />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                      <div className="flex items-center gap-4 px-2 mt-1">
                        {[['#475569','Trial'],['#3b82f6','Básico'],['#f59e0b','PRO'],['#8b5cf6','Enterprise']].map(([color, label]) => (
                          <div key={label} className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }}></span>
                            <span className="text-gray-500 text-[10px]">{label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Users */}
              <div className="px-4">
                <div className="bg-admin-surface rounded-xl border border-gray-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                    <p className="text-white font-bold text-sm flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-blue-400">person_add</span>
                      Últimos Usuarios
                    </p>
                    <button onClick={() => setActiveTab('users')} className="text-admin-primary text-xs font-bold hover:underline">Ver Todos</button>
                  </div>
                  {recentUsers.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <span className="material-symbols-outlined text-[36px] mb-2 opacity-30">group</span>
                      <p className="text-xs">Sin usuarios aún</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-800/50">
                      {recentUsers.map(user => (
                        <div key={user.id} className="flex items-center justify-between px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-white text-xs font-bold">
                              {user.name ? user.name[0].toUpperCase() : 'U'}
                            </div>
                            <div>
                              <p className="text-white text-sm font-medium">{user.name || 'Sin Nombre'}</p>
                              <p className="text-gray-500 text-[10px]">{user.email}</p>
                              {user.created_at && (
                                <p className="text-gray-600 text-[9px]">
                                  Registrado: {new Date(user.created_at.replace(' ', 'T')).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${user.plan_tier === 'ENTERPRISE' ? 'bg-purple-500/20 text-purple-400' : user.plan_tier === 'PRO' ? 'bg-yellow-500/20 text-yellow-400' : user.plan_tier === 'BASIC' ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-700 text-gray-400'}`}>
                              {user.plan_tier || 'FREE'}
                            </span>
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${user.role === 'ADMIN' ? 'bg-primary/20 text-primary' : 'bg-gray-700 text-gray-400'}`}>
                              {user.role}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          );
        })()}

        {/* --- BUSINESSES TAB --- */}
        {activeTab === 'businesses' && (
          <div className="flex flex-col px-4 gap-3">
            <h2 className="text-2xl font-bold mt-4 mb-1">Gestión de Negocios</h2>

            {/* Search + Filter */}
            <div className="flex gap-2">
              <input
                type="text"
                value={bizSearch}
                onChange={e => setBizSearch(e.target.value)}
                placeholder="Buscar por nombre o dueño..."
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-admin-primary"
              />
              <select
                value={bizPlanFilter}
                onChange={e => setBizPlanFilter(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-2 text-sm text-white focus:outline-none focus:border-admin-primary"
              >
                <option value="ALL">Todos</option>
                <option value="FREE">Trial</option>
                <option value="BASIC">Básico</option>
                <option value="PRO">PRO</option>
                <option value="ENTERPRISE">Enterprise</option>
              </select>
            </div>
            <p className="text-gray-500 text-xs">{businesses.filter(b => {
              const q = bizSearch.toLowerCase();
              const matchSearch = !q || b.name.toLowerCase().includes(q) || (b.owner || '').toLowerCase().includes(q);
              const matchPlan = bizPlanFilter === 'ALL' || (b.plan_tier || 'FREE') === bizPlanFilter;
              return matchSearch && matchPlan;
            }).length} de {businesses.length} negocios</p>

            {loading ? (
              <p className="text-center text-gray-500 py-4">Cargando datos...</p>
            ) : (
              businesses.filter(b => {
                const q = bizSearch.toLowerCase();
                const matchSearch = !q || b.name.toLowerCase().includes(q) || (b.owner || '').toLowerCase().includes(q);
                const matchPlan = bizPlanFilter === 'ALL' || (b.plan_tier || 'FREE') === bizPlanFilter;
                return matchSearch && matchPlan;
              }).map((biz) => {
                let daysRemaining = null;
                let daysLabel = "";
                if (biz.plan_tier && biz.plan_tier !== 'FREE' && biz.plan_expires_at) {
                  const expireDate = new Date(biz.plan_expires_at.replace(' ', 'T'));
                  const today = new Date();
                  const diffTime = expireDate - today;
                  daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                  daysLabel = "Días de Plan";
                }
                // FREE trial never resets — no countdown shown

                return (
                  <div key={biz.id} className="flex items-center justify-between bg-white dark:bg-admin-surface p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm hover:border-admin-primary/50 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-4" onClick={() => handleEditClick(biz)}>
                      <div className="bg-gray-100 dark:bg-admin-surface-highlight size-12 rounded-lg flex items-center justify-center shrink-0">
                        <div className="size-8 rounded-full bg-admin-primary/20 flex items-center justify-center text-admin-primary text-xs font-bold">{biz.name.substring(0, 2).toUpperCase()}</div>
                      </div>
                      <div>
                        <p className="text-slate-900 dark:text-white font-bold leading-snug group-hover:text-admin-primary transition-colors">{biz.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-slate-500 dark:text-gray-400 text-xs">{biz.category || 'Sin Categoría'}</p>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${biz.plan_tier === 'PRO' ? 'bg-yellow-500/20 text-yellow-400' : biz.plan_tier === 'ENTERPRISE' ? 'bg-purple-500/20 text-purple-400' : biz.plan_tier === 'BASIC' ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-700 text-gray-400'}`}>
                            {biz.plan_tier || 'FREE'}
                          </span>
                          {daysRemaining !== null && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded flex items-center gap-1 ${daysRemaining <= 5 && biz.plan_tier !== 'FREE' ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`} title={daysLabel}>
                              <span className="material-symbols-outlined text-[10px]">timer</span>
                              {daysRemaining}d
                            </span>
                          )}
                        </div>
                        <p className="text-slate-400 dark:text-gray-500 text-[10px] mt-1">Dueño: <span className="text-slate-300">{biz.owner || 'Desc.'}</span></p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteClick(biz); }}
                        className="text-red-400 hover:text-red-600 p-1"
                      >
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                      <span className="text-slate-400 text-[10px] font-mono">ID: #{String(biz.id).substring(0, 4)}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* --- USERS TAB --- */}
        {activeTab === 'users' && (
          <div className="px-4 py-6">
            <h2 className="text-2xl font-bold mb-3">Usuarios Registrados</h2>
            <input
              type="text"
              value={userSearch}
              onChange={e => setUserSearch(e.target.value)}
              placeholder="Buscar por nombre o email..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-admin-primary mb-3"
            />
            <p className="text-gray-500 text-xs mb-3">{users.filter(u => !userSearch || u.name?.toLowerCase().includes(userSearch.toLowerCase()) || u.email?.toLowerCase().includes(userSearch.toLowerCase())).length} de {users.length} usuarios</p>
            <div className="flex flex-col gap-3">
              {users.filter(u => !userSearch || u.name?.toLowerCase().includes(userSearch.toLowerCase()) || u.email?.toLowerCase().includes(userSearch.toLowerCase())).map((user) => (
                <div key={user.id} className="flex items-center justify-between bg-white dark:bg-admin-surface p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                  <div className="flex items-center gap-4">
                    <div className="bg-slate-700 size-10 rounded-full flex items-center justify-center text-white font-bold">
                      {user.name ? user.name[0].toUpperCase() : 'U'}
                    </div>
                    <div>
                      <p className="font-bold text-white">{user.name || 'Sin Nombre'}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${user.role === 'ADMIN' ? 'bg-primary/20 text-primary' : 'bg-slate-700 text-slate-300'}`}>
                      {user.role}
                    </span>
                    <div className="flex gap-1">
                      {/* EDIT USER */}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-slate-500 hover:text-blue-500 hover:bg-blue-500/10"
                        onClick={() => {
                          setEditUserRaw(user);
                          setEditUserForm({
                            plan: user.plan_tier || 'FREE',
                            days: user.days_remaining !== null ? user.days_remaining : 30
                          });
                          setShowEditUserModal(true);
                        }}
                        title="Editar Suscripción"
                      >
                        <span className="flex items-center gap-1">
                          <span className={`text-[10px] font-bold ${user.plan_tier === 'ENTERPRISE' ? 'text-purple-400' : user.plan_tier === 'PRO' ? 'text-yellow-400' : user.plan_tier === 'BASIC' ? 'text-blue-400' : 'text-slate-400'}`}>
                            {user.plan_tier || 'FREE'}
                          </span>
                          {user.days_remaining !== null && (
                            <span className={`text-[9px] px-1 rounded ${user.days_remaining > 5 ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'}`}>
                              {user.days_remaining}d
                            </span>
                          )}
                          <span className="material-symbols-outlined text-[14px] ml-1">edit</span>
                        </span>
                      </Button>

                      {/* BAN */}
                      <Button
                        size="sm"
                        variant="ghost"
                        className={`h-6 px-2 text-[10px] uppercase font-bold ${!user.is_active ? 'text-red-500 hover:text-red-400' : 'text-green-500 hover:text-green-400'}`}
                        onClick={() => handleBanUser(user.id, user.is_active)}
                        title={user.is_active ? "Banear Usuario" : "Activar Usuario"}
                      >
                        <span className="material-symbols-outlined text-[16px]">{user.is_active ? 'check_circle' : 'block'}</span>
                      </Button>

                      {/* DELETE */}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-slate-500 hover:text-red-500 hover:bg-red-500/10"
                        onClick={() => { setUserToDelete(user); setDeleteUserModalOpen(true); }}
                        title="Eliminar Usuario"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* EDIT USER MODAL */}
            <SimpleDialog
              isOpen={showEditUserModal}
              onClose={() => setShowEditUserModal(false)}
              title="Editar Suscripción"
            >
              <div className="space-y-4 py-2">
                <div>
                  <label className="text-sm font-medium mb-1 block text-slate-600 dark:text-slate-400">Plan</label>
                  <select
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md p-2 text-sm text-slate-900 dark:text-white"
                    value={editUserForm.plan}
                    onChange={(e) => setEditUserForm({ ...editUserForm, plan: e.target.value })}
                  >
                    <option value="FREE">FREE (Trial)</option>
                    <option value="BASIC">BASIC</option>
                    <option value="PRO">PRO</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block text-slate-600 dark:text-slate-400">Días de Suscripción</label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      value={editUserForm.days}
                      onChange={(e) => setEditUserForm({ ...editUserForm, days: e.target.value })}
                      placeholder="Ej: 30"
                    />
                    <div className="flex gap-1 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => setEditUserForm({ ...editUserForm, days: 30 })}>30d</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditUserForm({ ...editUserForm, days: 365 })}>1a</Button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Establece la duración a partir de hoy. (Deja en blanco para no cambiar expiración)
                  </p>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setShowEditUserModal(false)}>Cancelar</Button>
                  <Button onClick={() => handleUpdateUserPlan(editUserRaw.id, editUserForm.plan, editUserForm.days)}>Guardar Cambios</Button>
                </div>
              </div>
            </SimpleDialog>
          </div>
        )}

        {/* --- SETTINGS TAB --- */}
        {activeTab === 'settings' && (
          <div className="px-4 py-6 flex flex-col gap-6 max-w-lg mx-auto w-full">
            <h2 className="text-2xl font-bold">Ajustes de Perfil</h2>

            <div className="bg-white dark:bg-admin-surface p-6 rounded-xl border border-gray-200 dark:border-gray-800 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block text-slate-400">Nombre de Super Admin</label>
                <Input
                  value={profile.name}
                  onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Tu nombre"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block text-slate-400">Nueva Contraseña (Opcional)</label>
                <Input
                  type="password"
                  value={profile.password}
                  onChange={(e) => setProfile(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Dejar en blanco para no cambiar"
                />
              </div>
              <Button
                onClick={handleUpdateProfile}
                disabled={loadingProfile}
                className="w-full bg-admin-primary hover:bg-blue-600 font-bold"
              >
                {loadingProfile ? 'Guardando...' : 'Guardar Cambios'}
              </Button>
            </div>

            <div className="pt-8 border-t border-gray-800">
              <Button
                variant="destructive"
                className="w-full h-12 text-lg"
                onClick={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('role');
                  localStorage.removeItem('superAdminActiveTab');
                  navigate('/login');
                  iziToast.info({ title: 'Adios', message: 'Sesión cerrada' });
                }}
              >
                <span className="material-symbols-outlined mr-2">logout</span>
                Cerrar Sesión
              </Button>
            </div>
          </div>
        )}

        {/* --- BROADCASTS TAB --- */}
        {activeTab === 'broadcasts' && (
          <div className="px-4 pt-6 space-y-6">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-admin-primary text-sm font-medium tracking-wider uppercase mb-1">Sistema de Comunicación</p>
                <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">Broadcasts</h1>
              </div>
            </div>

            {/* Create Form */}
            <div className="bg-admin-surface rounded-xl p-5 border border-gray-800 space-y-4">
              <h3 className="text-white font-bold text-sm">Nuevo Anuncio</h3>
              <Input
                value={newBroadcast.title}
                onChange={(e) => setNewBroadcast(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Título del anuncio"
                className="bg-gray-800 border-gray-700 text-white"
              />
              <textarea
                value={newBroadcast.message}
                onChange={(e) => setNewBroadcast(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Mensaje para los usuarios (soporta múltiples líneas)"
                rows={4}
                className="w-full bg-gray-800 border border-gray-700 rounded-md p-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-admin-primary resize-none"
              />
              <Input
                value={newBroadcast.action_url}
                onChange={(e) => setNewBroadcast(prev => ({ ...prev, action_url: e.target.value }))}
                placeholder="URL de acción (opcional)"
                className="bg-gray-800 border-gray-700 text-white"
              />
              <Button
                onClick={handleCreateBroadcast}
                className="w-full bg-admin-primary hover:bg-blue-600 font-bold"
              >
                <span className="material-symbols-outlined mr-2 text-[18px]">campaign</span>
                Crear Broadcast
              </Button>
            </div>

            {/* List */}
            <div className="space-y-3">
              {broadcasts.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <span className="material-symbols-outlined text-[48px] mb-2 opacity-40">campaign</span>
                  <p className="text-sm">No hay broadcasts aún.</p>
                </div>
              ) : (
                broadcasts.map(bc => (
                  <div key={bc.id} className="bg-admin-surface rounded-xl p-4 border border-gray-800 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`w-2 h-2 rounded-full ${bc.is_active ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                        <p className="text-white font-bold text-sm truncate">{bc.title}</p>
                      </div>
                      <p className="text-gray-400 text-xs truncate">{bc.message}</p>
                      {bc.action_url && <p className="text-admin-primary text-[10px] truncate mt-1">{bc.action_url}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleToggleBroadcast(bc.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${bc.is_active ? 'bg-green-900/30 text-green-400 hover:bg-green-900/50' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                      >
                        {bc.is_active ? 'Activo' : 'Inactivo'}
                      </button>
                      <button
                        onClick={() => handleDeleteBroadcast(bc.id)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-900/30 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- SUPPORT TICKETS TAB --- */}
        {activeTab === 'support' && (
          <div className="px-4 pt-6 space-y-4">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-1">Centro de Ayuda</p>
                <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">Tickets de Soporte</h1>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">{tickets.filter(t => t.status === 'OPEN').length} abiertos</span>
              </div>
            </div>

            {tickets.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                <span className="material-symbols-outlined text-[56px] mb-3 opacity-30">confirmation_number</span>
                <p className="text-sm">No hay tickets de soporte aún.</p>
                <p className="text-xs text-gray-600 mt-1">Los usuarios pueden enviar reportes desde su panel de admin.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map(ticket => (
                  <div key={ticket.id} className={`bg-admin-surface rounded-xl p-4 border transition-all ${ticket.status === 'OPEN'
                    ? 'border-indigo-500/30 hover:border-indigo-500/50'
                    : 'border-gray-800 opacity-60'
                    }`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${ticket.status === 'OPEN'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-gray-700 text-gray-400'
                            }`}>
                            {ticket.status === 'OPEN' ? '🟢 Abierto' : '⚪ Cerrado'}
                          </span>
                          <span className="text-gray-500 text-[10px]">
                            #{ticket.id} · {ticket.created_at ? new Date(ticket.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                          </span>
                        </div>
                        <p className="text-white font-bold text-sm truncate">{ticket.subject}</p>
                        <p className="text-gray-400 text-xs mt-1 line-clamp-2">{ticket.message}</p>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-[10px] text-gray-500 flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px]">person</span>
                            {ticket.user_name || ticket.user_email || 'Usuario'}
                          </span>
                          {ticket.business_name && (
                            <span className="text-[10px] text-gray-500 flex items-center gap-1">
                              <span className="material-symbols-outlined text-[12px]">storefront</span>
                              {ticket.business_name}
                            </span>
                          )}
                          {ticket.closed_at && (
                            <span className="text-[10px] text-gray-500">
                              Cerrado: {new Date(ticket.closed_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => toggleTicketStatus(ticket.id)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${ticket.status === 'OPEN'
                          ? 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
                          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                          }`}
                      >
                        {ticket.status === 'OPEN' ? 'Marcar Resuelto' : 'Reabrir'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-admin-surface border-t border-gray-200 dark:border-gray-800 px-4 py-2 flex justify-around items-center z-50">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex flex-col items-center justify-center w-16 h-14 gap-1 ${activeTab === 'overview' ? 'text-admin-primary' : 'text-gray-400'}`}>
          <span className="material-symbols-outlined text-[24px]">dashboard</span>
          <span className="text-[10px] font-medium">Overview</span>
        </button>
        <button
          onClick={() => setActiveTab('businesses')}
          className={`flex flex-col items-center justify-center w-16 h-14 gap-1 ${activeTab === 'businesses' ? 'text-admin-primary' : 'text-gray-400'}`}>
          <span className="material-symbols-outlined text-[24px]">business</span>
          <span className="text-[10px] font-medium">Negocios</span>
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`flex flex-col items-center justify-center w-16 h-14 gap-1 ${activeTab === 'users' ? 'text-admin-primary' : 'text-gray-400'}`}>
          <span className="material-symbols-outlined text-[24px]">group</span>
          <span className="text-[10px] font-medium">Usuarios</span>
        </button>
        <button
          onClick={() => { setActiveTab('broadcasts'); fetchBroadcasts(); }}
          className={`flex flex-col items-center justify-center w-16 h-14 gap-1 relative ${activeTab === 'broadcasts' ? 'text-admin-primary' : 'text-gray-400'}`}>
          <span className="material-symbols-outlined text-[24px]">campaign</span>
          <span className="text-[10px] font-medium">Broadcast</span>
          {broadcasts.filter(b => b.is_active).length > 0 && (
            <span className="absolute top-1 right-2 w-2 h-2 bg-green-500 rounded-full"></span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('support'); fetchTickets(); }}
          className={`flex flex-col items-center justify-center w-16 h-14 gap-1 relative ${activeTab === 'support' ? 'text-admin-primary' : 'text-gray-400'}`}>
          <span className="material-symbols-outlined text-[24px]">confirmation_number</span>
          <span className="text-[10px] font-medium">Soporte</span>
          {tickets.filter(t => t.status === 'OPEN').length > 0 && (
            <span className="absolute top-1 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center w-16 h-14 gap-1 ${activeTab === 'settings' ? 'text-admin-primary' : 'text-gray-400'}`}>
          <span className="material-symbols-outlined text-[24px]">settings</span>
          <span className="text-[10px] font-medium">Ajustes</span>
        </button>
      </div>

      {/* Edit Modal */}
      <SimpleDialog
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Editar Negocio"
        description={
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre</label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Categoría</label>
              <select
                className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md p-2 text-sm text-slate-900 dark:text-white"
                value={editForm.category}
                onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value }))}
              >
                <option value="RESTAURANTE">🍔 Restaurante</option>
                <option value="SALUD">🩺 Salud</option>
                <option value="HOSPEDAJE">🏨 Hospedaje</option>
                <option value="SERVICIOS">💇 Servicios</option>
                <option value="SOPORTE">💬 Soporte</option>
                <option value="OTRO">📦 Otro</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Ubicación</label>
              <MapComponent
                initialPos={editForm.location}
                onLocationSelect={(pos) => setEditForm(prev => ({ ...prev, location: pos }))}
                height="200px"
              />
            </div>
            <div className="pt-3 border-t border-gray-700 space-y-3">
              <p className="text-sm font-semibold text-white">Plan de Suscripción</p>
              <div className="flex gap-2">
                <select
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-md p-2 text-sm text-white"
                  value={bizPlanForm.plan}
                  onChange={e => setBizPlanForm(prev => ({ ...prev, plan: e.target.value }))}
                >
                  <option value="FREE">FREE (Trial)</option>
                  <option value="BASIC">BASIC</option>
                  <option value="PRO">PRO</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
                <input
                  type="number"
                  className="w-20 bg-slate-800 border border-slate-700 rounded-md p-2 text-sm text-white text-center"
                  value={bizPlanForm.days}
                  onChange={e => setBizPlanForm(prev => ({ ...prev, days: e.target.value }))}
                  placeholder="días"
                />
              </div>
              <button
                onClick={() => handleUpdateBizPlan(selectedBusiness?.id)}
                className="w-full bg-yellow-600 hover:bg-yellow-500 text-white text-sm font-bold py-2 rounded-lg transition-colors"
              >
                Actualizar Plan ({bizPlanForm.plan} · {bizPlanForm.days}d)
              </button>
            </div>
          </div>
        }
        confirmText="Guardar Nombre/Categoría"
        onConfirm={handleUpdateBusiness}
      />

      {/* Create Modal */}
      <SimpleDialog
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Crear Nuevo Negocio"
        description={
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre</label>
              <Input
                value={newBusiness.name}
                onChange={(e) => setNewBusiness(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ej. Cafetería Central"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Correo Electrónico del Dueño (Dueño debe existir)</label>
              <Input
                type="email"
                value={newBusiness.ownerEmail}
                onChange={(e) => setNewBusiness(prev => ({ ...prev, ownerEmail: e.target.value }))}
                placeholder="Ej. propietario@correo.com"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Categoría</label>
              <select
                className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md p-2 text-sm text-slate-900 dark:text-white"
                value={newBusiness.category}
                onChange={(e) => setNewBusiness(prev => ({ ...prev, category: e.target.value }))}
              >
                <option value="RESTAURANTE">🍔 Restaurante</option>
                <option value="SALUD">🩺 Salud</option>
                <option value="HOSPEDAJE">🏨 Hospedaje</option>
                <option value="SERVICIOS">💇 Servicios</option>
                <option value="SOPORTE">💬 Soporte</option>
                <option value="OTRO">📦 Otro</option>
              </select>
            </div>
            {newBusiness.category !== 'SOPORTE' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Ubicación</label>
                <MapComponent
                  initialPos={newBusiness.location}
                  onLocationSelect={(pos) => setNewBusiness(prev => ({ ...prev, location: pos }))}
                  height="200px"
                />
              </div>
            )}
          </div>
        }
        confirmText="Crear Negocio"
        onConfirm={handleCreateBusiness}
      />

      {/* Delete Confirmation Modal */}
      <SimpleDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="¿Eliminar Negocio?"
        description={
          <div className="space-y-4 py-4">
            <div className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-3">
              <span className="material-symbols-outlined text-red-500">warning</span>
              <div>
                <p className="text-sm font-bold text-red-700 dark:text-red-400">Acción Irreversible</p>
                <p className="text-xs text-red-600 dark:text-red-300">Se eliminará el negocio <strong>{businessToDelete?.name}</strong> y todos sus productos y ordenes.</p>
              </div>
            </div>
          </div>
        }
        confirmText="Sí, Eliminar"
        onConfirm={confirmDeleteBusiness}
      />

      {/* Delete User Confirmation Modal */}
      <SimpleDialog
        isOpen={deleteUserModalOpen}
        onClose={() => { setDeleteUserModalOpen(false); setUserToDelete(null); }}
        title="¿Eliminar Usuario?"
        description={
          <div className="space-y-4 py-4">
            <div className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-3">
              <span className="material-symbols-outlined text-red-500">warning</span>
              <div>
                <p className="text-sm font-bold text-red-700 dark:text-red-400">Acción Irreversible</p>
                <p className="text-xs text-red-600 dark:text-red-300">Se eliminará al usuario <strong>{userToDelete?.name || userToDelete?.email}</strong> y todos sus negocios, productos, órdenes y datos asociados.</p>
              </div>
            </div>
          </div>
        }
        confirmText="Sí, Eliminar Usuario"
        onConfirm={() => handleDeleteUser(userToDelete?.id)}
      />
    </div>
  )
}

export default SuperAdminPanel