import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getAuthUser } from '../services/api';
import { getDriverDetails, setDriverTrackingState, saveBusLocationToSupabase, logoutUser } from '../services/authService';
import { Bus, MapPin, Play, Square, LogOut, CheckCircle2, AlertCircle, Radio, User, Mail, Compass, Clock, ShieldCheck } from 'lucide-react';

export default function DriverPortal() {
  const navigate = useNavigate();
  const [user] = useState(getAuthUser());
  const [driverInfo, setDriverInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isTracking, setIsTracking] = useState(false);
  const [actionNotice, setActionNotice] = useState(null);

  const [gpsTelemetry, setGpsTelemetry] = useState(null);
  const watchIdRef = useRef(null);
  const lastDbUpdateRef = useRef(0);

  useEffect(() => {
    async function loadAndVerifyDriver() {
      setLoading(true);
      if (!user) {
        navigate('/driver-login');
        return;
      }

      if (user.role !== 'driver') {
        alert('Access denied. Driver privileges required.');
        await logoutUser();
        navigate('/driver-login');
        return;
      }

      try {
        const details = await getDriverDetails(user);
        if (details) {
          setDriverInfo(details);

          if (details.approvalStatus === 'pending') {
            navigate('/driver/pending');
            return;
          }
          if (details.approvalStatus === 'rejected') {
            navigate('/driver/rejected');
            return;
          }

          setIsTracking(details.isTracking);
        }
      } catch (err) {
        console.error('Error verifying driver credentials:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAndVerifyDriver();

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [user]);

  const handleGpsSuccess = async (position) => {
    const { latitude, longitude, accuracy } = position.coords;
    const timeString = new Date(position.timestamp || Date.now()).toLocaleTimeString();

    setGpsTelemetry({ latitude, longitude, accuracy, timestamp: timeString });
    setActionNotice({ type: 'success', text: 'Live tracking is active' });

    const now = Date.now();
    if (now - lastDbUpdateRef.current >= 3000) {
      lastDbUpdateRef.current = now;
      const driverId = driverInfo?.user_id || driverInfo?.id || user?.id || user?.uid;
      if (driverId) {
        await saveBusLocationToSupabase({ driverId, userId: driverId, latitude, longitude, accuracy });
      }
    }
  };

  const handleGpsError = (error) => {
    let message = 'An error occurred while fetching GPS coordinates.';
    switch (error.code) {
      case error.PERMISSION_DENIED:
        message = 'Location permission is required to track the bus.';
        break;
      case error.POSITION_UNAVAILABLE:
        message = 'Unable to determine your current location. Please check your GPS signal.';
        break;
      case error.TIMEOUT:
        message = 'Location request timed out. Retrying GPS lock...';
        break;
      default:
        message = error.message || message;
    }

    if (error.code === error.PERMISSION_DENIED) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setIsTracking(false);
    }

    setActionNotice({ type: 'error', text: message });
  };

  const handleStartTracking = async () => {
    if (isTracking) return;
    if (!navigator.geolocation) {
      setActionNotice({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }

    setLoading(true);
    setActionNotice({ type: 'info', text: 'Requesting device GPS location permission...' });

    try {
      await setDriverTrackingState({ user, isTracking: true });
      setIsTracking(true);
      watchIdRef.current = navigator.geolocation.watchPosition(
        handleGpsSuccess,
        handleGpsError,
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
    } catch (err) {
      setActionNotice({ type: 'error', text: 'Failed to start tracking: ' + err.message });
      setIsTracking(false);
    } finally {
      setLoading(false);
    }
  };

  const handleStopTracking = async () => {
    if (!isTracking) return;
    setLoading(true);

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    try {
      await setDriverTrackingState({ user, isTracking: false });
      setIsTracking(false);
      setGpsTelemetry(null);
      setActionNotice({ type: 'success', text: 'Bus tracking stopped.' });
    } catch (err) {
      setActionNotice({ type: 'error', text: 'Failed to stop tracking: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    await logoutUser();
    navigate('/driver-login');
  };

  if (loading && !driverInfo) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-blue-600 font-bold text-sm">
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading Driver Console...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between overflow-x-hidden font-sans relative">
      <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none"></div>

      <Navbar />

      <main className="flex-grow flex items-center justify-center px-4 sm:px-6 pt-28 pb-16 z-10 w-full">
        <div className="w-full max-w-xl relative">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-900/5 overflow-hidden p-7 sm:p-8 relative">

            <div className={`absolute top-0 left-0 w-full h-1.5 ${isTracking ? 'bg-emerald-500' : 'bg-rose-500'} transition-all duration-300`}></div>

            {/* Header & Status */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7 pb-6 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-600 uppercase tracking-wider mb-1">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Driver Console</span>
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Welcome, {driverInfo?.name || user?.name || 'Driver'}
                </h1>
              </div>

              <div className={`self-start sm:self-center px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 border transition-all ${
                isTracking 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}>
                <span className={`w-2.5 h-2.5 rounded-full ${isTracking ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
                <span>{isTracking ? 'LIVE' : 'OFFLINE'}</span>
              </div>
            </div>

            {actionNotice && (
              <div className={`p-3.5 rounded-2xl text-xs font-semibold mb-6 flex items-center gap-2.5 border ${
                actionNotice.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : actionNotice.type === 'info'
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}>
                {actionNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className={`w-4 h-4 shrink-0 ${actionNotice.type === 'info' ? 'text-blue-600' : 'text-rose-600'}`} />
                )}
                <span>{actionNotice.text}</span>
              </div>
            )}

            {/* Driver Details Card */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 mb-6 space-y-3">
              <div className="text-[11px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Assigned Shift Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">Driver</div>
                    <div className="text-xs font-bold text-slate-900 truncate">{driverInfo?.name || '-'}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">Email</div>
                    <div className="text-xs font-bold text-slate-900 truncate">{driverInfo?.email || user?.email || '-'}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Bus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">Bus Number</div>
                    <div className="text-xs font-bold text-slate-900 font-mono">{driverInfo?.busNumber || driverInfo?.bus_number || '-'}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">Route</div>
                    <div className="text-xs font-bold text-slate-900 truncate">{driverInfo?.route || '-'}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live GPS Telemetry */}
            {isTracking && (
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-5 mb-6 space-y-3">
                <div className="text-[11px] uppercase font-bold text-emerald-700 tracking-wider flex items-center gap-2">
                  <Compass className="w-4 h-4 animate-spin" />
                  <span>Live Device GPS Telemetry</span>
                </div>

                {gpsTelemetry ? (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-emerald-100">
                      <div className="text-[10px] text-slate-500 font-semibold">Latitude</div>
                      <div className="font-mono font-bold text-slate-900 text-sm">{gpsTelemetry.latitude.toFixed(6)}</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-emerald-100">
                      <div className="text-[10px] text-slate-500 font-semibold">Longitude</div>
                      <div className="font-mono font-bold text-slate-900 text-sm">{gpsTelemetry.longitude.toFixed(6)}</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-emerald-100">
                      <div className="text-[10px] text-slate-500 font-semibold">Accuracy</div>
                      <div className="font-mono font-semibold text-slate-800">&plusmn; {Math.round(gpsTelemetry.accuracy)} m</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-emerald-100">
                      <div className="text-[10px] text-slate-500 font-semibold">Last Update</div>
                      <div className="font-mono font-semibold text-slate-800 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-emerald-600" />
                        <span>{gpsTelemetry.timestamp}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-3 bg-white rounded-xl text-xs font-medium text-emerald-700 border border-emerald-100">
                    <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                    <span>Acquiring GPS coordinates from device hardware...</span>
                  </div>
                )}
              </div>
            )}

            {/* Controls */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleStartTracking}
                  disabled={isTracking || loading}
                  className={`py-3.5 px-6 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isTracking || loading
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Tracking</span>
                </button>

                <button
                  onClick={handleStopTracking}
                  disabled={!isTracking || loading}
                  className={`py-3.5 px-6 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    !isTracking || loading
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      : 'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20'
                  }`}
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop Tracking</span>
                </button>
              </div>

              <button
                onClick={handleLogout}
                className="w-full py-3 px-6 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 rounded-2xl text-xs font-bold transition-all border border-slate-200 hover:border-rose-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-6 py-5 border-t border-slate-200 text-center text-xs text-slate-500 z-10">
        TrackMyBus &middot; Approved Driver Workspace
      </footer>
    </div>
  );
}
