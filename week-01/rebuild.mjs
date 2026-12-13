// SOLO REBUILD TEST: a chat with trimming, from a blank file.
// Run from the repo folder:  node --env-file=.env week-01/rebuild.mjs
//
// RULES
//   - Start a 45-minute timer.
//   - Don't open chat.mjs or any of your old code. Don't ask Claude.
//   - Allowed: Node / MDN docs, and the two plumbing lines below.
//   - When the timer ends, stop, even if it's unfinished. Note where you got stuck.
//
// WHAT IT MUST DO
//   1. A terminal chat loop; typing "exit" quits.
//   2. Keep the FULL conversation history.
//   3. Send only the most recent lines that fit in a token budget of 60
//      (estimate tokens as words ÷ 0.75).
//   4. Always send the newest user message, even if it alone is over budget.
//   5. The script must never start with an "Assistant:" line.
//   6. Lines go oldest → newest, and the script ends with "Assistant:".
//   7. If a request fails, the history must not be left out of sync.
//   8. After each answer, print how many lines were sent vs how many are in history.
//
// SELF-CHECK WHEN DONE
//   a. "I am <name>", then two questions, then "who am I?" (does trimming kick in?)
//   b. Paste an 80+ word paragraph (no crash?)
//   c. Every reply answers your LATEST message?
//
// RESULT: ~40 min (11:46 start, including waiting on API responses), 7/8 requirements solo.
//   Stuck on: wrote i++ instead of i-- in the backwards loop (found and fixed it myself).
//   After review: the orphan check ran before .reverse(), so it looked at the newest line; fixed by reversing first.
// --- plumbing (given) ---
import * as readline from "node:readline/promises";
import { askModel } from "../week-00/llm.mjs";
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const history = []
const BUDGET = 60
function tokenEstimator(message = "") {
    const token = Math.ceil(message.split(" ").length / 0.75);
    return token
}

function scriptGenerator(history, budget) {
    const script = []
    let tokenCount = 0;
    for (let i = history.length - 1; i >= 0; i--) {
        const currentMessageTokens = tokenEstimator(history[i]);
        if (currentMessageTokens + tokenCount > budget) {
            if (script.length === 0) { script.push(history[i]); tokenCount += currentMessageTokens };
            break;
        }
        script.push(history[i]);
        tokenCount += currentMessageTokens;

    }
    const reverseArray = script.reverse();
    if (script[0].startsWith("Assistant")) reverseArray.shift();

    return reverseArray
}

while (true) {
    const userInput = await rl.question("User: ");
    if (userInput === "exit") {
        rl.close();
        break;
    };
    history.push(`User: ${userInput}`);
    const revisedScriptArray = scriptGenerator(history, BUDGET);
    const script = revisedScriptArray.join("\n") + ("\nAssistant:");
    try {
        const data = await askModel(script);
        console.log(`AI: ${data.modelOutput}`);
        console.log(`[trim] sent ${revisedScriptArray.length} of ${history.length} lines`);
        history.push(`Assistant: ${data.modelOutput}`)
    }
    catch (err) {
        console.log("Error:", err.message);
        history.pop();
    }

}