const {
  getMembers,
  createMember,
  updateMemberById,
  getMemberById,
  deleteMemberById,
  getMembersModuleStatsValues,
  getPlanById,
  createMemberWithMembership,
} = require("../db/queries");
const { uploadOnCloudinary, cloudinary } = require("../utils/cloudinary");
const { getMembershipPaymentStatus } = require("../utils/membershipPayments");

const emptyToNull = (value) =>
  typeof value === "string" &&
  (value.trim() === "" || value.trim().toLowerCase() === "null")
    ? null
    : value;

const getAllMembers = async (req, res) => {
  try {
    const allMembers = await getMembers(req.userId);
    return res
      .status(200)
      .json({ message: "members fetched successfully", allMembers });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const addMember = async (req, res) => {
  let uploadedImagePublicId;

  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        message: "Only admins are allowed.",
      });
    }
    const {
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
      planId,
      startDate,
      amountPaid,
      notes,
    } = req.body;

    let selectedPlan = null;
    if (planId) {
      selectedPlan = await getPlanById(planId, req.userId);
      if (!selectedPlan || !selectedPlan.is_active) {
        return res.status(400).json({
          message: "Select an active membership plan.",
        });
      }

      const start = new Date(`${startDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const paidAmount = Number(amountPaid);
      const totalAmount = Number(selectedPlan.price);
      if (
        !startDate ||
        Number.isNaN(start.getTime()) ||
        start < today ||
        !Number.isFinite(paidAmount) ||
        paidAmount < 0 ||
        !Number.isFinite(totalAmount) ||
        paidAmount > totalAmount
      ) {
        return res.status(400).json({
          message: "Enter valid membership dates and payment details.",
        });
      }
    }

    const localPath = req.file?.path;
    if (!localPath) {
      return res.status(400).json({
        message: "Please upload a file",
      });
    }

    const uploadedFile = await uploadOnCloudinary(localPath);
    if (!uploadedFile) {
      return res.status(400).json({
        message: "Upload failed",
      });
    }

    const profileImageURL = uploadedFile.secure_url;
    const profileImagePublicId = uploadedFile.public_id;
    uploadedImagePublicId = profileImagePublicId;

    const memberData = {
      firstName,
      lastName,
      phone,
      gender,
      dob: emptyToNull(dob),
      address,
      emergencyContactName,
      emergencyContactPhone,
      joinDate: emptyToNull(joinDate),
      height: emptyToNull(height),
      weight: emptyToNull(weight),
      profileImageURL,
      profileImagePublicId,
    };

    if (selectedPlan) {
      const totalAmount = Number(selectedPlan.price);
      const paidAmount = Number(amountPaid);
      const result = await createMemberWithMembership(req.userId, memberData, {
        planId: selectedPlan.id,
        duration: selectedPlan.duration,
        startDate,
        totalAmount,
        amountPaid: paidAmount,
        paymentStatus: getMembershipPaymentStatus(totalAmount, paidAmount),
        notes: emptyToNull(notes),
      });

      uploadedImagePublicId = null;
      return res.status(201).json({
        message: "member and membership added successfully",
        member: result.member,
        membership: result.membership,
      });
    }

    const member = await createMember(
      req.userId,
      firstName,
      lastName,
      phone,
      gender,
      emptyToNull(dob),
      address,
      emergencyContactName,
      emergencyContactPhone,
      emptyToNull(joinDate),
      emptyToNull(height),
      emptyToNull(weight),
      profileImageURL,
      profileImagePublicId,
    );

    uploadedImagePublicId = null;
    return res
      .status(201)
      .json({ message: "member added successfully", member });
  } catch (error) {
    console.log(error);
    if (uploadedImagePublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedImagePublicId);
      } catch (cleanupError) {
        console.error(
          "Could not delete the uploaded image after member creation failed.",
          cleanupError,
        );
      }
    }
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const editMember = async (req, res) => {
  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        message: "Only admins are allowed.",
      });
    }

    const {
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
    } = req.body;
    const { memberId } = req.params;

    const member = await getMemberById(memberId, req.userId);
    if (!member) {
      return res.status(404).json({
        message: "Member not found",
      });
    }

    let profileImageURL = null;
    let profileImagePublicId = null;
    let previousProfileImagePublicId = null;
    const localPath = req.file?.path;
    if (localPath) {
      const uploadedFile = await uploadOnCloudinary(localPath);
      if (!uploadedFile) {
        return res.status(400).json({
          message: "Upload failed",
        });
      }
      previousProfileImagePublicId = member.profile_image_public_id;
      profileImageURL = uploadedFile.secure_url;
      profileImagePublicId = uploadedFile.public_id;
    }

    const updateMember = await updateMemberById(
      memberId,
      req.userId,
      firstName ?? null,
      lastName ?? null,
      phone ?? null,
      gender ?? null,
      emptyToNull(dob),
      address ?? null,
      emergencyContactName ?? null,
      emergencyContactPhone ?? null,
      emptyToNull(joinDate),
      emptyToNull(height),
      emptyToNull(weight),
      profileImageURL ?? null,
      profileImagePublicId ?? null,
      Object.prototype.hasOwnProperty.call(req.body, "dob"),
      Object.prototype.hasOwnProperty.call(req.body, "height"),
      Object.prototype.hasOwnProperty.call(req.body, "weight"),
    );

    if (previousProfileImagePublicId) {
      try {
        await cloudinary.uploader.destroy(previousProfileImagePublicId);
      } catch (error) {
        console.error(
          `Member ${memberId} was updated, but its previous profile image could not be deleted.`,
          error,
        );
      }
    }

    return res
      .status(200)
      .json({ message: "member updated successfully", updateMember });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const getMemberDetails = async (req, res) => {
  try {
    const { memberId } = req.params;
    const member = await getMemberById(memberId, req.userId);
    if (!member) {
      return res.status(404).json({
        message: "Member not found",
      });
    }
    return res
      .status(200)
      .json({ message: "member fetched successfully", member });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const deleteMember = async (req, res) => {
  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        message: "Only admins are allowed.",
      });
    }
    const { memberId } = req.params;
    const member = await getMemberById(memberId, req.userId);
    if (!member) {
      return res.status(404).json({
        message: "Member not found",
      });
    }

    const deletedMember = await deleteMemberById(memberId, req.userId);
    if (!deletedMember) {
      return res.status(404).json({
        message: "Member not found",
      });
    }

    let profileImageWarning;
    if (deletedMember.profile_image_public_id) {
      try {
        await cloudinary.uploader.destroy(
          deletedMember.profile_image_public_id,
        );
      } catch (cleanupError) {
        console.error(
          "Member and memberships were deleted, but the profile image cleanup failed.",
          cleanupError,
        );
        profileImageWarning =
          "The member and memberships were deleted, but the profile image could not be removed.";
      }
    }
    return res
      .status(200)
      .json({
        message: "member and associated memberships deleted successfully",
        deletedMember,
        warning: profileImageWarning,
      });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const getMembersStats = async (req, res) => {
  try {
    if (!req.user.is_admin) {
      return res.status(403).json({
        success: false,
        message: "Only admins are allowed.",
      });
    }

    const stats = await getMembersModuleStatsValues(req.userId);

    return res.status(200).json({
      success: true,
      totalActiveMembers: Number(stats.totalActiveMembers.active_members),
      totalExpiredMembers: Number(stats.totalexpiredMembers.expired_members),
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
  getAllMembers,
  addMember,
  editMember,
  getMemberDetails,
  deleteMember,
  getMembersStats,
};
