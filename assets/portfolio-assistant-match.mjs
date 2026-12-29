import { records, requiresHandoff } from "./portfolio-assistant-records.mjs";
const normalize = value => value.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const aliases = [
  ["what roles are you looking for", "What roles is Tetiana looking for?"],
  ["do you need sponsorship", "Does Tetiana need U.S. sponsorship?"],
  ["how does wph verify evidence", "How does WPH verify book evidence?"],
  ["how do you evaluate agents", "How did Tetiana evaluate agents at Advisor360?"],
  ["what is your python and ai experience", "What is Tetiana’s Python and AI experience?"]
];
export function findApprovedAnswer(question) {
  if (typeof question !== "string" || question.length > 300 || requiresHandoff(question)) return null;
  const query = normalize(question);
  if (!query) return null;
  const target = aliases.find(([alias]) => alias === query)?.[1] || question;
  return records.find(record => normalize(record.question) === normalize(target)) || null;
}
