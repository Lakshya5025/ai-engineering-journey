# Week 1: Learnings

Started early, on Dec 13, before the ride.

## Lesson 5: Trimming the script to a token budget

Code: `week-01/chat.mjs`

### Why trim, and the price

- Trimming keeps the script under a token budget by leaving out the oldest conversation once it crosses the limit.
- The price is memory loss: the model no longer knows what was said earlier. In my test, one very long reply pushed out the entire conversation, so my follow-up "what is the use" arrived with no context and the model thought my message had been cut off.
- Facts survive trimming if they keep getting repeated in newer messages (the model repeated my name in its replies).

### How the trimming works

- Walk backwards from the newest line, keeping lines while the running total fits the budget, because the latest messages matter most.
- Collecting backwards puts the newest line first in the array. The model continues after the last line, so without reversing it answered my oldest message instead of my latest one. Reversing restores oldest → newest.
- Drop a leading `Assistant:` line: it's a reply whose question was trimmed away, so it makes no sense on its own.
- Always keep the newest message, even if it alone is over budget: it's the user's actual question, and sending a script without it is pointless (it also crashed my code).
- Trim what you send, not what you keep: `history` stays complete; only the script is trimmed.

### How accurate is words ÷ 0.75?

- It's a rough estimate. It ran about 15–40% low against Google's real counts, because labels (`User:`, `Assistant:`), punctuation and formatting cost tokens too.
- It gets worse with other languages (like Hindi) and broken spelling, which break into more tokens.
- What to do about it:
  - **Safety margin:** keep the budget well under the real limit, or multiply the estimate by about 1.3.
  - **Calibrate:** compare estimates with the exact `usage` counts over many messages and use the average ratio.
  - **Use my formula:** next input ≈ last input (exact, from `usage`) + last output + new message, so only the new message needs estimating.
  - **Exact counting:** a token-counting endpoint or tokenizer library, when precision really matters.

### Engineering habits from this lesson

- Test a function on its own with fake data (a unit test): no API calls, no quota, instant feedback. That's how the duplicate-message bug was found.
- `.reverse()` changes the array itself, and `const b = a` doesn't copy an array (both names point to the same one). A real copy is `[...a]`.

## Lesson 6: A live cost meter

Code: `week-01/chat.mjs` (the `[cost]` line)

### The formula

- cost = input tokens × input price + (output + thought tokens) × output price, with prices per 1 million tokens. Thinking is billed at the output price.
- It uses Google's exact `usage` numbers, not my estimate.

### What my run showed

- In a short chat, output is about 99% of the cost (input ₹0.0016 vs output ₹0.1497), because output tokens cost about 8× more and the replies were long.
- In a long chat it depends on the questions and the token budget. Output costs ~8× more per token, so input only wins when each message sends more than ~8× as many input tokens as it gets back (long untrimmed chats, or RAG with many chunks).
- My `BUDGET` caps the input, so trimming is also a cost control, not just a way to fit the context window.

### Estimating cost for a client

- First list the values to assume (thread length, budget, average message and reply size), then pick them and calculate.
- A professional answer is a number, its assumptions and a range. Example: "about ₹150 per 1,000 conversations like this one; 2–3× that if users ask for detailed answers."

### Money in code

- Floating-point numbers can't store most decimals exactly: 0.0004 + 0.0009 + 0.0003 printed as 0.0015999999999999999.
- Keep full precision in all calculations and round only when printing. Rounding each message first made one message's input cost 11% wrong, and the errors pile up.
- `.toFixed()` returns a string, not a number, so don't calculate with it.
- Real billing systems store money as whole numbers (paise, or millionths of a dollar).
- A function that calculates shouldn't also secretly update global totals. One job per function.
- Two different things with the same name (`cost`) is confusing even when it works. Name things for what they are.

## Lesson 7: Temperature, measured

Code: `week-01/temperature.mjs`. Temperature goes in the request body as `generation_config: { temperature: ... }`.

### The experiment

Prompt: "Suggest one name for a new chai stall in Jaipur. Reply with only the name." 5 runs per temperature.

| Temperature | My prediction | Result |
|---|---|---|
| 0 | 2 different names | 2 different ("Jaipur Chai Co." ×4, "Gulabi Chai" ×1) |
| 1.5 | 4 different names | 2 different (same two names) |

### What I learned

- Temperature controls how predictable the model is. It barely matters when there is one clearly right answer (like "what is the capital of Rajasthan?"), because the odds are lopsided: one option dominates.
- Temperature reshapes the odds the model already has; it can't invent good options. With a top choice at 90%, temperature 1.5 only flattens it to about 68%, so it still wins most of the time. The prompt matters more than the dial.
- At temperature 0 the model picks its highest-probability answer, so answers are mostly the same, but not guaranteed: 1 of my 5 runs was different. Never build a system that assumes two answers will be identical.
- 5 runs is too small a sample to conclude anything: chance alone can produce the result. Real conclusions need 20+ runs (this comes back in evals).
- Some newer model docs recommend leaving temperature at its default, so check the model's page before changing it in a real product.

### Bugs I hit (and their lessons)

- `forEach` with an `async` callback doesn't wait: both temperatures ran at the same time (1.5 finished first). Use `for...of` with `await`.
- `if (config.temperature)` skips temperature 0, because 0 is falsy in JavaScript. Check whether the option was given (`if (config)`), not whether its value is truthy.
- Passing the whole array (`[0, 1.5]`) as the temperature caused a 400. The error body said "Expected number", which pointed straight at it.
- Collecting into a `Set` hid the duplicates, but the duplicates were the experiment. Use an array, then count with `new Set(array).size`.

## Week 1 "done when" test: explain to a non-tech person why chatbots forget

In Hindi, the way I'd explain it at home:

> जो चैटबॉट होते हैं वो पुरानी बातें इसलिए भूल जाते हैं क्योंकि उनकी भी एक लिमिटेड स्टोरेज होती है किसी भी चीज़ को याद रखने की। जैसे अपनी अलमारी है, उसके अंदर अपन नए कपड़े लगाते हैं, तो ऐसा थोड़ी है कि अपन कितने भी कपड़े डाल सकते हैं। एक समय पे अलमारी पूरी भर जाएगी, तो अपने को कपड़े निकालने पड़ेंगे उसमें से, पुराने जो कपड़े हैं, तभी अपन नए कपड़े डाल पाएंगे। तो उसी तरीके से जो चैटबॉट होते हैं वो भी पुरानी बातें उनको निकाल देते हैं, और जो अपना जिस मॉडल होता है उसको कुछ भी चीज़ें याद नहीं रहती है, उसको अपन जितना बताएंगे वो बस उतना याद रहेगा।

English translation:

> Chatbots forget old things because they have limited space for remembering. It's like a wardrobe: we keep putting new clothes in, but we can't fit unlimited clothes. At some point it's full, so we have to take the old clothes out before new ones fit. In the same way, chatbots drop the old parts of the conversation. And the model itself remembers nothing: it only knows as much as we tell it.

Refinement: the "space" isn't storage inside the model. It's the page the app hands the model every time, with the whole conversation written on it. The page has a size limit, so when it's full the oldest lines get erased.

**Week 1: done on Dec 13, 2026**, three weeks before the plan's Jan 4 start.
