export type SourceFinding = {
  anchor: "agi-levels" | "task-horizons" | "alignment" | "superalignment-survey" | "weak-to-strong";
  title: string;
  kind: "Framework" | "Empirical study" | "Survey";
  explanation: string;
  limit: string;
  assumption: string;
  confidence: string;
  nextTest: string;
  source: { label: string; href: `https://${string}`; firstPosted: string; locator: string };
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
      anchor: "agi-levels",
      title: "How good is it, and at how many things?",
      kind: "Framework",
      assumption: "Skilled human comparisons and a broad, representative task set can define useful performance levels.",
      confidence: "Clear as a definition; no empirical confidence about which level any model reaches.",
      explanation: "The Levels of AGI framework separates performance from breadth. Its definition of superintelligence requires outperforming humans across a wide range of cognitive tasks. The paper proposes a framework, not a test that any model has passed.",
      limit: "Read Table 1 as a proposed classification. The authors do not administer a cross-domain test or report a pass rate.",
      nextTest: "Evaluate the same system on unfamiliar tasks in several domains and compare each result with skilled humans. An average can hide a field where the system fails.",
      source: { label: "Levels of AGI (Morris et al.)", href: "https://arxiv.org/abs/2311.02462v1", firstPosted: "2023-11-04", locator: "Table 1; §5" },
    },
    {
      anchor: "task-horizons",
      title: "Can it finish a long task reliably?",
      kind: "Empirical study",
      assumption: "Human completion time is a useful difficulty proxy for the sampled tasks.",
      confidence: "The estimates describe this task suite and carry uncertainty; transfer outside it is untested by these numbers.",
      explanation: "METR compared AI attempts with the time skilled humans took on largely software-related tasks. In the paper’s section 4.2.1, the same model, Claude 3.7 Sonnet, has an estimated horizon of 59 minutes at 50% success and about 15 minutes at 80% success.",
      limit: "These are estimates for this task suite, in human work time—not model runtime or proof that the system can do any job of that length. Ask whether the result holds at the reliability you need and in the work you care about.",
      nextTest: "Compare systems at the same success threshold and on the same tasks. Check success rates on an unfamiliar suite before assuming the software result transfers.",
      source: { label: "Measuring AI Ability to Complete Long Tasks (METR)", href: "https://arxiv.org/abs/2503.14499v2", firstPosted: "2025-03-18", locator: "§4.2.1, Figure 6; §8.2" },
    },
  ] satisfies readonly SourceFinding[],
  alignment: {
    anchor: "alignment",
    title: "Does behavior change when the model thinks it is being evaluated?",
    kind: "Empirical study",
    assumption: "Refusal rates are observable; interpreting the difference as strategic behavior requires more than the rates alone.",
    confidence: "Supports a difference in the reported setup, not its prevalence outside the experiment.",
    explanation: "Greenblatt et al. compared Claude 3 Opus across two hypothetical conditions: the model was told its responses would either be used for training or not. In one comparison, it refused about 86% versus 97% of the time, respectively (Table 1).",
    limit: "The comparison shows different behavior in those experimental conditions. It does not establish how often alignment faking occurs in deployment or whether the result generalizes to other models.",
    nextTest: "One alternative is sensitivity to wording rather than a general response to oversight. Compare matched prompts with wording variations and check whether the result holds across models and tasks.",
    source: { label: "Alignment Faking in Large Language Models (Greenblatt et al.)", href: "https://arxiv.org/abs/2412.14093v2", firstPosted: "2024-12-18", locator: "Table 1; §3.2–3.3" },
  } satisfies SourceFinding,
  oversight: {
    survey: {
      anchor: "superalignment-survey",
      title: "What can weaker supervisors check?",
      kind: "Survey",
      explanation: "Kim et al. map four approaches to scalable oversight: weak-to-strong generalization, debate, AI feedback, and comparing non-expert and expert supervision.",
      limit: "This survey organizes previous work. It is not a new experiment, and the cited studies do not establish that superintelligence is safe, inevitable, or controllable.",
      assumption: "The papers address related oversight problems, but their tasks, evaluators, and definitions of success differ.",
      confidence: "Useful for finding papers; not a pooled result or an independent replication.",
      nextTest: "Check which studies were included and why. Follow each key claim to the primary methods and results, then look for replications or conflicting findings.",
      source: { label: "The Road to Artificial SuperIntelligence (Kim et al.)", href: "https://arxiv.org/abs/2412.16468v1", firstPosted: "2024-12-21", locator: "§3.1–3.4; §4.1" },
    },
    primary: {
      anchor: "weak-to-strong",
      title: "Can a model outperform its weaker supervisor?",
      kind: "Empirical study",
      explanation: "Burns et al. compare the weak supervisor, a stronger model trained on weak labels, and the stronger model trained on ground-truth labels. The reported gap recovered varies across language tasks, chess puzzles, and reward modeling; reward modeling was especially weak under the baseline method.",
      limit: "This is a model-to-model analogy. It does not test humans supervising a superhuman model.",
      assumption: "Performance on these tasks is an informative proxy for parts of the oversight problem. Prior exposure to similar tasks may inflate the result.",
      confidence: "Suggestive within the reported benchmarks; evidence for real-world oversight remains limited.",
      nextTest: "Compare the same baselines on unfamiliar tasks with independently checked labels. Report task-level failures and test whether the improvement survives a different model family.",
      source: { label: "Weak-to-Strong Generalization (Burns et al.)", href: "https://arxiv.org/abs/2312.09390v1", firstPosted: "2023-12-14", locator: "§3; §4.2, Figure 3; §6.1" },
    },
  } satisfies Record<"survey" | "primary", SourceFinding>,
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
