# Gym-Desk

## Database update

Before deploying this version, run `backend/db/migrations/001_membership_total_amount.sql`
against the PostgreSQL database. It records each membership's agreed plan price
and initializes existing memberships from their plan's current price. Historical
plan prices that were changed earlier cannot be recovered, so those existing
membership totals are estimates.

After that, run `backend/db/migrations/002_user_data_isolation.sql`. It assigns
existing plans, members, and memberships to the oldest admin account; new
accounts can only access records they own.

## Administrator signup

The app's `/signup` page creates administrator accounts. To enable it, set
`ADMIN_SIGNUP_KEY` in `backend/.env` to a strong, randomly generated secret and
provide that key in the signup form. Keep the key private: anyone who knows it
can create an administrator account. Leave it unset to disable signup.