import { InstantPhoto } from "./InstantPhoto";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section id="hero" aria-labelledby="hero-title" className={styles.hero}>
      <div className={styles.words}>
        <p className={styles.role}>UI/UX designer and website developer, Lagos</p>
        <h1 id="hero-title" tabIndex={-1}>
          I design and build websites that turn attention into action.
        </h1>
        <p className={styles.intro}>
          I combine thoughtful design with precise development to create websites that feel
          effortless to use and deliver real business value.
        </p>
        <div className={styles.actions}>
          <a href="#work" className={styles.primary}>
            See the work
          </a>
          <a href="#contact" className={styles.secondary}>
            Let&apos;s talk
          </a>
        </div>
      </div>
      <InstantPhoto />
    </section>
  );
}
