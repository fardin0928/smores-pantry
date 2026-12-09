// Who owes whom, from the household's list of purchases and payments.
// Everything is in cents so totals never pick up rounding errors.

export const toCents = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000) return null;
  return Math.round(amount * 100);
};

// Net balance per person: positive = others owe them, negative = they owe others
export function balances(ledger) {
  const net = new Map();
  const add = (id, cents) => net.set(String(id), (net.get(String(id)) ?? 0) + cents);

  for (const entry of ledger) {
    if (entry.kind === "settlement") {
      add(entry.paidBy, entry.amountCents);
      add(entry.to, -entry.amountCents);
      continue;
    }
    const people = entry.splitAmong.map(String);
    if (people.length === 0) continue;
    const share = Math.floor(entry.amountCents / people.length);
    let leftover = entry.amountCents - share * people.length;
    add(entry.paidBy, entry.amountCents);
    for (const person of people) {
      // Spread odd cents one at a time so the shares add up exactly
      const extra = leftover > 0 ? 1 : 0;
      leftover -= extra;
      add(person, -(share + extra));
    }
  }
  return net;
}

// Turns balances into the fewest payments: [{ from, to, amountCents }]
export function whoOwesWhom(net) {
  const owes = [...net].filter(([, c]) => c < 0).map(([id, c]) => ({ id, cents: -c }));
  const owed = [...net].filter(([, c]) => c > 0).map(([id, c]) => ({ id, cents: c }));
  owes.sort((a, b) => b.cents - a.cents);
  owed.sort((a, b) => b.cents - a.cents);

  const payments = [];
  let i = 0;
  let j = 0;
  while (i < owes.length && j < owed.length) {
    const amount = Math.min(owes[i].cents, owed[j].cents);
    if (amount > 0) payments.push({ from: owes[i].id, to: owed[j].id, amountCents: amount });
    owes[i].cents -= amount;
    owed[j].cents -= amount;
    if (owes[i].cents === 0) i += 1;
    if (owed[j].cents === 0) j += 1;
  }
  return payments;
}
