import { parseArgs } from "node:util";
import { Experimental_DecisionRefusalError, experimental_decide } from "ai-decision-pilot";
import { PILOT_MODEL, PILOT_QUESTION, PILOT_TIMEOUT_MS, PilotGatewayError, runDecisionPilot } from "./decision-pilot";

async function queryGateway(passage: string) {
  const signal = AbortSignal.timeout(PILOT_TIMEOUT_MS);
  try {
    const result = await experimental_decide({
      model: PILOT_MODEL,
      state: { passage },
      questions: { comparison: PILOT_QUESTION },
      maxRetries: 0,
      abortSignal: signal,
    });
    const { choice, probabilities } = result.answers.comparison;
    return {
      choice, probabilities: probabilities ?? null,
      servingModel: result.response.modelId,
      inputTokens: result.usage.inputTokens ?? null,
      outputTokens: result.usage.outputTokens ?? null,
      totalTokens: result.usage.totalTokens ?? null,
      costUsd: result.providerMetadata?.gateway?.cost ?? null,
    };
  } catch (error) {
    throw new PilotGatewayError(signal.aborted ? "timeout" :
      Experimental_DecisionRefusalError.isInstance(error) ? "refused" : "unavailable");
  }
}

const { values } = parseArgs({ options: { live: { type: "boolean" }, help: { type: "boolean" } } });
if (values.help) {
  console.log("npm run pilot:decision [-- --live]\nReplay the fixed evidence cases without network calls (default), or request two nonbinding Gateway labels with --live. JSON is written to stdout.");
} else {
  const result = await runDecisionPilot(values.live ? queryGateway : undefined);
  console.log(JSON.stringify(result, null, 2));
  if (result.rows.some(({ outcome }) => outcome.status === "error")) process.exitCode = 1;
}
