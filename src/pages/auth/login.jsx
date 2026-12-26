import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import Loader from '../../components/loader';
import { useAuth } from '../../context/useAuth';
import styles from './login.module.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();
  const { login } = useAuth(); // AuthContext update karne ke liye

  const loginHandler = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await api.post('/auth/login', {
        email: email.trim(),
        password: password.trim(),
      });

      if (response.data?.status) {
        // Backend can return the user in `user` or `data`. Fall back to /get-me.
        let userData = response.data?.user || response.data?.data;
        if (!userData || typeof userData !== 'object') {
          try {
            const me = await api.get('/auth/get-me');
            userData = me.data?.user || me.data?.data;
          } catch {
            // keep userData as is
          }
        }

        if (userData && typeof userData === 'object') {
          // Global Auth state update karein
          if (login) login(userData);
          navigate('/dashboard', { replace: true });
          return;
        }

        setErrorMessage('Login succeeded, but the user data is missing from the server response.');
      } else {
        setErrorMessage(response.data?.message || 'Login failed. Please check your credentials.');
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Invalid credentials or server not responding.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Social login: backend OAuth route browser ko redirect karta hai
  const socialLoginHandler = (provider) => {
    setErrorMessage('');
    setIsLoading(true);
    window.location.href = `${api.defaults.baseURL}/auth/${provider}`;
  };

  return (
    <div className={styles.container}>
      <div className={styles.glow} />

      {/* Full screen loader agar request processing par poori screen lock karni ho */}
      {isLoading && <Loader fullScreen={true} text="Verifying credentials..." />}

      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.brand}>
            <div className={styles.brandIcon}>⚡</div>
            <span>Reel<span className={styles.brandAccent}>Forge</span></span>
          </div>
          <p className={styles.subtitle}>Welcome back! Please enter your details.</p>
        </div>

        {errorMessage && (
          <div className={styles.errorBanner}>
            {errorMessage}
          </div>
        )}

        <form onSubmit={loginHandler} className={styles.form}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>Email Address</label>
            <div className={styles.inputWrapper}>
              <input
                type="email"
                placeholder="name@example.com"
                className={styles.input}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>Password</label>
            <div className={styles.inputWrapper}>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className={styles.input}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className={styles.togglePassBtn}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>
          </div>

          <div className={styles.extraRow}>
            <Link to="/forgot-password" className={styles.link}>
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isLoading}
          >
            {isLoading ? <Loader fullScreen={"true"} text='Signing in...' /> : 'Sign In'}
          </button>
        </form>

        <div className={styles.divider}>
          <span>or continue with</span>
        </div>

        <div className={styles.socialRow}>
          <button
            type="button"
            className={styles.socialBtn}
            onClick={() => socialLoginHandler('google')}
            disabled={isLoading}
          >
            <svg className={styles.socialIcon} viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.93.46 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
            </svg>
            Google
          </button>

          <button
            type="button"
            className={styles.socialBtn}
            onClick={() => socialLoginHandler('github')}
            disabled={isLoading}
          >
            <svg className={styles.socialIcon} viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#f1f5f9" d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5z" />
            </svg>
            GitHub
          </button>
        </div>

        <div className={styles.footer}>
          <span>Don't have an account?</span>
          <Link to="/signup" className={styles.footerLink}>
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;