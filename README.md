# Gym-Desk

## Database update

Before deploying this version, run `backend/db/migrations/001_membership_total_amount.sql`
against the PostgreSQL database. It records each membership's agreed plan price
and initializes existing memberships from their plan's current price. Historical
plan prices that were changed earlier cannot be recovered, so those existing
membership totals are estimates.