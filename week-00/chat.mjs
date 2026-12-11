// Lesson 4: a terminal chat that remembers. Uses askModel from llm.mjs.
// Run from the repo folder:  node --env-file=.env week-00/chat.mjs   (type "exit" to quit)

// --- plumbing (given, not the lesson): read a line from the terminal ---
import * as readline from "node:readline/promises";
import { askModel } from "./llm.mjs";
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const history = [];

while (true) {
    const userText = await rl.question("You: ");
    if (userText === "exit") { rl.close(); break; }
    history.push("User: " + userText)
    const script = history.join("\n") + "\nAssistant:";
    let data;
    try {
        data = await askModel(script);
        console.log("AI: " + data.modelOutput);
        history.push("Assistant: " + data.modelOutput);
        const u = data.usage;
        console.log(`[tokens] input: ${u.total_input_tokens} | output: ${u.total_output_tokens} | thought: ${u.total_thought_tokens}`);
    } catch (error) {
        console.log("Error:", error.message);
        history.pop();
        continue;
    }

}
