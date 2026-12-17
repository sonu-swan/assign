export const USERS = [
  { id: "m1", name: "Priya Sharma", username: "manager", password: "manager123", role: "manager" },
  { id: "e1", name: "Rohan Mehta", username: "rohan", password: "rohan123", role: "employee" },
  { id: "e2", name: "Ananya Singh", username: "ananya", password: "ananya123", role: "employee" },
  { id: "e3", name: "Karan Verma", username: "karan", password: "karan123", role: "employee" },
];
export const EMPLOYEES = USERS.filter((u) => u.role === "employee");
export const nameOf = (id) => USERS.find((u) => u.id === id)?.name ?? id;

export const getUser = () => {
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
};
export const DIMS = [
  { key: "output_quality", label: "Output quality" },
  { key: "attendance", label: "Attendance" },
  { key: "teamwork", label: "Teamwork" },
];
export const avg = (r) =>
  ((r.output_quality + r.attendance + r.teamwork) / 3).toFixed(1);
export const monthLabel = (m) =>
  new Date(m + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" });
