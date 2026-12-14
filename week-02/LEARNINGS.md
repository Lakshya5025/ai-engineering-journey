# Week 2: Learnings

Started early, on Dec 13, before the ride.

## Lesson 8: System prompts

Code: `week-02/system-prompt.mjs`. The system prompt goes in the request body as `system_instruction`, separate from the user's input, and must be sent again on every request.

### The experiment

Customer message: "I paid for my order 5 days ago but it still hasn't arrived."

| Prompt | Result |
|---|---|
| A: no system prompt | Acted like a support agent anyway, but a different persona each run, and promised "I'll check the status of your shipment right away." |
| B: polite agent, 2 sentences | Obeyed the role, tone and length (even said "Namaste"), but also promised to check the order. |
| C: one-word classifier | Replied exactly `delivery`: one word, lowercase, nothing extra. |

### What I learned

- A system prompt defines the model's behaviour, tone and task, and it controls format and length very precisely (C).
- Without a system prompt, the message alone sets a role (a support-style message gets a support-style reply, Lesson 1), but the persona changes every run. Always write one.
- "I'll check your order status" is dangerous: the bot can't check anything, so the customer gets false information. When they reply with the order number, the bot either makes something up or goes back on its word.
- Real fixes: a tool call that actually looks up the order (Week 8), a handoff to a human, or an honest prompt that states what the bot can't do.
- My first fix made B say "I have logged this issue" because my prompt itself told it to say the issue was logged. The model claims whatever the prompt says the system does, so **the prompt must match what the code actually does**: either make it true in code, or change the wording.
- Write prompts as commands ("Ask for the order ID…"), not descriptions ("Collects the order ID…"): commands tell the model what to do.
- No contradictions: my prompt said both "never claim it's logged" and "tell them it's logged". With contradictions the model is flipping a coin, so different users get different answers. When an instruction only works sometimes, look for a contradiction first.
- A good prompt rule says what to do instead, not only what to avoid: "You cannot look up orders. Ask for the order ID and say a human will follow up within 24 hours."
