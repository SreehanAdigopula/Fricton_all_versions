# Friction

Friction is a hand-drawn adaptive focus app for students. It combines a focus timer, distraction and break tracking, pet progress, study media, and a thought parking lot.

## Features

- Local browser storage with no login required.
- Adaptive focus timer with persisted break/resume controls that reacts to completions, distractions, breaks, and failed sessions.
- Pet buddy with five growth levels and a stress and downgrade ladder.
- Generated study audio, shareable Spotify playlist embeds, original third-party YouTube picks, and checked custom YouTube music links. YouTube links open on YouTube.
- Thought Parking Lot with separate sections for distractions, to-do tasks, and custom lists. Start Focus from a to-do or choose to turn it into a linked system.
- A browser-local System Builder with Full, Reduced, and Survival plans. Start linked Focus sessions, check off core actions, and review completed plans and sessions.
- App Rules and Policies pages written in plain language.

## Run Locally

From the project folder, start the preview server that serves only public app files:

```bash
node tests/server.mjs
```

Then open the matching local address:

```text
http://127.0.0.1:4173/friction_html.html
```

Stop the preview server with Ctrl+C when you finish.

Select **System Builder** in the main navigation or Focus panel to open it in the app. Regular sessions earn completion progress after the full countdown. System and To-Do sessions can be marked complete when their action is done.

Checks for custom YouTube videos and playlists require a server-side `YOUTUBE_API_KEY` from a Google Cloud project with YouTube Data API v3 enabled. Curated picks work independently of the key. Friction keeps previously saved custom links when the checker is unavailable and asks you to try again. Never place the key in browser code or commit it. The local preview uses the same `/api/validate-playlist` handler as Vercel.

## Notes

This is a student-project MVP. Progress is saved in the current browser only, so clearing site data or switching devices will not carry progress over.
