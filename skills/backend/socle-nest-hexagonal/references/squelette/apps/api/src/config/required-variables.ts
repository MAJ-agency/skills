/**
 * Les variables que la production doit recevoir, dérivées du schéma de configuration lui-même —
 * jamais d'une liste recopiée à la main, qui divergerait au premier ajout.
 *
 * Une variable est exigée quand son schéma refuse l'absence : ni `.default()`, ni `.optional()`.
 * En production, `env-configuration.ts` ne comble rien (aucune valeur de `env.development.ts`) :
 * c'est exactement l'ensemble des variables dont l'absence fait échouer le démarrage.
 *
 * Le contrat est celui de Zod (`safeParse`), sans l'importer : ce module ne dépend de rien.
 */
export type FieldSchema = { safeParse(value: unknown): { success: boolean } };

export function requiredWhenAbsent(shape: Readonly<Record<string, FieldSchema>>): string[] {
  return Object.entries(shape)
    .filter(([, schema]) => !schema.safeParse(undefined).success)
    .map(([name]) => name)
    .sort();
}
