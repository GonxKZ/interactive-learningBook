/**
 * Los términos se explican unos a otros. Cada uno declara sus vínculos en una sola dirección («la vida
 * útil no se entiende sin el objeto»); aquí se recorren en las dos, para que la ficha del objeto diga
 * también que hace falta para entender la vida útil.
 */
import { esNombreEstable } from '../compartido/identificadores.ts';
import type { IdRecurso, IdTermino } from '../compartido/identificadores.ts';
import { analizarMarcado, aTextoPlano } from '../texto/marcado.ts';
import { LECTURAS_ENTRE_TERMINOS, LENGUAJES_COMPARADOS } from './termino.ts';
import type { LenguajeComparado, Termino, VinculoEntreTerminos } from './termino.ts';

export interface Vecino {
  readonly termino: IdTermino;
  readonly vinculo: VinculoEntreTerminos;
  /** Cómo se lee el vínculo desde el término que se está mirando: «no se entiende sin». */
  readonly lectura: string;
  readonly explicacion: string;
}

/**
 * Primero los vínculos que el término declara, en su orden; después los que otros declaran hacia él.
 * Si un vínculo simétrico está escrito desde los dos lados, se queda la versión propia.
 */
export function vecindario(id: IdTermino, terminos: Iterable<Termino>): readonly Vecino[] {
  const todos = [...terminos];
  const propios = todos
    .filter((termino) => termino.id === id)
    .flatMap(({ vecinos }) =>
      vecinos.map(({ termino, vinculo, explicacion }) => ({
        termino,
        vinculo,
        lectura: LECTURAS_ENTRE_TERMINOS[vinculo].directa,
        explicacion,
      })),
    );
  const ajenos = todos.flatMap(({ id: desde, vecinos }) =>
    vecinos
      .filter(({ termino }) => termino === id && desde !== id)
      .map(({ vinculo, explicacion }) => ({
        termino: desde,
        vinculo,
        lectura: LECTURAS_ENTRE_TERMINOS[vinculo].inversa,
        explicacion,
      })),
  );
  const yaEsta = (otro: Vecino): boolean =>
    propios.some((propio) => propio.termino === otro.termino && propio.lectura === otro.lectura);
  return [...propios, ...ajenos.filter((ajeno) => !yaEsta(ajeno))];
}

const NOMBRE_DEL_LENGUAJE: Readonly<Record<LenguajeComparado, string>> = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  python: 'Python',
  rust: 'Rust',
  cuda: 'CUDA',
};

/** Cada texto con marcas de un término, con el nombre de su sitio tal como lo leerá quien escribe. */
function textosDe(termino: Termino): readonly { readonly donde: string; readonly texto: string }[] {
  const lenguajes = termino.lenguajes;
  return [
    { donde: 'su necesidad', texto: termino.necesidad },
    { donde: 'su definición', texto: termino.definicion },
    { donde: 'su frontera', texto: termino.frontera },
    ...termino.falsosAmigos.map(({ palabra, aclaracion }) => ({
      donde: `el falso amigo «${palabra}»`,
      texto: aclaracion,
    })),
    ...(lenguajes === null
      ? []
      : LENGUAJES_COMPARADOS.map((lenguaje) => {
          const en = lenguajes[lenguaje];
          return {
            donde: `lo que dice de ${NOMBRE_DEL_LENGUAJE[lenguaje]}`,
            texto: 'como' in en ? en.como : en.noExiste,
          };
        })),
    ...termino.vecinos.map(({ termino: otro, explicacion }) => ({
      donde: `su vínculo con «${otro}»`,
      texto: explicacion,
    })),
  ];
}

const VACIOS = [
  ['necesidad', 'no dice su necesidad'],
  ['definicion', 'no da su definición'],
  ['frontera', 'no dice su frontera'],
] as const;

function defectosDe(
  termino: Termino,
  existe: (id: IdTermino) => boolean,
  existeObra: (id: IdRecurso) => boolean,
): readonly string[] {
  const quien = `El término «${termino.id}»`;
  const defectos: string[] = [];
  if (!esNombreEstable(termino.id)) {
    defectos.push(
      `El identificador «${termino.id}» no es un nombre estable: minúsculas sin tildes y palabras unidas por guiones.`,
    );
  }
  for (const [campo, falta] of VACIOS) {
    if (termino[campo].trim() === '') defectos.push(`${quien} ${falta}.`);
  }
  // El nombre sale también en títulos, en el buscador y en lo que dice un lector de pantalla.
  for (const campo of ['nombre', 'ingles'] as const) {
    if (analizarMarcado(termino[campo]).fragmentos.some(({ clase }) => clase !== 'texto')) {
      defectos.push(
        `${quien} lleva marcas en \`${campo}\`, que es texto llano: «${aTextoPlano(termino[campo], (id) => id)}».`,
      );
    }
  }
  const vistos = new Set<IdTermino>();
  for (const { termino: otro } of termino.vecinos) {
    if (otro === termino.id) defectos.push(`${quien} se tiene a sí mismo como vecino.`);
    else if (!existe(otro)) defectos.push(`${quien} tiene como vecino «${otro}», que no es ningún término.`);
    else if (vistos.has(otro)) defectos.push(`${quien} nombra dos veces a «${otro}» entre sus vecinos.`);
    vistos.add(otro);
  }
  for (const { donde, texto } of textosDe(termino)) {
    const { fragmentos, errores } = analizarMarcado(texto);
    for (const error of errores) defectos.push(`${quien} tiene una marca mal escrita en ${donde}: ${error}`);
    for (const fragmento of fragmentos) {
      if (fragmento.clase === 'termino' && !existe(fragmento.id)) {
        defectos.push(`${quien} enlaza en ${donde} con «${fragmento.id}», que no es ningún término.`);
      }
    }
  }
  for (const { recurso, lugar } of termino.citas) {
    if (!existeObra(recurso)) defectos.push(`${quien} cita «${recurso}», que no está en la biblioteca.`);
    if (lugar.trim() === '') defectos.push(`${quien} cita «${recurso}» sin decir en qué lugar.`);
  }
  return defectos;
}

/**
 * Lo que impide publicar la ontología, explicado para quien la escribe. Vacío si está bien.
 *
 * `previstos` son los términos que el plan encarga a algún capítulo. Mientras el libro se escribe, se
 * puede enlazar con uno aunque su ficha no exista todavía.
 */
export function defectosDeTerminos(
  terminos: readonly Termino[],
  existeObra: (id: IdRecurso) => boolean,
  previstos: Iterable<IdTermino> = [],
): readonly string[] {
  const ids = new Set([...previstos, ...terminos.map(({ id }) => id)]);
  const existe = (id: IdTermino): boolean => ids.has(id);
  const repetidos = terminos
    .map(({ id }) => id)
    .filter((id, lugar, todos) => todos.indexOf(id) !== lugar)
    .map((id) => `Hay dos términos con el identificador «${id}».`);
  return [...terminos.flatMap((termino) => defectosDe(termino, existe, existeObra)), ...new Set(repetidos)];
}
