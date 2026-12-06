import { useEffect, useState } from "react";
import {
  Plus,
  BadgeCheck,
  IndianRupee,
  Calendar,
  Pencil,
  Trash2,
} from "lucide-react";
import PlanModal from "../../components/admin/PlanModal";
import DeletePlanModal from "../../components/admin/DeletePlanModal";
import useAxios from "../../hooks/useAxios";

export default function Plans({ embedded = false }) {
  const api = useAxios();
  const [openPlanModal, setOpenPlanModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [stats, setStats] = useState({});
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState();

  const closeModal = () => {
    setOpenPlanModal(false);
  };
  const closeDeleteModal = () => {
    setOpenDeleteModal(false);
  };

  const getStats = async () => {
    try {
      const response = await api.get("/api/plans/statsCount");
      setStats(response.data.stats);
    } catch (error) {
      console.log(error);
    }
  };
  const getPlans = async () => {
    try {
      const response = await api.get("/api/plans");
      setPlans(response.data.plans);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getStats();
    getPlans();
  }, []);

  const updateIsActiveToggle = async (planId, isActive) => {
    try {
      const response = await api.patch(
        `/api/plans/${planId}/updateActiveStatus`,
        {
          isActive: !isActive,
        },
      );
      if (response.status === 200) {
        setPlans((prev) =>
          prev.map((plan) =>
            plan.id === planId
              ? {
                  ...plan,
                  is_active: response.data.updateStatus.is_active,
                }
              : plan,
          ),
        );
      }
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className={`${embedded ? "" : "min-h-screen"} bg-gray-100 p-4 sm:p-6`}>
      {/* Header */}
      <div className="mb-6 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Membership Plans</h1>
          <p className="text-gray-500">Manage your gym membership plans.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            onClick={() => {
              setIsEdit(false);
              setOpenPlanModal(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800 sm:w-auto"
          >
            <Plus size={18} />
            Add Plan
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-white rounded-xl p-5 shadow">
          <BadgeCheck className="text-green-600 mb-3" size={28} />
          <h2 className="text-3xl font-bold">{plans.length}</h2>
          <p className="text-gray-500">Total Plans</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow">
          <IndianRupee className="text-blue-600 mb-3" size={28} />
          <h2 className="text-3xl font-bold">₹{stats.lowest_price}</h2>
          <p className="text-gray-500">Lowest Plan</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow">
          <Calendar className="text-orange-500 mb-3" size={28} />
          <h2 className="text-3xl font-bold">
            {stats.longest_duration} Months
          </h2>
          <p className="text-gray-500">Longest Duration</p>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {plans.length ? (
            plans.map((plan) => (
              <article
                key={plan.id}
                className="rounded-xl border border-gray-100 bg-white p-5 shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold">{plan.plan_name}</h2>
                    <p className="mt-1 text-sm text-gray-500">{plan.duration} Months</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      plan.is_active
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {plan.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="mt-5 text-2xl font-bold">₹{plan.price}</p>
                <div className="mt-5 flex items-center justify-between border-t pt-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={plan.is_active}
                      aria-label={`${plan.is_active ? "Deactivate" : "Activate"} ${plan.plan_name}`}
                      className="sr-only peer"
                      onChange={() =>
                        updateIsActiveToggle(plan.id, plan.is_active)
                      }
                    />
                    <span className="relative h-6 w-11 rounded-full bg-gray-300 transition-all peer-checked:bg-green-500 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-5" />
                    Status
                  </label>
                  <div className="flex gap-3">
                    <button
                      aria-label={`Edit ${plan.plan_name}`}
                      onClick={() => {
                        setIsEdit(true);
                        setSelectedPlan(plan.id);
                        setOpenPlanModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      aria-label={`Delete ${plan.plan_name}`}
                      onClick={() => {
                        setSelectedPlan(plan.id);
                        setOpenDeleteModal(true);
                      }}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p className="col-span-full rounded-xl bg-white py-8 text-center font-medium text-gray-500">
              No plan found
            </p>
          )}
      </div>
      <PlanModal
        openPlanModal={openPlanModal}
        closeModal={closeModal}
        isEdit={isEdit}
        selectedPlan={selectedPlan}
        getPlans={getPlans}
      />
      <DeletePlanModal
        openDeleteModal={openDeleteModal}
        closeModal={closeDeleteModal}
        selectedPlan={selectedPlan}
        getPlans={getPlans}
      />
    </div>
  );
}
