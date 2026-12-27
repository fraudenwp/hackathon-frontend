# ResAI Frontend

Web app for ResAI, a study companion you talk to. Upload your notes, start a
call and ask questions out loud.

> **Hackathon project.** Built in February 2026 for a hackathon and left mostly
> as it was at the deadline.

It needs the API from [hackathon-backend](https://github.com/fraudenwp/hackathon-backend).
The interface is in Turkish.

## Pages

| Route | |
|---|---|
| `/auth/sign-in`, `/auth/sign-up` | Login and registration |
| `/dashboard` | The call: a voice orb, live transcript and a panel for generated images |
| `/dashboard/agents` | Create agents, change their settings, read their conversations |
| `/dashboard/documents` | Upload documents and follow their processing |
| `/dashboard/conversations` | Past conversations |
| `/dashboard/analytics` | Usage statistics |

## Stack

Next.js 16 (App Router), React 19, TypeScript, MUI 7, `livekit-client` for the
call, BlockNote as the text editor, SWR, Zod.

## Running locally

Create `.env.local`:

```
NEXT_PUBLIC_SERVER_URL=http://localhost:8004
NEXT_PUBLIC_HOST_API=http://localhost:8004
```

Then:

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000 and allow the microphone when you start a call.

`NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_ASSET_URL` and `NEXT_PUBLIC_BASE_PATH` are
also read, and can stay empty for local work.
