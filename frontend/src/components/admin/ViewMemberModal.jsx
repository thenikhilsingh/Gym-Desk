import { useEffect, useState } from "react";
import {
  X,
  User,
  Phone,
  Calendar,
  MapPin,
  Shield,
  Ruler,
  Weight,
  CreditCard,
  Pencil,
  Ban,
} from "lucide-react";
import useAxios from "../../hooks/useAxios";
import useFormatDate from "../../hooks/useFormatDate";
import { getMembershipPaymentSummary } from "../../utils/membershipPayments";

export default function ViewMemberModal({
  openViewModal,
  closeModal,
  selectedMember,
  memberships = [],
  onAddMembership,
  onEditMembership,
  onCancelMembership,
}) {
  const api = useAxios();
  const { formatDate } = useFormatDate();

  const [member, setMember] = useState(null);

  const getMemberDetails = async () => {
    try {
      const response = await api.get(`/api/members/${selectedMember}`);
      setMember(response.data.member);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (openViewModal && selectedMember) {
      getMemberDetails();
    }
  }, [openViewModal, selectedMember]);

  if (!openViewModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-5">
          <h2 className="text-2xl font-bold">Member Details</h2>

          <button
            onClick={closeModal}
            className="rounded-lg p-2 hover:bg-gray-100"
          >
            <X size={22} />
          </button>
        </div>

        {!member ? (
          <div className="p-10 text-center">Loading...</div>
        ) : (
          <>
            {/* Profile */}
            <div className="flex flex-col items-center py-8 border-b">
              <img
                src={
                  member.profile_image_url ||
                  "https://placehold.co/150x150?text=User"
                }
                alt="Profile"
                className="w-32 h-32 rounded-full object-cover border-4 border-gray-200 shadow"
              />

              <h2 className="mt-4 text-2xl font-bold">
                {member.first_name} {member.last_name}
              </h2>

              <p className="text-gray-500">Member ID #{member.id}</p>
            </div>

            {/* Body */}
            <div className="p-6 space-y-8">
              {/* Personal Information */}
              <div>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <User size={20} />
                  Personal Information
                </h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <InfoCard title="First Name" value={member.first_name} />

                  <InfoCard title="Last Name" value={member.last_name || "-"} />

                  <InfoCard title="Gender" value={member.gender} />

                  <InfoCard
                    title="Date of Birth"
                    value={formatDate(member.date_of_birth)}
                  />

                  <InfoCard
                    title="Phone"
                    value={member.phone}
                    icon={<Phone size={16} />}
                  />

                  <InfoCard
                    title="Join Date"
                    value={formatDate(member.join_date)}
                    icon={<Calendar size={16} />}
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <MapPin size={20} />
                  Address
                </h3>

                <div className="rounded-xl bg-gray-50 border p-5">
                  {member.address || "-"}
                </div>
              </div>

              {/* Emergency Contact */}
              <div>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Shield size={20} />
                  Emergency Contact
                </h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <InfoCard
                    title="Contact Name"
                    value={member.emergency_contact_name || "-"}
                  />

                  <InfoCard
                    title="Phone"
                    value={member.emergency_contact_phone || "-"}
                  />
                </div>
              </div>

              {/* Physical Details */}
              <div>
                <h3 className="text-lg font-bold mb-4">Physical Details</h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="rounded-xl border bg-gray-50 p-5">
                    <div className="flex items-center gap-2 text-gray-500 mb-2">
                      <Ruler size={18} />
                      Height
                    </div>

                    <h2 className="text-2xl font-bold">
                      {member.height || "-"} cm
                    </h2>
                  </div>

                  <div className="rounded-xl border bg-gray-50 p-5">
                    <div className="flex items-center gap-2 text-gray-500 mb-2">
                      <Weight size={18} />
                      Weight
                    </div>

                    <h2 className="text-2xl font-bold">
                      {member.weight || "-"} kg
                    </h2>
                  </div>
                </div>
              </div>

              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <CreditCard size={20} />
                    Membership History
                  </h3>
                  <button
                    type="button"
                    onClick={onAddMembership}
                    className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700"
                  >
                    <CreditCard size={16} />
                    Assign / Renew Plan
                  </button>
                </div>

                {memberships.length ? (
                  <div className="space-y-3">
                    {memberships
                      .slice()
                      .sort(
                        (first, second) =>
                          new Date(second.start_date) -
                          new Date(first.start_date),
                      )
                      .map((membership) => {
                        const paymentSummary = getMembershipPaymentSummary(
                          membership.total_amount,
                          membership.amount_paid,
                        );
                        const expired =
                          new Date(membership.end_date) <
                          new Date(new Date().setHours(0, 0, 0, 0));
                        const status = membership.is_cancelled
                          ? "Cancelled"
                          : expired
                            ? "Expired"
                            : "Active";
                        const statusClass = membership.is_cancelled
                          ? "bg-red-100 text-red-700"
                          : expired
                            ? "bg-gray-100 text-gray-700"
                            : "bg-green-100 text-green-700";

                        return (
                          <article
                            key={membership.id}
                            className="rounded-xl border bg-white p-4 sm:p-5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h4 className="font-semibold">
                                  {membership.planname || "Membership plan"}
                                </h4>
                                <p className="mt-1 text-sm text-gray-500">
                                  {formatDate(membership.start_date)} –{" "}
                                  {formatDate(membership.end_date)}
                                </p>
                              </div>
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass}`}
                              >
                                {status}
                              </span>
                            </div>
                            <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-gray-600">
                              <span>
                                Total: ₹{membership.total_amount} · Paid: ₹
                                {membership.amount_paid} · Due:{" "}
                                <strong className="text-red-700">
                                  ₹{paymentSummary.dueAmount}
                                </strong>
                                {" · "}
                                {paymentSummary.paymentStatus}
                              </span>
                              {membership.notes && (
                                <span className="max-w-full break-words sm:max-w-[50%]">
                                  {membership.notes}
                                </span>
                              )}
                            </div>
                            <div className="mt-4 flex justify-end gap-2 border-t pt-3">
                              <button
                                type="button"
                                onClick={() => onEditMembership(membership.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50"
                              >
                                <Pencil size={15} />
                                Edit
                              </button>
                              {!membership.is_cancelled && !expired && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onCancelMembership(membership.id)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
                                >
                                  <Ban size={15} />
                                  Cancel
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed bg-gray-50 px-5 py-8 text-center text-sm text-gray-500">
                    No memberships yet. Assign a plan to get started.
                  </div>
                )}
              </section>
            </div>

            {/* Footer */}
            <div className="border-t px-6 py-4 flex justify-end">
              <button
                onClick={closeModal}
                className="rounded-lg bg-black px-6 py-2.5 text-white hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function InfoCard({ title, value, icon }) {
  return (
    <div className="rounded-xl border bg-gray-50 p-5">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
        {icon}
        {title}
      </div>

      <p className="text-lg font-semibold">{value || "-"}</p>
    </div>
  );
}
