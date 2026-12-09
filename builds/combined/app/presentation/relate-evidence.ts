import type { RelateDb } from "@relate/relate-wasm";
import { z } from "zod";
import { evidenceEdges, evidenceQuestions, evidenceRecords, evidenceRevision, EvidenceRecordSchema, RelationshipSchema, type EvidenceQuestion } from "./evidence-corpus";

export const searchQuery = `MATCH (n:Record)
SEARCH n IN (FULLTEXT INDEX evidence_terms FOR $term LIMIT 32) SCORE AS score
RETURN n.id AS id, score`;

export const hopQuery = `MATCH (anchor:Record {id: $id})-[r]->(target:Record)
RETURN type(r) AS relation, target.id AS id
ORDER BY relation, id
LIMIT 5`;

const Envelope = z.object({ rows: z.array(z.unknown()), error: z.unknown() });
const Hit = z.object({ id: z.string(), score: z.number() });
const Hop = z.object({ id: z.string(), relation: RelationshipSchema });
const recordById = new Map(EvidenceRecordSchema.array().parse(evidenceRecords).map((record) => [record.id, record]));

function recordFor(id: string) {
  const record = recordById.get(id);
  if (!record) throw new Error("Relate returned an unknown evidence record");
  const { terms: _terms, ...publicRecord } = record;
  return publicRecord;
}

function execute(db: RelateDb, query: string, params: object | null = null, readOnly = false) {
  const report = Envelope.parse(JSON.parse(db.execute(query, params ? JSON.stringify(params) : null, { readOnly })));
  if (report.error != null) throw new Error("Relate could not execute the evidence query");
  return report.rows;
}

export function loadEvidence(db: RelateDb) {
  if (evidenceRecords.length > 32) throw new Error("Increase the search limit before extending this corpus");
  db.setStatementTimeout(2_000);
  execute(db, "CREATE FULLTEXT INDEX evidence_terms FOR (n:Record) ON EACH [n.terms]");
  execute(db, "UNWIND $nodes AS node CREATE (:Record {id: node.id, terms: node.terms})", { nodes: evidenceRecords.map(({ id, terms }) => ({ id, terms })) });
  for (const { from, to, kind } of evidenceEdges) {
    const relation = RelationshipSchema.parse(kind);
    execute(db, `MATCH (a:Record {id: $from}), (b:Record {id: $to}) CREATE (a)-[:${relation}]->(b)`, { from, to });
  }
}

export function runEvidenceQuestion(db: RelateDb, question: EvidenceQuestion) {
  const { terms, label } = evidenceQuestions[question];
  const ranked = new Map<string, { id: string; weight: number; tieBreak: number; matched: string[] }>();
  for (const term of terms) {
    const hits = Hit.array().parse(execute(db, searchQuery, { term }, true));
    if (!hits.length) continue;
    const weight = Math.log(evidenceRecords.length / hits.length);
    for (const { id, score } of hits) {
      const seed = ranked.get(id) ?? { id, weight: 0, tieBreak: 0, matched: [] };
      seed.weight += weight;
      seed.tieBreak += score;
      seed.matched.push(term);
      ranked.set(id, seed);
    }
  }
  const seeds = [...ranked.values()].sort((a, b) => b.weight - a.weight || b.tieBreak - a.tieBreak || a.id.localeCompare(b.id));
  const anchor = seeds[0];
  const hops = anchor ? Hop.array().parse(execute(db, hopQuery, { id: anchor.id }, true)).map(({ relation, id }) => ({ relation, record: recordFor(id) })) : [];
  return {
    schemaVersion: 1,
    engine: "Relate 1.6.0 (WebAssembly)",
    corpus: "Curated excerpts from the Team 7 repository",
    revision: evidenceRevision,
    question,
    label,
    terms,
    seeds: seeds.map(({ id, matched, weight }) => ({ record: recordFor(id), matched, weight })),
    anchor: anchor ? recordFor(anchor.id) : null,
    hops,
  };
}

export type EvidenceResult = ReturnType<typeof runEvidenceQuestion>;

export async function replayEvidence(question: EvidenceQuestion) {
  const { default: init, RelateDb } = await import("@relate/relate-wasm");
  await init();
  const db = new RelateDb();
  try {
    loadEvidence(db);
    return runEvidenceQuestion(db, question);
  } finally {
    db.free();
  }
}
