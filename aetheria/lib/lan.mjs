import { networkInterfaces } from 'node:os';
export function lanUrls(port, interfaces) {
  if(!interfaces) {try {interfaces=networkInterfaces();} catch {return [];}}
  const addresses=Object.values(interfaces).flat().filter(Boolean)
    .filter(i=>!i.internal && (i.family==='IPv4' || i.family===4))
    .map(i=>i.address).filter(ip=>/^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(ip));
  return [...new Set(addresses)].map(ip=>`http://${ip}:${port}`);
}
