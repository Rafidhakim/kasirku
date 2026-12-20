import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import styles from './Alert.module.css';

const IKON_VARIAN = {
  error: AlertCircle,
  warning: AlertTriangle,
  success: CheckCircle2,
};

export function Alert({ variant = 'error', children, className = '' }) {
  if (!children) return null;

  const Icon = IKON_VARIAN[variant] || AlertCircle;
  const variantClass = styles[variant] || styles.error;

  return (
    <div
      className={`${styles.alert} ${variantClass} ${className}`.trim()}
      role="alert"
    >
      <Icon size={17} className={styles.icon} aria-hidden="true" />
      <span className={styles.text}>{children}</span>
    </div>
  );
}
