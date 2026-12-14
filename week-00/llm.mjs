// Shared helper: sends text to the model and returns the answer.
// Importing this file must not DO anything. It only defines askModel.

const API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 60_000;
const apiKey = process.env.GEMINI_API_KEY;

// Sends `input` to the model. Options: `previousId` continues a conversation Google stores,
// `config` becomes generation_config (e.g. { temperature: 0 }).
// Returns { data, modelOutput, usage }. Throws on any failure: the caller decides what to do.
export async function askModel(input, { previousId, config, system } = {}) {
    const body = { model: MODEL, input };
    if (previousId) body.previous_interaction_id = previousId;   // only send fields we mean
    if (config) body.generation_config = config;   // temperature, thinking_level, max_output_tokens...
    if (system) body.system_instruction = system
    const res = await fetch(API_URL, {
        method: "POST",
        headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
        throw new Error(`${res.status} ${await res.text()}`);
    }

    const data = await res.json();

    // Find the answer by its type, never by its position in the array.
    const outputStep = data.steps.find(step => step.type === "model_output");
    if (!outputStep) throw new Error("Response had no model_output step");

    const modelOutput = outputStep.content.map(part => part.text).join("");
    return { data, modelOutput, usage: data.usage };
}
