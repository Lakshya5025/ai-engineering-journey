# Week 0: Learnings

Explain each in your own words, without notes.

## Lesson 1: What an LLM actually does

- An LLM just predicts the next token.
- A chat "remembering" earlier messages is just a costume: the chat application sends the complete chat to the model every time.
- Temperature defines how predictable the model's answer will be.
- Temperature 0 is for when we want predictable answers; 1 is for when we want variety.
- When it hallucinates, the model predicts what sounds right, because it picks the token with the highest probability, whether that is right or wrong.
- In RAG, we put the relevant chunk of information into the script, so the model gets the exact piece of information it needs.
- If the right chunk is in the script, the model uses that data instead of guessing.
- If the answer is not in the chunks, we can add an instruction telling the model to say so, and to ask the user to stick to relevant questions.
- RAG doesn't remove hallucination completely: if the retriever fetches the wrong chunk, the model will guess again, and if the chunks are too big, that can also cause hallucination.

## Lesson 2: Tokens

- A token is the currency the model works with: from tokens, the model can build any word. There are around 100,000 to 200,000 token types.
- If we used single letters as tokens, the model would need many more iterations (loops) to produce each word.
- If we used whole words as tokens, the model would need to know every existing word, and it is impossible to keep the model updated with all of them.
- The number of tokens is greater than or equal to the number of words.
- 100 English words ≈ 133 tokens.
- Hindi costs more because the model's token types are mostly English: it knows most English words as whole tokens, but Hindi and other languages get broken into smaller parts, which increases the token count.
- Tokens decide a model's response time, its cost and its limit, since every model has a context window.
- Output tokens cost more because the model has to loop to predict each next token, which increases the cost.
- Pasting the whole manual into every question increases the cost and the response time, and can reduce accuracy.

## Lesson 3: My first raw API call

### What a raw LLM API call consists of

- **URL:** the endpoint the POST request is sent to.
- **Headers:** the API key (`x-goog-api-key`) and `Content-Type: application/json`.
- **Body:** the model name and the input (the question), sent as a JSON string.
- **Response:** the answer is in the `steps` array, inside the step whose type is `model_output`.
- **Token counts:** in the `usage` object.

### Two kinds of failure

- **`fetch` throws:** a network-level failure. No response arrived at all, for example because of a weak signal or a timeout.
- **`res.ok` is false:** the server did respond, but with an error status code.

### When to retry automatically

- **Network errors and timeouts:** retry a few times, waiting a little longer each time (1s, 2s, 4s).
- **503 (server overloaded):** retry the same way. Demand spikes usually pass within seconds, so this is the main case for automatic retries.
- **429 (rate limit):** retry only if the wait the server asks for is short. If the daily quota is used up (like "retry in 4h47m"), don't retry: fail fast, switch to another model or tell the user.
- **400, 401, 403 (my request is wrong, or my key or permissions are):** never retry. The same request will fail the same way, so fix the code instead.
- Always cap the number of attempts (about 3) so a broken service can't keep my app retrying forever.

### Thinking tokens

- Thinking tokens are the model's rough work: it reasons privately before preparing the final answer, which is why they don't appear in the answer.
- They are billed at the output token price, and output tokens are already the bigger share of the bill.
- A higher thinking level is worth paying for in critical tasks, planning and problem-solving. For simple tasks like sorting or one-line answers, it only adds cost.

## Lesson 4: A terminal chat with memory

### Where the memory lives

- A chatbot's memory lives in the script, not in the model.
- Experiment (Case B): when I sent only the current message, the model forgot my name immediately. That proves the model has no memory of its own. It knows only what is in the script I send this time.

### How tokens grow

- Input tokens grow every turn, because the script carries all the previous questions and answers, until the context window fills up.
- The rule I measured: this turn's input = last turn's input + last turn's output + my new message (for example, 14 + 18 + 11 = 43).
- Output tokens don't grow that way, because output is only the one new reply. Its size depends on how long that answer is.
- So every reply gets paid for more than once: first as output, then as input on every later turn.

### Dropping the AI's replies from history

- If I drop the AI's replies, it no longer knows what it said before. Follow-ups like "explain the second point" break, and it may give a different approach to the same problem.
- An app might still drop them to save tokens, or when it wants a fresh answer every time.

### throw instead of process.exit

- Inside a shared function like `askModel`, I `throw` instead of calling `process.exit`, so the caller learns what went wrong and decides what to do.
- In the chat, the loop catches the error, prints it and continues, so one failed request doesn't kill the whole conversation.

## Lesson 4, Part 2: Letting Google keep the script

### How it works

- Instead of sending the whole script, I send only the new message plus `previous_interaction_id` (the `id` of the last interaction). Google's server rebuilds the script and feeds it to the model.
- The model still has no memory. The memory just moves from my array to Google's database.

### My prediction vs the measurement

- Prediction: since the model has no memory, it still needs the complete script, so input tokens will grow the same way. The only gain is that I don't manage the script myself.
- Measured: turn 2 input = 6 + 19 + 5 = 30. Same rule as my own chat, and `cached: 0`. My prediction was right: convenience, not savings (at least for short chats, since caching only kicks in for long prompts).

### What I lose by letting Google keep the script

- **Trimming control:** when the context window fills up, Google decides what happens, not me. My product might need a different trimming strategy.
- **Editing history:** I can't drop the AI's replies or change what's in the script.
- **Vendor lock-in:** the chat history lives at Google, so I can't switch AI providers without losing it.
- **Expiry:** on the free tier, stored conversations are deleted after 1 day.
- **No history for my UI:** I can't show past messages to the user unless I store them myself anyway.

So production apps usually keep their own history, and use server-side state only as an optional convenience.

## Phase 0 wrap-up: what would 1,000 users cost?

### Assumptions (from my own runs)

- User message ~10 tokens, AI reply ~20 tokens, 0 thinking tokens (Flash-Lite at `minimal`).
- `gemini-3.5-flash-lite`: $0.30 per 1M input tokens, $2.50 per 1M output tokens.
- Before calculating, I checked a hidden assumption: one long thread per user, or many short threads? The cost is very different, so I calculated both.

### My formula

- Input tokens for message number n in one thread: `(i + o) × n − o`, where i = tokens per user message and o = tokens per reply.
- With i = 10 and o = 20: message 1 = 10, message 2 = 40, message 3 = 70. Each message adds 30 more than the last.
- The bill is the total over all messages, so I add the formula up for n = 1 to N (with a loop).

### Results for 1,000 users, 20 messages each

| | One thread × 20 messages | 20 threads × 1 message |
|---|---|---|
| Input per user | 5,900 | 200 |
| Output per user | 400 | 400 |
| Input cost | $1.77 | $0.06 |
| Output cost | $1.00 | $1.00 |
| Total | $2.77 | $1.06 |

- My first try at the one-thread case was wrong: I added only the last reply and the new message, and forgot that each turn also carries the last turn's whole input.

### Long threads grow quadratically

- 100 messages in one thread = 149,500 input tokens per user, about 25× the 20-message thread for 5× the messages.
- This is quadratic growth (with the square of the length), not exponential. Doubling a chat's length roughly quadruples its input bill.

### Why chat apps suggest starting a new chat

- **Cost:** input grows with the square of the conversation length.
- **Accuracy:** in a huge context the model misses details and starts guessing.
- **Response time:** there is more to read every turn, so responses get slower.
- **Context window:** eventually the oldest messages get trimmed, so the bot forgets how the conversation started.
