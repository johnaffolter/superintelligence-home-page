import companion from "./companion.json";
import styles from "./stage.module.css";

export type SlideCompanion = (typeof companion)[number];

export function SlideAnnotations({ slide, source }: { slide: SlideCompanion; source: string }) {
  const glossaryId = `slide-${slide.id}-glossary`;

  return (
    <footer className={styles.annotations} aria-label="Slide notes and source">
      <div className={styles.footnote}>
        <p className={styles.source}>{source}</p>
        <p>{slide.footnote}</p>
      </div>
      <div className={styles.referenceActions}>
        <a href={slide.reference.href}>{slide.reference.label} <span aria-hidden="true">→</span></a>
        <button className={styles.annotationButton} type="button" popoverTarget={glossaryId} aria-controls={glossaryId}>
          Terms on this slide
        </button>
      </div>
      <section popover="auto" id={glossaryId} aria-labelledby={`${glossaryId}-title`} className={styles.glossary}>
        <div className={styles.glossaryHeading}>
          <h2 id={`${glossaryId}-title`}>Terms on this slide</h2>
          <button className={styles.annotationButton} type="button" popoverTarget={glossaryId} popoverTargetAction="hide">Close</button>
        </div>
        <dl>{slide.terms.map(({ label, definition }) => <div key={label}><dt>{label}</dt><dd>{definition}</dd></div>)}</dl>
      </section>
    </footer>
  );
}

export function PresenterNotes({ slide }: { slide: SlideCompanion }) {
  return <details className={styles.notes}>
    <summary>Presenter notes <span>{slide.cue}</span></summary>
    <p>{slide.note}</p>
  </details>;
}
