import styles from './Spinner.module.css';

export default function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      <span className={styles.spinner} />
      <span className={styles.srOnly}>{label}</span>
    </div>
  );
}
