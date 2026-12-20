import styles from './Badge.module.css';

export function Badge({ children, variant = 'success', className = '' }) {
  const variantClass = styles[variant] || styles.success;

  return (
    <span className={`${styles.badge} ${variantClass} ${className}`.trim()}>
      {children}
    </span>
  );
}
