// The visitor's IP address, without a port number.
// Azure's front door passes the address on as "148.252.144.184:18366" (with the port),
// which the rate limiter rejects as an invalid IP, so the request fails.
const net = require('net');

function clientIp(req) {
  let ip = String(req.ip || req.socket?.remoteAddress || '').trim();
  const bracketed = ip.match(/^\[([^\]]+)\](?::\d+)?$/); // [2001:db8::1]:443
  if (bracketed) ip = bracketed[1];
  else if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) ip = ip.replace(/:\d+$/, ''); // 1.2.3.4:5678
  if (ip.startsWith('::ffff:') && net.isIPv4(ip.slice(7))) ip = ip.slice(7);
  return net.isIP(ip) ? ip : '0.0.0.0';
}

module.exports = { clientIp };
