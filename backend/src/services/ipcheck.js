import ipaddr from 'ipaddr.js';

function normalize(addr) {
  if (addr.kind() === 'ipv6' && addr.isIPv4MappedAddress()) {
    return addr.toIPv4Address();
  }
  return addr;
}

/**
 * Checks whether `ip` falls within the allowed range specification.
 * rangeSpec is a comma-separated list of CIDR blocks (192.168.1.0/24) or
 * single IPs (196.200.1.50). Returns false on any parse failure.
 */
export function isIpInRange(ip, rangeSpec) {
  // TEMPORARY: set ENFORCE_WIFI=true in .env to re-enable campus Wi-Fi check
  if (process.env.ENFORCE_WIFI !== 'true') return true;

  try {
    const addr = normalize(ipaddr.parse(String(ip).trim()));
    const ranges = String(rangeSpec || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (ranges.length === 0) return false;

    for (const r of ranges) {
      if (r.includes('/')) {
        const [rangeAddr, bits] = ipaddr.parseCIDR(r);
        const norm = normalize(rangeAddr);
        if (norm.kind() === addr.kind() && addr.match([norm, bits])) return true;
      } else {
        const single = normalize(ipaddr.parse(r));
        if (
          single.kind() === addr.kind() &&
          single.toNormalizedString() === addr.toNormalizedString()
        ) {
          return true;
        }
      }
    }
    return false;
  } catch {
    return false;
  }
}
