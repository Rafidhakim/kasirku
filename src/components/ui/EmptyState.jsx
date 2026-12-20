import styles from './EmptyState.module.css';

export function EmptyState({ icon: Icon, title, description, actions }) {
  return (
    <div className={styles.empty}>
      {Icon && (
        <div className={styles.iconCircle} aria-hidden="true">
          <Icon size={28} strokeWidth={1.8} />
        </div>
      )}
      {title && <h3 className={styles.title}>{title}</h3>}
      {description && <p className={styles.description}>{description}</p>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
