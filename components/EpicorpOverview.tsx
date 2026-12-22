import Link from 'next/link'
import { EPICORP_REPOS } from '@/lib/epicorp'

const ZONES: [string, string, string][] = [
  ['DMZ', 'Authentik (identité), serveur NetBird', 'Seule zone jointe par Tailscale, sur deux services précis'],
  ['Kubernetes', 'K3S : 3 masters, 3 workers, Argo CD, Vault, plateforme CTF', 'Accessible uniquement par NetBird, selon les groupes Authentik'],
  ['Exploitation', 'Bastion Warpgate, PKI step-ca, observabilité (VictoriaMetrics, Loki, Grafana)', 'Accessible uniquement par NetBird'],
  ['Synchronisation', 'pfsync et CARP entre les deux pare-feux', 'Zone dédiée, sans DHCP'],
]

const STATS: [string, string][] = [
  ['0', 'port ouvert depuis Internet'],
  ['2', 'pare-feux OPNsense en haute disponibilité'],
  ['6', 'nœuds K3S (3 masters, 3 workers)'],
  ['4', 'dépôts publics sur GitHub'],
]

export default function EpicorpOverview() {
  return (
    <>
      <style>{`
        .epc-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:28px; }
        @media (max-width:800px) { .epc-stats { grid-template-columns:repeat(2,1fr); } }
        .epc-stat { border:1px solid var(--border); border-radius:16px; padding:18px 20px; background:color-mix(in srgb, var(--bg) 78%, transparent); }
        .epc-stat b { display:block; font-size:28px; font-weight:700; letter-spacing:-.02em; color:var(--accent); line-height:1.1; margin-bottom:6px; }
        .epc-stat span { font-size:13px; color:var(--mid); line-height:1.5; }
        .epc-note { border:1px solid var(--border); border-left:3px solid var(--accent); border-radius:12px; padding:14px 18px; margin-bottom:24px; color:var(--mid); font-size:15px; line-height:1.7; background:color-mix(in srgb, var(--bg) 78%, transparent); }
        .epc-note b { color:var(--ink); }
        .epc-note a { color:var(--ink); font-weight:600; text-decoration:underline; text-underline-offset:3px; }
        .epc-table td:first-child { font-family:var(--fb); font-size:14px; }
      `}</style>
      <p className="epc-note">
        <b>Projet de groupe.</b> EPICORP a été construit en équipe à l&apos;EPITA. Les dépôts publiés ici sont des copies de ceux de l&apos;équipe : <a href={EPICORP_REPOS.infra} target="_blank" rel="noopener noreferrer">infrastructure</a>, <a href={EPICORP_REPOS.ctfd} target="_blank" rel="noopener noreferrer">plateforme CTF</a> et <a href={EPICORP_REPOS.docs} target="_blank" rel="noopener noreferrer">documentation</a>. Les secrets y sont chiffrés. Pour une autre approche d&apos;une plateforme CTF, voir <Link href="/projets/penetrate-and-destroy">PenetrateAndDestroy</Link>.
      </p>
      <div className="epc-stats">
        {STATS.map(([n, l]) => <div key={l} className="epc-stat"><b>{n}</b><span>{l}</span></div>)}
      </div>
      <p className="kd-note" style={{ marginTop: 0, marginBottom: 20 }}>
        Le serveur ne fait que sortir. L&apos;accès passe par deux réseaux privés empilés : Tailscale comme « Internet » du projet, qui n&apos;expose presque rien, et NetBird comme vrai VPN d&apos;accès aux services. Les pare-feux découpent le réseau en zones, et la décision de qui accède à quoi se prend dans NetBird.
      </p>
      <div className="kd-table-wrap" style={{ marginTop: 0 }}>
        <table className="kd-table epc-table">
          <thead><tr><th>Zone</th><th>Ce qui y vit</th><th>Accès</th></tr></thead>
          <tbody>{ZONES.map(r => <tr key={r[0]}>{r.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  )
}
