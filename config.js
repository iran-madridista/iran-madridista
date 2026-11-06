/*
 * Cloudflare Worker proxy for API-Football.
 * Add API_FOOTBALL_KEY as a Worker secret. Never put the key in frontend files.
 */
const API_ORIGIN = 'https://v3.football.api-sports.io';
const ALLOWED = new Set([
  'fixtures', 'fixtures/events', 'fixtures/lineups', 'fixtures/statistics',
  'standings', 'players/squads', 'players', 'transfers', 'teams', 'leagues'
]);
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};
function json(data, status=200, extra={}) {
  return new Response(JSON.stringify(data), {status, headers:{'Content-Type':'application/json; charset=utf-8', ...cors, ...extra}});
}
export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') return new Response(null, {status:204, headers:cors});
    if (request.method !== 'GET') return json({error:'Only GET requests are allowed.'},405);
    if (!env.API_FOOTBALL_KEY) return json({error:'Worker secret API_FOOTBALL_KEY is missing.'},500);
    const incoming = new URL(request.url);
    const endpoint = incoming.pathname.replace(/^\/+|\/+$/g,'');
    if (!ALLOWED.has(endpoint)) return json({error:'Endpoint is not allowed.'},404);
    const upstream = new URL(API_ORIGIN + '/' + endpoint);
    upstream.search = incoming.search;
    const cache = caches.default;
    const cacheKey = new Request(upstream.toString(), {method:'GET'});
    let cached = await cache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      Object.entries(cors).forEach(([k,v])=>headers.set(k,v));
      headers.set('X-IM-Cache','HIT');
      return new Response(cached.body,{status:cached.status,headers});
    }
    try {
      const upstreamResponse = await fetch(upstream.toString(), {
        method:'GET', headers:{'x-apisports-key':env.API_FOOTBALL_KEY, 'Accept':'application/json'}
      });
      const body = await upstreamResponse.text();
      const headers = new Headers({'Content-Type':'application/json; charset=utf-8', ...cors, 'Cache-Control':'public, max-age=60'});
      const response = new Response(body,{status:upstreamResponse.status,headers});
      if (upstreamResponse.ok) ctx.waitUntil(cache.put(cacheKey,response.clone()));
      return response;
    } catch (error) {
      return json({error:'Could not reach API-Football.', detail:String(error)},502);
    }
  }
};
