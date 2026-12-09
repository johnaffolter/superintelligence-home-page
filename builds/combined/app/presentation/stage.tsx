import { DemoExhibit, DemoOptions, InspectorComparison, type DemoView } from './demo';
import { SlideAnnotations, type SlideCompanion } from './notes';
import slides from './slides.json';
import styles from './stage.module.css';

const significance = [
  { label: 'Source type', points: 8 },
  { label: 'Update type', points: 7 },
  { label: 'Topic match', points: 4 },
] as const;

const media = '/presentation-media';
function Exhibit({file, alt, caption}: {file:string; alt:string; caption:string}) {
  return <figure className={styles.exhibit}><img src={`${media}/${file}.png`} alt={alt}/><figcaption>{caption}</figcaption></figure>;
}
function Blocks({items}: {items:string[][]}) {
  return <div className={styles.blocks}>{items.map(([label, body]) => <section key={label}><h2>{label}</h2><p>{body}</p></section>)}</div>;
}
export function SlideStage({ slide, position, view }: { slide: SlideCompanion; position: number; view: DemoView }) {
  const n = slide.id;
  const s = slides[n-1];
  return <section className={styles.stage} data-page={n} aria-labelledby="slide-heading">
    <header className={styles.masthead}><span><strong>Research Index</strong><span aria-hidden="true"> / </span>Team 7</span><span className={styles.counter}>Slide {String(position).padStart(2,'0')} / {String(slides.length).padStart(2,'0')}</span></header>
    <div className={styles.body}><div className={styles.heading}><p>{slide.section}</p><h1 id="slide-heading" className="research-anchor" tabIndex={-1}>{s.title}</h1>
      {n === 4 ? <p className={styles.dek}>Its summary matched <strong>AI safety</strong>. That explains why the index included it, not whether the claim is true.</p> : null}
    </div>
    {n === 7 ? <nav className={styles.options} aria-label="Mobile evidence options">
      <a aria-current={view !== 'screenshots' ? 'page' : undefined} href="/presentation?slide=7#slide-heading">Classmate feedback</a>
      <a aria-current={view === 'screenshots' ? 'page' : undefined} href="/presentation?slide=7&view=screenshots#slide-heading">Inspector before / after</a>
    </nav> : null}
    {n === 1 ? <div className={styles.split}><div><p className={styles.lead}>One headline. Two questions.</p><p>Why did the index select it?<br/>What does the original actually say?</p></div><Exhibit file="story" alt="Recorded story card: Counting Arguments for AI Doom, with assessment and original-source links" caption="Exhibit A · Recorded homepage card"/></div>
    : n === 4 ? <div className={styles.demoLayout}>
      <section className={styles.score} aria-labelledby="significance-heading">
        <h2 id="significance-heading">Significance score</h2>
        <p className={styles.metric}>{significance.reduce((total, factor) => total + factor.points, 0)}<span> / 100</span></p>
        <dl className={styles.factors}>{significance.map(({ label, points }) => <div key={label}><dt>{label}</dt><dd>{points} pts</dd></div>)}</dl>
        <a className={styles.auditLink} href="/api/stories/340/audit">View recorded score audit <span aria-hidden="true">↗</span></a>
      </section>
      <section className={styles.demoFrame} aria-labelledby="demo-heading">
        <h2 id="demo-heading" className={styles.visuallyHidden}>Story 340 walkthrough</h2>
        <DemoOptions view={view} />
        <div id="demo-content" className={styles.demoContent} tabIndex={-1}>
          <DemoExhibit view={view} />
        </div>
      </section>
    </div>
    : n === 6 ? <div className={styles.split}><div><p className={styles.lead}>A phrase match is not a finding.</p><p>Off-topic mentions can get in. Relevant work using different words can be missed.</p><p><strong>Our safeguard:</strong> Show the match. Link the source. Both partners still need to check 20 stories.</p></div><Exhibit file="match" alt="Story 340 assessment: Safety and risk matched AI safety. These are phrase matches, not findings." caption="EXHIBIT B · Story 340 assessment"/></div>
    : n === 7 && view === "screenshots" ? <InspectorComparison />
    : n === 7 ? <div className={styles.split}><div><p className={styles.lead}>366 px less scrolling</p><p>Search moved from 1,366 to 1,000 px down the same 390 px screen. Francis had lost his place; choosing a topic now lands at its results.</p><p>Scott and Ryan asked why discussions counted as analysis. We added the category rule.</p></div><Exhibit file="results" alt="Mobile results headed Interpretability results above the first matching story" caption="EXHIBIT C · Working build, not a classmate retest"/></div>
    : <Blocks items={s.blocks}/>}
    </div><footer className={styles.credits}><span>{n === 7 && view === "screenshots" ? "Source: paired captures from the Combined preview" : s.source}</span></footer>
    <SlideAnnotations slide={slide} />
  </section>;
}
