import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { sendEmailOtp, verifyEmailOtp, signUpDriver } from '../services/authService';
import { 
  ArrowLeft, 
  Loader2, 
  Lock, 
  User, 
  CheckCircle2, 
  ShieldAlert, 
  Award, 
  Bus, 
  MapPin, 
  MailCheck, 
  KeyRound, 
  RefreshCw
} from 'lucide-react';

export default function DriverRegister() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [route, setRoute] = useState('');
  const [busNumber, setBusNumber] = useState('');

  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const digitInputRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    let interval = null;
    if (step === 2 && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else if (resendTimer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [step, resendTimer]);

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

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword || !route.trim() || !busNumber.trim()) {
      setErrorMsg('Please fill out all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter your password.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setSendingOtp(true);
    try {
      await sendEmailOtp(email);
      setSuccessMsg(`Verification 6-digit OTP code sent to ${email.trim()}. Check your email inbox.`);
      setStep(2);
      setResendTimer(60);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => digitInputRefs[0].current?.focus(), 300);
    } catch (err) {
      setErrorMsg(err.message || 'Error sending verification OTP email.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtpAndRegister = async (e) => {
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
      await signUpDriver({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        route: route.trim(),
        busNumber: busNumber.trim().toUpperCase()
      });
      setSuccessMsg('Your registration request has been submitted. Please wait for admin approval.');
      setTimeout(() => navigate('/driver/pending'), 1500);
    } catch (err) {
      setErrorMsg(err.message || 'Verification or registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-all";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between overflow-x-hidden font-sans relative">
      <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none"></div>

      <Navbar />

      <main className="flex-grow flex items-center justify-center px-4 sm:px-6 pt-28 pb-16 z-10 w-full">
        <div className="w-full max-w-lg relative">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-900/5 overflow-hidden">

            <div className="h-1.5 w-full bg-slate-100 relative">
              <div 
                className="h-full bg-blue-600 transition-all duration-500"
                style={{ width: step === 1 ? '50%' : '100%' }}
              ></div>
            </div>

            <div className="p-7 sm:p-8">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                <button
                  onClick={() => step === 2 ? setStep(1) : navigate('/driver-login')}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{step === 2 ? 'Back to Details' : 'Back to Login'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${step === 1 ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'}`}>
                    {step === 1 ? '1' : '✓'}
                  </span>
                  <div className="w-5 h-[2px] bg-slate-200"></div>
                  <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${step === 2 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                    2
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-2xl mb-4">
                  {step === 1 ? '🚍' : '📧'}
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {step === 1 ? 'Driver Registration' : 'Email OTP Verification'}
                </h2>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {step === 1 
                    ? 'Submit your details to request access to the Driver Console.'
                    : `We sent a 6-digit verification code to ${email}`}
                </p>
              </div>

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

              {step === 1 && (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-blue-600" /> Full Name
                    </label>
                    <input type="text" required placeholder="e.g. Rahul Sharma" className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-blue-600" /> Email Address
                    </label>
                    <input type="email" required placeholder="e.g. rahul@example.com" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-blue-600" /> Assigned Route
                      </label>
                      <input type="text" required placeholder="e.g. Ajmer Bus Stand to GECA" className={inputCls} value={route} onChange={(e) => setRoute(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <Bus className="w-3.5 h-3.5 text-blue-600" /> Bus Number
                      </label>
                      <input type="text" required placeholder="e.g. BUS-101" className={inputCls} value={busNumber} onChange={(e) => setBusNumber(e.target.value)} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-blue-600" /> Password
                      </label>
                      <input type="password" required placeholder="••••••••" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-blue-600" /> Confirm Password
                      </label>
                      <input type="password" required placeholder="••••••••" className={inputCls} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={sendingOtp}
                    className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {sendingOtp ? <Loader2 className="w-4 h-4 animate-spin" /> : <MailCheck className="w-4 h-4" />}
                    <span>Send Verification Code</span>
                  </button>
                </form>
              )}

              {step === 2 && (
                <form onSubmit={handleVerifyOtpAndRegister} className="space-y-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-3 text-center flex items-center justify-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-blue-600" /> Enter 6-Digit OTP Code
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
                          className="w-11 h-12 sm:w-12 sm:h-14 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none rounded-xl text-center text-xl font-bold font-mono text-slate-900 transition-all"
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
                    <span>Verify Code & Submit Registration</span>
                  </button>

                  <div className="flex items-center justify-between pt-3 text-xs border-t border-slate-100">
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={!canResend || sendingOtp}
                      className={`flex items-center gap-1.5 transition-colors ${
                        canResend && !sendingOtp
                          ? 'text-blue-600 hover:text-blue-700 font-semibold cursor-pointer'
                          : 'text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${sendingOtp ? 'animate-spin' : ''}`} />
                      <span>{canResend ? 'Resend OTP Code' : `Resend in 00:${resendTimer.toString().padStart(2, '0')}`}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-slate-500 hover:text-slate-900 underline cursor-pointer font-medium"
                    >
                      Edit Details
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
                Already registered?{' '}
                <Link to="/driver-login" className="text-blue-600 hover:underline font-bold">
                  Sign in here
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-6 py-5 border-t border-slate-200 text-center text-xs text-slate-500 z-10">
        TrackMyBus &middot; Driver Verification Portal
      </footer>
    </div>
  );
}
