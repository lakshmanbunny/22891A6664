const API_URL = "http://localhost:3001";

export async function createShortUrls(payload) {
  const res = await fetch(`${API_URL}/shorturls`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function getUrls() {
  const res = await fetch(`${API_URL}/api/urls`);
  return res.json();
}

export async function getStats(shortcode) {
  const res = await fetch(`${API_URL}/shorturls/${shortcode}`);
  return res.json();
}
