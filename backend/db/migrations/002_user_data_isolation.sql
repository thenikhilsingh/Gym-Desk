BEGIN;

ALTER TABLE plans
  ADD COLUMN IF NOT EXISTS owner_user_id INTEGER REFERENCES users(id);
ALTER TABLE members
  ADD COLUMN IF NOT EXISTS owner_user_id INTEGER REFERENCES users(id);
ALTER TABLE member_memberships
  ADD COLUMN IF NOT EXISTS owner_user_id INTEGER REFERENCES users(id);

DO $$
DECLARE
  legacy_owner_id users.id%TYPE;
BEGIN
  SELECT id
  INTO legacy_owner_id
  FROM users
  WHERE is_admin = TRUE
  ORDER BY created_at ASC NULLS LAST, id ASC
  LIMIT 1;

  IF legacy_owner_id IS NULL THEN
    RAISE EXCEPTION 'Cannot assign existing gym data: no admin account exists.';
  END IF;

  UPDATE plans
  SET owner_user_id = legacy_owner_id
  WHERE owner_user_id IS NULL;

  UPDATE members
  SET owner_user_id = legacy_owner_id
  WHERE owner_user_id IS NULL;

  UPDATE member_memberships
  SET owner_user_id = legacy_owner_id
  WHERE owner_user_id IS NULL;
END;
$$;

ALTER TABLE plans
  ALTER COLUMN owner_user_id SET NOT NULL;
ALTER TABLE members
  ALTER COLUMN owner_user_id SET NOT NULL;
ALTER TABLE member_memberships
  ALTER COLUMN owner_user_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS plans_owner_user_id_idx
  ON plans(owner_user_id);
CREATE INDEX IF NOT EXISTS members_owner_user_id_idx
  ON members(owner_user_id);
CREATE INDEX IF NOT EXISTS member_memberships_owner_user_id_idx
  ON member_memberships(owner_user_id);

COMMIT;
