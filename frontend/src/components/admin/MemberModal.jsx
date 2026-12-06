import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import useAxios from "../../hooks/useAxios";
import { toast } from "react-toastify";
import useFormatDate from "../../hooks/useFormatDate";
import { getMembershipPaymentSummary } from "../../utils/membershipPayments";

const getLocalDateString = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const createInitialPayload = () => ({
  firstName: "",
  lastName: "",
  phone: "",
  gender: "",
  dob: "",
  address: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  joinDate: "",
  height: "",
  weight: "",
  profileImage: null,
  planId: "",
  membershipStartDate: getLocalDateString(),
  amountPaid: 0,
  paidInFull: true,
  membershipNotes: "",
});

export default function MemberModal({
  openMemberModal,
  closeModal,
  isEdit,
  getMembers,
  selectedMember,
  getMemberStats,
  getMemberships,
}) {
  const api = useAxios();
  const { formatDate } = useFormatDate();
  const videoRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [payload, setPayload] = useState(createInitialPayload);
  const [memberDetails, setMemberDetails] = useState({});
  const [loading, setLoading] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [availablePlans, setAvailablePlans] = useState([]);

  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }

    return () => {
      cameraStream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraStream]);

  const stopCamera = () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
  };

  const openCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      setCameraStream(stream);
    } catch (error) {
      console.error("Could not open member photo camera:", error);
      toast.error("Camera access failed. Allow camera permission or choose an image.");
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) {
      toast.error("Camera is not ready yet.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      toast.error("Could not capture the photo.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error("Could not capture the photo.");
          return;
        }

        setPayload((currentPayload) => ({
          ...currentPayload,
          profileImage: new File([blob], `member-${Date.now()}.jpg`, {
            type: blob.type,
          }),
        }));
        stopCamera();
      },
      "image/jpeg",
      0.9,
    );
  };

  const handleClose = () => {
    stopCamera();
    closeModal();
    setPayload(createInitialPayload());
  };

  useEffect(() => {
    if (!openMemberModal || isEdit) return;

    const getAvailablePlans = async () => {
      try {
        const response = await api.get("/api/plans");
        setAvailablePlans(
          response.data.plans.filter((plan) => plan.is_active),
        );
      } catch (error) {
        console.error("Unable to load plans for member creation.", error);
        toast.error("Unable to load membership plans.");
      }
    };

    getAvailablePlans();
  }, [isEdit, openMemberModal]);
  const getMemberDetails = async () => {
    try {
      const response = await api.get(`/api/members/${selectedMember}`);
      const member = response.data.member;
      setMemberDetails(member);
      setPayload({
        ...payload,
        firstName: member.first_name,
        lastName: member.last_name,
        phone: member.phone,
        gender: member.gender,
        dob: formatDate(member.date_of_birth, "input"),
        address: member.address,
        emergencyContactName: member.emergency_contact_name,
        emergencyContactPhone: member.emergency_contact_phone,
        joinDate: formatDate(member.join_date, "input"),
        height: member.height,
        weight: member.weight,
      });
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (isEdit && openMemberModal && selectedMember) {
      getMemberDetails();
    }
  }, [isEdit, openMemberModal, selectedMember]);

  const handleChange = (e) => {
    const { name, value, type, files } = e.target;
    if (name === "planId") {
      const selectedPlan = availablePlans.find(
        (plan) => String(plan.id) === value,
      );
      setPayload((current) => ({
        ...current,
        planId: value,
        amountPaid: selectedPlan ? Number(selectedPlan.price) : 0,
        paidInFull: true,
      }));
      return;
    }

    if (name === "paidInFull") {
      const selectedPlan = availablePlans.find(
        (plan) => String(plan.id) === payload.planId,
      );
      setPayload((current) => ({
        ...current,
        paidInFull: e.target.checked,
        amountPaid: e.target.checked ? Number(selectedPlan?.price || 0) : 0,
      }));
      return;
    }

    if (name === "amountPaid") {
      const selectedPlan = availablePlans.find(
        (plan) => String(plan.id) === payload.planId,
      );
      const amountPaid = value === "" ? "" : Number(value);
      const paidInFull =
        selectedPlan && amountPaid !== ""
          ? amountPaid >= Number(selectedPlan.price)
          : false;
      setPayload((current) => ({
        ...current,
        amountPaid: paidInFull ? Number(selectedPlan.price) : amountPaid,
        paidInFull,
      }));
      return;
    }

    setPayload((current) => ({
      ...current,
      [name]:
        type === "number"
          ? value === ""
            ? ""
            : Number(value)
          : type === "file"
            ? files[0]
            : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      const appendField = (name, value) =>
        formData.append(name, value ?? "");
      appendField("firstName", payload.firstName);
      appendField("lastName", payload.lastName);
      appendField("phone", payload.phone);
      appendField("gender", payload.gender);
      appendField("dob", payload.dob);
      appendField("address", payload.address);
      appendField("emergencyContactName", payload.emergencyContactName);
      appendField("emergencyContactPhone", payload.emergencyContactPhone);
      appendField("joinDate", payload.joinDate);
      appendField("height", payload.height);
      appendField("weight", payload.weight);
      if (!isEdit && payload.planId) {
        appendField("planId", payload.planId);
        appendField("startDate", payload.membershipStartDate);
        appendField("amountPaid", payload.amountPaid);
        appendField("notes", payload.membershipNotes);
      }
      if (payload.profileImage) {
        formData.append("profileImage", payload.profileImage);
      }
      if (isEdit) {
        const response = await api.patch(
          `/api/members/edit/${selectedMember}`,
          formData,
        );
        if (response.status === 200) {
          getMembers();
          getMemberStats();
          handleClose();
          toast.success(
            response?.data?.message || "Member updated Successfully!",
          );
        }
      } else {
        const response = await api.post("/api/members/add", formData);
        if (response.status === 201) {
          getMembers();
          getMemberStats();
          getMemberships?.();
          handleClose();
          toast.success(
            response?.data?.message ||
              (payload.planId
                ? "Member and membership added successfully."
                : "Member added Successfully!"),
          );
        }
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || "Something went wrong!");
    } finally {
      setLoading(false);
    }
  };

  const selectedPlan = availablePlans.find(
    (plan) => String(plan.id) === payload.planId,
  );
  const membershipPrice = Number(selectedPlan?.price || 0);
  const paymentSummary = getMembershipPaymentSummary(
    membershipPrice,
    payload.amountPaid,
  );

  if (!openMemberModal) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 px-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-2xl font-bold">
            {isEdit ? "Edit Member" : "Add Member"}
          </h2>

          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* First Name */}
          <div>
            <label className="block mb-2 font-medium">First Name</label>

            <input
              type="text"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="Enter first name"
              name="firstName"
              value={payload.firstName}
              onChange={handleChange}
            />
          </div>

          {/* Last Name */}
          <div>
            <label className="block mb-2 font-medium">Last Name</label>

            <input
              type="text"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="Enter last name"
              name="lastName"
              value={payload.lastName}
              onChange={handleChange}
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block mb-2 font-medium">Phone</label>

            <input
              type="text"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="9876543210"
              name="phone"
              value={payload.phone}
              onChange={handleChange}
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block mb-2 font-medium">Gender</label>

            <select
              name="gender"
              value={payload.gender}
              onChange={handleChange}
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* DOB */}
          <div>
            <label className="block mb-2 font-medium">Date of Birth</label>

            <input
              type="date"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              name="dob"
              value={payload.dob}
              onChange={handleChange}
            />
          </div>

          {/* Join Date */}
          <div>
            <label className="block mb-2 font-medium">Join Date</label>

            <input
              type="date"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              name="joinDate"
              value={payload.joinDate}
              onChange={handleChange}
            />
          </div>

          {/* Height */}
          <div>
            <label className="block mb-2 font-medium">Height (cm)</label>

            <input
              type="number"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              name="height"
              value={payload.height}
              onChange={handleChange}
            />
          </div>

          {/* Weight */}
          <div>
            <label className="block mb-2 font-medium">Weight (kg)</label>

            <input
              type="number"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              name="weight"
              value={payload.weight}
              onChange={handleChange}
            />
          </div>

          {/* Emergency Contact Name */}
          <div>
            <label className="block mb-2 font-medium">
              Emergency Contact Name
            </label>

            <input
              type="text"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              name="emergencyContactName"
              value={payload.emergencyContactName}
              onChange={handleChange}
            />
          </div>

          {/* Emergency Contact Phone */}
          <div>
            <label className="block mb-2 font-medium">
              Emergency Contact Phone
            </label>

            <input
              type="text"
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black"
              name="emergencyContactPhone"
              value={payload.emergencyContactPhone}
              onChange={handleChange}
            />
          </div>

          {/* Address */}
          <div className="md:col-span-2">
            <label className="block mb-2 font-medium">Address</label>

            <textarea
              rows={3}
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-black resize-none"
              placeholder="Enter address"
              name="address"
              value={payload.address}
              onChange={handleChange}
            />
          </div>

          {!isEdit && (
            <section className="md:col-span-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
              <h3 className="font-semibold text-gray-900">
                Membership plan <span className="font-normal text-gray-500">(optional)</span>
              </h3>
              <p className="mt-1 text-sm text-gray-600">
                Assign a plan now, or add one later from the member list.
              </p>
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium">
                  Plan
                </label>
                <select
                  name="planId"
                  value={payload.planId}
                  onChange={handleChange}
                  className="w-full rounded-lg border bg-white px-4 py-3"
                >
                  <option value="">Add member without a plan</option>
                  {availablePlans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.plan_name} · {plan.duration} months · ₹{plan.price}
                    </option>
                  ))}
                </select>
                {!availablePlans.length && (
                  <p className="mt-2 text-sm text-gray-500">
                    No active plans yet. Close this form and create one from
                    Manage Plans.
                  </p>
                )}
              </div>

              {payload.planId && (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Membership start date
                    </label>
                    <input
                      type="date"
                      name="membershipStartDate"
                      min={getLocalDateString()}
                      value={payload.membershipStartDate}
                      onChange={handleChange}
                      required
                      className="w-full rounded-lg border bg-white px-4 py-3"
                    />
                  </div>
                  <div className="rounded-lg border bg-white p-4 sm:col-span-2">
                    <label className="flex items-center gap-3 text-sm font-medium">
                      <input
                        type="checkbox"
                        name="paidInFull"
                        checked={payload.paidInFull}
                        onChange={handleChange}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      Customer paid in full (₹{membershipPrice})
                    </label>
                    {!payload.paidInFull && (
                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-medium">
                          Amount paid so far (₹)
                        </label>
                        <input
                          type="number"
                          name="amountPaid"
                          min="0"
                          max={membershipPrice}
                          step="0.01"
                          value={payload.amountPaid}
                          onChange={handleChange}
                          required
                          className="w-full rounded-lg border bg-white px-4 py-3"
                        />
                      </div>
                    )}
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t pt-4 text-sm sm:grid-cols-3">
                      <p>
                        Plan total:{" "}
                        <span className="font-semibold">₹{membershipPrice}</span>
                      </p>
                      <p>
                        Paid:{" "}
                        <span className="font-semibold">
                          ₹{Number(payload.amountPaid) || 0}
                        </span>
                      </p>
                      <p>
                        Due:{" "}
                        <span className="font-semibold text-red-700">
                          ₹{paymentSummary.dueAmount}
                        </span>
                      </p>
                      <p className="font-medium sm:col-span-3">
                        Payment status: {paymentSummary.paymentStatus}
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Membership notes
                    </label>
                    <input
                      type="text"
                      name="membershipNotes"
                      value={payload.membershipNotes}
                      onChange={handleChange}
                      className="w-full rounded-lg border bg-white px-4 py-3"
                    />
                  </div>
                </div>
              )}
            </section>
          )}

          {/* img preview */}
          {isEdit && memberDetails.profile_image_url && (
            <div className="mb-3">
              <p className="text-sm font-medium mb-2">Current Image</p>

              <img
                src={memberDetails.profile_image_url}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover border"
              />
            </div>
          )}

          {/* Profile Image */}
          <div className="md:col-span-2">
            <label className="block mb-2 font-medium">Profile Image</label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="file"
                className="w-full border rounded-lg px-4 py-2"
                name="profileImage"
                accept="image/*"
                onChange={handleChange}
              />
              <button
                type="button"
                onClick={openCamera}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border px-4 py-2 hover:bg-gray-100"
              >
                <Camera size={18} />
                Take Photo
              </button>
            </div>
            <input
              ref={cameraInputRef}
              type="file"
              name="profileImage"
              accept="image/*"
              capture="environment"
              onChange={handleChange}
              className="hidden"
              tabIndex={-1}
            />
            {payload.profileImage && (
              <p className="mt-2 text-sm text-gray-600">
                Selected: {payload.profileImage.name}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-2 rounded-lg border hover:bg-gray-100"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 rounded-lg bg-black text-white hover:bg-gray-800"
          >
            {loading
              ? isEdit
                ? "Updating..."
                : "Adding..."
              : isEdit
                ? "Update Member"
                : "Add Member"}
          </button>
        </div>
      </form>
      {cameraStream && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-camera-title"
            className="w-full max-w-xl rounded-2xl bg-white p-4 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 id="member-camera-title" className="text-lg font-semibold">
                Take Member Photo
              </h3>
              <button
                type="button"
                onClick={stopCamera}
                aria-label="Close camera"
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="aspect-video w-full rounded-lg bg-black object-cover"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-lg border px-5 py-2 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={capturePhoto}
                className="inline-flex items-center gap-2 rounded-lg bg-black px-5 py-2 text-white hover:bg-gray-800"
              >
                <Camera size={18} />
                Capture Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
