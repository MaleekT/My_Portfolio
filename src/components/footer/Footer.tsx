import { ReplayButton } from "./ReplayButton";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <span>© {new Date().getFullYear()} Maleek Taiwo</span>
      <span>Open to full-time roles and website projects</span>
      <ReplayButton className={styles.replay} />
    </footer>
  );
}
