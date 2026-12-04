import Link from "next/link";

const DEMOS = [
  {
    id: "publishing",
    title: "Turn a research story into a draft",
    href: "/publish",
    action: "Open publishing tools",
    steps: [
      "From the daily brief, choose Publish & share.",
      "Choose a story and select Bluesky as the destination. Copy the draft, check its sources, then paste it into your composer. Nothing is posted automatically.",
      "For a longer roundup, select the weekly newsletter link to jump to the draft you can copy or download.",
    ],
  },
  {
    id: "reviewing",
    title: "Practice reviewing without an account",
    href: "/reviewers?track=curator#practice",
    action: "Try the practice verdict",
    steps: [
      "In the fictional case, choose Out of scope to add the third matching vote and see how a case is resolved.",
      "Select Reset case to return the example to Waiting for review. This does not affect the live queue.",
      "Open the moderation track to see what a reviewer pass unlocks. You can use the practice queue without a pass.",
    ],
  },
] as const;

export function DemoLibrary() {
  return (
    <section id="demos" tabIndex={-1} aria-labelledby="demo-heading">
      <h2 id="demo-heading" className="section-heading">Short demo videos</h2>
      <p className="section-lede">Each silent recording has a matching text walkthrough. Try the same task on the site when you’re ready.</p>
      <div className="panel-grid">
        {DEMOS.map((demo) => (
          <article id={`demo-${demo.id}`} tabIndex={-1} key={demo.id} className="panel-card demo-card" aria-labelledby={`demo-title-${demo.id}`}>
            <h3 id={`demo-title-${demo.id}`} className="slot-subcard-title">{demo.title}</h3>
            <video controls playsInline preload="none" aria-labelledby={`demo-title-${demo.id}`}>
              <source src={`/demos/${demo.id}.mp4`} type="video/mp4" />
            </video>
            <details>
              <summary>Read the walkthrough</summary>
              <ol>{demo.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            </details>
            <Link href={demo.href}>{demo.action}</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
