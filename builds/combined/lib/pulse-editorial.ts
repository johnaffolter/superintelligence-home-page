type ResearchDesk = {
  id: string;
  label: string;
  title: string;
  analysis: string;
  watch: string;
};

export const pulseIssue = {
  title: "The AI bottleneck may be the grid, not the chip",
  dek: "A shipment is not serving capacity. Follow the gap from announced investment to energized facilities and, eventually, to revenue.",
  evidence: "The IEA estimated global data-center electricity use at about 415 TWh in 2024 and projected about 945 TWh in 2030 in its base case. These figures cover all data centers, not just AI. The global outlook does not predict when an individual site will receive power.",
  source: {
    label: "IEA, Energy and AI (2025)",
    href: "https://www.iea.org/reports/energy-and-ai/energy-demand-from-ai",
  },
  thesis: "For sites where power is constrained, an accelerator delivery tells us less about near-term deployable capacity than a credible energization schedule. We would discount announced megawatts until a project shows how it will secure power, when equipment arrives, and when customers can use the capacity.",
  countercase: "We would weaken the thesis if major operators shorten the gap between announced and energized capacity without deferring demand, or if efficiency gains cut the power needed for useful workloads faster than compute demand grows. A global demand forecast alone cannot settle either question.",
  question: "When comparing two capacity announcements, what public evidence would convince you that one site will begin serving customers sooner?",
};

export const pulseDesks = [
  {
    id: "industries",
    label: "Industries",
    title: "Price the availability, not just the model",
    analysis: "An enterprise can validate a model in a pilot and still face a deployment constraint. A capacity shortage is more material for an inference-heavy service with peak-hour commitments than for a team that can queue work overnight.",
    watch: "Compare contracted throughput, regional availability, and latency guarantees with the requirements of the production workload.",
  },
  {
    id: "markets",
    label: "Capital markets",
    title: "Separate investment from earning power",
    analysis: "If a facility or its power connection slips, cash outlays can precede revenue by longer than expected. A power supplier may see more demand, but whether that demand improves returns depends on who pays for upgrades and the terms of the contract.",
    watch: "In earnings and filings, reconcile capital spending and delivery milestones with in-service dates, utilization, and the start of contracted revenue.",
  },
  {
    id: "supply-chains",
    label: "Supply chains",
    title: "Track the dependency that can delay the site",
    analysis: "Accelerators, transformers, switchgear, and cooling are complements. An early delivery of one component does not help much if another keeps the facility idle. The relevant backlog is the one on the project’s critical path.",
    watch: "Ask which equipment has a committed delivery date, whether substitutes are qualified, and which installation or interconnection steps must follow.",
  },
] as const satisfies readonly ResearchDesk[];
