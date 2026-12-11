'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const service = process.argv[2];
const address = process.argv[3];
if (!service || !address) throw Error('Usage: node bridge.cjs <unpacked-service-directory> <LAN-IPv4>');
const { RezkaTransport } = require(path.resolve(service, 'transport.cjs'));
const { createProvider } = require(path.resolve(service, 'provider.cjs'));
const provider = createProvider({ transport: new RezkaTransport({ mirror: 'https://hdrezka-home.tv',
  allowedHosts: ['hdrezka-home.tv','rezka.ag','hdrezka.ag','rezka.si','rzk.ac'] }) });
const plugin = fs.readFileSync(path.join(__dirname, 'rezka-catalog.js'), 'utf8');
const cache = new Map();
http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/rezka.js') {
    res.setHeader('Content-Type','application/javascript; charset=utf-8');
    return res.end('window.RezkaCatalogAddress='+JSON.stringify('http://'+address+':18746')+';\n'+plugin);
  }
  res.setHeader('Content-Type','application/json; charset=utf-8');
  const method = u.pathname.slice(1);
  if (!['catalog','search'].includes(method)) { res.writeHead(404); return res.end('{}'); }
  const page = Number(u.searchParams.get('page') || 1);
  const params = method === 'catalog' ? {page, category:u.searchParams.get('category') || '', sort:u.searchParams.get('sort') || 'new'} : {page,query:u.searchParams.get('query') || ''};
  if (!Number.isInteger(page) || page < 1 || page > 10000 || (params.query || '').length > 200) {res.writeHead(400); return res.end('{}');}
  const key = method + JSON.stringify(params);
  try {
    let hit = cache.get(key);
    if (!hit || hit.until < Date.now()) {
      hit = {until:Date.now()+120000, result:provider.dispatch(method,params)};
      if(cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(key,hit);
    }
    res.end(JSON.stringify(await hit.result));
  } catch(e) {
    cache.delete(key); res.writeHead(502); res.end(JSON.stringify({error:e.code || 'UPSTREAM_ERROR'}));
  }
}).listen(18746, address);
