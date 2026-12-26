import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { logout, getAuthUser } from '../services/api';
import { XCircle, LogOut, ArrowLeft } from 'lucide-react';

export default function DriverRejected() {
  const navigate = useNavigate();
  const user = getAuthUser();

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
            <div className="absolute top-0 left-0 w-full h-1.5 bg-rose-500"></div>

            <div className="w-16 h-16 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <XCircle className="w-8 h-8 text-rose-600" />
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Registration Rejected</h2>

            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-medium text-rose-800 mb-4 leading-relaxed">
              Your driver registration was rejected. Please contact the administrator.
            </div>

            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              If you believe this was a mistake, please reach out to your transit administrator.
            </p>

            {user && (
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs text-slate-600 mb-6 text-left space-y-1.5">
                <div><strong className="text-slate-900">Email:</strong> {user.username || user.email || 'N/A'}</div>
                <div><strong className="text-slate-900">Name:</strong> {user.name || 'N/A'}</div>
                <div><strong className="text-slate-900">Status:</strong> <span className="text-rose-600 font-bold uppercase">Rejected</span></div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => navigate('/')}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return Home</span>
              </button>

              <button
                onClick={handleLogout}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-6 py-5 border-t border-slate-200 text-center text-xs text-slate-500 z-10">
        TrackMyBus &middot; Access Control
      </footer>
    </div>
  );
}
