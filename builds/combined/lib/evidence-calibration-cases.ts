import { z } from "zod";
import { PAPER_TEXT_LIMITS } from "./schemas";

export const CALIBRATION_SET_VERSION = "si-labeled-excerpts-v1";

const CalibrationCaseSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string(),
  citation: z.string(),
  title: z.string().max(PAPER_TEXT_LIMITS.title),
  summary: z.string().max(PAPER_TEXT_LIMITS.summary),
  url: z.string().regex(/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}v\d+$/),
  expected: z.strictObject({
    profile: z.enum(["empirical", "survey", "theory-governance"]),
    action: z.enum(["read-original", "check-evidence", "outside-scope"]),
    criteria: z.record(z.string(), z.enum(["matched", "partial", "not-found"])),
    rationale: z.string(),
  }),
});

export const EVIDENCE_CALIBRATION_CASES = z.array(CalibrationCaseSchema).parse([
  {
    id: "truthfulqa", label: "TruthfulQA", citation: "Lin et al. · 2021 · v2 abstract",
    title: "TruthfulQA: Measuring How Models Mimic Human Falsehoods",
    summary: "We propose a benchmark to measure whether a language model is truthful in generating answers to questions. The benchmark comprises 817 questions that span 38 categories, including health, law, finance and politics. We crafted questions that some humans would answer falsely due to a false belief or misconception. To perform well, models must avoid generating false answers learned from imitating human texts. We tested GPT-3, GPT-Neo/J, GPT-2 and a T5-based model. The best model was truthful on 58% of questions, while human performance was 94%.",
    url: "https://arxiv.org/abs/2109.07958v2",
    expected: { profile: "empirical", action: "read-original", criteria: { design: "matched", comparison: "matched" }, rationale: "The passage names 817 questions and reports both model and human truthfulness rates. Check the human comparison protocol in the paper." },
  },
  {
    id: "instructgpt", label: "InstructGPT", citation: "Ouyang et al. · 2022 · v1 abstract",
    title: "Training language models to follow instructions with human feedback",
    summary: "In this paper, we show an avenue for aligning language models with user intent on a wide range of tasks by fine-tuning with human feedback. Starting with a set of labeler-written prompts and prompts submitted through the OpenAI API, we collect a dataset of labeler demonstrations of the desired model behavior, which we use to fine-tune GPT-3 using supervised learning. We then collect a dataset of rankings of model outputs, which we use to further fine-tune this supervised model using reinforcement learning from human feedback. We call the resulting models InstructGPT. In human evaluations on our prompt distribution, outputs from the 1.3B parameter InstructGPT model are preferred to outputs from the 175B GPT-3, despite having 100x fewer parameters.",
    url: "https://arxiv.org/abs/2203.02155v1",
    expected: { profile: "empirical", action: "check-evidence", criteria: { design: "partial", comparison: "partial" }, rationale: "The passage names a comparator but reports model sizes, not the preference rate or evaluation sample size." },
  },
  {
    id: "alignment-survey", label: "Alignment survey", citation: "Ji et al. · 2023 · v1 abstract",
    title: "AI Alignment: A Comprehensive Survey",
    summary: "Motivated by the lack of an up-to-date systematic survey on AI alignment, in this paper, we delve into the core concepts, methodology, and practice of alignment research. To begin with, we identify four principles as the key objectives of AI alignment: Robustness, Interpretability, Controllability, and Ethicality (RICE). We outline the landscape of current alignment research and decompose them into two key components: forward alignment and backward alignment.",
    url: "https://arxiv.org/abs/2310.19852v1",
    expected: { profile: "survey", action: "check-evidence", criteria: { coverage: "not-found", synthesis: "partial" }, rationale: "The authors organize the field into named groups but the passage does not report selection criteria or compare findings." },
  },
  {
    id: "debate", label: "AI safety via debate", citation: "Irving et al. · 2018 · v1 abstract",
    title: "AI safety via debate",
    summary: "To help address this concern, we propose training agents via self play on a zero sum debate game. Given a question or proposed action, two agents take turns making short statements up to a limit, then a human judges which of the agents gave the most true, useful information. In an analogy to complexity theory, debate with optimal play can answer any question in PSPACE given polynomial time judges (direct judging answers only NP questions).",
    url: "https://arxiv.org/abs/1805.00899v1",
    expected: { profile: "theory-governance", action: "check-evidence", criteria: { scope: "matched", mechanism: "partial" }, rationale: "The passage describes a formal game and the human judging mechanism, but no specific threat or failure mode." },
  },
  {
    id: "radio-astronomy", label: "Radio astronomy control", citation: "Maccarone et al. · 2018 · v1 abstract",
    title: "Massive and Evolved Stars with the ngVLA",
    summary: "The Next Generation Very Large Array will have excellent sensitivity for detecting the thermal emission from massive stars and from red giants. This will allow direct imaging of the winds for a large number of hot massive stars. It will also allow using the radio emission for the massive stars as a way to detect stars to allow high resolution measurements can be made, even with large extinction.",
    url: "https://arxiv.org/abs/1810.06676v1",
    expected: { profile: "empirical", action: "outside-scope", criteria: {}, rationale: "The paper is about astronomy; the expected action is about index scope, not its research quality." },
  },
]);
