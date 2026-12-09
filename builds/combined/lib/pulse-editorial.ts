type SourceFinding = {
  title: string;
  explanation: string;
  source: { label: string; href: `https://${string}` };
};

type EvidenceCriterion = {
  label: string;
  question: string;
  evidence: string;
};

export const pulseIssue = {
  title: "What would count as evidence of superintelligence?",
  dek: "An AI can beat the best humans at one task and still fall short on others. The harder test is whether one system can consistently outperform experts across many kinds of work.",
  example: {
    title: "Superhuman at Go is not superhuman at everything",
    text: "A Go champion proves it can play Go. That result alone tells us nothing about whether the same system can check a mathematical proof or explain conflicting evidence.",
  },
  findings: [
    {
      title: "How good is it, and at how many things?",
      explanation: "The Levels of AGI framework separates performance from breadth. Its definition of superintelligence requires outperforming humans across a wide range of cognitive tasks. The paper proposes a framework, not a test that any model has passed.",
      source: { label: "Read Levels of AGI (Morris et al.)", href: "https://arxiv.org/abs/2311.02462" },
    },
    {
      title: "Can it finish a long task reliably?",
      explanation: "METR’s 50% time horizon estimates the length of task, measured in human expert time, at which an AI agent is predicted to succeed half the time on its mostly software-focused test suite. A two-hour horizon does not mean the AI runs for two hours, or can do any job that takes a person two hours.",
      source: { label: "Read METR’s time horizon methodology", href: "https://metr.org/time-horizons/" },
    },
  ] satisfies readonly SourceFinding[],
  criteria: [
    {
      label: "Breadth",
      question: "Does it transfer?",
      evidence: "Test the same system on new problems from several fields, not variations of a single task.",
    },
    {
      label: "Performance",
      question: "Who does it beat?",
      evidence: "Compare with skilled humans who have comparable tools and time. Report the comparison for each field, not just the overall average.",
    },
    {
      label: "Reliability",
      question: "Can it repeat the result?",
      evidence: "Run the tests more than once and report failures, retries, and how much help people provided.",
    },
  ] satisfies readonly EvidenceCriterion[],
  watch: "Look for independent teams to reproduce the same system’s advantage over human experts on unfamiliar tasks across several fields. A single record score can show progress without establishing superintelligence.",
};
