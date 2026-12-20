const {
  getAllMemberships,
  getPlanById,
  getMemberById,
  Addmembership,
  getActiveMembershipByMemberId,
  getStartDateOfTheMembershipById,
  getMembershipById,
  updateMembershipById,
  cancelMembershipById,
  getMembershipsModuleStatsValue,
} = require("../db/queries");
const { getMembershipPaymentStatus } = require("../utils/membershipPayments");

const getMemberships = async (req, res) => {
  try {
    const memberships = await getAllMemberships(req.userId);
    return res
      .status(200)
      .json({ message: "memberships fetched successfully", memberships });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const insertMembership = async (req, res) => {
  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        message: "Only admins are allowed.",
      });
    }

    const { memberId, planId, startDate, amountPaid, notes } = req.body;

    const member = await getMemberById(memberId, req.userId);
    if (!member) {
      return res.status(400).json({ message: "Select a valid member." });
    }

    const existingMembership = await getActiveMembershipByMemberId(
      memberId,
      req.userId,
    );
    if (existingMembership) {
      return res.status(400).json({
        message: "This member already has an active membership.",
      });
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedStartDate = new Date(startDate);
    if (selectedStartDate < today) {
      return res.status(400).json({
        message: "Start date cannot be in the past.",
      });
    }

    const plan = await getPlanById(planId, req.userId);
    if (!plan) {
      return res.status(400).json({ message: "Select a valid plan" });
    }
    const paidAmount = Number(amountPaid);
    const totalAmount = Number(plan.price);
    if (
      !Number.isFinite(paidAmount) ||
      paidAmount < 0 ||
      !Number.isFinite(totalAmount) ||
      paidAmount > totalAmount
    ) {
      return res.status(400).json({
        message: "Amount paid must be between zero and the plan price.",
      });
    }
    const planDuration = plan.duration;
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + planDuration);

    const membership = await Addmembership(
      req.userId,
      memberId,
      planId,
      startDate,
      endDate,
      totalAmount,
      paidAmount,
      getMembershipPaymentStatus(totalAmount, paidAmount),
      notes,
    );
    if (!membership) {
      return res.status(400).json({
        message: "Select a valid member and plan.",
      });
    }
    return res
      .status(201)
      .json({ message: "membership created successfully", membership });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const editMembership = async (req, res) => {
  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        message: "Only admins are allowed.",
      });
    }
    const { memberId, planId, startDate, amountPaid, notes } = req.body;
    const { membershipId } = req.params;

    const existingMembership = await getMembershipById(
      membershipId,
      req.userId,
    );
    if (!existingMembership) {
      return res.status(404).json({ message: "Membership not found." });
    }
    if (existingMembership.member_id !== Number(memberId)) {
      return res.status(400).json({
        message: "member can't be edited",
      });
    }

    const prevStartDate = await getStartDateOfTheMembershipById(
      membershipId,
      req.userId,
    );
    const dbDate = new Date(prevStartDate.start_date)
      .toISOString()
      .split("T")[0];
    if (dbDate !== startDate) {
      return res.status(400).json({
        message: "start date can't be edited",
      });
    }

    const plan = await getPlanById(planId, req.userId);
    if (!plan) {
      return res.status(400).json({ message: "Select a valid plan" });
    }
    const paidAmount = Number(amountPaid);
    const totalAmount =
      Number(existingMembership.plan_id) === Number(planId)
        ? Number(existingMembership.total_amount)
        : Number(plan.price);
    if (
      !Number.isFinite(paidAmount) ||
      paidAmount < 0 ||
      !Number.isFinite(totalAmount) ||
      paidAmount > totalAmount
    ) {
      return res.status(400).json({
        message: "Amount paid must be between zero and the plan price.",
      });
    }
    const planDuration = plan.duration;
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + planDuration);

    const membership = await updateMembershipById(
      membershipId,
      req.userId,
      memberId,
      planId,
      startDate,
      endDate,
      totalAmount,
      paidAmount,
      getMembershipPaymentStatus(totalAmount, paidAmount),
      notes,
    );
    return res
      .status(200)
      .json({ message: "membership updated successfully", membership });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const getTheMembership = async (req, res) => {
  try {
    const { membershipId } = req.params;
    const membership = await getMembershipById(membershipId, req.userId);
    if (!membership) {
      return res.status(404).json({ message: "Membership not found." });
    }
    return res
      .status(200)
      .json({ message: "membership fetched successfully", membership });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const cancelMembership = async (req, res) => {
  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        message: "Only admins are allowed.",
      });
    }
    const { membershipId } = req.params;

    const existingMembership = await getMembershipById(
      membershipId,
      req.userId,
    );
    if (!existingMembership) {
      return res.status(404).json({
        success: false,
        message: "Membership not found.",
      });
    }
    if (existingMembership.is_cancelled) {
      return res.status(400).json({
        success: false,
        message: "Membership is already cancelled.",
      });
    }

    const membership = await cancelMembershipById(membershipId, req.userId);
    return res
      .status(200)
      .json({ message: "membership cancelled successfully", membership });
  } catch (error) {
    console.log(error);
  }
};

const getMembershipStats = async (req, res) => {
  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        message: "Only admins are allowed.",
      });
    }

    const stats = await getMembershipsModuleStatsValue(req.userId);

    return res.status(200).json({
      ...stats,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  getMemberships,
  insertMembership,
  editMembership,
  getTheMembership,
  cancelMembership,
  getMembershipStats,
};
