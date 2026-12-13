const LABEL_DESCRIPTIONS: Record<string, string> = {
  "Independent safety or forecasting group": "Published by an independent research group, not a lab or news outlet.",
  "Frontier AI lab primary research": "Written by the AI lab that did the work.",
  "Research paper / preprint": "A research paper; preprints are not yet peer reviewed.",
  "Peer-reviewed conference/journal paper": "A paper accepted at a reviewed venue.",
  "Research forum analysis": "A post on a research forum. Often one person's view, not reviewed.",
  "Curated research synthesis": "A newsletter or roundup summarizing other people's work.",
  "External reporting": "A news article about the work, not the work itself.",
  "Public source": "A public web source the index could not classify further.",
  "Technical research paper": "A paper whose main claim did not match a more specific category.",
  "Research analysis": "Commentary or analysis. Can be a personal post, not new findings.",
  "Research update": "A general research update with no more specific category.",
  "Empirical safety / alignment finding": "Reports a measured safety or alignment result.",
  "Frontier model or system release": "Announces a new model or system.",
  "State-of-the-art / frontier result": "Claims a new best result on a task.",
  "Capability or safety evaluation": "Tests what a model can do, or how safely it behaves.",
  "Frontier AI governance action": "A policy, regulation, or governance step.",
  "Timeline or compute forecast": "A forecast about AI timelines or compute.",
  "Indexed news headline": "Only the headline was indexed. Read the article for details.",
};

export function describeLabel(label: string): string | undefined {
  return LABEL_DESCRIPTIONS[label.trim()];
}

export const DESCRIBED_LABELS = Object.keys(LABEL_DESCRIPTIONS);
