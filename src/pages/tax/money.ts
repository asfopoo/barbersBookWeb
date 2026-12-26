// A dollar amount as the tax pages show it: whole dollars, no sign. Where an
// amount can be below zero, the words around it say which way it goes.
export const dollars = (amount: number) => '$' + Math.round(Math.abs(amount)).toLocaleString('en-US')
