import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MapContainer from '../components/MapContainer';
import { apiRequest, logout, getAuthUser, initSocket, joinRoom, leaveRoom } from '../services/api';
import { getPendingDrivers, approveDriver, rejectDriver } from '../services/authService';
import {
  Activity,
  Layers,
  Users,
  AlertTriangle,
  MessageSquare,
  Plus,
  Trash2,
  CheckCircle,
  Loader2,
  ArrowLeft,
  LogOut,
  Settings,
  Shield
} from 'lucide-react';

export default function AdminPortal() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getAuthUser());

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('monitor');
  const [loading, setLoading] = useState(false);
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [pendingDrivers, setPendingDrivers] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [activeTrips, setActiveTrips] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState(null);

  const [showBusModal, setShowBusModal] = useState(false);
  const [newBus, setNewBus] = useState({ bus_number: '', capacity: 40, status: 'inactive' });
  
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [newDriver, setNewDriver] = useState({ name: '', username: '', password: '' });

  const [showStopModal, setShowStopModal] = useState(false);
  const [newStop, setNewStop] = useState({ stop_name: '', latitude: 26.4601, longitude: 74.6441 });

  const [showRouteModal, setShowRouteModal] = useState(false);
  const [newRoute, setNewRoute] = useState({ route_name: '', description: '', stops: [] });

  useEffect(() => {
    if (user) {
      if (user.role !== 'admin') {
        alert('Access denied. Administrator permissions required.');
        handleLogout();
      } else {
        loadMetrics();
        initSocket();
        joinRoom('admin_monitor');
      }
    }
    return () => {
      leaveRoom('admin_monitor');
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      loadTabData();
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (!user) return;
    const socket = initSocket();

    const handleLocationUpdate = (updatedBus) => {
      setActiveTrips(prev => {
        const exists = prev.some(t => t.trip_id.toString() === updatedBus.trip_id.toString());
        if (exists) {
          return prev.map(t => 
            t.trip_id.toString() === updatedBus.trip_id.toString()
              ? { ...t, current_latitude: updatedBus.latitude, current_longitude: updatedBus.longitude, last_update: updatedBus.last_update }
              : t
          );
        } else {
          return [...prev, {
            trip_id: updatedBus.trip_id,
            bus_number: updatedBus.bus_number,
            route_name: updatedBus.route_name,
            current_latitude: updatedBus.latitude,
            current_longitude: updatedBus.longitude,
            last_update: updatedBus.last_update
          }];
        }
      });
    };

    socket.on('location_changed', handleLocationUpdate);
    return () => socket.off('location_changed', handleLocationUpdate);
  }, [user]);

  const loadMetrics = async () => {
    try {
      const activeTripsList = await apiRequest('/admin/active-trips');
      setActiveTrips(activeTripsList);
    } catch (err) {
      console.error('Failed to load active fleet metrics:', err);
    }
  };

  const loadTabData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'monitor') {
        const activeTripsList = await apiRequest('/admin/active-trips');
        const stopsList = await apiRequest('/admin/stops');
        setActiveTrips(activeTripsList);
        setStops(stopsList);
      } else if (activeTab === 'buses') {
        const busesList = await apiRequest('/admin/buses');
        setBuses(busesList);
      } else if (activeTab === 'drivers') {
        const driversList = await apiRequest('/admin/drivers').catch(() => []);
        const pendingList = await getPendingDrivers().catch(() => []);
        const apiPending = await apiRequest('/admin/pending-drivers').catch(() => []);
        const combinedPending = [...pendingList];
        apiPending.forEach(ap => {
          if (!combinedPending.some(p => p.email === ap.username || p.email === ap.email)) {
            combinedPending.push(ap);
          }
        });
        setDrivers(driversList);
        setPendingDrivers(combinedPending);
      } else if (activeTab === 'routes') {
        const routesList = await apiRequest('/admin/routes');
        const stopsList = await apiRequest('/admin/stops');
        setRoutes(routesList);
        setStops(stopsList);
      } else if (activeTab === 'complaints') {
        const complaintsList = await apiRequest('/admin/complaints');
        setComplaints(complaintsList);
      }
    } catch (err) {
      console.error(`Error loading tab ${activeTab}:`, err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) return;
    setLoggingIn(true);
    setAuthError(null);
    try {
      const response = await fetch(`${(import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? `${window.location.protocol}//${window.location.hostname}:5000` : '')).replace(/\/$/, '')}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Authentication failed');
      if (data.user.role !== 'admin') throw new Error('Access denied. Administrator credentials required.');
      localStorage.setItem('tmb_token', data.token);
      localStorage.setItem('tmb_user', JSON.stringify(data.user));
      setUser(data.user);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setActiveTrips([]);
  };

  const handleAddBus = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/buses', { method: 'POST', body: JSON.stringify(newBus) });
      setShowBusModal(false);
      setNewBus({ bus_number: '', capacity: 40, status: 'inactive' });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleBusStatus = async (bus) => {
    const nextStatus = bus.status === 'active' ? 'inactive' : bus.status === 'inactive' ? 'maintenance' : 'inactive';
    try {
      await apiRequest(`/admin/buses/${bus.id}`, {
        method: 'PUT',
        body: JSON.stringify({ bus_number: bus.bus_number, capacity: bus.capacity, status: nextStatus })
      });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteBus = async (id) => {
    if (!confirm('Are you sure you want to delete this bus?')) return;
    try {
      await apiRequest(`/admin/buses/${id}`, { method: 'DELETE' });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddDriver = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/drivers', { method: 'POST', body: JSON.stringify(newDriver) });
      setShowDriverModal(false);
      setNewDriver({ name: '', username: '', password: '' });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteDriver = async (id) => {
    if (!confirm('Are you sure you want to delete this driver?')) return;
    try {
      await apiRequest(`/admin/drivers/${id}`, { method: 'DELETE' });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleApproveDriver = async (driver) => {
    try {
      const driverName = typeof driver === 'object' ? driver.name : 'Driver';
      const result = await approveDriver(driver);
      if (typeof driver === 'object' && typeof driver.id === 'number') {
        await apiRequest(`/admin/pending-drivers/${driver.id}/approve`, { method: 'POST' }).catch(() => {});
      }
      if (result && result.alreadyApproved) {
        alert(`Driver "${driverName}" is already approved. Duplicate approval email was not sent.`);
      } else {
        alert(`Driver "${driverName}" has been approved! Confirmation email sent to ${driver.email || 'driver'}.`);
      }
      loadTabData();
    } catch (err) {
      alert('Failed to approve driver: ' + err.message);
    }
  };

  const handleRejectDriver = async (driver) => {
    const driverName = typeof driver === 'object' ? driver.name : 'Driver';
    if (!confirm(`Are you sure you want to reject registration for "${driverName}"?`)) return;
    try {
      await rejectDriver(driver);
      if (typeof driver === 'object' && typeof driver.id === 'number') {
        await apiRequest(`/admin/pending-drivers/${driver.id}/reject`, { method: 'DELETE' }).catch(() => {});
      }
      alert(`Driver registration for "${driverName}" was rejected.`);
      loadTabData();
    } catch (err) {
      alert('Failed to reject driver: ' + err.message);
    }
  };

  const handleAddStop = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/stops', {
        method: 'POST',
        body: JSON.stringify({ ...newStop, latitude: parseFloat(newStop.latitude), longitude: parseFloat(newStop.longitude) })
      });
      setShowStopModal(false);
      setNewStop({ stop_name: '', latitude: 26.4601, longitude: 74.6441 });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleStopInRoute = (stopId) => {
    setNewRoute(prev => {
      const idx = prev.stops.indexOf(stopId);
      if (idx !== -1) return { ...prev, stops: prev.stops.filter(id => id !== stopId) };
      return { ...prev, stops: [...prev.stops, stopId] };
    });
  };

  const handleAddRoute = async (e) => {
    e.preventDefault();
    if (!newRoute.route_name) return;
    if (newRoute.stops.length < 2) {
      alert('A route must have at least 2 stops configured.');
      return;
    }
    try {
      await apiRequest('/admin/routes', {
        method: 'POST',
        body: JSON.stringify({ route_name: newRoute.route_name, description: newRoute.description, stops: newRoute.stops })
      });
      setShowRouteModal(false);
      setNewRoute({ route_name: '', description: '', stops: [] });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteRoute = async (id) => {
    if (!confirm('Are you sure you want to delete this route track?')) return;
    try {
      await apiRequest(`/admin/routes/${id}`, { method: 'DELETE' });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const resolveComplaint = async (id) => {
    try {
      await apiRequest(`/admin/complaints/${id}/resolve`, { method: 'PUT' });
      loadTabData();
    } catch (err) {
      alert(err.message);
    }
  };

  const monitorBuses = activeTrips.map(trip => ({
    trip_id: trip.trip_id,
    bus_number: trip.bus_number,
    route_name: trip.route_name,
    latitude: trip.current_latitude,
    longitude: trip.current_longitude,
    last_update: trip.last_update
  }));

  const inputCls = "w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 transition-all";

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 font-sans relative">
        <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none"></div>

        <button 
          onClick={() => navigate('/')} 
          className="absolute top-6 left-6 flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer z-10"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-900/5 overflow-hidden z-10">
          <div className="h-1.5 bg-slate-900"></div>
          <div className="p-8">
            <div className="text-center mb-7">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white mx-auto mb-4 shadow-sm">
                <Shield className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">Admin Control Center</h2>
              <p className="text-xs text-slate-500 mt-1">Manage public transit configurations</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {authError && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-700">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Administrator Email</label>
                <input type="text" required className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. admin@example.com" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <input type="password" required className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Enter Workspace</span>
              </button>
            </form>

            <div className="mt-6 text-center text-[11px] text-slate-400 border-t border-slate-100 pt-4">
              Secured admin panel. Registered administrators only.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navTabs = [
    { id: 'monitor', label: 'Fleet Monitor', icon: Activity, badge: activeTrips.length },
    { id: 'buses', label: 'Buses', icon: Settings },
    { id: 'drivers', label: 'Drivers', icon: Users, badge: pendingDrivers.length },
    { id: 'routes', label: 'Routes & Stops', icon: Layers },
    { id: 'complaints', label: 'Feedback', icon: MessageSquare }
  ];

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 overflow-hidden font-sans">
      
      {/* Top Navbar */}
      <header className="flex justify-between items-center gap-2 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 z-10 shrink-0 shadow-[0_1px_8px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 shrink-0 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-sm">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2 truncate">
              <span className="truncate">TrackMyBus Admin</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                {user.name}
              </span>
            </h1>
            <p className="hidden sm:block text-[11px] text-slate-500 font-medium">Fleet Management Workspace</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="shrink-0 flex items-center gap-1.5 text-xs font-bold px-3 py-2 bg-white border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 rounded-xl text-slate-600 transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Exit Panel</span>
        </button>
      </header>

      {/* Main Split Layout */}
      <div className="flex flex-col md:flex-row flex-grow overflow-hidden relative">
        
        {/* Sidebar Tabs */}
        <aside className="w-full md:w-[240px] bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col shrink-0 z-20">
          <nav className="p-2.5 md:p-3 flex flex-row md:flex-col overflow-x-auto md:overflow-y-auto gap-1.5 md:gap-1 flex-grow">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-auto md:w-full whitespace-nowrap shrink-0 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.badge > 0 && (
                    <span className={`ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                      isActive ? 'bg-white/20 text-white' : tab.id === 'monitor' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Content Canvas */}
        <main className="flex-grow h-full bg-slate-50 overflow-y-auto flex flex-col p-4 sm:p-6 relative">
          
          {loading && (
            <div className="absolute top-4 right-4 z-30 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" /> Updating...
            </div>
          )}

          {/* MONITOR TAB */}
          {activeTab === 'monitor' && (
            <div className="flex-grow flex flex-col lg:flex-row gap-4 sm:gap-5 h-full overflow-y-auto lg:overflow-hidden min-h-[450px]">
              <div className="w-full lg:w-[290px] flex flex-col gap-3 shrink-0 overflow-y-auto max-h-[240px] lg:max-h-none lg:h-full pr-1">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Live Fleet Status</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Real-time GPS coordinates from drivers</p>
                </div>

                <div className="space-y-2.5">
                  {activeTrips.length === 0 ? (
                    <div className="p-5 bg-white border border-slate-200 rounded-2xl text-center text-xs text-slate-500">
                      No active buses on the road currently.
                    </div>
                  ) : (
                    activeTrips.map(trip => (
                      <div
                        key={trip.trip_id}
                        onClick={() => setSelectedBusId(selectedBusId === trip.trip_id ? null : trip.trip_id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer bg-white shadow-sm ${
                          selectedBusId === trip.trip_id
                            ? 'border-blue-500 ring-2 ring-blue-100'
                            : 'border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-1.5">
                          <h4 className="font-bold text-sm text-slate-900">🚌 {trip.bus_number}</h4>
                          <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200">
                            TRIP #{trip.trip_id}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-medium truncate">{trip.route_name}</p>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2.5 pt-2 border-t border-slate-100">
                          <span>Driver: {trip.driver_name || 'N/A'}</span>
                          <span>{trip.last_update ? new Date(trip.last_update).toLocaleTimeString() : 'No timestamp'}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex-grow h-full min-h-[400px]">
                <MapContainer
                  stops={stops}
                  buses={monitorBuses}
                  selectedBusId={selectedBusId}
                  onBusClick={(bus) => setSelectedBusId(bus.trip_id)}
                />
              </div>
            </div>
          )}

          {/* BUSES TAB */}
          {activeTab === 'buses' && (
            <div className="space-y-5">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Buses Fleet</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Manage buses and operational statuses</p>
                </div>
                <button
                  onClick={() => setShowBusModal(true)}
                  className="flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add New Bus
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                <table className="w-full text-left border-collapse text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-4">Bus ID</th>
                      <th className="p-4">Bus Number</th>
                      <th className="p-4">Capacity</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {buses.length === 0 ? (
                      <tr><td colSpan="5" className="p-8 text-center text-slate-400">No buses configured yet.</td></tr>
                    ) : (
                      buses.map(b => (
                        <tr key={b.id} className="hover:bg-slate-50/80">
                          <td className="p-4 font-mono font-bold text-slate-400">#{b.id}</td>
                          <td className="p-4 text-slate-900 font-bold">{b.bus_number}</td>
                          <td className="p-4">{b.capacity} seats</td>
                          <td className="p-4">
                            <button
                              onClick={() => toggleBusStatus(b)}
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase transition-all cursor-pointer ${
                                b.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : b.status === 'maintenance'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                              title="Click to toggle status"
                            >
                              {b.status}
                            </button>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleDeleteBus(b.id)}
                              className="p-2 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 rounded-lg transition-all cursor-pointer"
                              title="Delete Bus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* DRIVERS TAB */}
          {activeTab === 'drivers' && (
            <div className="space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Drivers</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Manage registered drivers and review pending requests</p>
                </div>
                <button
                  onClick={() => setShowDriverModal(true)}
                  className="flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Register Driver
                </button>
              </div>

              {/* Pending Driver Requests */}
              <div id="driver-requests" className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span>Pending Driver Requests</span>
                  {pendingDrivers.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      {pendingDrivers.length} pending
                    </span>
                  )}
                </h3>

                <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                  <table className="w-full text-left border-collapse text-xs text-slate-600">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="p-4">Name</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Route</th>
                        <th className="p-4">Bus</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pendingDrivers.length === 0 ? (
                        <tr><td colSpan="7" className="p-8 text-center text-slate-400">No pending driver registration requests.</td></tr>
                      ) : (
                        pendingDrivers.map(d => (
                          <tr key={d.id || d.uid} className="hover:bg-slate-50/80">
                            <td className="p-4 text-slate-900 font-bold">{d.name}</td>
                            <td className="p-4 font-medium text-slate-700">{d.email || d.username}</td>
                            <td className="p-4 text-slate-600">{d.route || 'Assigned Route'}</td>
                            <td className="p-4 font-mono font-bold text-blue-600">{d.busNumber || d.bus_number || 'BUS-101'}</td>
                            <td className="p-4 text-slate-500">
                              {d.createdAt ? new Date(d.createdAt).toLocaleDateString() : d.created_at ? new Date(d.created_at).toLocaleDateString() : new Date().toLocaleDateString()}
                            </td>
                            <td className="p-4">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                                {d.status || 'pending'}
                              </span>
                            </td>
                            <td className="p-4 text-right space-x-2 whitespace-nowrap">
                              <button
                                onClick={() => handleApproveDriver(d)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-sm"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleRejectDriver(d)}
                                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-bold rounded-lg transition-all cursor-pointer"
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Approved Drivers Table */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900">Registered Drivers</h3>
                <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                  <table className="w-full text-left border-collapse text-xs text-slate-600">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="p-4">ID</th>
                        <th className="p-4">Full Name</th>
                        <th className="p-4">Username / Email</th>
                        <th className="p-4">Registered</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {drivers.length === 0 ? (
                        <tr><td colSpan="5" className="p-8 text-center text-slate-400">No drivers registered yet.</td></tr>
                      ) : (
                        drivers.map(d => (
                          <tr key={d.id} className="hover:bg-slate-50/80">
                            <td className="p-4 font-mono font-bold text-slate-400">#{d.id}</td>
                            <td className="p-4 text-slate-900 font-bold">{d.name}</td>
                            <td className="p-4 font-medium text-slate-700">{d.username}</td>
                            <td className="p-4">{d.created_at ? new Date(d.created_at).toLocaleDateString() : 'N/A'}</td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => handleDeleteDriver(d.id)}
                                className="p-2 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 rounded-lg transition-all cursor-pointer"
                                title="Delete Driver"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ROUTES & STOPS TAB */}
          {activeTab === 'routes' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">Route Schedules</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Configure route paths and ordered stop sequences</p>
                  </div>
                  <button
                    onClick={() => setShowRouteModal(true)}
                    className="flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Create Route
                  </button>
                </div>

                <div className="space-y-3">
                  {routes.length === 0 ? (
                    <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-xs text-slate-400">No routes configured.</div>
                  ) : (
                    routes.map(r => (
                      <div key={r.id} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h3 className="font-bold text-sm text-slate-900">{r.route_name}</h3>
                            <p className="text-xs text-slate-500 mt-0.5">{r.description || 'No description provided.'}</p>
                          </div>
                          <button
                            onClick={() => handleDeleteRoute(r.id)}
                            className="p-2 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 rounded-lg transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="pt-3 border-t border-slate-100">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block mb-2">Stops Flow</span>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            {r.stops && r.stops.map((stop, idx) => (
                              <div key={stop.id} className="flex items-center gap-1.5">
                                <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg border border-blue-200 font-semibold">
                                  {stop.stop_order}. {stop.stop_name}
                                </span>
                                {idx < r.stops.length - 1 && <span className="text-slate-400 font-bold">&rarr;</span>}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">Stops Registry</h2>
                    <p className="text-xs text-slate-500 mt-0.5">GPS waypoints</p>
                  </div>
                  <button
                    onClick={() => setShowStopModal(true)}
                    className="p-2 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl text-slate-700 hover:text-blue-600 shadow-sm transition-all cursor-pointer"
                    title="Add Stop"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 bg-white border border-slate-200 rounded-2xl max-h-[500px] overflow-y-auto space-y-2 shadow-sm">
                  {stops.length === 0 ? (
                    <div className="text-center text-xs text-slate-400 py-6">No stops registered.</div>
                  ) : (
                    stops.map(stop => (
                      <div key={stop.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{stop.stop_name}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                            {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
                          </div>
                        </div>
                        <span className="text-[10px] bg-white border border-slate-200 text-slate-500 font-bold px-2 py-0.5 rounded-full">
                          #{stop.id}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* COMPLAINTS TAB */}
          {activeTab === 'complaints' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Passenger Feedback</h2>
                <p className="text-xs text-slate-500 mt-0.5">Review and resolve commuter complaints and reports</p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {complaints.length === 0 ? (
                  <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-xs text-slate-400">No feedback tickets logged.</div>
                ) : (
                  complaints.map(ticket => (
                    <div
                      key={ticket.id}
                      className={`p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between gap-4 transition-all ${
                        ticket.status === 'resolved' ? 'opacity-70' : ''
                      }`}
                    >
                      <div className="space-y-2 flex-grow">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{ticket.subject}</span>
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            ticket.status === 'resolved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {ticket.status === 'resolved' ? 'RESOLVED' : 'PENDING'}
                          </span>
                          {ticket.bus_number && (
                            <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200 font-bold font-mono">
                              BUS {ticket.bus_number}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                          &ldquo;{ticket.description}&rdquo;
                        </p>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                          <div>By: <span className="font-semibold text-slate-700">{ticket.passenger_name}</span></div>
                          {ticket.email && <div>Email: <span className="text-blue-600 font-medium">{ticket.email}</span></div>}
                          {ticket.phone && <div>Phone: <span className="text-slate-700">{ticket.phone}</span></div>}
                          <div>{new Date(ticket.created_at).toLocaleString()}</div>
                        </div>
                      </div>

                      {ticket.status === 'pending' && (
                        <div className="flex items-center shrink-0">
                          <button
                            onClick={() => resolveComplaint(ticket.id)}
                            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Mark Resolved</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* MODALS */}
      {showBusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-bold text-sm text-slate-900">Add Bus to Fleet</h3>
              <button onClick={() => setShowBusModal(false)} className="text-slate-400 hover:text-slate-900 text-lg font-bold cursor-pointer">&times;</button>
            </div>
            <form onSubmit={handleAddBus} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bus Number *</label>
                <input type="text" required className={inputCls} value={newBus.bus_number} onChange={(e) => setNewBus({...newBus, bus_number: e.target.value})} placeholder="e.g. RJ-01-TA-1122" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Seating Capacity *</label>
                <input type="number" required min="5" max="120" className={inputCls} value={newBus.capacity} onChange={(e) => setNewBus({...newBus, capacity: parseInt(e.target.value)})} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowBusModal(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">Register Bus</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDriverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-bold text-sm text-slate-900">Register Driver Account</h3>
              <button onClick={() => setShowDriverModal(false)} className="text-slate-400 hover:text-slate-900 text-lg font-bold cursor-pointer">&times;</button>
            </div>
            <form onSubmit={handleAddDriver} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input type="text" required className={inputCls} value={newDriver.name} onChange={(e) => setNewDriver({...newDriver, name: e.target.value})} placeholder="e.g. Rahul Sharma" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username / Email *</label>
                <input type="text" required className={inputCls} value={newDriver.username} onChange={(e) => setNewDriver({...newDriver, username: e.target.value})} placeholder="e.g. driver_rahul" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Temporary Password *</label>
                <input type="password" required className={inputCls} value={newDriver.password} onChange={(e) => setNewDriver({...newDriver, password: e.target.value})} placeholder="••••••••" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowDriverModal(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">Create Driver</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-bold text-sm text-slate-900">Create Stop Waypoint</h3>
              <button onClick={() => setShowStopModal(false)} className="text-slate-400 hover:text-slate-900 text-lg font-bold cursor-pointer">&times;</button>
            </div>
            <form onSubmit={handleAddStop} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stop Name *</label>
                <input type="text" required className={inputCls} value={newStop.stop_name} onChange={(e) => setNewStop({...newStop, stop_name: e.target.value})} placeholder="e.g. Vaishali Nagar Crossroad" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude *</label>
                  <input type="number" step="0.000001" required className={inputCls} value={newStop.latitude} onChange={(e) => setNewStop({...newStop, latitude: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude *</label>
                  <input type="number" step="0.000001" required className={inputCls} value={newStop.longitude} onChange={(e) => setNewStop({...newStop, longitude: e.target.value})} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowStopModal(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">Save Stop</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRouteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-sm text-slate-900">Create Route Schedule</h3>
              <button onClick={() => setShowRouteModal(false)} className="text-slate-400 hover:text-slate-900 text-lg font-bold cursor-pointer">&times;</button>
            </div>
            <form onSubmit={handleAddRoute} className="p-6 space-y-4 overflow-y-auto flex-grow">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Route Name *</label>
                <input type="text" required className={inputCls} value={newRoute.route_name} onChange={(e) => setNewRoute({...newRoute, route_name: e.target.value})} placeholder="e.g. Route 3: Bus Stand to Vaishali" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <input type="text" className={inputCls} value={newRoute.description} onChange={(e) => setNewRoute({...newRoute, description: e.target.value})} placeholder="Optional summary..." />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Select Stops in Order *</label>
                <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-[160px] overflow-y-auto">
                  {stops.map(stop => {
                    const isChecked = newRoute.stops.includes(stop.id);
                    const orderNum = newRoute.stops.indexOf(stop.id) + 1;
                    return (
                      <div
                        key={stop.id}
                        onClick={() => toggleStopInRoute(stop.id)}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between text-xs ${
                          isChecked
                            ? 'bg-blue-50 border-blue-400 text-blue-800 font-bold'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <span className="truncate">{stop.stop_name}</span>
                        {isChecked && (
                          <span className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-[10px] text-white shrink-0">
                            {orderNum}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {newRoute.stops.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Order preview:</span>
                    <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                      {newRoute.stops.map((stopId, idx) => {
                        const stopObj = stops.find(s => s.id === stopId);
                        return (
                          <div key={stopId} className="flex items-center gap-1 text-[11px]">
                            <span className="bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-lg border border-blue-200">
                              {idx + 1}. {stopObj ? stopObj.stop_name : `#${stopId}`}
                            </span>
                            {idx < newRoute.stops.length - 1 && <span className="text-slate-400 font-bold">&rarr;</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                <button type="button" onClick={() => setShowRouteModal(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">Create Route</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
