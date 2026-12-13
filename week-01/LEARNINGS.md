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
