const toCents = (amount) => Math.round(Number(amount) * 100);

const getMembershipPaymentStatus = (totalAmount, amountPaid) => {
  const totalCents = toCents(totalAmount);
  const paidCents = toCents(amountPaid);

  if (totalCents <= 0 || paidCents >= totalCents) {
    return "Paid";
  }
  return paidCents <= 0 ? "Pending" : "Partial";
};

module.exports = { getMembershipPaymentStatus };
