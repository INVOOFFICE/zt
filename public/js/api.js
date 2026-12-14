export async function submitOrder(payload) {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('INVALID_RESPONSE');
  }
  if (!res.ok && !data.code) {
    data.code = `HTTP_${res.status}`;
  }
  data.ok = res.ok;
  data.status = res.status;
  return data;
}

export async function fetchConfig() {
  try {
    const res = await fetch('/api/config');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}