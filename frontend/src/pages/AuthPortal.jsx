import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { 
  sendEmailOtp, 
  verifyEmailOtp, 
  signUpPassenger, 
  loginUser 
} from '../services/authService';
import { 
  ArrowLeft, 
  Loader2, 
  Lock, 
  User, 
  CheckCircle2, 
  ShieldAlert, 
  Award, 
  KeyRound, 
  RefreshCw, 
  MailCheck
} from 'lucide-react';

export default function AuthPortal() {
  const navigate = useNavigate();
  const location = useLocation();

  const getRoleConfig = () => {
    switch (location.pathname) {
      case '/driver-login':
        return {
          role: 'driver',
          title: 'Driver Console',
          emoji: '🚍',
          accent: 'bg-blue-600',
          btn: 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20',
          desc: 'Sign in with your Email & Password to start route shifts.'
        };
      case '/passenger-login':
        return {
          role: 'passenger',
          title: 'Passenger Portal',
          emoji: '🧑‍💻',
          accent: 'bg-emerald-500',
          btn: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20',
          desc: 'Sign up with Email OTP or log in with password to track city buses in real-time.'
        };
      case '/admin-login':
        return {
          role: 'admin',
          title: 'Admin Operations',
          emoji: '🛠️',
          accent: 'bg-slate-900',
          btn: 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/15',
          desc: 'Access transit management logs, fleet configuration, and complaint systems.'
        };
      default:
        return {
          role: 'passenger',
          title: 'Commuter Portal',
          emoji: '🚌',
          accent: 'bg-blue-600',
          btn: 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20',
          desc: 'Access your TrackMyBus workspace.'
        };
    }
  };

  const config = getRoleConfig();

  const [isSignUp, setIsSignUp] = useState(false);
  const [signupStep, setSignupStep] = useState(1);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const digitInputRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    if (location.pathname === '/passenger-login') {
      navigate('/tracker', { replace: true });
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    setSignupStep(1);
  }, [isSignUp, location.pathname, navigate]);

  useEffect(() => {
    let interval = null;
    if (isSignUp && signupStep === 2 && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else if (resendTimer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [isSignUp, signupStep, resendTimer]);

  const handleDigitChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);
    if (value && index < 5) {
      digitInputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      digitInputRefs[index - 1].current?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim().replace(/\D/g, '').slice(0, 6);
    if (pastedData.length === 6) {
      setOtpDigits(pastedData.split(''));
      digitInputRefs[5].current?.focus();
    }
  };

  const handleSendPassengerOtp = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSendingOtp(true);
    try {
      await sendEmailOtp(email);
      setSuccessMsg(`6-digit OTP sent to ${email.trim()}. Check your inbox.`);
      setSignupStep(2);
      setResendTimer(60);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => digitInputRefs[0].current?.focus(), 300);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send OTP code. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyPassengerOtp = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const fullOtp = otpDigits.join('');
    if (fullOtp.length !== 6) {
      setErrorMsg('Please enter the full 6-digit OTP code.');
      return;
    }

    setLoading(true);
    try {
      await verifyEmailOtp(email, fullOtp);
      setSuccessMsg('Email OTP Verified! Now set your name and password.');
      setSignupStep(3);
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompletePassengerSignup = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name.trim() || !password) {
      setErrorMsg('Please enter your full name and password.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      await signUpPassenger({ email, password, name });
      setSuccessMsg('Account registered successfully! Redirecting to Passenger Dashboard...');
      setTimeout(() => navigate('/passenger'), 1000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to complete signup with Supabase Auth.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      if (config.role === 'admin') {
        await loginUser({ email, password, expectedRole: 'admin' });
        setSuccessMsg('Authenticated! Opening Admin Operations Dashboard...');
        setTimeout(() => navigate('/admin/dashboard'), 800);
      } else if (config.role === 'driver') {
        const authRes = await loginUser({ email, password, expectedRole: 'driver' });
        if (authRes.status === 'approved') {
          setSuccessMsg('Driver Authenticated! Opening Driver Console...');
          setTimeout(() => navigate('/driver/dashboard'), 800);
        } else if (authRes.status === 'pending') {
          setErrorMsg('Your account is waiting for admin approval.');
          setTimeout(() => navigate('/driver/pending'), 1000);
        } else if (authRes.status === 'rejected') {
          setErrorMsg('Your driver account has been rejected. Please contact the administrator.');
          setTimeout(() => navigate('/driver/rejected'), 1200);
        } else {
          setErrorMsg(`Account status: "${authRes.status}". Pending admin review.`);
          setTimeout(() => navigate('/driver/pending'), 1000);
        }
      } else {
        await loginUser({ email, password, expectedRole: 'passenger' });
        setSuccessMsg('Authenticated! Opening Passenger Portal...');
        setTimeout(() => navigate('/passenger'), 800);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between overflow-x-hidden font-sans relative">
      <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none"></div>

      <Navbar />

      <main className="flex-grow flex items-center justify-center px-4 sm:px-6 pt-28 pb-16 z-10 w-full">
        <div className="w-full max-w-md relative">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-900/5 overflow-hidden">
            <div className={`w-full h-1.5 ${config.accent}`}></div>

            <div className="p-7 sm:p-8">
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-6 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to home</span>
              </button>

              <div className="mb-6">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-2xl mb-4">
                  {config.emoji}
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {config.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {config.desc}
                </p>
              </div>

              {config.role === 'passenger' && (
                <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200 mb-6">
                  <button
                    type="button"
                    onClick={() => { setIsSignUp(false); setSignupStep(1); }}
                    className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${!isSignUp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsSignUp(true); setSignupStep(1); }}
                    className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${isSignUp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Sign Up with OTP
                  </button>
                </div>
              )}

              {errorMsg && (
                <div className="flex gap-2.5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-700 mb-5">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="flex gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-700 mb-5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              {config.role === 'passenger' && isSignUp && (
                <>
                  <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100 text-xs font-semibold text-slate-500">
                    <span>Email Verification</span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3].map((s) => (
                        <span key={s} className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-bold ${signupStep >= s ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {signupStep === 1 && (
                    <form onSubmit={handleSendPassengerOtp} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-emerald-600" /> Email Address
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="e.g. passenger@email.com"
                          className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 outline-none rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 transition-all"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={sendingOtp}
                        className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {sendingOtp ? <Loader2 className="w-4 h-4 animate-spin" /> : <MailCheck className="w-4 h-4" />}
                        <span>Send 6-Digit OTP</span>
                      </button>
                    </form>
                  )}

                  {signupStep === 2 && (
                    <form onSubmit={handleVerifyPassengerOtp} className="space-y-5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-3 text-center flex items-center justify-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-emerald-600" /> Enter 6-digit code sent to {email}
                        </label>

                        <div className="flex justify-between gap-2" onPaste={handlePaste}>
                          {otpDigits.map((digit, idx) => (
                            <input
                              key={idx}
                              ref={digitInputRefs[idx]}
                              type="text"
                              maxLength={1}
                              value={digit}
                              onChange={(e) => handleDigitChange(idx, e.target.value)}
                              onKeyDown={(e) => handleKeyDown(idx, e)}
                              className="w-11 h-12 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 outline-none rounded-xl text-center text-lg font-bold font-mono text-slate-900 transition-all"
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading || otpDigits.join('').length !== 6}
                        className={`w-full py-3.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          otpDigits.join('').length === 6
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                        <span>Verify OTP Code</span>
                      </button>

                      <div className="flex items-center justify-between pt-3 text-xs border-t border-slate-100">
                        <button
                          type="button"
                          onClick={handleSendPassengerOtp}
                          disabled={!canResend || sendingOtp}
                          className={`flex items-center gap-1.5 transition-colors ${
                            canResend && !sendingOtp
                              ? 'text-emerald-600 hover:text-emerald-700 font-semibold cursor-pointer'
                              : 'text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${sendingOtp ? 'animate-spin' : ''}`} />
                          <span>{canResend ? 'Resend OTP' : `Resend in 00:${resendTimer.toString().padStart(2, '0')}`}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSignupStep(1)}
                          className="text-slate-500 hover:text-slate-900 underline cursor-pointer font-medium"
                        >
                          Change Email
                        </button>
                      </div>
                    </form>
                  )}

                  {signupStep === 3 && (
                    <form onSubmit={handleCompletePassengerSignup} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-emerald-600" /> Full Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rahul Sharma"
                          className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 outline-none rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 transition-all"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-emerald-600" /> Create Password
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 outline-none rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 transition-all"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                        <span>Create Account</span>
                      </button>
                    </form>
                  )}
                </>
              )}

              {(!isSignUp || config.role !== 'passenger') && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-blue-600" /> Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. user@email.com"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 transition-all"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-blue-600" /> Password
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 transition-all"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3.5 font-bold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2 ${config.btn}`}
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Sign In</span>
                  </button>
                </form>
              )}

              {config.role === 'driver' && (
                <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
                  Need a driver account?{' '}
                  <Link to="/driver-register" className="text-blue-600 font-bold hover:underline">
                    Register here with Email OTP
                  </Link>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-6 py-5 border-t border-slate-200 text-center text-xs text-slate-500 z-10">
        TrackMyBus &middot; Powered by Supabase Auth & Email Verification
      </footer>
    </div>
  );
}
