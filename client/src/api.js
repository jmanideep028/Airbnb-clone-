const BASE = import.meta.env.VITE_API_URL || '';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const isForm = body instanceof FormData;
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && !isForm && { 'Content-Type': 'application/json' }),
    },
    body: isForm ? body : body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed. Is the server running?');
  return data;
}

export const imageUrl = (src) => (src?.startsWith('/uploads') ? BASE + src : src);
export const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const isoDay = (iso) => String(iso).slice(0, 10);

// Calendar dates <-> "YYYY-MM-DD" without timezone shifts.
export const toText = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = (s) => new Date(`${s}T00:00:00`);

export const TYPES = ['Apartment', 'House', 'Villa', 'Cabin', 'Cottage', 'Farm stay'];
