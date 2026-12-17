# 20 — Inventaire de sécurité : services, briques techniques, prestataires

Ce document répond à trois mesures du plan de sécurité (MonServiceSécurisé) :

- **#0001** : établir la liste des services et des données à protéger ;
- **#0002** : établir et tenir à jour la liste des équipements et des applicatifs du système d'information ;
- **#0016** : lister les prestataires et fournisseurs avec leurs coordonnées.

Il résume et renvoie au reste du DAT, qui reste la référence détaillée. La production décrite est celle du **relevé de production du 17/11/2026** ([10](10-infrastructure-et-deploiement.md) § 6.0).

> **Revue** : cette liste est revue **au moins une fois par an**, et à chaque changement d'hébergement, d'environnement, de prestataire ou de mode d'authentification. Dernière revue : 17/12/2026.

## 1. Services et données à protéger (#0001)

### 1.1 Services rendus

| Service | Utilisateurs | Besoin principal | Détail |
| --- | --- | --- | --- |
| Rédaction et envoi des **constats d'état** (CE) des monuments historiques, hors ligne compris | Agents habilités (ABF, CST, CAOA…) | Intégrité, disponibilité | [01](01-contexte-et-perimetre.md) § 4.2, 5.1 |
| Rédaction et envoi des **comptes-rendus** de rendez-vous (CR) | Agents habilités | Intégrité, disponibilité | [01](01-contexte-et-perimetre.md) § 4.1, 5.3 |
| **Validation** d'un constat par un validateur externe, par lien public | Validateur sans compte | Intégrité, authenticité du lien | [01](01-contexte-et-perimetre.md) § 5.4 |
| **Liens publics** vers les PDF envoyés (liens courts, 90 jours) | Destinataires sans compte | Confidentialité (lien non devinable) | [07](07-donnees-externes-et-stockage.md) § 4 |
| **Alertes** envoyées aux services partenaires (CRMH, CAOA, SRA, DREAL, OFB…) | Agents, destinataires externes | Intégrité, disponibilité | [09](09-documents-pdf-cartes-emails.md) |
| Consultation des **fiches** monument, unité patrimoniale et objet | Agents habilités | Disponibilité | [01](01-contexte-et-perimetre.md) § 5.2 |
| **Administration** : liste blanche, statistiques, exports CSV | Administrateurs métier (équipe produit, DGPA) | Confidentialité, intégrité | [12](12-exploitation-et-supervision.md) § 7.2, 7.3 |

### 1.2 Données

| Données | Contient des données personnelles ? | Où | Sensibilité |
| --- | --- | --- | --- |
| Comptes utilisateurs : courriel, nom, fonction, service | Oui | PostgreSQL (`user`, `internal_user`) | Modérée |
| Liste blanche des adresses autorisées | Oui (courriels) | PostgreSQL (`whitelist`) | Modérée |
| Sessions de connexion (empreintes des jetons, date de dernière utilisation) | Oui (liées au compte) | PostgreSQL (`auth_session`) | **Élevée** (vol de session) |
| Comptes-rendus et constats d'état : contenu, adresses, noms et courriels des demandeurs, propriétaires, représentants et validateurs | Oui | PostgreSQL (`report`, `state_report`, `sent_email`, `suggested_email`, `constat_validation`…), copie locale sur l'appareil (SQLite / IndexedDB), MongoDB de PowerSync | Modérée |
| Photos, annotations et PDF générés | Possible (personnes ou lieux privés sur les photos) | Bucket S3 Scaleway `patrinotes-prod` | Modérée |
| Journal des écritures synchronisées (`transactions`) | Oui (copie de toutes les écritures) | PostgreSQL | Modérée |
| Référentiels patrimoniaux (POP Mérimée et Palissy, unités patrimoniales) | Non (données publiques) | PostgreSQL (`pop_*`, `up_cache`) | Faible (intégrité) |
| Secrets : clé de signature des jetons, secrets ProConnect et S3, accès SMTP, clés API | — | Variables d'environnement Coolify | **Élevée** |
| Sauvegardes des bases | Oui | Bucket S3 Scaleway `cr-vif-prod` | Identique aux bases |
| Journaux applicatifs et événements Sentry | Identifiants techniques (sans courriel ni jeton en clair) | Journaux des conteneurs, `sentry.incubateur.net` | Faible à modérée |

Durées de conservation annoncées et état de leur mise en œuvre : [05](05-authentification-securite.md) et [16](16-risques-et-dette-technique.md) (RGPD-01).

## 2. Équipements et applicatifs (#0002)

### 2.1 Hébergement et environnements

| Élément | Production | Préproduction | Remarques |
| --- | --- | --- | --- |
| Serveur | VPS `cr-vif` chez Scaleway (8 vCPU, 31 Go de RAM, 915 Go de disque) | Même serveur | Un seul serveur pour tous les environnements |
| Orchestration | Coolify 4.4.7, reverse proxy Traefik 3.1 | idem | Configuration non versionnée ([10](10-infrastructure-et-deploiement.md) § 6.0) |
| Domaines | `app.`, `api.`, `sync.`, `auth.patrinotes.beta.gouv.fr` | `patrinotes.incubateur.net`, `api.` et `sync.patrinotes.incubateur.net` | DNS chez OVH |
| Branche et images | `main` → `ghcr.io/betagouv/patrinotes-main:*` | `development` → `patrinotes-development:*` | `main.yml` publie aussi `staging` et `compte-rendu-vif` (abandonnée, à retirer) |

### 2.2 Applicatifs serveur

| Composant | Version (prod) | Rôle | Exposé sur Internet | Détail |
| --- | --- | --- | --- | --- |
| Frontend (React, Vite, PWA) | image `patrinotes-main:frontend`, Node.js 22.23 | Interface, base locale | Oui | [03](03-frontend-pwa.md) |
| Backend (Fastify 5) | image `patrinotes-main:backend`, Node.js 22.23 | API, authentification, écritures, PDF, courriels | Oui | [04](04-backend-api.md) |
| PowerSync Service | 1.20.5 (tag `latest`, **à épingler**) | Synchronisation hors ligne | Oui (WebSocket) | [08](08-synchronisation-hors-ligne.md) |
| PostgreSQL | 17.8 (préproduction : 17.6) | Base applicative | Non | [06](06-modele-de-donnees.md) |
| MongoDB | 7.0.31, replica set `rs0` | Stockage interne de PowerSync (reconstructible) | Non | [08](08-synchronisation-hors-ligne.md) |
| Keycloak | 26.7.2 et sa base PostgreSQL 16, realm `patrinotes` | Comptes et mots de passe (partagé avec la préproduction) | Oui (`auth.`), **à restreindre** | [05](05-authentification-securite.md) |
| Adminer | — | Administration des bases | Protégé par authentification | À retirer à terme |
| Résidus de l'ancienne application CR VIF | — | Seul `migration-proxy` est voulu | Partiellement | À arrêter ([16](16-risques-et-dette-technique.md), SEC-21) |

### 2.3 Services managés et outils

| Service | Usage | Détail |
| --- | --- | --- |
| Scaleway Object Storage (`fr-par`) | Bucket `patrinotes-prod` (fichiers), `patrimoine-embarque-preprod`, `cr-vif-prod` (sauvegardes) | [07](07-donnees-externes-et-stockage.md), [12](12-exploitation-et-supervision.md) § 5 |
| Scaleway Transactional Email | Envoi des courriels (`smtp.tem.scw.cloud:465`), SPF, DKIM et DMARC | [09](09-documents-pdf-cartes-emails.md) |
| GitHub (`betagouv/patrinotes`) | Code source, CI (GitHub Actions), registre d'images (ghcr.io), CodeQL | [10](10-infrastructure-et-deploiement.md) § 3 |
| Sentry (`sentry.incubateur.net`, beta.gouv) | Erreurs du frontend (backend non branché en production) | [12](12-exploitation-et-supervision.md) § 2.3 |
| Matomo (`stats.beta.gouv.fr`, site 123) | Mesure d'audience | [12](12-exploitation-et-supervision.md) § 2.4 |
| ProConnect (DINUM) | Connexion des agents | [05](05-authentification-securite.md) |

### 2.4 Services tiers appelés

| Service | Appelé par | Données envoyées |
| --- | --- | --- |
| `api-adresse.data.gouv.fr` | Navigateur | Saisie d'adresse |
| `data.geopf.fr` (IGN : géocodage, Plan IGN, orthophotos, cadastre) | Navigateur | Adresse du monument, tuiles demandées |
| `ministere-culture.s3.sbg.io.cloud.ovh.net` (CSV POP) | Backend | Aucune |
| API Agrégée des unités patrimoniales (Dataspace du ministère) | Backend | Référence du monument, clé API |
| Reconnaissance vocale du navigateur (Google, sous Chrome) | Navigateur | Voix dictée par l'agent |

### 2.5 Postes et appareils

Les agents utilisent leurs appareils professionnels (ordinateur, tablette, téléphone) via le navigateur ou la PWA. Une copie des données de leur service y est stockée et effacée à la déconnexion ([03](03-frontend-pwa.md)). Les développeurs administrent le serveur depuis leurs postes, par clé SSH.

## 3. Prestataires et fournisseurs (#0016)

| Prestataire ou fournisseur | Prestation | Coordonnées | Support et signalement d'incident |
| --- | --- | --- | --- |
| Équipe produit beta.gouv (titulaires du marché « Réalisation de services publics numériques en mode produit », DINUM) | Développement, déploiement, exploitation | Voir DINUM / beta.gouv.fr | `contact@patrinotes.beta.gouv.fr` ; vulnérabilités : [SECURITY.md](../SECURITY.md) |
| Scaleway SAS (SIREN 433 115 904 RCS Paris) | VPS `cr-vif` (hébergement du serveur), stockage objet, courriels transactionnels, stockage des sauvegardes | 8, rue de la Ville-l'Évêque, 75008 Paris | Assistance technique 24 h/24 par ticket depuis la console Scaleway ; abus : <https://abuse.scaleway.com> |
| OVH SAS (RCS Lille Métropole 424 761 419) | DNS | 2, rue Kellermann, 59100 Roubaix | Support par ticket depuis l'espace client OVHcloud ; abus : `abuse@ovh.net` |
| DINUM / beta.gouv.fr (incubateur des services numériques) | Sentry, Matomo, ProConnect, incubateur | 20, avenue de Ségur, 75007 Paris ; tél. 01 71 21 11 33 | `contact@beta.gouv.fr` ; ProConnect : <https://proconnect.crisp.help/fr/> |
| GitHub B.V. (filiale de GitHub, Inc., Microsoft) | Code, CI, registre d'images | Prins Bernhardplein 200, 1097 JB Amsterdam, Pays-Bas ; GitHub, Inc. : 88 Colin P. Kelly Jr. St., San Francisco, CA 94107, États-Unis | <https://support.github.com> ; données personnelles : `privacy@github.com`, DPO : `dpo@github.com` |
| IGN (Géoplateforme) | Fonds de carte, cadastre, géocodage | 73, avenue de Paris, 94165 Saint-Mandé Cedex ; tél. 01 43 98 80 00 | Formulaire <https://geoservices.ign.fr/contact> ; `geoplateforme@ign.fr` |
| Ministère de la Culture (DGPA, Dataspace) | Commanditaire ; données POP, API Agrégée | DGPA, 182, rue Saint-Honoré, 75033 Paris Cedex 01 | Formulaire <https://www.culture.gouv.fr/contact> |

Coordonnées relevées sur les mentions légales et pages de contact des prestataires le 17/12/2026.

Contacts en cas d'incident de sécurité : voir [SECURITY.md](../SECURITY.md).
