// Lessons 5–6: a chat that trims old history to a token budget and shows a live cost meter.
// Run from the repo folder:  node --env-file=.env week-01/chat.mjs   (type "exit" to quit)

import * as readline from "node:readline/promises";
import { askModel } from "../week-00/llm.mjs";

const BUDGET = 60;   // max estimated tokens of history to send (tiny on purpose, to see trimming)
const USER = "User: ";
const ASSISTANT = "Assistant: ";

// --- Token estimate ----------------------------------------------------------

// Lesson 2 rule of thumb: tokens ≈ words ÷ 0.75.
// Measured: runs about 15–40% low on short chat lines, so budgets need a safety margin.
function estimateTokens(text) {
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.ceil(words / 0.75);
}

// --- Cost --------------------------------------------------------------------

// gemini-3.5-flash-lite prices, per 1 million tokens. Thinking is billed at the output price.
const INPUT_PRICE_PER_M = 0.30;
const OUTPUT_PRICE_PER_M = 2.50;
const USD_TO_INR = 92.40;

// Running totals for the whole conversation, in ₹. Full precision: round only when printing.
const totalCost = { inputTokenCost: 0, outputTokenCost: 0 };

// Cost of one message in ₹. Only calculates: the caller adds it to the totals.
function costOfUse(usage) {
    const inputCost = usage.total_input_tokens * INPUT_PRICE_PER_M / 1_000_000 * USD_TO_INR;
    const outputCost = (usage.total_output_tokens + usage.total_thought_tokens) * OUTPUT_PRICE_PER_M / 1_000_000 * USD_TO_INR;
    return { inputCost, outputCost };
}

// --- Trimming ----------------------------------------------------------------

// Picks the most recent lines that fit in the budget, returned oldest first.
// Never changes `history`: we trim what we send, not what we keep.
function selectRecentLines(history, budget) {
    const picked = [];   // collected newest → oldest
    let total = 0;

    for (let i = history.length - 1; i >= 0; i--) {
        const cost = estimateTokens(history[i]);
        if (total + cost > budget) {
            // The newest message is always sent, even if it alone is over budget.
            if (picked.length === 0) picked.push(history[i]);
            break;
        }
        picked.push(history[i]);
        total += cost;
    }

    const lines = picked.reverse();   // back to oldest → newest

    // A reply without its question makes no sense: drop a leading Assistant line.
    if (lines.length > 1 && lines[0].startsWith(ASSISTANT)) lines.shift();

    return lines;
}

function toScript(lines) {
    return lines.join("\n") + "\nAssistant:";
}

// --- Chat loop ---------------------------------------------------------------

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const history = [];

while (true) {
    const userText = await rl.question("You: ");
    if (userText === "exit") { rl.close(); break; }

    history.push(USER + userText);
    const lines = selectRecentLines(history, BUDGET);
    const estimate = lines.reduce((sum, line) => sum + estimateTokens(line), 0);

    try {
        console.log("(thinking...)");
        const result = await askModel(toScript(lines));
        history.push(ASSISTANT + result.modelOutput);

        const u = result.usage;
        const useCost = costOfUse(u);
        totalCost.inputTokenCost += useCost.inputCost;
        totalCost.outputTokenCost += useCost.outputCost;
        console.log("AI: " + result.modelOutput);
        console.log(`[trim]   sent ${lines.length} of ${history.length - 1} lines (estimated ${estimate} tokens)`);
        console.log(`[tokens] input: ${u.total_input_tokens} | output: ${u.total_output_tokens} | thought: ${u.total_thought_tokens}`);
        const messageTotal = useCost.inputCost + useCost.outputCost;
        const conversationTotal = totalCost.inputTokenCost + totalCost.outputTokenCost;
        console.log(`[cost]   this message: ₹${messageTotal.toFixed(4)} (in ₹${useCost.inputCost.toFixed(4)} + out ₹${useCost.outputCost.toFixed(4)}) | conversation: ₹${conversationTotal.toFixed(4)}`);
    } catch (error) {
        console.log("Error:", error.message);
        history.pop();   // forget the message that failed, so history stays in sync
    }
}
