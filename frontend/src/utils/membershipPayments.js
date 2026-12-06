const toCents = (amount) => {
  const numericAmount = Number(amount);
  return Number.isFinite(numericAmount) ? Math.round(numericAmount * 100) : 0;
};

export const getMembershipPaymentSummary = (totalAmount, amountPaid) => {
  const totalCents = Math.max(0, toCents(totalAmount));
  const paidCents = Math.min(totalCents, Math.max(0, toCents(amountPaid)));
  const dueCents = totalCents - paidCents;

  return {
    dueAmount: dueCents / 100,
    paymentStatus:
      dueCents === 0 ? "Paid" : paidCents === 0 ? "Pending" : "Partial",
  };
};
