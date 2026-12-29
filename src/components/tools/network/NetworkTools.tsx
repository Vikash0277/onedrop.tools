"use client";

import { useMemo, useState } from "react";
import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import {
  binaryToIpv4,
  calculateSubnetInfo,
  ipRangeToCidr,
  ipv4ToBinary,
  ipv4ToIpv6,
  parseEmailHeaders,
} from "@/lib/engines/phase35";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";

function sub(r: ReturnType<typeof calculateSubnetInfo>): string {
  return [
    `CIDR: ${r.cidr}`,
    `IP address: ${r.ip}`,
    `Network address: ${r.network}`,
    `Broadcast address: ${r.broadcast}`,
    `Usable host range: ${r.firstHost} – ${r.lastHost}`,
    `Usable hosts: ${r.usableHosts}`,
    `Total addresses: ${r.totalAddresses}`,
    `Subnet mask: ${r.subnetMask}`,
    `Wildcard mask: ${r.wildcardMask}`,
    `IP class: ${r.ipClass}`,
    `Private range: ${r.isPrivate ? "Yes" : "No"}`,
    `IP in binary: ${r.ipBinary}`,
  ].join("\n");
}

const CONFIGS: Record<string, FormToolConfig> = {
  "binary-to-ip": {
    live: true,
    fields: [
      { id: "binary", label: "32-bit binary address", type: "text", defaultValue: "11000000.10101000.00000001.00000001", placeholder: "32 zeros and ones, dots or spaces optional" },
    ],
    run: (v) => {
      const ip = binaryToIpv4(v.binary);
      const value = ip.split(".").map((part) => Number(part).toString(16).padStart(2, "0")).join("");
      return `IPv4 address: ${ip}\nHexadecimal (32-bit): 0x${value}\nDecimal (32-bit): ${value.split("").reduce((acc, ch) => acc * 16 + parseInt(ch, 16), 0) >>> 0}`;
    },
    outputLabel: "IPv4 result",
    fileName: "binary-to-ip.txt",
  },
  "ip-to-binary": {
    live: true,
    fields: [
      { id: "ip", label: "IPv4 address", type: "text", defaultValue: "192.168.1.1", placeholder: "e.g. 10.0.0.1" },
    ],
    run: (v) => {
      const r = ipv4ToBinary(v.ip);
      const decimal = v.ip.trim().split(".").reduce((acc, part) => (acc << 8 >>> 0) + Number(part), 0) >>> 0;
      return `Dotted binary: ${r.dotted}\nContiguous binary: ${r.contiguous}\nDecimal (32-bit): ${decimal}\nHexadecimal: 0x${decimal.toString(16).padStart(8, "0")}`;
    },
    outputLabel: "Binary result",
    fileName: "ip-to-binary.txt",
  },
  "cidr-calculator": {
    live: true,
    fields: [
      { id: "cidr", label: "IPv4 address with prefix", type: "text", defaultValue: "192.168.1.130/24", placeholder: "e.g. 10.0.0.10/8" },
    ],
    run: (v) => sub(calculateSubnetInfo(v.cidr)),
    outputLabel: "CIDR details",
    fileName: "cidr-details.txt",
  },
  "subnet-calculator": {
    live: true,
    fields: [
      { id: "ip", label: "IPv4 address", type: "text", defaultValue: "192.168.1.10", placeholder: "e.g. 172.16.5.20" },
      { id: "prefix", label: "Prefix length (0–32)", type: "number", defaultValue: "24", min: 0, max: 32, step: 1 },
    ],
    run: (v) => sub(calculateSubnetInfo(v.ip, Number(v.prefix))),
    outputLabel: "Subnet details",
    fileName: "subnet-details.txt",
  },
  "ipv4-to-ipv6-converter": {
    live: true,
    fields: [
      { id: "ip", label: "IPv4 address", type: "text", defaultValue: "192.168.1.1", placeholder: "e.g. 8.8.8.8" },
    ],
    run: (v) => {
      const r = ipv4ToIpv6(v.ip);
      return `IPv4: ${r.ipv4}\nIPv4-mapped IPv6: ${r.mapped}\nFull expanded mapped form: ${r.expandedMapped}\nIPv4-compatible IPv6 (deprecated): ${r.compatible}\nCompact hex form: ${r.compactHex}\nDotted-quad hex form: ${r.dottedQuadHex}`;
    },
    outputLabel: "IPv6 representations",
    fileName: "ipv4-to-ipv6.txt",
  },
  "ip-range-to-cidr": {
    live: true,
    fields: [
      { id: "start", label: "Start IP address", type: "text", defaultValue: "192.168.1.0" },
      { id: "end", label: "End IP address", type: "text", defaultValue: "192.168.1.255" },
    ],
    run: (v) => {
      const blocks = ipRangeToCidr({ start: v.start, end: v.end });
      return `${blocks.length} CIDR block(s) cover this range:\n\n${blocks.join("\n")}`;
    },
    outputLabel: "CIDR blocks",
    fileName: "ip-range-cidr.txt",
  },
  "email-header-analyzer-paste": {
    live: true,
    fields: [
      { id: "headers", label: "Paste full email headers", type: "textarea", defaultValue: "From: Asha <asha@example.com>\nTo: Rohan <rohan@example.org>\nSubject: Invoice follow-up\nDate: Tue, 1 Dec 2026 10:00:00 +0000\nMessage-ID: <abc123@example.com>\nAuthentication-Results: spf=pass; dkim=pass; dmarc=pass\nReceived: from mail.example.com\nReceived: from sender.example.com\n", rows: 9, wide: true },
    ],
    run: (v) => parseEmailHeaders(v.headers).report,
    outputLabel: "Header analysis",
    fileName: "email-header-analysis.txt",
  },
};

/* ── Port reference ────────────────────────────────────────────────────── */

const PORTS: Array<{ port: number; protocol: string; service: string; description: string }> = [
  { port: 20, protocol: "TCP", service: "FTP data", description: "File Transfer Protocol data transfer channel" },
  { port: 21, protocol: "TCP", service: "FTP control", description: "File Transfer Protocol command channel" },
  { port: 22, protocol: "TCP", service: "SSH / SFTP", description: "Secure Shell and secure file transfer" },
  { port: 23, protocol: "TCP", service: "Telnet", description: "Legacy unencrypted remote login; avoid on public networks" },
  { port: 25, protocol: "TCP", service: "SMTP", description: "Simple Mail Transfer Protocol server-to-server relay" },
  { port: 53, protocol: "TCP/UDP", service: "DNS", description: "Domain Name System name resolution" },
  { port: 67, protocol: "UDP", service: "DHCP server", description: "Dynamic Host Configuration Protocol server" },
  { port: 68, protocol: "UDP", service: "DHCP client", description: "Dynamic Host Configuration Protocol client" },
  { port: 80, protocol: "TCP", service: "HTTP", description: "Unencrypted web traffic; redirect to HTTPS" },
  { port: 110, protocol: "TCP", service: "POP3", description: "Post Office Protocol version 3 mail retrieval" },
  { port: 123, protocol: "UDP", service: "NTP", description: "Network Time Protocol clock synchronisation" },
  { port: 143, protocol: "TCP", service: "IMAP", description: "Internet Message Access Protocol mail access" },
  { port: 161, protocol: "UDP", service: "SNMP", description: "Simple Network Management Protocol monitoring" },
  { port: 389, protocol: "TCP/UDP", service: "LDAP", description: "Lightweight Directory Access Protocol" },
  { port: 443, protocol: "TCP", service: "HTTPS", description: "HTTP over TLS encrypted web traffic" },
  { port: 445, protocol: "TCP", service: "SMB", description: "Server Message Block file and printer sharing" },
  { port: 465, protocol: "TCP", service: "SMTPS", description: "SMTP over TLS for mail submission" },
  { port: 514, protocol: "UDP", service: "Syslog", description: "System log message forwarding" },
  { port: 587, protocol: "TCP", service: "SMTP submission", description: "Authenticated outbound mail submission with STARTTLS" },
  { port: 636, protocol: "TCP", service: "LDAPS", description: "LDAP over TLS" },
  { port: 993, protocol: "TCP", service: "IMAPS", description: "IMAP over TLS" },
  { port: 995, protocol: "TCP", service: "POP3S", description: "POP3 over TLS" },
  { port: 1194, protocol: "UDP", service: "OpenVPN", description: "Common OpenVPN port (configurable)" },
  { port: 1433, protocol: "TCP", service: "Microsoft SQL Server", description: "SQL Server database default port" },
  { port: 1521, protocol: "TCP", service: "Oracle Database", description: "Oracle TNS listener default port" },
  { port: 1883, protocol: "TCP", service: "MQTT", description: "MQTT message broker for IoT" },
  { port: 2049, protocol: "TCP", service: "NFS", description: "Network File System" },
  { port: 2181, protocol: "TCP", service: "ZooKeeper", description: "Apache ZooKeeper client port" },
  { port: 2375, protocol: "TCP", service: "Docker API", description: "Unencrypted Docker daemon API; keep restricted" },
  { port: 2376, protocol: "TCP", service: "Docker TLS", description: "Docker daemon API over TLS" },
  { port: 3000, protocol: "TCP", service: "Dev web app", description: "Common local development server port" },
  { port: 3306, protocol: "TCP", service: "MySQL / MariaDB", description: "MySQL-compatible database default port" },
  { port: 3389, protocol: "TCP", service: "RDP", description: "Remote Desktop Protocol" },
  { port: 5000, protocol: "TCP", service: "Flask / UPnP", description: "Common development server port; also used by UPnP" },
  { port: 5432, protocol: "TCP", service: "PostgreSQL", description: "PostgreSQL database default port" },
  { port: 5672, protocol: "TCP", service: "AMQP", description: "RabbitMQ and AMQP brokers" },
  { port: 6379, protocol: "TCP", service: "Redis", description: "Redis data store default port" },
  { port: 6443, protocol: "TCP", service: "Kubernetes API", description: "Kubernetes API server port" },
  { port: 8080, protocol: "TCP", service: "HTTP alt", description: "Common alternative HTTP / proxy port" },
  { port: 8443, protocol: "TCP", service: "HTTPS alt", description: "Common alternative HTTPS port" },
  { port: 9000, protocol: "TCP", service: "PHP-FPM / MinIO", description: "Frequently used by PHP-FPM and object storage" },
  { port: 9092, protocol: "TCP", service: "Kafka", description: "Apache Kafka broker default port" },
  { port: 9200, protocol: "TCP", service: "Elasticsearch", description: "Elasticsearch HTTP API" },
  { port: 11211, protocol: "TCP/UDP", service: "Memcached", description: "Memcached cache default port" },
  { port: 27017, protocol: "TCP", service: "MongoDB", description: "MongoDB database default port" },
];

export function PortNumberReference() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return PORTS;
    return PORTS.filter((item) => `${item.port} ${item.protocol} ${item.service} ${item.description}`.toLowerCase().includes(clean));
  }, [query]);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="port-search" className={labelClass}>Search by port number, service or description</label>
        <input id="port-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. 443, ssh, database" className={inputClass} />
      </div>
      <p className="text-xs text-[var(--text-muted)]">{filtered.length} of {PORTS.length} common ports shown. Always confirm the service actually listening on a server; ports are conventions, not guarantees.</p>
      <div className="overflow-auto rounded-2xl border border-[var(--border-subtle)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-[var(--bg-card)] text-xs text-[var(--text-secondary)]">
            <tr><th className="px-3 py-2">Port</th><th className="px-3 py-2">Protocol</th><th className="px-3 py-2">Service</th><th className="px-3 py-2">Description</th></tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={`${item.port}-${item.protocol}`} className="border-t border-[var(--border-subtle)] text-[var(--text-primary)]">
                <td className="px-3 py-2 font-mono">{item.port}</td>
                <td className="px-3 py-2 font-mono text-[var(--text-secondary)]">{item.protocol}</td>
                <td className="px-3 py-2 font-medium">{item.service}</td>
                <td className="px-3 py-2 text-[var(--text-secondary)]">{item.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && <p className="text-sm text-[var(--text-muted)]">No port matches that search.</p>}
    </div>
  );
}

/* ── Visual subnet summary wrapper? ConfigFormTool already outputs text. ── */

export function NetworkTool({ slug }: { slug: string }) {
  if (slug === "port-number-reference") return <PortNumberReference />;
  const config = CONFIGS[slug];
  if (!config) return null;
  return <ConfigFormTool slug={slug} config={config} />;
}
