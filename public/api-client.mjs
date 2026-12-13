// Hosted on the web there is no local server to start: say so in terms a visitor can act on.
const local = () => typeof location === 'undefined' || /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
export async function requestApi(route, data, fetcher = fetch, timeout = 20000) {
  let response;
  try {
    response = await fetcher(`/api/${route}`, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data), signal: AbortSignal.timeout(timeout)
    });
  } catch (error) {
    throw new Error(error.name === 'TimeoutError'
      ? 'The store request timed out. Try again or upload its size-chart photo.'
      : local() ? 'DripCheck cannot reach its server. Run npm.cmd start in the FitCheck folder and reload this page.' : 'DripCheck could not be reached. Check your connection and try again.');
  }
  let result;
  try { result = await response.json(); }
  catch { throw new Error(local() ? 'This page is not connected to the DripCheck API. Open the address shown by npm.cmd start.' : `DripCheck had a problem (${response.status}). Try again in a moment.`); }
  if (!response.ok) throw Object.assign(new Error(result.error || `Request failed (${response.status}). Try again or upload a chart photo.`), { data: result });
  return result;
}

// When a store refuses DripCheck's server but allows shoppers' browsers (CORS), fetch the product page from
// this browser and let the server read the HTML instead.
export async function pageFromBrowser(url, fetcher = fetch) {
  const response = await fetcher(url, { credentials: 'omit', signal: AbortSignal.timeout(20000) });
  if (!response.ok || !/text\/html/i.test(response.headers.get('content-type') || '')) throw new Error('unavailable');
  const html = await response.text();
  if (html.length > 3_500_000) throw new Error('too large');
  return { url: response.url || url, html };
}
export async function importProduct(data, fetcher = fetch) {
  try { return await requestApi('import', data, fetcher, 60000); }
  catch (error) {
    if (!error.data?.fetchInBrowser) throw error;
    let page;
    try { page = await pageFromBrowser(data.url, fetcher); } catch { throw error; }
    return requestApi('import', { ...data, url: page.url, html: page.html }, fetcher, 60000);
  }
}
