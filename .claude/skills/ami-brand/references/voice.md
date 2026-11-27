# Voice and copy

Spec: `docs/ami-design-system.md` §11.

## Show, don't tell

| Element | Limit | Longer than that becomes |
|---|---|---|
| Headline | ≤ 6 words | Cut. Move the rest into the visual |
| Body, app | ≤ 1 line (~60 ch) | `Kw` chips (max 3 per block), `Steps` (1→2→3), a diagram, or motion |
| Body, marketing | ≤ 2 lines | Same |
| Explainer or pitch UI | No paragraphs | A worked example: question → ami → halo → source |

Why: business owners decide in seconds whether setup is worth it, and visitors are often new to doing this online. If it needs a paragraph, the screen is not showing it yet. Test: cover the text; does the visual still say what happens?

**Who is talking:** a patient officemate who already knows the system. Friendly, short, specific. Never cute at the user's expense.

**Who is listening:** in the dashboard, business owners and admins setting Ami up (members read only). In the widget, the business's website visitors.

- **Tagline:** "Gets mo na." ("Now you get it.") **Product line:** "Teach Ami how your business works. Let it help your visitors."
- **Answer order:** action → reason → source. "I-click mo ang **Book appointment**. Doon pipiliin ang petsa. (Clinic FAQ · Booking)"
- Sentence case everywhere. No emoji. No exclamation marks.
- Trust line, one wording only: **"Answers come from what you publish."** Never say data stays on a device, never leaves, or that models run locally: data lives in the business's workspace and model calls go to its own provider.
- Unsure → "I don't know. It's not in what this business has published." Never invent a source.
- Name the element in words too ("the **Book appointment** button"), so the halo is never the only signal.
- Before acting, say what will change and ask ("I'll fill in your name. Approve?"). For critical controls, hand back: "Your turn: press **Submit** when it looks right."
- Dashboard chrome is English. Ami's own lines to visitors follow the agent's instructions and style (English, Filipino or Taglish).

## Taglish table

English nouns for software things (button, form, field, page, settings), Filipino for the glue and warmth. Standard verb forms: `i-click`, `i-save`, `i-add`, `in-add`.

| Situation | English | Taglish |
|---|---|---|
| Pointing | Click **Book appointment** at the top right. | I-click mo ang **Book appointment** sa taas, kanan. |
| Grounded | Bring a valid ID and your cedula. The clearance is ready the same day. | Magdala ka ng valid ID at cedula. Same day makukuha ang clearance. |
| Thinking | Reading this page... | Binabasa ko ang page na ito... |
| No source | I don't know. It's not in what this business has published. | Hindi ko alam. Wala ito sa na-publish ng business na ito. |
| Next step | Next, open the Requirements tab. | Sunod, buksan mo ang Requirements tab. |
| Approval | I'll fill in your name. Approve? | Ilalagay ko ang pangalan mo. Okay lang? |
| Final step | Your turn: press **Submit** when it looks right. | Ikaw na: i-press mo ang **Submit** kapag tama na. |
| Close | Now you get it. | Gets mo na. |

Avoid: deep formal Filipino ("Pindutin ang pindutang Itago"), dated slang ("lodi", "petmalu"), English with random Filipino sprinkled for flavor.

## Microcopy patterns

- Buttons: verb + object. "Connect provider", "Design an agent with Ami", "Add your first source", "Publish v2", "Copy snippet", "New deployment", "Approve action". Not "Submit", "OK", "Let's go".
- Status: Processing (knowledge versions say Reading), Ready, Failed: {reason}; Private / Published for knowledge.
- Numbers: real workspace values in mono (`3 model calls · 12,480 input tokens`); cost only as an estimate when prices are configured.
- Sources: `{Source title} · p. {n}` or `{Source} · {Heading}`.

## Banned words

AI-powered, magic, magical, supercharge, unleash, seamless, revolutionize, game-changer, cutting-edge, your AI assistant, smart (as a selling word), Oops!, Something went wrong, Let's dive in, Welcome aboard. Also any device-privacy claim: "on this Mac/PC", "offline", "local", "on-device", "never leaves", "100% private".
