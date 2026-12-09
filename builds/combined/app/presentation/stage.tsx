import { DemoExhibit, InspectorComparison, type DemoView } from './demo';
import slides from './slides.json';
import styles from './stage.module.css';

const media = '/presentation-media';
function Exhibit({file, alt, caption}: {file:string; alt:string; caption:string}) {
  return <figure className={styles.exhibit}><img src={`${media}/${file}.png`} alt={alt}/><figcaption>{caption}</figcaption></figure>;
}
function Blocks({items}: {items:string[][]}) {
  return <div className={styles.blocks}>{items.map(([label, body]) => <section key={label}><h2>{label}</h2><p>{body}</p></section>)}</div>;
}
export function SlideStage({n, view}:{n:number; view: DemoView}) {
  const s = slides[n-1];
  return <section className={styles.stage} data-page={n} aria-labelledby="slide-heading">
    <header><span>RESEARCH INDEX <b>/</b> TEAM 7</span><span>{String(n).padStart(2,'0')} / 08</span></header>
    <div className={styles.body}><div className={styles.heading}><p>{s.section}</p><h1 id="slide-heading" className="research-anchor" tabIndex={-1}>{s.title}</h1></div>
    {n === 1 ? <div className={styles.split}><div><p className={styles.lead}>One headline. Two questions.</p><p>Why did the index select it?<br/>What does the original actually say?</p></div><Exhibit file="story" alt="Recorded story card: Counting Arguments for AI Doom, with assessment and original-source links" caption="EXHIBIT A · Recorded homepage card"/></div>
    : n === 4 ? <div className={styles.split}><div><p className={styles.metric}>19<small>/100</small></p><p>8 source + 7 update + 4 topic.<br/>Significance, not a truth score.</p></div><DemoExhibit view={view} /></div>
    : n === 6 ? <div className={styles.split}><div><p className={styles.lead}>A phrase match is not a finding.</p><p>Off-topic mentions can get in. Relevant work using different words can be missed.</p><p><strong>Our safeguard:</strong> Show the match. Link the source. Both partners still need to check 20 stories.</p></div><Exhibit file="match" alt="Story 340 assessment: Safety and risk matched AI safety. These are phrase matches, not findings." caption="EXHIBIT B · Story 340 assessment"/></div>
    : n === 7 && view === "screenshots" ? <InspectorComparison />
    : n === 7 ? <div className={styles.split}><div><p className={styles.lead}>366 px less scrolling</p><p>Search moved from 1,366 to 1,000 px down the same 390 px screen. Francis had lost his place; choosing a topic now lands at its results.</p><p>Scott and Ryan asked why discussions counted as analysis. We added the category rule.</p></div><Exhibit file="results" alt="Mobile results headed Interpretability results above the first matching story" caption="EXHIBIT C · Working build, not a classmate retest"/></div>
    : <Blocks items={s.blocks}/>}
    </div><footer><strong>{s.speaker}</strong><span>{n === 7 && view === "screenshots" ? "Source: paired captures from the Combined preview" : s.source}</span></footer></section>;
}
