import styles from './StatCard.module.css';

export function StatCard({
  icon: Icon,
  title,
  value,
  description,
  warna = 'blue',
  isUang = false,
}) {
  const accentClass = styles[`accent_${warna}`] || styles.accent_blue;
  const iconClass = styles[`icon_${warna}`] || styles.icon_blue;

  return (
    <article className={styles.card}>
      <div className={styles.content}>
        <div className={`${styles.iconBox} ${iconClass}`} aria-hidden="true">
          {Icon && <Icon size={22} strokeWidth={2.1} />}
        </div>
        <div className={styles.info}>
          <p className={styles.title}>{title}</p>
          <p className={`${styles.value} ${isUang ? styles.valueUang : ''}`}>
            {value}
          </p>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </div>
      <div className={`${styles.accentBar} ${accentClass}`} aria-hidden="true" />
    </article>
  );
}
