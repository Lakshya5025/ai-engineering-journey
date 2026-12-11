// Lesson 3: my first raw API call. No SDK, no AI-written code.
// Run from the repo folder:  node --env-file=.env week-00/call.mjs
import { writeFile } from "node:fs";
import { askModel } from "./llm.mjs";

const data = await askModel("explain tokens in one sentence")

// save one full response, so parsing can be debugged without spending API calls
writeFile("week-00/sample-response.json", JSON.stringify(data.data, null, 2), error => {
    if (error) console.log(error);
})

// print the answer
console.log(data.modelOutput)

// print the token usage
console.log("Total tokens : ", data.usage.total_tokens)
console.log("Total input tokens : ", data.usage.total_input_tokens)
console.log("Total output tokens : ", data.usage.total_output_tokens)
console.log("Total thought tokens : ", data.usage.total_thought_tokens)

