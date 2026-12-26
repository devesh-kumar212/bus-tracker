import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { 
  ChevronRight, 
  ArrowUpRight, 
  Compass, 
  Shield, 
  Navigation, 
  Twitter, 
  Github, 
  Linkedin, 
  Slack,
  Radio,
  Zap,
  Activity,
  MapPin,
  Clock,
  Users,
  CheckCircle2
} from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();

  const handleGetStartedClick = () => {
    const element = document.querySelector('#login-selection');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const loginOptions = [
    {
      title: 'Public Bus Tracker',
      emoji: '🚌',
      role: 'Commuter Hub',
      description: 'Track city buses on a live interactive map in real time. No signup or login required.',
      accentBar: 'bg-emerald-500',
      badge: 'Live GPS Map',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      iconBg: 'bg-emerald-50 border-emerald-100',
      path: '/tracker'
    },
    {
      title: 'Driver Console',
      emoji: '🚍',
      role: 'Fleet Operator',
      description: 'Start route shifts, broadcast live GPS coordinates, and stay synced with passengers.',
      accentBar: 'bg-blue-600',
      badge: 'GPS Broadcast',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      iconBg: 'bg-blue-50 border-blue-100',
      path: '/driver-login'
    },
    {
      title: 'Admin Operations',
      emoji: '🛠️',
      role: 'System Control',
      description: 'Approve drivers, manage buses, configure route paths, and resolve passenger feedback.',
      accentBar: 'bg-slate-800',
      badge: 'Full Control',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      iconBg: 'bg-slate-100 border-slate-200',
      path: '/admin-login'
    }
  ];

  const stats = [
    { label: 'Live Latency', value: '< 1 sec', icon: Zap, color: 'text-blue-600 bg-blue-50' },
    { label: 'Active Routes', value: '45+', icon: Navigation, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Daily Commuters', value: '12,000+', icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'GPS Accuracy', value: '99.9%', icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between overflow-x-hidden font-sans relative scroll-smooth">
      
      {/* Soft top background wash */}
      <div className="absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-blue-50/80 via-slate-50 to-slate-50 pointer-events-none z-0"></div>
      <div className="absolute inset-x-0 top-0 h-[520px] bg-grid-pattern opacity-60 pointer-events-none z-0"></div>

      <Navbar />

      {/* Hero Section */}
      <section 
        id="home" 
        className="relative max-w-7xl mx-auto px-6 pt-32 pb-20 md:pt-40 md:pb-24 flex flex-col items-center text-center z-10 w-full"
      >
        <div className="mb-7 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>Live City Transit & Real-Time GPS Platform</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-6 max-w-4xl leading-[1.1] text-slate-900">
          Know Exactly Where <br className="hidden sm:inline" />
          <span className="text-blue-600">Your Bus Is Right Now</span>
        </h1>
        
        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed mb-10">
          A clean, fast transit map connecting passengers, drivers, and administrators with live GPS tracking, road-aligned routes, and instant updates.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3.5">
          <button
            onClick={() => navigate('/tracker')}
            className="group flex items-center gap-2.5 px-7 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-600/20 hover:-translate-y-0.5 cursor-pointer text-sm"
          >
            <span>Open Live Map</span>
            <ChevronRight className="w-4 h-4 stroke-[2.75] group-hover:translate-x-0.5 transition-transform" />
          </button>
          
          <button
            onClick={handleGetStartedClick}
            className="px-7 py-3.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold rounded-2xl transition-all shadow-sm text-sm cursor-pointer"
          >
            Choose Portal
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-4xl">
          {stats.map((s, idx) => {
            const Icon = s.icon;
            return (
              <div key={idx} className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-shadow">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 ${s.color}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <span className="text-xl md:text-2xl font-extrabold text-slate-900">{s.value}</span>
                <span className="text-xs text-slate-500 font-medium mt-0.5">{s.label}</span>
              </div>
            );
          })}
        </div>

        {/* Clean Telemetry Preview Card */}
        <div className="mt-14 w-full max-w-5xl rounded-3xl border border-slate-200 bg-white p-3 sm:p-4 shadow-xl shadow-slate-900/5">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 sm:p-8 flex flex-col gap-6">
            
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-400"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
                </div>
                <span className="text-xs font-mono text-slate-500 pl-2 border-l border-slate-300">
                  live-transit // BUS-101
                </span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200">
                <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                <span className="text-[11px] font-bold text-emerald-700">GPS Signal Active</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3 shadow-sm">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Origin Stop</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">Ajmer Bus Stand</div>
                  <div className="text-xs text-emerald-600 font-semibold mt-1">Departed on time</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3 shadow-sm">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Estimated Arrival</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">Shreenagar Rd / Gulab Bari</div>
                  <div className="text-xs text-blue-600 font-semibold mt-1">ETA: 8 min (8.3 km route)</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3 shadow-sm">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 shrink-0">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Telemetry</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">Realtime Sync Enabled</div>
                  <div className="text-xs text-slate-500 font-medium mt-1">Supabase & Socket.IO</div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Portal Selection Section */}
      <section 
        id="login-selection" 
        className="max-w-7xl mx-auto px-6 py-20 border-t border-slate-200/80 w-full z-10"
      >
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-3">
            <Zap className="w-3.5 h-3.5" /> Access Portals
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">Choose Your Workspace</h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2.5 max-w-xl mx-auto">
            Select your role to track live buses, broadcast GPS shifts, or manage the fleet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loginOptions.map((opt, i) => (
            <div
              key={i}
              onClick={() => navigate(opt.path)}
              className="group relative cursor-pointer overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:border-blue-300"
            >
              <div className={`absolute top-0 left-0 w-full h-1 ${opt.accentBar}`}></div>

              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className={`text-3xl p-3 rounded-2xl border ${opt.iconBg}`}>
                    {opt.emoji}
                  </span>
                  <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${opt.badgeClass}`}>
                    {opt.badge}
                  </span>
                </div>

                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {opt.role}
                </div>

                <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors mb-2.5 flex items-center justify-between">
                  <span>{opt.title}</span>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-all" />
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed mb-7">
                  {opt.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm font-bold text-blue-600 group-hover:text-blue-700">
                  Open Portal &rarr;
                </span>
                <span className="text-[11px] text-slate-400 font-medium">Instant access</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section 
        id="about" 
        className="max-w-7xl mx-auto px-6 py-20 border-t border-slate-200/80 w-full z-10"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold mb-4">
              <Compass className="w-3.5 h-3.5" /> Built for Modern Transit
            </span>
            
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-5 leading-tight">
              Simple, Reliable Fleet Tracking for Everyone
            </h2>
            
            <p className="text-slate-600 leading-relaxed mb-4 text-sm sm:text-base">
              TrackMyBus eliminates wait-time guesswork by connecting passengers, drivers, and transit administrators in a single real-time platform.
            </p>
            
            <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
              Commuters get crisp street and satellite maps with road-aligned routes and stops, while drivers share GPS effortlessly and admins keep operations running smoothly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">Commuters</h4>
              <p className="text-xs text-slate-600 leading-relaxed">Live map pins, stop timelines, and instant road routes.</p>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Navigation className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">Drivers</h4>
              <p className="text-xs text-slate-600 leading-relaxed">One-tap Start / Stop GPS streaming from any device.</p>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">Admins</h4>
              <p className="text-xs text-slate-600 leading-relaxed">Manage drivers, fleet status, routes, and feedback.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Section */}
      <footer 
        id="contact" 
        className="w-full max-w-7xl mx-auto px-6 py-8 border-t border-slate-200 text-xs text-slate-500 z-10 flex flex-col md:flex-row items-center justify-between gap-4"
      >
        <div className="flex flex-col items-center md:items-start gap-0.5">
          <div className="text-slate-700 font-semibold">&copy; {new Date().getFullYear()} TrackMyBus. All rights reserved.</div>
          <div className="text-[11px] text-slate-500">Smart real-time city transit tracking platform</div>
        </div>

        <div className="flex gap-2">
          {[Twitter, Github, Linkedin, Slack].map((Icon, i) => (
            <button key={i} className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-500 hover:text-blue-600 transition-colors cursor-pointer">
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}
