/** Dates are plain local "YYYY-MM-DD" strings; arithmetic goes through UTC so it is DST-proof. */
export type Day = string
const pad = (n: number) => String(n).padStart(2, '0')
export const toDay = (d: Date): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (day: Day, n: number): Day =>
  new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)
export const daysBetween = (a: Day, b: Day) =>
  Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000)
