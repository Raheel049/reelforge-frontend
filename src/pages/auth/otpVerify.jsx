import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import styles from './otpVerify.module.css';

const OtpVerify = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    otp: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const assignValue = (e) => {
    const activeField = e.target.name;
    const value = e.target.value;
    setFormData((preData) => ({
      ...preData,
      [activeField]: value,
    }));
  };

  const otpHandler = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.email.trim() || !formData.otp.trim()) {
      setErrorMessage('Please enter both email and OTP.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await api.post('/auth/verify-otp', {
        email: formData.email.trim(),
        otp: formData.otp.trim(),
      });

      if (response.data?.status) {
        navigate('/login', { replace: true });
      } else {
        setErrorMessage(response.data?.message || 'Invalid OTP. Please try again.');
      }
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        'Could not verify OTP. Server is not responding.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.glow} />

      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.brand}>
            <div className={styles.brandIcon}>⚡</div>
            <span>
              Reel<span className={styles.brandAccent}>Forge</span>
            </span>
          </div>
          <p className={styles.subtitle}>
            Enter your email and the 6-digit code we sent you.
          </p>
        </div>

        {errorMessage && (
          <div className={styles.errorBanner}>{errorMessage}</div>
        )}

        <form onSubmit={otpHandler} className={styles.form}>
          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="otp-email">
              Email Address
            </label>
            <div className={styles.inputWrapper}>
              <input
                id="otp-email"
                type="email"
                name="email"
                placeholder="name@example.com"
                className={styles.input}
                value={formData.email}
                onChange={assignValue}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="otp-code">
              Verification Code
            </label>
            <div className={styles.inputWrapper}>
              <input
                id="otp-code"
                type="text"
                name="otp"
                placeholder="123456"
                className={`${styles.input} ${styles.otpInput}`}
                value={formData.otp}
                onChange={assignValue}
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                required
              />
            </div>
          </div>

          <div className={styles.extraRow}>
            <Link to="/resendOtp" className={styles.link}>
              Resend code?
            </Link>
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isLoading}
          >
            {isLoading ? 'Verifying...' : 'Verify'}
          </button>
        </form>

        <div className={styles.footer}>
          <span>Remembered your password?</span>
          <Link to="/login" className={styles.footerLink}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OtpVerify;
