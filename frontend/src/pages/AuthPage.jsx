import { useState } from 'react';
import { Activity, AlertCircle, ArrowRight, LoaderCircle } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';

function getErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already exists for this email.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/weak-password': 'Use a password with at least 6 characters.',
    'auth/invalid-api-key': 'Firebase rejected the web API key. In Vercel, set VITE_FIREBASE_API_KEY to the apiKey from Firebase Console > Project settings > General > Your apps > Web app config, then redeploy.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Firebase rejected the web API key. In Vercel, set VITE_FIREBASE_API_KEY to the apiKey from Firebase Console > Project settings > General > Your apps > Web app config, then redeploy.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before completing.',
    'auth/popup-blocked': 'Allow pop-ups for this site and try Google sign-in again.',
    'auth/unauthorized-domain': 'This domain is not authorized in Firebase Authentication.',
  };
  return messages[error?.code] || error?.message || 'Authentication failed. Please try again.';
}

export default function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const { signIn, signUp, signInWithGoogle, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const finishSignIn = () => {
    const destination = location.state?.from?.pathname || '/';
    navigate(destination, { replace: true });
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isSignup) await signUp(email, password);
      else await signIn(email, password);
      finishSignIn();
    } catch (authError) {
      setError(getErrorMessage(authError));
    } finally {
      setSubmitting(false);
    }
  };

  const googleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      finishSignIn();
    } catch (authError) {
      setError(getErrorMessage(authError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-dvh bg-black text-white flex items-center justify-center px-4 py-6 sm:py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-6 sm:mb-8">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-white text-black flex items-center justify-center">
            <Activity size={25} />
          </div>
          <p className="text-xs text-[#8c909c] font-mono tracking-[0.2em] uppercase">EchoSense AI</p>
          <h1 className="mt-2 text-xl font-bold sm:text-2xl">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 text-sm text-[#8c909c]">
            {isSignup ? 'Save your analysis history to your account.' : 'Sign in to access your private analysis history.'}
          </p>
        </div>

        <div className="mono-card p-5 sm:p-8">
          {!configured && !import.meta.env.DEV && (
            <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs text-amber-200">
              Firebase client settings are missing. Add the VITE_FIREBASE_* environment variables in Vercel, then redeploy.
            </div>
          )}

          {error && (
            <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-950/20 p-3 text-xs text-red-200">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            className="btn-outline w-full"
            onClick={googleSignIn}
            disabled={!configured || submitting}
          >
            <span className="font-bold text-base leading-none" aria-hidden="true">G</span>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-[#717686]">
            <span className="h-px flex-1 bg-white/10" />
            or use email
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={submitForm} className="space-y-4">
            <label className="block text-xs text-[#b8bbc4]">
              Email
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-[#08090b] px-3.5 py-3 text-sm text-white outline-none focus:border-white/30"
                placeholder="you@example.com"
              />
            </label>
            <label className="block text-xs text-[#b8bbc4]">
              Password
              <input
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-[#08090b] px-3.5 py-3 text-sm text-white outline-none focus:border-white/30"
                placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
              />
            </label>
            <button
              type="submit"
              className="btn-white w-full"
              disabled={!configured || submitting}
            >
              {submitting
                ? <LoaderCircle size={16} className="animate-spin" />
                : <>{isSignup ? 'Create account' : 'Sign in'} <ArrowRight size={15} /></>}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#8c909c]">
            {isSignup ? 'Already have an account?' : 'New to EchoSense AI?'}{' '}
            <Link
              className="text-white underline underline-offset-4 hover:text-white/70"
              to={isSignup ? '/login' : '/signup'}
            >
              {isSignup ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        </div>

        <p className="mt-5 text-center text-[10px] text-[#717686]">
          Your analysis history is private to your account.
        </p>
      </div>
    </main>
  );
}
