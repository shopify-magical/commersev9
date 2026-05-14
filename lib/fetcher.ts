export const fetcher = (...args: Parameters<typeof fetch>) =>
  fetch(...args).then((r) => {
    if (!r.ok) throw new Error(r.statusText)
    return r.json()
  })