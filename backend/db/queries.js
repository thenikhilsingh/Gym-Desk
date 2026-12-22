const pool = require("../db/pool");

const getUserbyEmail = async (email) => {
  const user = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
  return user.rows[0];
};

const createUser = async (firstName, lastName, email, password) => {
  const user = await pool.query(
    `
    INSERT INTO users (first_name, last_name, email, password, is_admin)
    VALUES ($1, $2, $3, $4, TRUE)
    RETURNING id, email, is_admin
    `,
    [firstName, lastName, email, password],
  );
  return user.rows[0];
};

const updateUserPassword = async (userId, password) => {
  const result = await pool.query(
    "UPDATE users SET password=$1 WHERE id=$2 RETURNING id",
    [password, userId],
  );
  return result.rows[0];
};

const getUserbyEmailButWithoutPassword = async (email) => {
  const user = await pool.query(
    "SELECT id,first_name,last_name,email,is_admin,created_at FROM users WHERE email=$1",
    [email],
  );
  return user.rows[0];
};

const addPlan = async (
  ownerUserId,
  planName,
  duration,
  price,
  description,
  isActive,
) => {
  const create = await pool.query(
    `
    INSERT INTO plans (
      owner_user_id, plan_name, duration, price, description, is_active
    )
    VALUES($1,$2,$3,$4,$5,$6)
    RETURNING *
    `,
    [ownerUserId, planName, duration, price, description, isActive],
  );
  return create.rows[0];
};

const getAllPlans = async (ownerUserId) => {
  const plans = await pool.query(
    "SELECT * FROM plans WHERE owner_user_id=$1",
    [ownerUserId],
  );
  return plans.rows;
};

const getPlanStats = async (ownerUserId) => {
  const result = await pool.query(
    `
    SELECT
      MIN(price) AS lowest_price,
      MAX(duration) AS longest_duration
    FROM plans
    WHERE owner_user_id=$1;
  `,
    [ownerUserId],
  );

  return result.rows[0];
};

const editPlanById = async (
  planId,
  ownerUserId,
  planName,
  duration,
  price,
  description,
  isActive,
) => {
  const update = await pool.query(
    `
    UPDATE plans
    SET plan_name = COALESCE($3, plan_name),
  duration = COALESCE($4, duration),
  price = COALESCE($5, price),
  description = COALESCE($6, description),
  is_active = COALESCE($7, is_active),
    updated_at = CURRENT_TIMESTAMP
    WHERE id=$1 AND owner_user_id=$2
    RETURNING *
    `,
    [planId, ownerUserId, planName, duration, price, description, isActive],
  );
  return update.rows[0];
};

const getPlanById = async (planId, ownerUserId) => {
  const plan = await pool.query(
    "SELECT * FROM plans WHERE id=$1 AND owner_user_id=$2",
    [planId, ownerUserId],
  );
  return plan.rows[0];
};

const updateIsActiveToggle = async (planId, ownerUserId, isActive) => {
  const toggle = await pool.query(
    `
    UPDATE plans
    SET is_active=$3,
    updated_at=CURRENT_TIMESTAMP
    WHERE id=$1 AND owner_user_id=$2
    RETURNING *
    `,
    [planId, ownerUserId, isActive],
  );
  return toggle.rows[0];
};

const deletePlanById = async (planId, ownerUserId) => {
  const deletePlan = await pool.query(
    "DELETE FROM plans WHERE id=$1 AND owner_user_id=$2 RETURNING *",
    [planId, ownerUserId],
  );
  return deletePlan.rows[0];
};

const getMembers = async (ownerUserId) => {
  const members = await pool.query(
    "SELECT * FROM members WHERE owner_user_id=$1",
    [ownerUserId],
  );
  return members.rows;
};

const createMember = async (
  ownerUserId,
  firstName,
  lastName,
  phone,
  gender,
  dob,
  address,
  emergencyContactName,
  emergencyContactPhone,
  joinDate,
  height,
  weight,
  profileImageURL,
  profileImagePublicId,
) => {
  const member = await pool.query(
    `
     INSERT INTO members (owner_user_id, first_name, last_name, phone, gender, date_of_birth, address,emergency_contact_name, emergency_contact_phone, join_date, height, weight, profile_image_url,profile_image_public_id)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10, CURRENT_DATE),$11,$12,$13,$14)
    RETURNING *
    `,
    [
      ownerUserId,
      firstName,
      lastName,
      phone,
      gender,
      dob,
      address,
      emergencyContactName,
      emergencyContactPhone,
      joinDate,
      height,
      weight,
      profileImageURL,
      profileImagePublicId,
    ],
  );
  return member.rows[0];
};

const createMemberWithMembership = async (
  ownerUserId,
  memberData,
  membershipData,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const memberResult = await client.query(
      `
      INSERT INTO members (
        owner_user_id, first_name, last_name, phone, gender, date_of_birth, address,
        emergency_contact_name, emergency_contact_phone, join_date,
        height, weight, profile_image_url, profile_image_public_id
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        COALESCE($10, CURRENT_DATE), $11, $12, $13, $14
      )
      RETURNING *
      `,
      [
        ownerUserId,
        memberData.firstName,
        memberData.lastName,
        memberData.phone,
        memberData.gender,
        memberData.dob,
        memberData.address,
        memberData.emergencyContactName,
        memberData.emergencyContactPhone,
        memberData.joinDate,
        memberData.height,
        memberData.weight,
        memberData.profileImageURL,
        memberData.profileImagePublicId,
      ],
    );
    const member = memberResult.rows[0];

    const membershipResult = await client.query(
      `
      INSERT INTO member_memberships (
        owner_user_id, member_id, plan_id, start_date, end_date, total_amount,
        amount_paid, payment_status, notes
      )
      SELECT
        $1, $2, $3, $4,
        ($4::date + make_interval(months => $5))::date,
        $6, $7, $8, $9
      WHERE EXISTS (
        SELECT 1 FROM plans WHERE id=$3 AND owner_user_id=$1
      )
      RETURNING *
      `,
      [
        ownerUserId,
        member.id,
        membershipData.planId,
        membershipData.startDate,
        membershipData.duration,
        membershipData.totalAmount,
        membershipData.amountPaid,
        membershipData.paymentStatus,
        membershipData.notes,
      ],
    );
    if (!membershipResult.rows[0]) {
      throw new Error("Selected plan is no longer available for this account.");
    }

    await client.query("COMMIT");
    return { member, membership: membershipResult.rows[0] };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const updateMemberById = async (
  memberId,
  ownerUserId,
  firstName,
  lastName,
  phone,
  gender,
  dob,
  address,
  emergencyContactName,
  emergencyContactPhone,
  joinDate,
  height,
  weight,
  profileImageURL,
  profileImagePublicId,
  dobProvided,
  heightProvided,
  weightProvided,
) => {
  const updatedMember = await pool.query(
    `
    UPDATE members
    SET first_name = COALESCE($2, first_name),
last_name = COALESCE($3, last_name),
phone = COALESCE($4, phone),
gender = COALESCE($5, gender),
date_of_birth = CASE WHEN $15 THEN $6 ELSE date_of_birth END,
address = COALESCE($7, address),
emergency_contact_name = COALESCE($8, emergency_contact_name),
emergency_contact_phone = COALESCE($9, emergency_contact_phone),
join_date = COALESCE($10, join_date),
height = CASE WHEN $16 THEN $11 ELSE height END,
weight = CASE WHEN $17 THEN $12 ELSE weight END,
profile_image_url = COALESCE($13, profile_image_url),
profile_image_public_id = COALESCE($14, profile_image_public_id),
updated_at=CURRENT_TIMESTAMP
WHERE id=$1 AND owner_user_id=$18 RETURNING *
    `,
    [
      memberId,
      firstName,
      lastName,
      phone,
      gender,
      dob,
      address,
      emergencyContactName,
      emergencyContactPhone,
      joinDate,
      height,
      weight,
      profileImageURL,
      profileImagePublicId,
      dobProvided,
      heightProvided,
      weightProvided,
      ownerUserId,
    ],
  );
  return updatedMember.rows[0];
};

const getMemberById = async (memberId, ownerUserId) => {
  const member = await pool.query(
    "SELECT * FROM members WHERE id=$1 AND owner_user_id=$2",
    [memberId, ownerUserId],
  );
  return member.rows[0];
};

const deleteMemberById = async (memberId, ownerUserId) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const memberResult = await client.query(
      "SELECT * FROM members WHERE id=$1 AND owner_user_id=$2 FOR UPDATE",
      [memberId, ownerUserId],
    );
    if (!memberResult.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      "DELETE FROM member_memberships WHERE member_id=$1 AND owner_user_id=$2",
      [memberId, ownerUserId],
    );
    const deletedMember = await client.query(
      "DELETE FROM members WHERE id=$1 AND owner_user_id=$2 RETURNING *",
      [memberId, ownerUserId],
    );

    await client.query("COMMIT");
    return deletedMember.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getAllMemberships = async (ownerUserId) => {
  const memberships = await pool.query(
    `
    SELECT member_memberships.*,
    members.first_name AS memberFirstName,
    members.last_name AS memberLastName,
    plans.plan_name AS planName
    FROM member_memberships
    JOIN members ON member_memberships.member_id=members.id
    JOIN plans ON member_memberships.plan_id=plans.id
    WHERE member_memberships.owner_user_id=$1
    AND members.owner_user_id=$1
    AND plans.owner_user_id=$1
    `,
    [ownerUserId],
  );
  return memberships.rows;
};

const Addmembership = async (
  ownerUserId,
  memberId,
  planId,
  startDate,
  endDate,
  totalAmount,
  amountPaid,
  paymentStatus,
  notes,
) => {
  const membership = await pool.query(
    `
    INSERT INTO member_memberships (
      owner_user_id, member_id, plan_id, start_date, end_date, total_amount,
      amount_paid, payment_status, notes
    )
    SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9
    WHERE EXISTS (
      SELECT 1 FROM members WHERE id=$2 AND owner_user_id=$1
    )
    AND EXISTS (
      SELECT 1 FROM plans WHERE id=$3 AND owner_user_id=$1
    )
    RETURNING *
    `,
    [
      ownerUserId,
      memberId,
      planId,
      startDate,
      endDate,
      totalAmount,
      amountPaid,
      paymentStatus,
      notes,
    ],
  );
  return membership.rows[0];
};

const getActiveMembershipByMemberId = async (memberId, ownerUserId) => {
  const activeMembership = await pool.query(
    `
SELECT *
FROM member_memberships
WHERE member_id = $1
AND owner_user_id = $2
AND is_cancelled = FALSE
AND end_date >= CURRENT_DATE;
    `,
    [memberId, ownerUserId],
  );
  return activeMembership.rows[0];
};

const getMemberOfTheMembershipById = async (membershipId, ownerUserId) => {
  const member = await pool.query(
    "SELECT member_id FROM member_memberships WHERE id=$1 AND owner_user_id=$2",
    [membershipId, ownerUserId],
  );
  return member.rows[0];
};

const getStartDateOfTheMembershipById = async (membershipId, ownerUserId) => {
  const startDate = await pool.query(
    "SELECT start_date FROM member_memberships WHERE id=$1 AND owner_user_id=$2",
    [membershipId, ownerUserId],
  );
  return startDate.rows[0];
};

const updateMembershipById = async (
  membershipId,
  ownerUserId,
  memberId,
  planId,
  startDate,
  endDate,
  totalAmount,
  amountPaid,
  paymentStatus,
  notes,
) => {
  const membership = await pool.query(
    `
    UPDATE member_memberships
    SET member_id = COALESCE($2, member_id),
    plan_id=COALESCE($3, plan_id),
    start_date=COALESCE($4, start_date),
    end_date=COALESCE($5, end_date),
    total_amount=COALESCE($6, total_amount),
    amount_paid=COALESCE($7, amount_paid),
    payment_status=COALESCE($8, payment_status),
    notes=COALESCE($9, notes),
    updated_at=CURRENT_TIMESTAMP
    WHERE id=$1 AND owner_user_id=$10 RETURNING *
    `,
    [
      membershipId,
      memberId,
      planId,
      startDate,
      endDate,
      totalAmount,
      amountPaid,
      paymentStatus,
      notes,
      ownerUserId,
    ],
  );
  return membership.rows[0];
};

const getMembershipById = async (membershipId, ownerUserId) => {
  const membership = await pool.query(
    "SELECT * FROM member_memberships WHERE id=$1 AND owner_user_id=$2",
    [membershipId, ownerUserId],
  );
  return membership.rows[0];
};

const cancelMembershipById = async (membershipId, ownerUserId) => {
  const membership = await pool.query(
    `
    UPDATE member_memberships
    SET is_cancelled=true,
    updated_at=CURRENT_TIMESTAMP
    WHERE id=$1 AND owner_user_id=$2 RETURNING *
    `,
    [membershipId, ownerUserId],
  );
  return membership.rows[0];
};

const getMembersModuleStatsValues = async (ownerUserId) => {
  const activeMembers = await pool.query(
    `
SELECT COUNT(*) AS active_members
FROM member_memberships
WHERE owner_user_id=$1
AND is_cancelled = FALSE
AND end_date >= CURRENT_DATE;
    `,
    [ownerUserId],
  );

  const expiredMembers = await pool.query(
    `
SELECT COUNT(*) AS expired_members
FROM member_memberships
WHERE owner_user_id=$1
AND is_cancelled = FALSE
AND end_date < CURRENT_DATE;
  `,
    [ownerUserId],
  );
  return {
    totalActiveMembers: activeMembers.rows[0],
    totalexpiredMembers: expiredMembers.rows[0],
  };
};

const getMembershipsModuleStatsValue = async (ownerUserId) => {
  const activeMembership = await pool.query(
    `
SELECT COUNT(*) AS active_memberships
FROM member_memberships
WHERE owner_user_id=$1
AND is_cancelled = FALSE
AND end_date >= CURRENT_DATE;
    `,
    [ownerUserId],
  );
  const expiredMemberships = await pool.query(
    `
SELECT COUNT(*) AS expired_memberships
FROM member_memberships
WHERE owner_user_id=$1
AND is_cancelled = FALSE
AND end_date < CURRENT_DATE;
  `,
    [ownerUserId],
  );
  const totalRevenue = await pool.query(
    `
SELECT COALESCE(SUM(amount_paid), 0) AS total_revenue
FROM member_memberships
WHERE owner_user_id=$1
AND payment_status = 'Paid';
    `,
    [ownerUserId],
  );
  return {
    totalActiveMemberships: Number(activeMembership.rows[0].active_memberships),
    totalExpiredMemberships: Number(
      expiredMemberships.rows[0].expired_memberships,
    ),
    totalRevenue: Number(totalRevenue.rows[0].total_revenue),
  };
};

module.exports = {
  getUserbyEmail,
  createUser,
  updateUserPassword,
  getUserbyEmailButWithoutPassword,
  addPlan,
  getAllPlans,
  getPlanStats,
  editPlanById,
  getPlanById,
  updateIsActiveToggle,
  deletePlanById,
  getMembers,
  createMember,
  createMemberWithMembership,
  updateMemberById,
  getMemberById,
  deleteMemberById,
  getAllMemberships,
  Addmembership,
  getActiveMembershipByMemberId,
  getMemberOfTheMembershipById,
  getStartDateOfTheMembershipById,
  updateMembershipById,
  getMembershipById,
  cancelMembershipById,
  getMembersModuleStatsValues,
  getMembershipsModuleStatsValue,
};
