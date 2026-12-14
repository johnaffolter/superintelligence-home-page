import { z } from "zod";
import { tagText } from "./ontology";

const MessageSchema = z.object({
  author: z.object({ role: z.string() }).optional(),
  create_time: z.number().nullable().optional(),
  content: z.object({ parts: z.array(z.unknown()).optional() }).optional(),
}).passthrough();
const ConversationSchema = z.object({
  title: z.string().optional(),
  mapping: z.record(z.string(), z.object({ message: MessageSchema.nullable().optional() }).passthrough()),
}).passthrough();
const ExportSchema = z.array(ConversationSchema).max(500);

export type MappedItem = {
  id: string;
  title: string;
  kind: "Conversation" | "Assistant output" | "Task output";
  text: string;
  topics: { id: string; label: string; matched: string[]; via: string | null }[];
};

function mapItem(id: string, title: string, kind: MappedItem["kind"], text: string): MappedItem {
  const result = tagText(title, text);
  return { id, title, kind, text, topics: result.topics.map(({ id, label, matched, via }) => ({ id, label, matched, via })) };
}

export function parseConversationExport(input: unknown): MappedItem[] {
  const parsed = ExportSchema.safeParse(input);
  if (!parsed.success) throw new Error("Choose an unmodified ChatGPT conversations.json export containing no more than 500 conversations.");
  const items: MappedItem[] = [];
  for (const [index, conversation] of parsed.data.entries()) {
    const title = conversation.title?.trim() || `Untitled conversation ${index + 1}`;
    const messages = Object.values(conversation.mapping).flatMap(({ message }) => {
      if (!message || !["user", "assistant"].includes(message.author?.role ?? "")) return [];
      const text = (message.content?.parts ?? []).filter((part): part is string => typeof part === "string").join("\n").trim();
      return text ? [{ role: message.author!.role, text, time: message.create_time ?? 0 }] : [];
    }).sort((a, b) => a.time - b.time);
    if (!messages.length) continue;
    items.push(mapItem(`conversation-${index}`, title, "Conversation", messages.map(({ role, text }) => `${role}: ${text}`).join("\n")));
    for (const [messageIndex, message] of messages.entries()) {
      if (message.role === "assistant") items.push(mapItem(`conversation-${index}-output-${messageIndex}`, title, "Assistant output", message.text));
    }
  }
  return items;
}

export function mapTaskOutput(title: string, text: string): MappedItem {
  return mapItem(`task-${Date.now()}-${Math.random().toString(36).slice(2)}`, title.trim() || "Untitled task output", "Task output", text.trim());
}
