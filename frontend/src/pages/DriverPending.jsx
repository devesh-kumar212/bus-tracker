import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getAuthUser, logout } from '../services/api';
import { getDriverDetails } from '../services/authService';
import { Clock, RefreshCw, LogOut, Bus, MapPin, User } from 'lucide-react';

export default function DriverPending() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getAuthUser());
  const [profile, setProfile] = useState(null);
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    if (!user) {
      navigate('/driver-login');
      return;
    }
    fetchStatus();
    const interval = setInterval(() => {
      fetchStatusSilently();
    }, 2000);
    return () => clearInterval(interval);
  }, [user]);

  const fetchStatusSilently = async () => {
    if (!user) return;
    try {
      const details = await getDriverDetails(user);
      if (details) {
        setProfile(details);
        if (details.approvalStatus === 'approved') {
          const updatedUser = { ...user, status: 'approved', approvalStatus: 'approved' };
          localStorage.setItem('tmb_user', JSON.stringify(updatedUser));
          navigate('/driver/dashboard');
        } else if (details.approvalStatus === 'rejected') {
          const updatedUser = { ...user, status: 'rejected', approvalStatus: 'rejected' };
          localStorage.setItem('tmb_user', JSON.stringify(updatedUser));
          navigate('/driver/rejected');
        }
      }
    } catch (err) {
      // silent retry
    }
  };

  const fetchStatus = async () => {
    if (!user) return;
    setChecking(true);
    try {
      await fetchStatusSilently();
    } finally {
      setChecking(false);
      setLastChecked(new Date().toLocaleTimeString());
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/driver-login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between overflow-x-hidden font-sans relative">
      <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none"></div>

      <Navbar />

      <main className="flex-grow flex items-center justify-center px-4 sm:px-6 pt-28 pb-16 z-10 w-full">
        <div className="w-full max-w-lg relative">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-900/5 overflow-hidden p-7 sm:p-8 text-center">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500"></div>

            <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Clock className="w-8 h-8 text-amber-600 animate-pulse" />
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Pending Admin Approval</h2>

            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs font-medium text-amber-800 mb-4 leading-relaxed">
              Your registration request has been submitted. Please wait for admin approval.
            </div>

            <p className="text-sm text-slate-600 mb-6">
              Once approved, this screen automatically refreshes and opens your Driver Console.
            </p>

            {(profile || user) && (
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left mb-6 space-y-3">
                <div className="text-[11px] uppercase font-bold text-slate-500 tracking-wider mb-1">
                  Application Details
                </div>

                <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200/70">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" /> Name
                  </span>
                  <span className="font-bold text-slate-900">{profile?.name || user?.name || 'Driver'}</span>
                </div>

                <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200/70">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" /> Email
                  </span>
                  <span className="font-bold text-slate-900">{profile?.email || user?.username || user?.email || '-'}</span>
                </div>

                <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200/70">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> Route
                  </span>
                  <span className="font-bold text-slate-900">{profile?.route || user?.route || 'Assigned Route'}</span>
                </div>

                <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200/70">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Bus className="w-3.5 h-3.5 text-slate-400" /> Bus Number
                  </span>
                  <span className="font-bold text-slate-900 font-mono">{profile?.bus_number || profile?.busNumber || user?.busNumber || 'Assigned Bus'}</span>
                </div>

                <div className="flex items-center justify-between text-xs py-1">
                  <span className="text-slate-500">Current Status</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-wide">
                    {profile?.approvalStatus || profile?.approval_status || profile?.status || 'pending'}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={fetchStatus}
                disabled={checking}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Checking...' : 'Refresh Status'}</span>
              </button>

              <button
                onClick={handleLogout}
                className="py-3 px-5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-all border border-rose-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>

            <div className="mt-4 text-[11px] text-slate-400 font-mono">
              Last checked at {lastChecked} &middot; Auto-polling enabled
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-6 py-5 border-t border-slate-200 text-center text-xs text-slate-500 z-10">
        TrackMyBus &middot; Driver Status Monitor
      </footer>
    </div>
  );
}
