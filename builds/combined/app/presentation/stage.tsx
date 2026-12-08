import slides from './slides.json';
import styles from './stage.module.css';

export function SlideStage({ n }: { n: number }) {
  const slide = slides[n - 1];
  return <section key={n} className={styles.stage} aria-labelledby="slide-heading">
    <header className={styles.top}><span>FIELD NOTES / TEAM 7</span><span>{String(n).padStart(2, '0')} / 08</span></header>
    <div className={styles.body}><p className={styles.section}>{slide.section}</p><h1 id="slide-heading">{slide.title}</h1>
    {n === 4 ? <div className={styles.proof}><div className={styles.metric}>19<small>/100 significance</small></div><dl>{[[8,'Source type'],[7,'Update type'],[4,'Topic']].map(([v,k])=><div key={k}><dt>{k}</dt><dd><i style={{width:`${Number(v)*8}%`}} />{v}</dd></div>)}</dl><p>Story 340 matched “AI Safety.” These points help sort the feed; none measures whether the author is right.</p></div> : n === 7 ? <><div className={styles.compare}><div><h2>Before</h2><strong>1,366 px</strong><p>Distance to search controls. Topic results started below the filter panel.</p></div><div><h2>After</h2><strong>1,000 px</strong><p>Optional guides are folded. Choosing a topic goes straight to its named results.</p></div></div><p className={styles.note}>Same 390px viewport, team browser check. Scott and Ryan’s category question now has an explanation beside the label. No classmate retest claimed.</p></> : <div className={styles.blocks}>{slide.blocks.map(([label,body])=><div key={label}><h2>{label}</h2><p>{body}</p></div>)}</div>}
    </div><footer className={styles.foot}><span>{slide.speaker}</span><span>{slide.source}</span></footer></section>;
}
