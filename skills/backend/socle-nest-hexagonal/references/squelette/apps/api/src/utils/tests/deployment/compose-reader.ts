/**
 * Lecteur Docker Compose de « configuration contre déploiement » (`production-variables.ts`).
 *
 * Rend chaque service des fichiers déclarés dont l'image est celle de l'API — le service web de
 * l'API, le job de migrations, une tâche planifiée : tout ce qui lance la même image —, avec les
 * variables que Compose lui fournit :
 *  - `environment`, en mappage ou en liste ; une variable sans valeur (`KEY` ou `KEY:`) est reprise
 *    de l'environnement de l'hôte : elle compte, le déploiement la nomme. Une valeur vide (`KEY=`,
 *    `KEY: ""`) ne compte pas : la configuration la refuserait au démarrage ;
 *  - `env_file`, relatif au fichier Compose ; un fichier absent est refusé (sauf `required: false`) :
 *    ce qu'on ne lit pas ne prouve rien ;
 *  - les ancres et la clé de fusion (`x-api-env: &api-env` puis `<<: *api-env`) ;
 *  - `extends` dans le même fichier ;
 *  - plusieurs fichiers fusionnés dans l'ordre, comme `docker compose -f a -f b`.
 *
 * Un service reconnu par son image seulement : un service qui construit l'API (`build:`) sans
 * `image:` n'est pas reconnu — lui donner l'image de l'API, comme en production.
 *
 * Sans dépendance : le YAML est lu par un sous-ensemble suffisant pour Compose (mappages, listes,
 * collections en ligne sur une ligne, chaînes entre guillemets, blocs `|` et `>`, ancres, alias,
 * `<<`). Une forme hors de ce sous-ensemble lève une erreur qui nomme sa ligne : elle n'est jamais
 * lue de travers. Si le projet a déjà un lecteur YAML en dépendance, `parseYaml` peut le déléguer.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { DeployedContainer } from "./production-variables";

export type ComposeDeclaration = {
  /** Chemins depuis la racine du dépôt. Une entrée = un déploiement ; un tableau = des fichiers fusionnés dans l'ordre. */
  readonly files: readonly (string | readonly string[])[];
  /** L'image de l'API, sans registre ni étiquette (`projet-api`), ou avec son chemin (`org/projet-api`). */
  readonly apiImage: string;
};

export type Yaml = string | null | Yaml[] | { [key: string]: Yaml };

export function readComposeDeployment(
  root: string,
  declaration: ComposeDeclaration,
): DeployedContainer[] {
  const containers: DeployedContainer[] = [];
  for (const entry of declaration.files) {
    const files = typeof entry === "string" ? [entry] : [...entry];
    const services = resolveExtends(
      mergeFiles(files.map((f) => readServices(root, f))),
      files.join("+"),
    );
    for (const [name, service] of services) {
      if (service.image !== undefined && isApiImage(service.image, declaration.apiImage)) {
        containers.push({ name: `${files.join("+")}#${name}`, variables: service.variables });
      }
    }
  }
  return containers;
}

type RawService = { image?: string; variables: Set<string>; extends?: string };

function readServices(root: string, file: string): Map<string, RawService> {
  const path = join(root, file);
  if (!existsSync(path)) throw new Error(`${file} : fichier de déploiement déclaré introuvable`);
  const doc = parseYaml(readFileSync(path, "utf8"));
  const services = new Map<string, RawService>();
  if (!isMap(doc) || !isMap(doc.services ?? null))
    throw new Error(`${file} : pas de mappage \`services\``);
  for (const [name, def] of Object.entries(doc.services as Record<string, Yaml>)) {
    const where = `${file}, service ${name}`;
    if (!isMap(def)) throw new Error(`${where} : un service est un mappage`);
    const service: RawService = { variables: new Set() };
    if (def.image !== undefined) {
      if (typeof def.image !== "string")
        throw new Error(`${where} : \`image\` n'est pas une chaîne`);
      service.image = def.image;
    }
    for (const v of environmentVariables(def.environment ?? null, where)) service.variables.add(v);
    for (const v of envFileVariables(def.env_file ?? null, dirname(path), where))
      service.variables.add(v);
    if (def.extends !== undefined) service.extends = extendsTarget(def.extends, where);
    services.set(name, service);
  }
  return services;
}

function environmentVariables(env: Yaml, where: string): string[] {
  if (env === null) return [];
  if (isMap(env))
    return Object.entries(env)
      .filter(([, v]) => v !== "")
      .map(([k]) => k);
  if (Array.isArray(env)) {
    return env.flatMap((item) => {
      if (typeof item !== "string")
        throw new Error(`${where} : entrée d'\`environment\` illisible`);
      const eq = item.indexOf("=");
      if (eq === -1) return [item.trim()];
      return item.slice(eq + 1) === "" ? [] : [item.slice(0, eq).trim()];
    });
  }
  throw new Error(`${where} : \`environment\` n'est ni un mappage ni une liste`);
}

function envFileVariables(spec: Yaml, base: string, where: string): string[] {
  if (spec === null) return [];
  const entries = Array.isArray(spec) ? spec : [spec];
  return entries.flatMap((entry) => {
    let file: Yaml | undefined = entry;
    let required = true;
    if (isMap(entry)) {
      file = entry.path;
      required = entry.required !== "false";
    }
    if (typeof file !== "string") throw new Error(`${where} : entrée d'\`env_file\` illisible`);
    const path = join(base, file);
    if (!existsSync(path)) {
      if (!required) return [];
      throw new Error(
        `${where} : env_file ${file} introuvable — ce qu'on ne lit pas ne prouve rien`,
      );
    }
    return readFileSync(path, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/^export\s+/, ""))
      .filter((l) => l !== "" && !l.startsWith("#"))
      .filter((l) => !l.includes("=") || l.slice(l.indexOf("=") + 1).trim() !== "")
      .map((l) => (l.includes("=") ? l.slice(0, l.indexOf("=")) : l).trim());
  });
}

function extendsTarget(spec: Yaml, where: string): string {
  if (typeof spec === "string") return spec;
  if (isMap(spec) && typeof spec.service === "string") {
    if (spec.file !== undefined)
      throw new Error(`${where} : \`extends\` vers un autre fichier n'est pas lu`);
    return spec.service;
  }
  throw new Error(`${where} : \`extends\` illisible`);
}

/** Fusion de fichiers Compose dans l'ordre : l'image et `extends` du dernier, l'union des variables. */
function mergeFiles(files: Map<string, RawService>[]): Map<string, RawService> {
  const merged = new Map<string, RawService>();
  for (const services of files) {
    for (const [name, s] of services) {
      const prev = merged.get(name);
      if (!prev) {
        merged.set(name, { ...s, variables: new Set(s.variables) });
        continue;
      }
      if (s.image !== undefined) prev.image = s.image;
      if (s.extends !== undefined) prev.extends = s.extends;
      for (const v of s.variables) prev.variables.add(v);
    }
  }
  return merged;
}

function resolveExtends(services: Map<string, RawService>, where: string): Map<string, RawService> {
  const done = new Map<string, RawService>();
  const resolve = (name: string, chain: string[]): RawService => {
    const known = done.get(name);
    if (known) return known;
    if (chain.includes(name))
      throw new Error(`${where} : \`extends\` en boucle (${[...chain, name].join(" → ")})`);
    const s = services.get(name);
    if (!s) throw new Error(`${where} : \`extends\` vers un service inconnu (${name})`);
    let out: RawService = s;
    if (s.extends !== undefined) {
      const base = resolve(s.extends, [...chain, name]);
      const image = s.image ?? base.image;
      out = {
        variables: new Set([...base.variables, ...s.variables]),
        ...(image !== undefined ? { image } : {}),
      };
    }
    done.set(name, out);
    return out;
  };
  for (const name of services.keys()) resolve(name, []);
  return done;
}

function isApiImage(image: string, apiImage: string): boolean {
  const withoutDigest = image.split("@")[0] ?? "";
  const slash = withoutDigest.lastIndexOf("/");
  const colon = withoutDigest.indexOf(":", slash + 1);
  const repository = colon === -1 ? withoutDigest : withoutDigest.slice(0, colon);
  return repository === apiImage || repository.endsWith(`/${apiImage}`);
}

function isMap(v: Yaml | undefined): v is { [key: string]: Yaml } {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// ── Sous-ensemble YAML ─────────────────────────────────────────────────────────────────────────

type Line = { readonly n: number; readonly indent: number; readonly text: string };

export function parseYaml(text: string): Yaml {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  const anchors = new Map<string, Yaml>();
  let i = 0;
  let started = false;
  let pending: Line | null = null;

  const fail = (n: number, why: string): never => {
    throw new Error(`YAML, ligne ${n} : ${why}`);
  };

  const peek = (): Line | null => {
    if (pending) return pending;
    while (i < raw.length) {
      const r = raw[i] ?? "";
      const n = i + 1;
      const lead = /^[ \t]*/.exec(r)?.[0] ?? "";
      const body = stripComment(r.slice(lead.length), n, fail).trimEnd();
      if (body === "") {
        i++;
        continue;
      }
      if (lead.includes("\t")) fail(n, "tabulation dans l'indentation");
      if (lead === "" && (body === "---" || body.startsWith("--- ") || body === "...")) {
        if (started) fail(n, "un seul document YAML par fichier");
        i++;
        continue;
      }
      if (/^[%!]/.test(body)) fail(n, "directive ou étiquette YAML non lue");
      return { n, indent: lead.length, text: body };
    }
    return null;
  };

  const consume = (): void => {
    if (pending) pending = null;
    else i++;
    started = true;
  };

  const isSeqItem = (t: string): boolean => t === "-" || t.startsWith("- ");

  const parseBlock = (parentIndent: number): Yaml => {
    const l = peek();
    if (!l || l.indent <= parentIndent) return null;
    return isSeqItem(l.text) ? parseSeq(l.indent) : parseMap(l.indent);
  };

  const parseSeq = (ind: number): Yaml[] => {
    const out: Yaml[] = [];
    for (;;) {
      const l = peek();
      if (!l || l.indent < ind) return out;
      if (l.indent > ind) fail(l.n, "indentation inattendue");
      if (!isSeqItem(l.text)) return out;
      consume();
      const rest = l.text.slice(1).trimStart();
      const off = l.text.length - rest.length;
      if (rest === "") out.push(parseBlock(ind));
      else if (isSeqItem(rest)) {
        pending = { n: l.n, indent: ind + off, text: rest };
        out.push(parseSeq(ind + off));
      } else if (splitKey(rest, l.n, fail)) {
        pending = { n: l.n, indent: ind + off, text: rest };
        out.push(parseMap(ind + off));
      } else out.push(parseInline(rest, l, ind));
    }
  };

  const parseMap = (ind: number): { [key: string]: Yaml } => {
    const out: { [key: string]: Yaml } = {};
    const merges: { n: number; value: Yaml }[] = [];
    for (;;) {
      const l = peek();
      if (!l || l.indent < ind) break;
      if (l.indent > ind) fail(l.n, "indentation inattendue");
      if (isSeqItem(l.text)) fail(l.n, "élément de liste au milieu d'un mappage");
      const kv = splitKey(l.text, l.n, fail) ?? fail(l.n, "entrée `clé: valeur` attendue");
      consume();
      let rest = kv.rest;
      let anchor: string | null = null;
      const a = /^&(\S+)\s*/.exec(rest);
      if (a) {
        anchor = a[1] ?? null;
        rest = rest.slice(a[0].length);
      }
      let value: Yaml;
      if (rest === "") {
        const next = peek();
        value =
          next && next.indent === ind && isSeqItem(next.text) ? parseSeq(ind) : parseBlock(ind);
      } else value = parseInline(rest, l, ind);
      if (anchor) anchors.set(anchor, value);
      if (kv.key === "<<") merges.push({ n: l.n, value });
      else {
        if (kv.key === "__proto__" || Object.hasOwn(out, kv.key))
          fail(l.n, `clé interdite ou en double : ${kv.key}`);
        out[kv.key] = value;
      }
    }
    for (const { n, value } of merges) {
      for (const m of Array.isArray(value) ? value : [value]) {
        if (!isMap(m)) fail(n, "`<<` attend un mappage ou une liste de mappages");
        for (const [k, v] of Object.entries(m as { [key: string]: Yaml }))
          if (!Object.hasOwn(out, k)) out[k] = v;
      }
    }
    return out;
  };

  const parseInline = (text: string, l: Line, ind: number): Yaml => {
    let rest = text;
    const a = /^&(\S+)\s*/.exec(rest);
    if (a) {
      rest = rest.slice(a[0].length);
      const value = rest === "" ? parseBlock(ind) : parseInline(rest, l, ind);
      anchors.set(a[1] ?? "", value);
      return value;
    }
    if (rest.startsWith("*")) {
      const name = rest.slice(1).trim();
      if (!anchors.has(name)) fail(l.n, `alias vers une ancre inconnue : ${name}`);
      return anchors.get(name) ?? null;
    }
    const block = /^([|>])([+-]?)$/.exec(rest);
    if (block) return blockScalar(block[1] === "|", block[2] ?? "", ind);
    if (rest.startsWith("[") || rest.startsWith("{")) return parseFlow(rest, l.n, anchors, fail);
    if (rest.startsWith('"') || rest.startsWith("'")) {
      const end = endOfQuoted(rest, 0, l.n, fail);
      if (rest.slice(end).trim() !== "") fail(l.n, "texte après une chaîne entre guillemets");
      return unquote(rest.slice(0, end));
    }
    return plainScalar(rest);
  };

  const blockScalar = (literal: boolean, chomp: string, ind: number): string => {
    const parts: string[] = [];
    let blockIndent: number | null = null;
    while (i < raw.length) {
      const r = raw[i] ?? "";
      if (r.trim() === "") {
        parts.push("");
        i++;
        continue;
      }
      const lead = /^ */.exec(r)?.[0].length ?? 0;
      if (lead <= ind || (blockIndent !== null && lead < blockIndent)) break;
      blockIndent ??= lead;
      parts.push(r.slice(blockIndent));
      i++;
    }
    while (parts.length > 0 && parts[parts.length - 1] === "") parts.pop();
    if (parts.length === 0) return "";
    const body = literal
      ? parts.join("\n")
      : parts.reduce(
          (acc, p, k) =>
            k === 0 ? p : p === "" ? `${acc}\n` : acc.endsWith("\n") ? acc + p : `${acc} ${p}`,
          "",
        );
    return chomp === "-" ? body : `${body}\n`;
  };

  const doc = parseBlock(-1);
  const left = peek();
  if (left) fail(left.n, "indentation inattendue");
  return doc;
}

type Fail = (n: number, why: string) => never;

/** Retire un commentaire `#` (en début de ligne ou après un blanc), hors guillemets. */
function stripComment(s: string, n: number, fail: Fail): string {
  let quote: string | null = null;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (quote === "'") {
      if (c === "'" && s[k + 1] === "'") k++;
      else if (c === "'") quote = null;
    } else if (quote === '"') {
      if (c === "\\") k++;
      else if (c === '"') quote = null;
    } else if (
      (c === "'" || c === '"') &&
      /(^|[\s:\-[{,])$/.test(s.slice(0, k).trimEnd().slice(-1))
    )
      quote = c;
    else if (c === "#" && (k === 0 || /\s/.test(s[k - 1] ?? ""))) return s.slice(0, k);
  }
  if (quote) fail(n, "chaîne entre guillemets non fermée sur la ligne");
  return s;
}

function splitKey(t: string, n: number, fail: Fail): { key: string; rest: string } | null {
  if (t.startsWith('"') || t.startsWith("'")) {
    const end = endOfQuoted(t, 0, n, fail);
    const after = /^\s*:(\s+|$)/.exec(t.slice(end));
    return after
      ? { key: unquote(t.slice(0, end)), rest: t.slice(end + after[0].length).trim() }
      : null;
  }
  if (/^[[{&*|>]/.test(t)) return null;
  const m = /^([^\s:][^:]*?|[^\s][^\s]*?):(\s+|$)/.exec(t);
  return m ? { key: (m[1] ?? "").trim(), rest: t.slice(m[0].length).trim() } : null;
}

function endOfQuoted(s: string, start: number, n: number, fail: Fail): number {
  const q = s[start];
  for (let k = start + 1; k < s.length; k++) {
    if (q === "'" && s[k] === "'") {
      if (s[k + 1] === "'") k++;
      else return k + 1;
    } else if (q === '"' && s[k] === "\\") k++;
    else if (q === '"' && s[k] === '"') return k + 1;
  }
  return fail(n, "chaîne entre guillemets non fermée sur la ligne");
}

function unquote(s: string): string {
  if (s.startsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  const escapes: Record<string, string> = { n: "\n", t: "\t", '"': '"', "\\": "\\", "/": "/" };
  return s.slice(1, -1).replace(/\\(.)/g, (_, c: string) => escapes[c] ?? c);
}

function plainScalar(s: string): string | null {
  const v = s.trim();
  return v === "" || v === "~" || v === "null" || v === "Null" || v === "NULL" ? null : v;
}

function parseFlow(s: string, n: number, anchors: Map<string, Yaml>, fail: Fail): Yaml {
  let p = 0;
  const ws = (): void => {
    while (s[p] === " ") p++;
  };
  const scalar = (isKey: boolean): Yaml => {
    ws();
    if (s[p] === '"' || s[p] === "'") {
      const end = endOfQuoted(s, p, n, fail);
      const v = unquote(s.slice(p, end));
      p = end;
      return v;
    }
    if (s[p] === "*") {
      const m = /^\*([^\s,\]}]+)/.exec(s.slice(p));
      const name = m?.[1] ?? "";
      if (!anchors.has(name)) fail(n, `alias vers une ancre inconnue : ${name}`);
      p += (m?.[0] ?? "").length;
      return anchors.get(name) ?? null;
    }
    const start = p;
    while (
      p < s.length &&
      !",]}".includes(s[p] ?? "") &&
      !(isKey && s[p] === ":" && (p + 1 >= s.length || s[p + 1] === " "))
    )
      p++;
    return plainScalar(s.slice(start, p));
  };
  const value = (): Yaml => {
    ws();
    if (s[p] === "[") {
      p++;
      const arr: Yaml[] = [];
      ws();
      if (s[p] === "]") {
        p++;
        return arr;
      }
      for (;;) {
        arr.push(value());
        ws();
        if (s[p] === ",") {
          p++;
          ws();
          if (s[p] === "]") break;
          continue;
        }
        if (s[p] === "]") break;
        fail(n, "collection en ligne non fermée sur la ligne");
      }
      p++;
      return arr;
    }
    if (s[p] === "{") {
      p++;
      const obj: { [key: string]: Yaml } = {};
      ws();
      if (s[p] === "}") {
        p++;
        return obj;
      }
      for (;;) {
        const key = scalar(true);
        if (typeof key !== "string" || key === "__proto__")
          fail(n, "clé de mappage en ligne illisible");
        ws();
        let v: Yaml = null;
        if (s[p] === ":") {
          p++;
          v = value();
        }
        obj[key as string] = v;
        ws();
        if (s[p] === ",") {
          p++;
          ws();
          if (s[p] === "}") break;
          continue;
        }
        if (s[p] === "}") break;
        fail(n, "collection en ligne non fermée sur la ligne");
      }
      p++;
      return obj;
    }
    return scalar(false);
  };
  const v = value();
  ws();
  if (p !== s.length) fail(n, "texte après une collection en ligne");
  return v;
}
