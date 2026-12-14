// Lesson 8: the same message with different system prompts.
// Run from the repo folder:  node --env-file=.env week-02/system-prompt.mjs

import { askModel } from "../week-00/llm.mjs";

const MESSAGE = "I paid for my order 5 days ago but it still hasn't arrived.";

const SYSTEM_PROMPTS = {
    A: null,   // no system prompt
    // B, cleaned: honest limits, written as commands, no contradictions
    B: "You are a polite support agent for an Indian online store. You cannot check, track or change orders, and you cannot log tickets, so never claim you have done any of these. Ask for the order ID and say that our support team will follow up within 24 hours. Reply in at most 2 sentences.",
    C: "You classify support tickets. Reply with exactly one word: billing, delivery, technical, or other.",
};

// My prediction (BEFORE running):
//   A → A generic AI answer with no personality and all
//   B → A polite, consoling answer may use hinglish or easy to understand english and reply in 2 sentences 
//   C → will reply in one word billing/deliverey/techinical/other


for (const val in SYSTEM_PROMPTS) {
    try {
        const data = await askModel(MESSAGE, { system: SYSTEM_PROMPTS[val] });
        console.log(`${val}: ${data.modelOutput}`)
    }
    catch (error) {
        console.log(error)
    }
}

// For each system prompt (one after another, await inside the loop):
//   - call askModel(MESSAGE, { system: ... }), but only pass `system` when there is one
//   - print which prompt it was and the answer
