import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import Loader from '../../components/loader';
import styles from './login.module.css';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const submitHandler = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!token) {
      setErrorMessage('Reset token is missing. Please request a new link.');
      return;
    }

    if (!password || !confirmPassword) {
      setErrorMessage('Please enter your new password and confirm it.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Password and confirm password must be the same.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await api.post('/auth/change-password', {
        password,
        confirmPassword,
        token,
      });

      if (response.data?.status) {
        setSuccessMessage(response.data?.message || 'Your password has changed.');
        setPassword('');
        setConfirmPassword('');
      } else {
        setErrorMessage(response.data?.message || 'Could not change the password.');
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Could not change the password. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.glow} />

      {isLoading && <Loader fullScreen={true} text="Changing password..." />}

      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.brand}>
            <div className={styles.brandIcon}>⚡</div>
            <span>Reel<span className={styles.brandAccent}>Forge</span></span>
          </div>
          <p className={styles.subtitle}>Set a new password for your account.</p>
        </div>

        {errorMessage && <div className={styles.errorBanner}>{errorMessage}</div>}
        {successMessage && <div className={styles.successBanner}>{successMessage}</div>}

        {successMessage ? (
          <div className={styles.footer}>
            <Link to="/login" className={styles.footerLink}>
              Go to Sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={submitHandler} className={styles.form}>
            <div className={styles.inputGroup}>
              <label className={styles.label}>New Password</label>
              <div className={styles.inputWrapper}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={styles.input}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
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

            <div className={styles.inputGroup}>
              <label className={styles.label}>Confirm Password</label>
              <div className={styles.inputWrapper}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={styles.input}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Change Password'}
            </button>
          </form>
        )}

        <div className={styles.footer}>
          <span>Back to</span>
          <Link to="/login" className={styles.footerLink}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
