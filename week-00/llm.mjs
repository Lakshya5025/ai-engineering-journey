// Shared helper: sends text to the model and returns the answer.
// Importing this file must not DO anything. It only defines askModel.

const apiKey = process.env.GEMINI_API_KEY;

export async function askModel(script, previousId) {
    console.log("sending....")

    const body = { model: "gemini-3.5-flash-lite", input: script };
    if (previousId) body.previous_interaction_id = previousId;   // only send fields we mean

    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
            "x-goog-api-key": apiKey,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000)
    })

    if (!res.ok) {
        const errorText = await res.text();
        throw new Error(res.status + " " + errorText);
    }

    const data = await res.json();
    let modelOutput;
    data.steps.forEach((element, i) => {
        console.log("step ", i + 1, element.type)
        if (element.type === "model_output") modelOutput = element.content.map(part => part.text).join("")
    });
    return { data, modelOutput, usage: data.usage }
}



