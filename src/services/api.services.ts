import { ApiPokemon, ApiPokemonLimit, ApiPokemonSpecies, ApiType } from "@/utils/constants/api.constants";
import { generations } from "@/utils/constants/services.constans";
import type { PokemonProps } from "@/models/types/pokemon";
import type { GenerationProps, PokemonAllProps, PokemonSpeciesProps } from "@/models/types/pokemonAll";
import type { TypeApiResponse } from "@/models/types/pokemonType";

// Caché en memoria de promesas por URL para deduplicar peticiones concurrentes y repetidas durante el build/SSR
const apiCache = new Map<string, Promise<unknown>>();

/**
 * Realiza un fetch con caché en memoria por URL y validación de estado HTTP.
 * Si la petición falla, elimina la entrada de la caché para permitir reintentos.
 */
export const fetchWithCache = <T>(url: string): Promise<T> => {
  const cached = apiCache.get(url);
  if (cached) {
    return cached as Promise<T>;
  }

  const request = fetch(url)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status} al consultar ${url}`);
      }
      return (await response.json()) as T;
    })
    .catch((error) => {
      apiCache.delete(url);
      throw error;
    });

  apiCache.set(url, request);
  return request;
};

/**
 * Retorna todos los Pokemons de la API.
 * Incluye el nombre y la URL de cada Pokemon.
 * @returns Promise con la lista de Pokemons.
 */
export const getAllPokemons = async (): Promise<PokemonAllProps> => {
  try {
    const res = await fetchWithCache<{ results: PokemonAllProps }>(ApiPokemon);
    return res.results;

  } catch (error) {
    console.error("Error al obtener todos los pokemons:", error);
    return {} as PokemonAllProps;
  }
}


/**
 * Retorna la información de un Pokemon específico por su ID.
 * @param code ID del Pokemon.
 * @returns Promise con la información del Pokemon.
 */
export const getIdPokemon = async (id?: any): Promise<PokemonProps> => {
  const api = `${ApiPokemon}${id}`;
  return fetchWithCache<PokemonProps>(api);
}


/**
 * Retorna la información de un Pokemon específico por su nombre.
 * @param name Nombre del Pokemon.
 * @returns Promise con la información del Pokemon.
 */
export const getNamePokemon = async (name?: string): Promise<PokemonProps> => {
  const api = `${ApiPokemon}${name}`;
  return fetchWithCache<PokemonProps>(api);
}


/**
 * Esta función retorna una lista de Pokemons con el límite especificado.
 * @param amount Número de Pokemons a retornar.
 * @returns Promise con la lista de Pokemons.
 */
export const getPokemonLimit = async (amount: number): Promise<PokemonAllProps> => {
  const api = `${ApiPokemonLimit}${amount}`;
  return fetchWithCache<PokemonAllProps>(api);
}


/**
 * Esta función retorna una lista de Pokemons según la generación.
 * @param genreration. Número de la generación (1-9).
 * @returns Promise con la lista de Pokemons.
 */

export const getPokemonGeneration = async (generation: string): Promise<PokemonAllProps> => {
  const gen = generations[generation as keyof GenerationProps];
  if (!gen) {
    throw new Error(`Generación inválida: ${generation}`);
  }
  const limit = gen.end - gen.init + 1;
  const offset = gen.init - 1;

  const api = `${ApiPokemon}?limit=${limit}&offset=${offset}`;
  return fetchWithCache<PokemonAllProps>(api);
}

/**
 * Esta función retorna la información de un Pokemon específico por su nombre o ID.
 * @param pokemon Nombre o ID del Pokemon.
 * @returns Promise con la información del Pokemon.
 */
export const getSpecies = async (pokemon: number | string): Promise<PokemonSpeciesProps> => {
  const api = `${ApiPokemonSpecies}${pokemon}`;
  try {
    return await fetchWithCache<PokemonSpeciesProps>(api);
  } catch (error) {
    // Algunos nombres de forma (ej. "deoxys-normal", "dudunsparce-two-segment") no coinciden con el endpoint de species
    if (typeof pokemon === "string") {
      const pokemonData = await getNamePokemon(pokemon);
      const speciesName = (pokemonData as any)?.species?.name;
      if (speciesName && speciesName !== pokemon) {
        return fetchWithCache<PokemonSpeciesProps>(`${ApiPokemonSpecies}${speciesName}`);
      }
    }
    throw error;
  }
}


/**
 * Esta función retorna los tipos del pokemon.
 * @param name.
 * @returns Promesa con los tipos del pokemon.
 */
export const getTypesPokemon = async (name: string): Promise<TypeApiResponse> => {
  const api = `${ApiType}${name}`;
  return fetchWithCache<TypeApiResponse>(api);
}


/**
 * Esta función retorna la linea evolutiva de un pokemon.
 * @param name ID del pokemon.
 * @returns Promise con la información evolutiva del pokemon.
 */
export const getEvolutionPokemon = async (id: number): Promise<any[]> => {
  const species = await getSpecies(id);
  const evolutionData = await fetchWithCache<{ chain: any }>(species.evolution_chain.url);

  const resolvePokemonBySpecies = async (speciesName: string): Promise<PokemonProps | null> => {
    try {
      return await getNamePokemon(speciesName);
    } catch {
      try {
        const speciesInfo: any = await getSpecies(speciesName);
        const defaultVariety =
          speciesInfo?.varieties?.find((v: any) => v.is_default)?.pokemon?.name ||
          speciesInfo?.varieties?.[0]?.pokemon?.name;
        if (defaultVariety && defaultVariety !== speciesName) {
          return await getNamePokemon(defaultVariety);
        }
      } catch (err) {
        console.warn(`No se pudo resolver el Pokémon de la especie "${speciesName}":`, err);
      }
      return null;
    }
  };

  const getEvolutions = async (chain: any): Promise<any[]> => {
    const pokemon = await resolvePokemonBySpecies(chain.species.name);

    const nextEvolutions = await Promise.all(
      chain.evolves_to.map(getEvolutions)
    );

    if (!pokemon) {
      return nextEvolutions.flat();
    }

    const currentPokemon = {
      name: pokemon.name,
      sprites: pokemon.sprites?.versions?.['generation-viii']?.['brilliant-diamond-shining-pearl']?.front_default
        || pokemon.sprites?.versions?.['generation-viii']?.['sword-shield']?.front_default
        || pokemon.sprites?.versions?.['generation-viii']?.['legends-arceus']?.front_default
        || pokemon.sprites?.other?.['official-artwork']?.front_default
        || pokemon.sprites?.front_default,
      types: pokemon.types,
    };

    return [
      currentPokemon,
      ...nextEvolutions.flat(),
    ];
  };

  return getEvolutions(evolutionData.chain);
};


