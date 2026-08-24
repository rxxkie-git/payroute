#!/bin/sh

# Run db push
npx prisma db push --accept-data-loss

# Seed database (we can just run seed if we want, or create a script that only seeds if empty)
# Actually `prisma seed` will skip if user exists, so it's safe to run.
npm run seed

# Start server
npm start
