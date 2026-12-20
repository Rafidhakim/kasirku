import styles from './Button.module.css';

export function Button({
  children,
  variant = 'primary',
  fullWidth = false,
  type = 'button',
  className = '',
  ...props
}) {
  const variantClass = styles[variant] || styles.primary;
  const widthClass = fullWidth ? styles.fullWidth : '';

  return (
    <button
      type={type}
      className={`${styles.button} ${variantClass} ${widthClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
