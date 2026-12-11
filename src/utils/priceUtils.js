export const round2 = (value) => {
  if (value === null || value === undefined || isNaN(value)) return 0;
  return Number((Math.round((value + Number.EPSILON) * 100) / 100).toFixed(2));
};
