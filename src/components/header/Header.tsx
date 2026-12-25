import { projects } from "@/data/projects";
import styles from "./Header.module.css";

const LINKS = [
  ["#work", "Work"],
  ["#skills", "Skills"],
  ["#process", "Process"],
  ["#contact", "Contact"],
] as const;

export function Header() {
  return (
    <header className={styles.header}>
      <a href="#top" className={styles.home}>
        {/* one dot for every project */}
        <span aria-hidden="true" className={styles.mark}>
          {projects.map((project) => (
            <span key={project.id} />
          ))}
        </span>
        Maleek Taiwo
      </a>
      <nav aria-label="Main" className={styles.nav}>
        {LINKS.map(([href, label]) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
}
