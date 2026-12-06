import { X } from "lucide-react";
import useAxios from "../../hooks/useAxios";
import { useState } from "react";
import { useEffect } from "react";
import { toast } from "react-toastify";
import useFormateDate from "../../hooks/useFormatDate";
import { getMembershipPaymentSummary } from "../../utils/membershipPayments";

export default function MembershipsModal({
  openMembershipModal,
  closeModal,
  isEdit,
  getMemberships,
  selectedMembership,
  getMembershipStats,
  initialMemberId,
}) {
  const api = useAxios();
  const { formatDate } = useFormateDate();
  const [loading, setLoading] = useState();
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [payload, setPayload] = useState({
    memberId: "",
    planId: "",
    startDate: "",
    amountPaid: "",
    totalAmount: "",
    paidInFull: true,
    notes: "",
  });

  const handleClose = () => {
    closeModal();
    setPayload({
      memberId: initialMemberId || "",
      planId: "",
      startDate: "",
      amountPaid: "",
      totalAmount: "",
      paidInFull: true,
      notes: "",
    });
  };

  const getMembersAndPlans = async () => {
    try {
      const response = await api.get("/api/members");
      setMembers(response.data.allMembers);
      const result = await api.get("/api/plans");
      setPlans(result.data.plans);
      if (initialMemberId) {
        setPayload((current) => ({
          ...current,
          memberId: initialMemberId,
        }));
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (openMembershipModal) {
      getMembersAndPlans();
    }
  }, [openMembershipModal, initialMemberId]);

  const getMembershipDetails = async () => {
    try {
      const response = await api.get(`/api/memberships/${selectedMembership}`);
      if (response.status === 200) {
        const membershipDetails = response.data.membership;
        setPayload({
          memberId: membershipDetails.member_id,
          planId: membershipDetails.plan_id,
          startDate: formatDate(membershipDetails.start_date, "input"),
          amountPaid: membershipDetails.amount_paid,
          totalAmount: membershipDetails.total_amount,
          paidInFull:
            Number(membershipDetails.amount_paid) >=
            Number(membershipDetails.total_amount),
          notes: membershipDetails.notes,
        });
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (isEdit && openMembershipModal && selectedMembership) {
      getMembershipDetails();
    }
  }, [isEdit, openMembershipModal, selectedMembership]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    if (name === "planId") {
      const selectedPlan = plans.find((plan) => String(plan.id) === value);
      setPayload((current) => ({
        ...current,
        planId: value ? Number(value) : "",
        totalAmount: selectedPlan ? Number(selectedPlan.price) : "",
        amountPaid: selectedPlan ? Number(selectedPlan.price) : "",
        paidInFull: true,
      }));
      return;
    }

    if (name === "paidInFull") {
      setPayload((current) => ({
        ...current,
        paidInFull: e.target.checked,
        amountPaid: e.target.checked ? Number(current.totalAmount || 0) : 0,
      }));
      return;
    }

    if (name === "amountPaid") {
      const amountPaid = value === "" ? "" : Number(value);
      const paidInFull =
        amountPaid !== "" &&
        amountPaid >= Number(payload.totalAmount || 0);
      setPayload((current) => ({
        ...current,
        amountPaid: paidInFull ? Number(current.totalAmount) : amountPaid,
        paidInFull,
      }));
      return;
    }

    setPayload({
      ...payload,
      [name]:
        type === "number" || name === "memberId"
          ? Number(value)
          : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const membershipPayload = {
      memberId: payload.memberId,
      planId: payload.planId,
      startDate: payload.startDate,
      amountPaid: payload.amountPaid,
      paymentStatus: paymentSummary.paymentStatus,
      notes: payload.notes,
    };
    try {
      if (isEdit) {
        const response = await api.patch(
          `/api/memberships/edit/${selectedMembership}`,
          membershipPayload,
        );
        if (response.status === 200) {
          getMemberships();
          getMembershipStats?.();
          handleClose();
          toast.success(
            response?.data?.message || "Membership updated Successfully!",
          );
        }
      } else {
        const response = await api.post(
          "/api/memberships/add",
          membershipPayload,
        );
        if (response.status === 201) {
          getMemberships();
          getMembershipStats?.();
          handleClose();
          toast.success(
            response?.data?.message || "Membership added Successfully!",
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

  const selectedMember = members.find(
    (member) => member.id === Number(initialMemberId),
  );
  const selectedPlan = plans.find(
    (plan) => Number(plan.id) === Number(payload.planId),
  );
  const totalAmount = Number(payload.totalAmount || selectedPlan?.price || 0);
  const paymentSummary = getMembershipPaymentSummary(
    totalAmount,
    payload.amountPaid,
  );

  if (!openMembershipModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-5">
          <div>
            {isEdit ? "Update Membership" : "Add Membership"}
            <p className="text-sm text-gray-500 mt-1">
              Assign a membership plan to a member.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-2 hover:bg-gray-100 transition"
          >
            <X size={22} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Member */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Member <span className="text-red-500">*</span>
              </label>

              {initialMemberId ? (
                <div className="rounded-lg border border-gray-300 bg-gray-50 px-4 py-3">
                  {selectedMember
                    ? `${selectedMember.first_name} ${selectedMember.last_name}`
                    : "Selected member"}
                </div>
              ) : (
                <select
                  name="memberId"
                  value={payload.memberId}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
                >
                  <option value="">Select Member</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {`${member.first_name} ${member.last_name}`}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Plan */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Plan <span className="text-red-500">*</span>
              </label>

              <select
                name="planId"
                value={payload.planId}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
              >
                <option value="">Select Plan</option>
                {plans.map((plan) => {
                  return (
                    <option key={plan.id} value={plan.id}>
                      {plan.plan_name}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Start Date <span className="text-red-500">*</span>
              </label>

              <input
                type="date"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
                name="startDate"
                value={payload.startDate}
                onChange={handleChange}
              />
            </div>

            {/* Payment */}
            {payload.planId && (
              <div className="md:col-span-2 rounded-lg border border-gray-300 p-4">
                <label className="block text-sm font-medium mb-2">
                  Payment
                </label>
                <label className="flex items-center gap-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    name="paidInFull"
                    checked={payload.paidInFull}
                    onChange={handleChange}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Customer paid in full (₹{totalAmount})
                </label>
                {!payload.paidInFull && (
                  <div className="mt-4">
                    <label className="mb-2 block text-sm font-medium">
                      Amount paid so far (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="Enter amount paid"
                      min="0"
                      max={totalAmount}
                      step="0.01"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
                      name="amountPaid"
                      value={payload.amountPaid}
                      onChange={handleChange}
                      required
                    />
                  </div>
                )}
                <div className="mt-4 grid grid-cols-1 gap-2 border-t pt-3 text-sm sm:grid-cols-3">
                  <p>
                    Plan total: <strong>₹{totalAmount}</strong>
                  </p>
                  <p>
                    Paid: <strong>₹{Number(payload.amountPaid) || 0}</strong>
                  </p>
                  <p>
                    Due:{" "}
                    <strong className="text-red-700">
                      ₹{paymentSummary.dueAmount}
                    </strong>
                  </p>
                  <p className="font-medium sm:col-span-3">
                    Payment status: {paymentSummary.paymentStatus}
                  </p>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Notes</label>

              <textarea
                rows={4}
                placeholder="Enter notes..."
                className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
                name="notes"
                value={payload.notes}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t px-6 py-5">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-gray-300 px-5 py-2.5 hover:bg-gray-100 transition"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-black px-6 py-2.5 text-white hover:bg-gray-800 transition"
          >
            {loading
              ? isEdit
                ? "Updating..."
                : "Adding..."
              : isEdit
                ? "Update Membership"
                : "Add Membership"}
          </button>
        </div>
      </form>
    </div>
  );
}
