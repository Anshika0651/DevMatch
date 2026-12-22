This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the GitHub OAuth credentials for the `http://localhost:3000` callback, a long random `NEXTAUTH_SECRET`, and your MongoDB Atlas connection string. Keep `.env.local` private.
2. Install dependencies with `npm install`.
3. Start the app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

Sign in with GitHub to sync your developer profile. MongoDB and GitHub OAuth credentials are required at runtime; the production build does not connect to MongoDB.

To enable AI matching, set `AI_PROVIDER=openai` and `OPENAI_API_KEY` in `.env.local`. The optional `EMBEDDING_MODEL`, `LLM_MODEL`, `MATCH_RULE_WEIGHT`, and `MATCH_INTEREST_WEIGHT` values have working defaults documented in `.env.example`. Without an API key, matching and browse results use the rule-based score.

### Demo developers

With Node.js 22.6 or newer and `MONGODB_URI` set in `.env.local`, run `npm run seed` to idempotently add 20 demo developers to the `devMatch` database. Run `npm run seed:clear` to remove only those seeded profiles.

### Phase 2 features

- Accepted connections can message each other from `/messages`; conversations refresh every few seconds.
- Create an open team at `/hackathons`, list required skills, and invite ranked developers with a connection request.
- The navbar shows unread connection and message notifications.
- The dashboard profile editor stores goals, preferred roles, availability, and an IANA timezone. Timezone overlap adds a small matching bonus.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
