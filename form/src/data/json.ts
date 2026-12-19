// Data that ships with FORM is fetched, not imported: a browser remembers a failed import for as long as the page is open,
// so "Try again" could never work after one bad moment of signal.
export async function loadJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw Error(`${r.status} for ${url}`);
  return r.json() as Promise<T>;
}
