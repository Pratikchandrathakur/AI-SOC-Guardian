/* Wazuh-shape event scenarios used by the in-app simulator. */
export type SimScenario = {
  name: string;
  weight: number;
  build: () => Record<string, unknown>;
};

const agents = [
  { id: "001", name: "web-dmz-01", ip: "10.0.10.11" },
  { id: "002", name: "web-dmz-02", ip: "10.0.10.12" },
  { id: "010", name: "corp-laptop-22", ip: "10.0.20.84" },
  { id: "011", name: "corp-laptop-09", ip: "10.0.20.91" },
  { id: "020", name: "finance-db-01", ip: "10.0.30.4" },
  { id: "030", name: "infra-bastion", ip: "10.0.5.10" },
];
const externalIps = [
  "45.137.21.18",
  "185.220.101.42",
  "104.244.74.211",
  "194.165.16.77",
  "203.0.113.55",
];
const users = ["root", "admin", "jsmith", "service-acct", "build", "ec2-user"];
const rand = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

const pick = () => ({ agent: rand(agents), srcip: rand(externalIps), user: rand(users) });

export const scenarios: SimScenario[] = [
  {
    name: "SSH brute force",
    weight: 4,
    build: () => {
      const { agent, srcip, user } = pick();
      return {
        rule: {
          id: 5712,
          level: 10,
          description: "sshd: brute force trying to get access to the system",
          mitre: { tactic: ["Credential Access"], technique: ["T1110.001"] },
          groups: ["authentication_failures", "ssh"],
        },
        agent,
        data: { srcip, srcuser: user },
        decoder: { name: "sshd" },
        full_log: `Failed password for ${user} from ${srcip} port 41213 ssh2`,
        location: "/var/log/auth.log",
      };
    },
  },
  {
    name: "Web SQL injection attempt",
    weight: 3,
    build: () => {
      const { agent, srcip } = pick();
      return {
        rule: {
          id: 31103,
          level: 10,
          description: "SQL injection attempt detected in URL parameter",
          mitre: { tactic: ["Initial Access"], technique: ["T1190"] },
          groups: ["web", "attack", "sql_injection"],
        },
        agent,
        data: { srcip },
        decoder: { name: "web-accesslog" },
        full_log: `GET /search?q=' OR 1=1-- - 200 from ${srcip}`,
      };
    },
  },
  {
    name: "Ransomware-like file activity",
    weight: 1,
    build: () => {
      const { agent, user } = pick();
      return {
        rule: {
          id: 100210,
          level: 14,
          description: "Ransomware: massive file rename to .locked extension",
          mitre: { tactic: ["Impact"], technique: ["T1486"] },
          groups: ["ransomware", "syscheck"],
        },
        agent,
        data: { srcuser: user },
        decoder: { name: "syscheck" },
        full_log: `User ${user} renamed 4231 files to .locked in /home`,
      };
    },
  },
  {
    name: "Privilege escalation via sudo",
    weight: 2,
    build: () => {
      const { agent, user } = pick();
      return {
        rule: {
          id: 5402,
          level: 12,
          description: "Successful sudo to ROOT executed",
          mitre: { tactic: ["Privilege Escalation"], technique: ["T1548.003"] },
          groups: ["sudo", "syslog"],
        },
        agent,
        data: { srcuser: user, dstuser: "root" },
        decoder: { name: "sudo" },
        full_log: `${user} : TTY=pts/0 ; PWD=/home/${user} ; USER=root ; COMMAND=/bin/bash`,
      };
    },
  },
  {
    name: "Malware signature match",
    weight: 2,
    build: () => {
      const { agent } = pick();
      return {
        rule: {
          id: 87105,
          level: 13,
          description: "ClamAV: Malware signature detected (Trojan.GenericKD)",
          mitre: { tactic: ["Execution"], technique: ["T1204.002"] },
          groups: ["clamav", "malware"],
        },
        agent,
        decoder: { name: "clamd" },
        full_log: "/tmp/payload.bin: Trojan.GenericKD-9912004 FOUND",
      };
    },
  },
  {
    name: "Lateral movement via SMB",
    weight: 1,
    build: () => {
      const { agent, srcip, user } = pick();
      return {
        rule: {
          id: 60204,
          level: 11,
          description: "Suspicious SMB connection from internal host (PsExec-like)",
          mitre: { tactic: ["Lateral Movement"], technique: ["T1021.002"] },
          groups: ["windows", "smb", "lateral"],
        },
        agent,
        data: { srcip, srcuser: user, dstip: "10.0.30.4" },
        decoder: { name: "windows-eventlog" },
        full_log: `SMB connection from ${srcip} user ${user} -> 10.0.30.4 service PSEXESVC`,
      };
    },
  },
  {
    name: "Benign info: file change",
    weight: 5,
    build: () => {
      const { agent } = pick();
      return {
        rule: {
          id: 550,
          level: 3,
          description: "Integrity checksum changed",
          groups: ["syscheck", "ossec"],
        },
        agent,
        decoder: { name: "syscheck" },
        full_log: "File '/etc/hosts' checksum changed.",
      };
    },
  },
];

export function pickScenario(): SimScenario {
  const total = scenarios.reduce((a, s) => a + s.weight, 0);
  let r = Math.random() * total;
  for (const s of scenarios) {
    r -= s.weight;
    if (r <= 0) return s;
  }
  return scenarios[0];
}
