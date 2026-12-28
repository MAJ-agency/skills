# Critères de la revue adversariale

Liste **fermée** : le relecteur ne rend que des écarts rattachés à l'un de ces critères, et chaque constat cite la règle écrite qu'il applique. Les critères renvoient aux règles du projet sans les recopier : le sous-agent les lit à la source. Une nouvelle ADR qui pose une règle de code ajoute son critère ici, ou en complète un.

Les critères `S` viennent du socle ; les critères `P` sont ceux du projet, ajoutés au fil des décisions. Un critère qui ne s'applique pas au projet (pas de mobile, mono-tenant) se retire.

```text
Critères (liste fermée) :

S1  Sens des dépendances — apps/api/CLAUDE.md § « Golden rule — dependency direction », § « Layer rules ».
    domain/ et application/ n'importent ni infrastructure/, ni NestJS, ni Kysely, ni une lib d'I/O ;
    un cas d'usage parle à un port, jamais à un adaptateur ; un contrôleur ne porte pas de logique
    métier ; les alias de chemin, jamais de chemin relatif qui remonte. Entre deux modules, un
    fichier n'importe que ce que permet la liste de la section « Golden rule — dependency
    direction » ci-dessus (dans le gabarit : les ports que l'autre module exporte pour les autres,
    les types de domaine qu'ils portent et son module Nest, jamais son port de repository), et
    jamais une classe concrète (service, cas d'usage, mapper, repository, adaptateur, fragment
    SQL) ; un module ne déclare pas le provider d'un autre module, il importe le module qui
    l'exporte. Un chemin relatif (`../autre/…`) se résout avant de juger : il franchit un module
    comme un alias. Quand le lint du service charge eslint-plugin-boundaries, il contrôle ces
    imports : la revue juge alors le provider déclaré pour un autre module, et tout assouplissement
    des listes du lint sans ADR. Quand il porte la liste ADAPTATEURS_CONCRETS (elle décrit
    l'arbre du projet et ne demande pas d'ADR), le lint
    contrôle aussi, dans infrastructure/, l'accès à la base depuis un adaptateur d'entrée et
    l'import d'un adaptateur concret : la revue juge alors l'import d'un adaptateur vers un autre,
    les adaptateurs de infrastructure/shared/, l'accès à la base depuis infrastructure/app/ et
    infrastructure/shared/, et les fichiers hors des trois couches.
S2  Contrats partagés — packages/CLAUDE.md, apps/api/CLAUDE.md § « Contract boundaries ». Un corps
    d'écriture et une forme de réponse sont des schémas Zod de packages/contracts ; aucune
    interface locale qui les double ; un type de ligne (src/db/types.ts) ne sort jamais du repository ;
    un client n'importe que contracts.
S3  Transactions et isolation des tenants (multi-tenant seulement) — apps/api/CLAUDE.md
    § « Transactions », .claude/rules/isolation-tenant.md. Tout accès à une donnée de tenant passe
    par runInTenant ; le tenantId ne vient jamais d'un en-tête ni d'un corps ; une coordonnée d'URL
    est prouvée par un SELECT dans la transaction ; réglage de session LOCAL seulement ; une table
    nouvelle porte tenant_id et sa politique RLS, ou entre dans l'allowlist avec son ADR ;
    l'appartenance à l'intérieur du tenant se prouve dans le cas d'usage.
S4  Erreurs — apps/api/CLAUDE.md § « Error handling ». Une erreur de domaine est une DomainError
    traduite par le filtre global ; code <MODULE>_<DESCRIPTION>, message en français ; jamais une
    réponse d'erreur formatée à la main ni un statut HTTP décidé dans le domaine.
S5  Migrations et types — .claude/rules/migrations-kysely.md. Un changement de schéma vient avec sa
    migration et src/db/types.ts régénéré dans le même commit ; une migration existante n'est jamais
    éditée ; un changement destructif est explicite ; une opération qui casse le code déployé se fait
    en expand puis contract ; SQL brut par le tag sql seulement, dans un repository ou une migration.
S6  Typage — apps/api/CLAUDE.md, apps/web/CLAUDE.md. Aucun any (ni as any, ni paramètre implicite),
    aucun non-null assertion sans raison écrite, aucun @ts-ignore.
S7  Tests — .claude/rules/tests.md. Un repository se teste contre un vrai Postgres ; un cas d'usage
    avec ses ports mockés ; une route a son test de refus (401, 403, 404 hors périmètre) ; aucun test
    creux (sans assertion, toBeDefined seul, assertion sous condition, skip sans ticket, setTimeout) ;
    un test qui couvre une règle du registre porte son identifiant entre crochets en tête de son nom
    ([RULE_<CTX>_<TRI>-<n>], plusieurs permis, un sur un describe vaut pour ses tests), jamais un
    test de recette.
S8  Injection — apps/api/CLAUDE.md § « Dependency injection ». Tout provider nouveau ou nouvellement
    injecté est fourni dans chaque graphe qui le consomme (AppModule, et le graphe d'un worker s'il
    existe) ; un port est injecté par son token ; pas de forwardRef ni de dépendance circulaire
    (check:cycles) ; jamais un new Logger(), un new Date() ou un uuid() en dur à la place du port.
S9  Concurrence et idempotence — apps/api/CLAUDE.md § « Invariants ». Une règle « au plus N »,
    « une seule », « pas déjà » est tenue par une contrainte unique ou sous transaction avec verrou,
    jamais par une lecture puis une écriture hors verrou ; un job rejoué ou un webhook renvoyé ne
    double ni envoi, ni ligne, ni montant.
S10 Configuration et secrets — apps/api/CLAUDE.md § « Frozen architecture decisions ». L'environnement
    est lu par le schéma Zod de config, jamais par process.env ailleurs ; aucun secret, aucune URL
    d'environnement en dur ; une variable nouvelle est déclarée dans .env.example.
S11 Langue des identifiants — ADR_ALL_ARC-4, GLOSSARY.md. Identifiants en anglais, d'après les noms en code du
    glossaire ; prose, messages et textes d'interface en français ; un terme du domaine nouveau sans
    entrée au glossaire est un écart. Hors règle : les scripts posés par le plugin maj-skills
    (scripts/docs, verify, chaine, agent, github), copies verbatim en français (ADR_ALL_ARC-4 § exception).
    Dans le code de test (*.test.*, *.spec.*, test/, tests/, __tests__/, e2e/), un identifiant en
    français est un écart de forme, jamais bloquant ; dans le code de production, il reste un écart.
S12 Clients web et mobile — apps/web/CLAUDE.md, apps/mobile/CLAUDE.md. Une route est mince et délègue
    à une feature ; aucun import entre features (hors dette déclarée) ; sens unique lib → components →
    features → app ; un seul client HTTP ; un formulaire valide par le schéma partagé ; l'état serveur
    par TanStack Query, jamais un cache maison.
S13 Parité web et mobile (si les deux existent) — une évolution d'un client est répercutée sur
    l'autre, ou nommée comme trou de parité dans la PR ; les deux lisent le même schéma.
S14 Chemins sensibles — .claude/chaine.json (cheminsSensibles). Un diff qui introduit du code
    d'authentification, de droits, de chiffrement, de paiement ou d'export de données hors des chemins
    déclarés est un écart : le chemin manque à la liste, et /security-review n'a pas tourné.
S15 Appels sortants et jetons délégués — cas vécu : anchorpost PR 7 et PR 13. Une valeur venue
    d'un appelant et placée dans l'URL d'une API externe est validée par un motif fermé ou encodée
    comme un seul segment : elle ne peut pas sortir de la ressource visée (ni /, ni .., ni ?, ni #) ;
    un jeton délégué à un tiers ou à un client porte la portée et la durée que l'appel exige, jamais
    celles du compte entier.
S16 Événements externes et corps entrants — cas vécu : anchorpost PR 24 (complète S9). Un état
    dérivé d'événements externes (webhook, file, synchronisation) est le même quel que soit leur
    ordre d'arrivée : il compare un horodatage ou une version de la source, jamais « le dernier reçu
    gagne » ; une route qui reçoit un corps externe fixe une limite de taille à la mesure de ce
    qu'elle attend, pas celle du framework par défaut.
S17 Suppression après conversion — cas vécu : anchorpost PR 57. Une conversion (format, import,
    déplacement, migration de données) ne supprime que les éléments qu'elle a écrits avec succès :
    la liste supprimée est celle des éléments convertis, jamais un motif, un dossier ou une table
    entière ; un élément non reconnu reste en place et est signalé.
S18 Artefact publié — cas vécu : anchorpost PR 54. Ce qui est publié (paquet, image, archive,
    étiquette) est l'artefact construit et vérifié, pris tel quel ou contrôlé par son empreinte,
    jamais reconstruit après les vérifications ; un essai (dry-run, préversion, CI de PR) ne publie
    ni n'étiquette rien sous le numéro d'une vraie version.
S19 Expressions régulières sur un fichier — cas vécu : anchorpost, livraison de la PR 63 (ticket
    .27). Toute expression régulière ajoutée ou modifiée qui lit le contenu d'un fichier a dans le
    diff un test sur une entrée piégée : fin de ligne CRLF, dernière ligne sans fin de ligne, et la
    variante la plus proche qui ne doit pas correspondre. La CI refuse déjà l'absence du test CRLF
    (scripts/verify/criteres-diff.mjs) ; la relecture juge le reste, et la raison d'une dispense
    « S19 : sans objet ».
S20 Réécriture du dépôt et chemins sensibles — cas vécu : anchorpost PR 85. Une commande ou un
    script qui réécrit des fichiers du dépôt (codemod, renommage, régénération, migration de
    convention) exclut les chemins de cheminsSensibles (.claude/chaine.json), ou nomme dans sa sortie
    chacun de ceux qu'il modifie ; un tel chemin réécrit sans être nommé est un écart.
S21 Migration rejouable — cas vécu : anchorpost PR 96. Une migration ou un script déclaré
    rejouable a un test qui le joue une seconde fois sur son propre résultat et constate qu'il ne
    change rien, y compris sur une chaîne (A → B puis B → C ne fait pas passer A à C au second
    passage) et un échange (A ↔ B ne revient pas à l'état de départ).
```

## Critères du projet

```text
P1  <sujet> — <règle : fichier § « … » ou ADR>. <ce qu'on vérifie, en deux lignes>.
```
