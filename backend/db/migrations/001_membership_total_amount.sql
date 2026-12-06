ALTER TABLE member_memberships
ADD COLUMN IF NOT EXISTS total_amount NUMERIC;

UPDATE member_memberships AS membership
SET total_amount = plan.price
FROM plans AS plan
WHERE membership.plan_id = plan.id
  AND membership.total_amount IS NULL;

ALTER TABLE member_memberships
ALTER COLUMN total_amount SET NOT NULL;
