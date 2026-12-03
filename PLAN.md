# WhatsApp Wrapped — Project Plan

_Started 2 Dec 2026. Built by Eniola, with Claude writing the code side by side._

## The idea

A "Spotify Wrapped" for WhatsApp chats that **lives inside WhatsApp**.

1. The user exports a chat (Export Chat → Without Media).
2. They send it to our bot contact, **"Wrapped 🎁"**.
3. The bot sends back story slides as images, ready to post to Status.
4. Every slide carries our link/number, so people who see it can make their own.

It should work for **anyone**, including a mum, an aunt or a child, and for **any chat**: partner, friend, family or group.

## Decisions made

| Decision | Choice | Why |
|---|---|---|
| Main channel | **WhatsApp bot**: our own small Node server (`bot.mjs`) + WhatsApp Cloud API. **n8n dropped** (2 Dec): trial ending, and it can't run Chrome for the pictures | Easiest for non-tech people: they never leave WhatsApp |
| Money (decided 2 Dec) | **Users never pay.** Testing phase: **no card on Meta**, so paid messages just fail and there's no bill. 1,000 free bot messages/month ≈ 75 wraps. If it takes off: switch to sending one link | Service replies cost ~$0.0067 each after 1,000/month since 1 Oct 2026 |
| Hosting while testing | Bot runs on Eniola's Mac + free Cloudflare quick tunnel | Free; the tunnel URL changes every restart, so update it in Meta |
| Build phone number | Meta's free **test number** first (up to 5 recipients) | Start without waiting for approval |
| AI stories | Optional, with permission. **Claude Haiku 5.5**, about $0.001/wrap, **$5 prepaid credits, auto-reload OFF** (stops when used up) | Depth like Segun's Clay Club wrap, without forcing it or surprise bills |
| Data | Never stored; chat deleted right after the wrap is made | Trust is the product |
| Price | **Free** | Almost every competitor puts things behind a paywall (see below) |

---

## Market research (2 Dec 2026)

There are **30+ WhatsApp/chat wraps** live: Yapd, Lore, ChatWrapped (app and web), Chattwrapped, WhatsAnalyze, The Chat Report, WspWrapped, Pretake, MyChatWrap, QuestDrop, ChatRoast, plus many GitHub/Reddit side projects. It's a busy space, so **we have to win on experience, not on the idea itself.**

### What they all do (the baseline we must match)

- Total messages, who texts more, top emojis, top words
- Who texts first, reply speed, double texts, left on read
- Busiest hour and month, late-night texting, activity heatmap
- Awards per person (The Yapper, The Ghost, 3am Philosopher, Meme Lord, Conversation Ender)
- AI extras: green and red flags, "interest level", attachment styles, roasts, personality dossiers
- **Receipts**: real quotes from the chat as proof
- Share cards sized for Status/Stories
- Choose the period: all-time, this year or one month
- Choose the relationship type: partner, situationship, bestie, family, work, ex

### Notable competitors

| Tool | What stands out | Weakness |
|---|---|---|
| **WA Wrapped (app)** | 7K new users/hour, 6-figure revenue in 10 days (Jan 2025) | Hides half the wrap, then charges $4.99/week |
| **Lore** (iPhone app) | Reads screenshots from any app; relationship-aware AI ("tell Lore who it is"); scrubs phone numbers and emails | App download required; AI reads the whole chat |
| **Yapd** | "Boarding pass" design; 20+ stats; any language; encrypted saved wraps | Website upload |
| **Chattwrapped** | Uses Nigerian names and Pidgin ("Una no dey sleep?"); real quotes; "38 sec reply to 'I miss you' vs 3 hrs to 'we need to talk'" | Full story paywalled |
| **ChatWrapped (web)** | Shows the user the **masked excerpt the AI will see**; finds "the week it changed" | $2.99–$4.99 for the full report |
| **WhatsAnalyze** | Runs entirely in the browser; encrypted share links; covered by German tech press | Mostly charts, less story |
| **The Chat Report** | "Text of the Year", "Photo of the Year", "Chat revivals", "Swear jar", "Top chats" | iMessage/Mac-first |
| **Spotify 2026 Wrapped** (inspiration) | **Guess before the reveal**; "Your Year as a Book"; trading cards; Time Machine; Intro Track (first song of the year); Listening Receipts | — |

### What's missing (our opportunities)

1. **Nobody delivers inside WhatsApp.** Every tool makes you leave WhatsApp for a website or an app download. A bot is new, and it's the easiest path for non-tech people.
2. **Nobody uses the call log.** The export includes every voice and video call, its length, and missed or unanswered calls. That means slides like "Hours on calls", "Longest call", "Who calls more" and "Missed calls".
3. **Nobody covers the chaos signals:** disappearing messages toggled on and off (129 times in our test chat!), deleted messages and edited messages.
4. **Nobody does a multi-chat "Your WhatsApp Year"** (top people, fastest replier in your life) for WhatsApp.
5. **Nobody merges both people's exports** to recover history lost to clearing.
6. **Paywalls everywhere** ($2.99 one-time up to $4.99/week). A free, good wrap stands out, and people complain about subscription traps.
7. **Wraps are one-way and static.** Spotify's "guess first" mechanic suits a **chat conversation** perfectly. Our bot can quiz you before each reveal.

### What we take from them (and remodel)

- **Receipts**: real quotes, but only short ones, and only when the user turns them on
- **Relationship type**: the bot asks "Who's this chat with? 💘 partner / 🫶 friend / 🏡 family / 🎉 group / 💼 work" and adjusts the tone
- **Masked AI preview** (ChatWrapped): show exactly what the AI will see
- **Scrubbing contact details** (Lore): remove phone numbers, emails and links before the AI sees anything
- **Awards for groups**, but with our own names
- **"The week it changed"** → our **Turning Point** slide
- **Spotify ideas, remodelled:** "First message of the year" (Intro Track), "Your chat as a Nollywood movie title" (Year as a Book), a **trading card per person**, and guess-then-reveal
- **Local flavour**: Pidgin and Nigerian humour available as a tone option, not the only voice
- **Choose the period**: this year by default, all-time optional

## How we're different

> **The Wrapped that lives inside WhatsApp.** Send your chat to a contact, play a guessing game, get your slides. Free, nothing stored, and it counts the calls, the deletes and the disappearing-message wars that nobody else counts.

## Signature slides (first draft)

1. **Intro**: "Your first message of 2026 was at 1:03pm on 7 Feb…"
2. **Guess who texts more?** (the bot asks first, then reveals)
3. **Who starts it / who ends it**: first "good morning" and last message of the night
4. **Reply speed**, including the "I miss you" reply time vs the "we need to talk" reply time
5. **📞 The Call Log**: hours on calls, longest call, missed calls
6. **🧹 The Evidence Room**: disappearing-message toggles, deletes, edits
7. **Year heatmap**: every day of the year, with the busiest day highlighted
8. **Turning Point**: the week the chat changed (for example, Oct–Nov in our test chat)
9. **Chapters**: top words for each month or quarter
10. **Trading card per person**: a title, trait scores, "most likely to…"
11. **Receipts** (optional): short real quotes
12. **The verdict / for 2027** (AI, optional)
13. **Share slide**: "Make yours → send your chat to Wrapped 🎁 +234…"

## Tone of voice (decided 2 Dec)

Rotate between three voices across the slides:
- **Playful / teasing**: "Olamide started 100% of your conversations. Ennie, do better 😭"
- **Fortune teller**: "The chats foretold it… October was when everything changed 🔮"
- **Fortune cookie**: "He who double texts 135 times shall never be ignored 🥠"

## Visual themes (DECIDED, 2 Dec)

**The user picks a theme for each wrap.** Every slide is available in both themes:
- 💌 **Postcards**: warm, sweet, calm (sister, mum, neighbour, partner). Apricot, coral, lagoon teal, cocoa. Archivo + Caveat handwriting. Stats written as postcards with a stamp and postmark; 2027 is a "postcard from the future".
- 🕵🏾‍♀️ **Evidence 2.1**: cheeky, exposing (best friend, group chat). Receipt paper, Anton + IBM Plex Mono, guess boxes, verdict chips, lime highlighter, stamps, barcode on the cover. The ground colour rotates teal → cocoa → apricot across slides. No red.
- The bot asks: "How should I wrap it? 1 💌 Postcards  2 🕵🏾‍♀️ Evidence". The copy tone follows the theme.
- Design mockups: `design/directions.html` (published privately as "Wrapped Slide Directions").

## Visual direction history (2 Dec)

- **Rejected:** tarot/oracle (dull, and off-putting for religious users), pink fortune cookie (too feminine and childish), news/weather forecast (harsh colours, feels like doom), betting slip on its own.
- **Liked:** the Evidence Room (red, paper, stamps). Round 3 merges in the slip's best parts (guess boxes, verdict chips, barcode, lime highlighter).
- **Must be:** warm, nice, gender-neutral, grown-up, and work for couples, friends, family and groups.
- **Decided:** **Postcards** for the sweet slides and **Evidence** for the exposing slides. Evidence was redone to be calmer, with no red: a manila folder in the postcards' warm palette.
- **Round 5:** Evidence 3.0 rejected (too dull), Next Stop rejected (hard to read). Evidence 2.0 is the base. 2.1 keeps its energy, drops the red (teal, cocoa or apricot) and removes the clutter (clip, punched edge, serial numbers).
- **Earlier option 3 (now rejected):** "Next Stop": the year as a ride on a Lagos danfo, using the Nigerian typefaces Danfo and Tac One (Seyi Olusanya). Came out of the design research: 2026 is "imperfect by design" (handmade, tactile), and Lagos street lettering is having a cultural moment.

## Product rules (decided 2 Dec)

- A new conversation starts after **6+ hours** of silence.
- A double text means sending again after **30+ minutes** with no reply.
- Sleeping hours (**midnight–7am**) don't count toward reply time or "left on read".
- **Silenced (Focus mode) calls are not "ignored"**; only Missed and No-answer calls are.
- A call line sits under the **caller's** name, so the other person is the one who ignored it.

## Privacy rules

- The chat is processed and **deleted within minutes**; it's never saved to a database or written to logs.
- The bot asks for consent first ("Reply YES to make your wrap").
- **AI is opt-in.** It gets the computed numbers plus a **scrubbed, name-masked sample**, never the full chat.
- The Claude API doesn't train on API data. Link to the current policy on our privacy page.
- A gentle nudge: "This chat includes the other person's messages — check they're cool with you posting 😉"
- A plain-language privacy page (Nigeria's NDPA 2023 applies).

## Build roadmap

| # | Step | Status |
|---|---|---|
| 0 | Project folder, .gitignore, test chat | ✅ done |
| 1 | **Chat reader**: auto-detects date formats (D/M vs M/D, 12h/24h), hidden characters, multi-line messages, media/call/system lines | ✅ done |
| 2 | **Stats engine**: counts, reply times, starters, calls, deletes, heatmap, turning point | ✅ done (turning point later) |
| 3 | **Slides**: designs rendered to Status-sized images (1080×1920) | ✅ done: 11 slides × 2 themes, `node render.mjs` |
| 4 | **Meta developer account + test number** | ✅ app "Wrapped Bot", test number +1 555 176 2163, Hello World received 2 Dec |
| 5 | **Bot (`bot.mjs`)**: ✅ REAL bot replied on WhatsApp, 3 Dec (personal account). Fixes that got it working: (1) Meta is blocked on Eniola's internet, so the bot needs the **Windscribe desktop app** (whole Mac), not just the Chrome VPN; (2) the WhatsApp account had to be subscribed to the Wrapped Bot app (`POST /{WABA}/subscribed_apps`); (3) permanent system-user token; (4) .env needs WHATSAPP_TOKEN, PHONE_NUMBER_ID, VERIFY_TOKEN. Built OFFLINE first on 3 Dec (pretend WhatsApp: `OFFLINE=1 node bot.mjs` + `node simulate.mjs …`, chat shown in out/chat.html). Real WhatsApp testing paused: 2 tester accounts (main + new SIM) were put in review right after messaging the test number. Cause unknown; investigate before any real users. Flow: receive file → reader → stats → slides → send images back → delete | |
| 6 | **Guess-then-reveal** conversation in the bot | |
| 7 | **AI layer**: opt-in, scrubbed, titles, storylines, verdict | |
| 8 | Group chat mode + awards | |
| 9 | Multi-chat "Your WhatsApp Year" | |
| 10 | Merge both phones' exports | |
| 11 | Real phone number (Meta approval) + launch on Status | |
| 12 | ~~Website fallback~~ dropped (3 Dec): WhatsApp bot only | |

## Test data notes

- `private-chats/main-chat.txt`: 2 people, 5,163 messages, 7 Feb–2 Dec 2026, M/D/YY with a 24-hour clock. Includes calls, 129 disappearing-message toggles, 9+3 deletes, 32 edits, media captions on the same line as "image omitted", and fancy Unicode display names.
- First boyfriend chat (6 days only): DD/MM/YYYY with a 12-hour clock and a hidden narrow no-break space before AM/PM.
