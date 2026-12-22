import type { Story } from './kort'

export const EPICORP_REPOS = {
  infra: 'https://github.com/kim-tsr/epicorp-infrastructure',
  ctfd: 'https://github.com/kim-tsr/epicorp-ctfd',
  docs: 'https://github.com/kim-tsr/epicorp-docs',
}

// Projet de groupe : le récit est écrit à la première personne du pluriel.
export const EPICORP: Story = {
  title: 'EPICORP : une entreprise fictive de CTF, avec une vraie infrastructure derrière',
  intro: "EPICORP est un projet de groupe réalisé à l'EPITA. Nous avons simulé une entreprise qui organise des CTF, et pour lui donner une vraie infrastructure, nous avons tout décrit en code : l'hôte Proxmox, le réseau, les machines, un cluster Kubernetes et les services qui tournent dessus (SSO Authentik, coffre Vault, PKI interne, bastion). Par-dessus, une plateforme CTF dont les challenges tournent dans des boxes isolées, indépendantes les unes des autres et du reste du réseau. Voici comment nous l'avons construit, et ce que nous en retenons.",
  tech: ['Proxmox', 'Terraform', 'Ansible', 'OPNsense (HA)', 'Tailscale', 'NetBird', 'Authentik', 'Vault', 'step-ca', 'Warpgate', 'K3S', 'Argo CD', 'SOPS + age', 'CTFd', 'Next.js', 'WireGuard', 'nftables', 'gVisor'],
  repos: [
    { label: 'Infrastructure (GitHub)', href: EPICORP_REPOS.infra },
    { label: 'Plateforme CTF (GitHub)', href: EPICORP_REPOS.ctfd },
    { label: 'Documentation (GitHub)', href: EPICORP_REPOS.docs },
  ],
  steps: [
    {
      title: "Une entreprise fictive, un vrai serveur, une règle : rien n'entre depuis Internet",
      text: [
        "Le matériel est un serveur physique de l'école, un Dell PowerEdge R420 avec 128 Go de RAM, sur lequel tourne Proxmox. Il n'a ni adresse IP publique ni nom de domaine public : il sort sur Internet par une passerelle qui fait du NAT, et rien ne peut y entrer. Cette contrainte a dicté presque toute l'architecture.",
        "Le plan de construction a été écrit avant le code, sous la forme de quatorze phases : préparation, hôte, réseau, machines, PKI, accès, identité, bastion, Kubernetes, observabilité, durcissement, sauvegardes. Chaque phase a ses critères de validation, et on ne passe à la suivante que lorsqu'ils sont tous verts. Les écarts par rapport au plan passent par une décision d'architecture écrite avant de coder : il y en a plus de vingt.",
      ],
    },
    {
      title: "Un réseau sans porte d'entrée, en deux couches",
      text: [
        "Comme rien n'est publié, il fallait un moyen d'atteindre les services. Nous avons empilé deux réseaux privés. Tailscale joue le rôle d'« Internet » du projet, mais n'expose que trois choses : le point d'entrée du VPN, la page de connexion et l'hôte, ce dernier comme accès de secours, l'équivalent d'une console KVM chez un hébergeur. NetBird, auto-hébergé sur le serveur, est le vrai VPN d'accès à tous les services internes.",
        "Derrière, deux pare-feux OPNsense en haute disponibilité (CARP et pfsync) découpent le réseau en zones : une DMZ pour l'identité et le VPN, une zone Kubernetes, une zone d'exploitation pour le bastion, la PKI et l'observabilité. Les règles du pare-feu sont minimales et protègent l'infrastructure. La décision de qui accède à quoi se prend dans NetBird, avec des politiques décrites en code et pilotées par les groupes d'Authentik.",
        "Le nom de domaine est interne (epicorp.internal), et une même zone est vue différemment selon d'où l'on l'interroge : par les machines, par les ordinateurs derrière Tailscale, par ceux connectés à NetBird. C'est ce partage de la résolution de noms qui nous a coûté le plus de réflexion.",
      ],
    },
    {
      title: "L'identité et la confiance : Authentik et une autorité de certification interne",
      text: [
        "Tous les comptes passent par Authentik : c'est le SSO d'EPICORP, avec authentification multifacteur. Ses groupes pilotent l'accès au VPN, aux applications et à la plateforme CTF.",
        "Comme il n'y a pas de domaine public, il n'y a pas non plus de certificats publics. Nous avons monté une autorité interne : une racine créée hors ligne et jamais posée sur une VM, une intermédiaire sur la machine de PKI (step-ca) qui émet des certificats de 30 jours renouvelés automatiquement par ACME. Chaque ordinateur installe la racine une seule fois.",
        "Cette PKI a créé une dépendance circulaire que la documentation consigne : step-ca doit joindre le serveur VPN et l'identité pour leur émettre un certificat, alors que les ordinateurs ne peuvent pas joindre NetBird sans certificat. Il a fallu ordonner les phases pour la casser.",
      ],
    },
    {
      title: "Les secrets : SOPS et age dans le dépôt, Vault pour les applications",
      text: [
        "Le dépôt d'infrastructure contient des secrets, mais jamais en clair : ils sont chiffrés avec SOPS et age, avec une clé par administrateur. La clé privée de la racine de la PKI n'existe que chiffrée dans le dépôt. gitleaks est configuré dans le dépôt, et nous l'avons relancé sur tout l'historique avant de le rendre public.",
        "Les applications, elles, lisent leurs secrets dans Vault, injectés dans Kubernetes par l'opérateur de secrets. L'inventaire de tous les secrets, leur emplacement et leur rotation sont documentés dans un fichier dédié.",
      ],
    },
    {
      title: "Kubernetes en GitOps, et une observabilité séparée",
      text: [
        "La plateforme est un cluster K3S en haute disponibilité (trois masters, trois workers) déployé en GitOps avec Argo CD : ce qui est dans le dépôt est ce qui tourne. Un second petit cluster, séparé, héberge VictoriaMetrics, Loki et Grafana, pour que la supervision survive à une panne du cluster qu'elle surveille.",
        "Le processeur du serveur est ancien : huit threads sans hyperthreading et sans AVX2. Nous avons donc dimensionné les machines en conséquence et démarré la flotte par lots, et chaque nouvelle image doit être vérifiée, car une image compilée pour une génération de processeur plus récente plante au démarrage.",
        "Un plan de reprise d'activité et un plan de continuité ont été rédigés : classes de criticité, objectifs de reprise, scénarios de sinistre, dont un rançongiciel qui chiffrerait les disques des machines.",
      ],
    },
    {
      title: "La plateforme CTF : CTFd en mode headless et un front sur mesure",
      text: [
        "Pour les joueurs, nous avons gardé CTFd pour ce qu'il fait bien (comptes, challenges, flags, indices, scoring) et nous l'avons mis derrière un front Next.js qui ne parle qu'à son API. Le navigateur ne voit jamais le jeton d'API : le serveur Next le garde dans un cookie httpOnly.",
        "CTFd open source ne gère pas OIDC. Nous avons donc écrit un plugin qui ajoute la connexion avec le compte EPICORP (code d'autorisation avec PKCE) et synchronise les rôles depuis les groupes d'Authentik : administrateur, utilisateur, ou banni si le compte est désactivé. La synchronisation se refait à chaque connexion et toutes les dix minutes.",
        "Les images sont construites par la CI de GitLab à chaque fusion sur la branche principale, puis déployées par Argo CD.",
      ],
      snippets: [{
        file: 'rôles CTFd selon les groupes Authentik', lang: 'text', code: `groupe administrateur          ->  admin CTFd
groupe commençant par grp-public-usr-  ->  utilisateur
aucun groupe, compte désactivé  ->  banni

appliqué à chaque connexion
et toutes les 10 minutes (CronJob)`,
      }],
    },
    {
      title: "Des challenges sécurisés et indépendants : une box par joueur, un tunnel par joueur",
      text: [
        "Les challenges de type web et pwn tournent dans des boxes dédiées, à la manière de Hack The Box. Un joueur lance sa box depuis la page du challenge, et c'est un pod Kubernetes qui n'existe que pour lui et pour ce challenge. Il n'est joignable qu'à travers le tunnel WireGuard personnel du joueur : il télécharge un fichier de configuration depuis le front.",
        "L'isolement est posé à plusieurs niveaux. Une passerelle WireGuard avec des règles nftables n'autorise un joueur à atteindre que les ports déclarés de ses propres boxes, jamais celles des autres. Elle interroge CTFd toutes les quinze secondes pour connaître l'état voulu et reconstruit tout à son redémarrage. Les boxes elles-mêmes tournent sans droits root, en lecture seule, et sans aucune sortie réseau, avec la possibilité de les exécuter dans gVisor pour ajouter une couche de séparation du noyau.",
        "Des limites évitent les abus et protègent le serveur : une box par joueur, trente au total, et une durée de vie maximale de quatre heures, avec prolongation à la demande. L'ensemble est conçu pour limiter l'impact d'une box compromise : ni les autres joueurs, ni le réseau de l'entreprise ne sont censés lui être accessibles.",
      ],
      snippets: [{
        file: 'lab : variables du plugin', lang: 'text', code: `LAB_MAX_BOXES_PER_USER   1
LAB_MAX_BOXES            30
LAB_MAX_TTL_MINUTES      240
LAB_BOX_RUNTIME_CLASS    gvisor   # isolation supplémentaire (optionnel)
LAB_BOX_NAMESPACE        ctf-boxes`,
      }],
    },
    {
      title: "La documentation comme livrable",
      text: [
        "Nous avons traité la documentation comme une partie du produit : le plan de construction phase par phase, les décisions d'architecture, la matrice des flux réseau, l'inventaire des secrets, les plans de reprise et de continuité, un guide d'arrivée pour les camarades (de Tailscale jusqu'aux services) et une liste de pièges connus.",
        "Cette liste est la partie la plus utile à relire : chaque piège y est consigné avec sa parade. Les clients ACME qui ne font pas confiance à la PKI interne, deux plages d'adresses par défaut qui se chevauchent entre Tailscale et NetBird, ou encore Docker qui publie des ports en contournant le pare-feu de la machine.",
      ],
    },
  ],
  retex: {
    learned: [
      "Écrire le plan et les critères de validation avant le code oblige à trancher les dépendances en amont. La PKI, le VPN et l'identité se retiennent les uns les autres, et on l'aurait découvert tard autrement.",
      "Une décision d'architecture écrite avant de coder coûte peu et évite de refaire un choix plusieurs fois, surtout dans un groupe.",
      "Sans domaine public, tout ce qui suppose la confiance de la PKI (clients ACME, conteneurs qui parlent OIDC, Argo CD) demande de distribuer la racine partout. C'est un travail invisible qui revient à chaque nouvelle brique.",
      "L'isolement se pense en couches : un tunnel par joueur, des règles réseau, des conteneurs sans droits et sans sortie, et un runtime renforcé. Aucune couche ne suffit seule.",
      "Un dépôt qui va devenir public se scanne avant, sur tout l'historique, pas seulement sur le dernier commit.",
    ],
    next: [
      "Mettre en place les sauvegardes décrites dans le plan de reprise, et tester une vraie restauration plutôt que de la documenter seulement.",
      "Remplacer l'accès de secours par une vraie console distante, pour ne plus dépendre d'un seul chemin vers l'hôte.",
      "Ajouter de la détection sur les boxes (journaux réseau par joueur) pour repérer une tentative d'évasion, pas seulement la rendre difficile.",
    ],
  },
}
