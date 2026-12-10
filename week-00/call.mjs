// Lesson 3: my first raw API call. No SDK, no AI-written code.
// Run from the repo folder:  node --env-file=.env week-00/call.mjs
import { writeFile } from "node:fs";

// 1. read the API key from process.env
const apiKey = process.env.GEMINI_API_KEY;

// 2. build the request body: model + input

const body = {
    model: "gemini-3.5-flash-lite",
    input: "explain tokens in one sentence"
}
// 3. fetch POST: URL, two headers, JSON body
let res;
console.log("sending....")
try {
    res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
            "x-goog-api-key": apiKey,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000)
    })
}

catch (error) {
    console.log(error)
    process.exit(1);
}
// 4. if !res.ok → print status + error body, stop
if (!res?.ok) {
    console.log(res.status);
    console.log(await res.text())
    process.exit(1);
}
// 5. parse the JSON response
const data = await res.json();
writeFile("week-00/sample-response.json", JSON.stringify(data, null, 2), error => {
    if (error) {
        console.log(error);
        process.exit(1);
    }
})


// 6. find the step with type "model_output", print its text
let modelOutput;
data.steps.forEach((element, i) => {
    console.log("step ", i + 1, element.type)
    if (element.type === "model_output") modelOutput = element.content.map(part => part.text).join("")
});
console.log(modelOutput)

// 7. print the three usage numbers
console.log("Total tokens : ", data.usage.total_tokens)
console.log("Total input tokens : ", data.usage.total_input_tokens)
console.log("Total output tokens : ", data.usage.total_output_tokens)
console.log("Total thought tokens : ", data.usage.total_thought_tokens)

