import { useState, type FormEvent } from 'react';
import { ArrowRight, FileSpreadsheet, Sparkles } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

export default function LoginView({ onDemo }: { onDemo: () => void }) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const credentials = { email, password };
      const { data, error } = signup ? await supabase.auth.signUp(credentials) : await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (signup && !data.session) {
        setFeedback({ message: 'Check your email for a verification link before signing in.', error: false });
        setSignup(false);
      }
    } catch (error) {
      setFeedback({ message: error instanceof Error ? error.message : 'Sign-in is unavailable. Try again shortly.', error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-intro">
        <div className="brand"><span><FileSpreadsheet size={19} /></span><b>Sheet Workspace</b></div>
        <h1>A spreadsheet workspace for reviewable edits.</h1>
        <p>Check data quality, trace results to their source rows, and preview changes before applying them.</p>
      </section>
      <section className="auth-side">
        <div className="auth-card">
          <h2>{signup ? 'Create an account' : 'Open your workspace'}</h2>
          <p>{signup ? 'Use your email to create your account.' : 'Sign in with your email or explore the demo.'}</p>
          {feedback && <p className={feedback.error ? 'auth-error' : 'auth-success'} role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
          <form onSubmit={(event) => void submit(event)}>
            <label>Email <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Password <input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 6 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <button type="submit" className="button primary" disabled={busy}>
              {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={17} />
            </button>
          </form>
          <button type="button" className="demo-entry" onClick={onDemo}>Explore the demo <Sparkles size={16} /></button>
          <button type="button" className="auth-switch" onClick={() => { setSignup(!signup); setFeedback(null); }}>
            {signup ? 'Back to sign in' : 'Create an account'}
          </button>
        </div>
      </section>
    </main>
  );
}
