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
