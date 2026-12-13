// Lesson 7: the same prompt at different temperatures. Does the answer change?
// Run from the repo folder:  node --env-file=.env week-01/temperature.mjs

import { askModel } from "../week-00/llm.mjs";

const PROMPT = "Write a creative one-line tagline for a chai stall.";
const RUNS = 5;

// My prediction (write it BEFORE running):
//   temperature 0   → 2 different names out of 5
//   temperature 1.5 → 4 different names out of 5


// 1. runAtTemperature(temperature):
//    call askModel RUNS times, one after another (await inside the loop),
//    with config { temperature }, collect the answers in an array and return it.

async function runAtTemperature(temperature) {
    const values = [];
    for (let i = 0; i < RUNS; i++) {
        try {
            const data = await askModel(PROMPT, { config: { temperature } })
            values.push(data.modelOutput.trim())   // trim, so "Chai Adda" and "Chai Adda\n" count as the same
        }
        catch (err) {
            console.log("Error:", err.message)
        }
    }
    console.log(`\nTemperature ${temperature}:`)
    values.forEach((value, i) => console.log(`  ${i + 1}. ${value}`));
    console.log(`  → ${new Set(values).size} different out of ${values.length}`);   // the duplicates ARE the experiment
    return values;
}

const temperatures = [0, 1.5];
for (const temperature of temperatures) {
    await runAtTemperature(temperature);
}
// 2. For temperature 0 and then 1.5:
//    - print each answer
//    - print how many DIFFERENT answers there were   (hint: new Set(answers).size)
