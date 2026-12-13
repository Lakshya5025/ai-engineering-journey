// Lesson 4, Part 2: a chat where Google keeps the script (previous_interaction_id).
// Run from the repo folder:  node --env-file=.env week-00/chat-server.mjs   (type "exit" to quit)

import * as readline from "node:readline/promises";
import { askModel } from "./llm.mjs";
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// 1. lastId: the id of the previous interaction. Starts as null (no conversation yet).
let lastId = null;

while (true) {
    const userText = await rl.question("You: ");
    if (userText === "exit") {
        rl.close();
        break;
    }
    try {
        const result = await askModel(userText, { previousId: lastId });
        console.log("AI: " + result.modelOutput);
        const u = result.usage;
        console.log(`[tokens] input: ${u.total_input_tokens} | output: ${u.total_output_tokens} | thought: ${u.total_thought_tokens} | cached: ${u.total_cached_tokens}`);
        lastId = result.data.id;
    }
    catch (error) {
        console.log("Error:", error.message);
        continue;
    }
}
