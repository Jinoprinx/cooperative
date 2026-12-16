import axios from 'axios';

export const OFFICER_TITLES = [
  { value: 'none', label: 'No Officer Title' },
  { value: 'president', label: 'President' },
  { value: 'vice_president', label: 'Vice President' },
  { value: 'secretary', label: 'Secretary' },
  { value: 'assistant_secretary', label: 'Assistant Secretary' },
  { value: 'treasurer', label: 'Treasurer' },
  { value: 'financial_secretary', label: 'Financial Secretary' },
  { value: 'committee_member', label: 'Committee Member' },
  { value: 'supervisory_committee', label: 'Supervisory Committee' },
] as const;

export function formatOfficerTitle(title?: string | null): string {
  if (!title || title === 'none') return '';
  const match = OFFICER_TITLES.find((t) => t.value === title);
  return match ? match.label : title.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) headers.Authorization = `Bearer ${token}`;
    const parts = window.location.hostname.split('.');
    if (parts.length > 2 && parts[0] !== 'www') {
      headers['x-tenant-subdomain'] = parts[0];
    }
  }
  return headers;
}

const baseUrl = () => `${process.env.NEXT_PUBLIC_API_URL}/accounting`;

export async function accountingGet<T = any>(path: string, params?: Record<string, any>): Promise<T> {
  const res = await axios.get<T>(`${baseUrl()}${path}`, {
    headers: getAuthHeaders(),
    params,
  });
  return res.data;
}

export async function accountingPost<T = any>(path: string, body?: any): Promise<T> {
  const res = await axios.post<T>(`${baseUrl()}${path}`, body, {
    headers: getAuthHeaders(),
  });
  return res.data;
}

export async function accountingPut<T = any>(path: string, body?: any): Promise<T> {
  const res = await axios.put<T>(`${baseUrl()}${path}`, body, {
    headers: getAuthHeaders(),
  });
  return res.data;
}

export async function accountingPatch<T = any>(path: string, body?: any): Promise<T> {
  const res = await axios.patch<T>(`${baseUrl()}${path}`, body, {
    headers: getAuthHeaders(),
  });
  return res.data;
}

export async function downloadAccountingFile(
  path: string,
  filename: string,
  params?: Record<string, any>
): Promise<void> {
  try {
    const res = await axios.get(`${baseUrl()}${path}`, {
      headers: getAuthHeaders(),
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (err: any) {
    let msg = 'Failed to download accounting file';
    if (err?.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) msg = parsed.message;
      } catch {
        // ignore parse error
      }
    } else if (err?.response?.data?.message) {
      msg = err.response.data.message;
    }
    throw new Error(msg);
  }
}

export function formatKobo(kobo: number | undefined | null, withSymbol = true): string {
  const num = Number(kobo || 0);
  const sign = num < 0 ? '-' : '';
  const absNaira = Math.abs(num) / 100;
  const formatted = absNaira.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${withSymbol ? '₦' : ''}${formatted}`;
}

export function formatNairaVal(naira: number | undefined | null, withSymbol = true): string {
  const num = Number(naira || 0);
  const sign = num < 0 ? '-' : '';
  const formatted = Math.abs(num).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${withSymbol ? '₦' : ''}${formatted}`;
}

export function formatDateShort(d?: string | Date | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
