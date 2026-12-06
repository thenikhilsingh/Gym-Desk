import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  CalendarDays,
  CircleAlert,
  Clock3,
  IndianRupee,
  RefreshCw,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import useAxios from "../../hooks/useAxios";
import { getMembershipPaymentSummary } from "../../utils/membershipPayments";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const parseDateOnly = (value) => {
  if (!value) return null;

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime())
    ? null
    : new Date(
        parsedDate.getFullYear(),
        parsedDate.getMonth(),
        parsedDate.getDate(),
      );
};

const getMonthKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const getRevenueByMonth = (memberships, today) => {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 5 + index, 1);
    return {
      key: getMonthKey(date),
      label: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date),
      amount: 0,
    };
  });
  const revenueByMonth = new Map(months.map((month) => [month.key, month]));

  memberships.forEach((membership) => {
    const recordedDate = parseDateOnly(
      membership.created_at || membership.start_date,
    );
    const amountPaid = Number(membership.amount_paid);
    if (!recordedDate || !Number.isFinite(amountPaid)) return;

    const month = revenueByMonth.get(getMonthKey(recordedDate));
    if (month) month.amount += amountPaid;
  });

  return months;
};

const getMembershipPaymentSummaryForDashboard = (membership) =>
  getMembershipPaymentSummary(
    membership.total_amount,
    membership.amount_paid,
  );

export default function AdminDashboard() {
  const api = useAxios();
  const apiRef = useRef(api);
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const requestInFlight = useRef(false);
  const hasLoadedData = useRef(false);

  const refreshDashboard = useCallback(async () => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;

    if (hasLoadedData.current) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const [membersResponse, membershipsResponse] = await Promise.all([
        apiRef.current.get("/api/members"),
        apiRef.current.get("/api/memberships"),
      ]);
      const members = membersResponse.data.allMembers;
      const memberships = membershipsResponse.data.memberships;

      if (!Array.isArray(members) || !Array.isArray(memberships)) {
        throw new Error("Dashboard data is not in the expected format.");
      }

      setDashboardData({ members, memberships });
      setLastUpdated(new Date());
      setErrorMessage("");
      hasLoadedData.current = true;
    } catch (error) {
      console.error("Unable to refresh dashboard data.", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Unable to load current dashboard data. Try refreshing.",
      );
    } finally {
      requestInFlight.current = false;
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    apiRef.current = api;
  }, [api]);

  useEffect(() => {
    const initialRefresh = window.setTimeout(refreshDashboard, 0);
    const refreshInterval = window.setInterval(refreshDashboard, 60_000);
    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(refreshInterval);
    };
  }, [refreshDashboard]);

  const members = dashboardData?.members || [];
  const memberships = dashboardData?.memberships || [];
  const hasDashboardData = dashboardData !== null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiringCutoff = new Date(today);
  expiringCutoff.setDate(expiringCutoff.getDate() + 7);

  const membershipStatus = memberships.reduce(
    (status, membership) => {
      if (membership.is_cancelled) {
        status.cancelled += 1;
        return status;
      }

      const endDate = parseDateOnly(membership.end_date);
      if (!endDate) return status;

      if (endDate < today) {
        status.expired += 1;
      } else if (endDate <= expiringCutoff) {
        status.expiring += 1;
      } else {
        status.active += 1;
      }
      return status;
    },
    { active: 0, expiring: 0, expired: 0, cancelled: 0 },
  );

  const pendingMemberships = memberships.filter(
    (membership) =>
      getMembershipPaymentSummaryForDashboard(membership).dueAmount > 0,
  );
  const outstandingBalance = pendingMemberships.reduce(
    (total, membership) =>
      total +
      getMembershipPaymentSummaryForDashboard(membership).dueAmount,
    0,
  );
  const revenueByMonth = getRevenueByMonth(memberships, today);
  const currentMonthRevenue = revenueByMonth[revenueByMonth.length - 1]?.amount || 0;
  const highestRevenue = Math.max(
    ...revenueByMonth.map((month) => month.amount),
    1,
  );
  const membershipStatusTotal = Object.values(membershipStatus).reduce(
    (total, count) => total + count,
    0,
  );
  const statusRows = [
    { label: "Active", count: membershipStatus.active, color: "bg-emerald-500" },
    {
      label: "Expiring in 7 days",
      count: membershipStatus.expiring,
      color: "bg-amber-500",
    },
    { label: "Expired", count: membershipStatus.expired, color: "bg-red-500" },
    {
      label: "Cancelled",
      count: membershipStatus.cancelled,
      color: "bg-gray-400",
    },
  ];
  const stats = [
    {
      title: "Total members",
      value: hasDashboardData ? members.length : "—",
      detail: "Registered members",
      icon: Users,
      iconColor: "text-violet-700",
      iconBackground: "bg-violet-100",
      valueColor: "text-gray-950",
    },
    {
      title: "Active memberships",
      value: hasDashboardData
        ? membershipStatus.active + membershipStatus.expiring
        : "—",
      detail: "Not expired or cancelled",
      icon: UserCheck,
      iconColor: "text-emerald-700",
      iconBackground: "bg-emerald-100",
      valueColor: "text-gray-950",
    },
    {
      title: "Expiring soon",
      value: hasDashboardData ? membershipStatus.expiring : "—",
      detail: "Ending within 7 days",
      icon: CalendarClock,
      iconColor: "text-amber-700",
      iconBackground: "bg-amber-100",
      valueColor: "text-gray-950",
    },
    {
      title: "Collected this month",
      value: hasDashboardData ? formatCurrency(currentMonthRevenue) : "—",
      detail: "By membership record date",
      icon: IndianRupee,
      iconColor: "text-blue-700",
      iconBackground: "bg-blue-100",
      valueColor: "text-gray-950",
    },
    {
      title: "Outstanding dues",
      value: hasDashboardData ? formatCurrency(outstandingBalance) : "—",
      detail: `${pendingMemberships.length} memberships with a balance`,
      icon: Wallet,
      iconColor: "text-rose-700",
      iconBackground: "bg-rose-100",
      valueColor: "text-rose-700",
    },
  ];
  const recentMemberships = [...memberships]
    .sort((first, second) => {
      const firstDate = parseDateOnly(
        first.created_at || first.start_date,
      )?.getTime();
      const secondDate = parseDateOnly(
        second.created_at || second.start_date,
      )?.getTime();
      return (secondDate || 0) - (firstDate || 0);
    })
    .slice(0, 5);
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Gym Desk
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            A live overview of your members and memberships.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm">
            {dateLabel}
          </div>
          <button
            type="button"
            onClick={refreshDashboard}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
              aria-hidden="true"
            />
            {isLoading ? "Loading" : isRefreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Dashboard data could not be refreshed.</p>
            <p>{errorMessage}</p>
          </div>
        </div>
      )}

      <section
        aria-label="Gym summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-5"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.title}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-500">
                    {stat.title}
                  </p>
                  <p
                    className={`mt-3 break-words text-2xl font-bold tracking-tight sm:text-3xl ${stat.valueColor}`}
                  >
                    {stat.value}
                  </p>
                  <p className="mt-2 text-xs text-gray-500">{stat.detail}</p>
                </div>
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconBackground}`}
                >
                  <Icon size={21} className={stat.iconColor} aria-hidden="true" />
                </span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-950">
                Revenue overview
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Recorded paid amounts across the last six months.
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 px-3 py-2">
              <p className="text-xs font-medium text-emerald-800">
                This month
              </p>
              <p className="mt-0.5 text-sm font-bold text-emerald-900">
                {hasDashboardData ? formatCurrency(currentMonthRevenue) : "—"}
              </p>
            </div>
          </div>

          {!hasDashboardData && isLoading ? (
            <div className="mt-8 flex h-56 items-center justify-center text-sm text-gray-500">
              Loading revenue data…
            </div>
          ) : !hasDashboardData ? (
            <div className="mt-8 flex h-56 items-center justify-center text-sm text-gray-500">
              Live revenue data is unavailable.
            </div>
          ) : revenueByMonth.some((month) => month.amount > 0) ? (
            <div
              role="img"
              aria-label="Recorded paid amounts by membership month for the last six months"
              className="mt-6"
            >
              <div className="flex h-52 items-end gap-2 border-b border-gray-200 px-1 sm:gap-4">
                {revenueByMonth.map((month) => {
                  const barHeight =
                    month.amount > 0
                      ? Math.max((month.amount / highestRevenue) * 100, 4)
                      : 0;
                  return (
                    <div
                      key={month.key}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    >
                      <div className="flex h-40 w-full items-end rounded-t-lg bg-slate-50 px-1">
                        <div
                          title={`${month.label}: ${formatCurrency(month.amount)}`}
                          className="w-full rounded-t-md bg-emerald-500 transition-all"
                          style={{ height: `${barHeight}%` }}
                        />
                      </div>
                      <p className="mt-2 text-xs font-medium text-gray-500">
                        {month.label}
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-gray-400">
                Amounts are grouped by membership creation date when available,
                otherwise by start date. Payment history is stored on the
                membership, not in a separate transaction ledger.
              </p>
            </div>
          ) : (
            <div className="mt-8 flex h-56 flex-col items-center justify-center text-center">
              <TrendingUp
                size={36}
                className="text-gray-300"
                aria-hidden="true"
              />
              <p className="mt-3 font-medium text-gray-700">
                No recorded payments in this period
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Revenue will appear here as memberships are added.
              </p>
            </div>
          )}
        </article>

        <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-950">
              Membership status
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Based on current end dates.
            </p>
          </div>

          <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-gray-100">
            {membershipStatusTotal > 0 &&
              statusRows.map((row) =>
                row.count > 0 ? (
                  <div
                    key={row.label}
                    title={`${row.label}: ${row.count}`}
                    className={row.color}
                    style={{
                      width: `${(row.count / membershipStatusTotal) * 100}%`,
                    }}
                  />
                ) : null,
              )}
          </div>

          <div className="mt-6 space-y-4">
            {statusRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${row.color}`} />
                  <span className="text-sm text-gray-600">{row.label}</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {hasDashboardData ? row.count : "—"}
                </span>
              </div>
            ))}
          </div>

          {hasDashboardData && membershipStatusTotal === 0 && (
            <p className="mt-6 rounded-xl bg-gray-50 p-3 text-center text-sm text-gray-500">
              No membership records yet.
            </p>
          )}
        </article>
      </section>

      <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-950">
              Recent memberships
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              The latest membership records in your gym.
            </p>
          </div>
          <CalendarDays
            size={20}
            className="shrink-0 text-gray-400"
            aria-hidden="true"
          />
        </div>

        {!hasDashboardData && isLoading ? (
          <p className="mt-6 text-sm text-gray-500">Loading memberships…</p>
        ) : !hasDashboardData ? (
          <p className="mt-6 text-sm text-gray-500">
            Live membership data is unavailable.
          </p>
        ) : recentMemberships.length ? (
          <div className="mt-5 divide-y divide-gray-100">
            {recentMemberships.map((membership) => {
              const paymentSummary =
                getMembershipPaymentSummaryForDashboard(membership);
              const memberName = [
                membership.memberfirstname,
                membership.memberlastname,
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <div
                  key={membership.id}
                  className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">
                      {memberName || "Member"}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {membership.planname || "Membership"} · Started{" "}
                      {parseDateOnly(membership.start_date)?.toLocaleDateString(
                        "en-IN",
                        { day: "numeric", month: "short", year: "numeric" },
                      ) || "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        paymentSummary.paymentStatus === "Paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : paymentSummary.paymentStatus === "Partial"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {paymentSummary.paymentStatus}
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {formatCurrency(Number(membership.amount_paid) || 0)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            No memberships have been added yet.
          </p>
        )}
      </section>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-gray-400">
        <Clock3 size={14} aria-hidden="true" />
        Dashboard data refreshes automatically every minute.
        {lastUpdated &&
          ` Last updated at ${lastUpdated.toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit",
          })}.`}
      </p>
    </div>
  );
}
