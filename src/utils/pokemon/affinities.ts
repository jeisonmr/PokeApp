import type { TypeApiResponse } from "@/models/types/pokemonType";

export interface TypeRef {
  name: string;
  url: string;
}

export interface CombinedDamageRelations {
  doubleDamageTo: TypeRef[];
  doubleDamageFrom: TypeRef[];
  halfDamageTo: TypeRef[];
  halfDamageFrom: TypeRef[];
  noDamageTo: TypeRef[];
  noDamageFrom: TypeRef[];
}

/**
 * Combina las relaciones de daño de uno o más tipos de Pokémon.
 * En defensa multiplica los factores (2x, 0.5x, 0x) entre tipos.
 * En ataque agrupa sin duplicados priorizando la mejor efectividad.
 */
export function calculateTypeAffinities(affinities: TypeApiResponse[]): CombinedDamageRelations {
  const typeMap = new Map<string, TypeRef>();
  const defenseMultiplier = new Map<string, number>();

  const registerType = (ref: TypeRef) => {
    if (!typeMap.has(ref.name)) {
      typeMap.set(ref.name, ref);
    }
  };

  for (const typeData of affinities) {
    const rel = typeData?.damage_relations;
    if (!rel) continue;

    const applyDefense = (list: TypeRef[], factor: number) => {
      for (const item of list) {
        registerType(item);
        const current = defenseMultiplier.get(item.name) ?? 1;
        defenseMultiplier.set(item.name, current * factor);
      }
    };

    applyDefense(rel.double_damage_from, 2);
    applyDefense(rel.half_damage_from, 0.5);
    applyDefense(rel.no_damage_from, 0);
  }

  const doubleDamageFrom: TypeRef[] = [];
  const halfDamageFrom: TypeRef[] = [];
  const noDamageFrom: TypeRef[] = [];

  for (const [name, mult] of defenseMultiplier.entries()) {
    const ref = typeMap.get(name)!;
    if (mult === 0) noDamageFrom.push(ref);
    else if (mult > 1) doubleDamageFrom.push(ref);
    else if (mult < 1) halfDamageFrom.push(ref);
  }

  const doubleToSet = new Set<string>();
  const halfToSet = new Set<string>();
  const noToSet = new Set<string>();

  for (const typeData of affinities) {
    const rel = typeData?.damage_relations;
    if (!rel) continue;

    for (const item of rel.double_damage_to) {
      registerType(item);
      doubleToSet.add(item.name);
    }
    for (const item of rel.half_damage_to) {
      registerType(item);
      halfToSet.add(item.name);
    }
    for (const item of rel.no_damage_to) {
      registerType(item);
      noToSet.add(item.name);
    }
  }

  const doubleDamageTo = Array.from(doubleToSet).map((n) => typeMap.get(n)!);
  const halfDamageTo = Array.from(halfToSet)
    .filter((n) => !doubleToSet.has(n))
    .map((n) => typeMap.get(n)!);
  const noDamageTo = Array.from(noToSet)
    .filter((n) => !doubleToSet.has(n) && !halfToSet.has(n))
    .map((n) => typeMap.get(n)!);

  return {
    doubleDamageTo,
    doubleDamageFrom,
    halfDamageTo,
    halfDamageFrom,
    noDamageTo,
    noDamageFrom,
  };
}
