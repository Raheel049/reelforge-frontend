import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import Loader from '../../components/loader';
import styles from './login.module.css';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const submitHandler = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await api.post('/auth/forget-password', {
        email: email.trim(),
      });

      if (response.data?.status) {
        setSuccessMessage(
          response.data?.message || 'Reset link sent. Please check your email.'
        );
      } else {
        setErrorMessage(response.data?.message || 'Could not send the reset link.');
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Could not send the reset link. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.glow} />

      {isLoading && <Loader fullScreen={true} text="Sending reset link..." />}

      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.brand}>
            <div className={styles.brandIcon}>⚡</div>
            <span>Reel<span className={styles.brandAccent}>Forge</span></span>
          </div>
          <p className={styles.subtitle}>Enter your email to get a password reset link.</p>
        </div>

        {errorMessage && <div className={styles.errorBanner}>{errorMessage}</div>}
        {successMessage && <div className={styles.successBanner}>{successMessage}</div>}

        <form onSubmit={submitHandler} className={styles.form}>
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

          <button type="submit" className={styles.submitBtn} disabled={isLoading}>
            {isLoading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <div className={styles.footer}>
          <span>Remember your password?</span>
          <Link to="/login" className={styles.footerLink}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
