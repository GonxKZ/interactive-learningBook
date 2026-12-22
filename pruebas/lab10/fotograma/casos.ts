/**
 * Los fotogramas del contraste, y lo que dice el motor de quién tiene que esperar a quién. Lo usan el guion
 * que graba y la prueba que compara.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import { compilarPases, picoDe } from '#dominio/laboratorios/lab10/fotograma/compilar.ts';
import type { Plan } from '#dominio/laboratorios/lab10/fotograma/compilar.ts';
import { paginasDe, PASES, RECURSOS } from '#dominio/laboratorios/lab10/fotograma/grafo.ts';
import type { IdPase, IdRecurso, Pase } from '#dominio/laboratorios/lab10/fotograma/grafo.ts';

const REPARTOS = ['sin-compartir', 'segun-llegan', 'grandes-primero'] as const;
const SEMILLA = 2026;
/** El último sitio de la lista es para el que enseña la imagen. */
const MAS_PASES = PASES.length - 1;

/**
 * Fotogramas al azar, ya compilados. Cada pase lee hasta tres cosas de las que ya hay escritas y escribe una
 * o dos, a veces encima de lo que lee. El último lee la imagen y lo que no haya leído nadie, y así
 * sobran pocos pases. En uno de cada cuatro solo lee la imagen. La tercera parte no comparte memoria.
 */
export function sortearPlanes(cuantos: number): readonly Plan[] {
  let azar = crearAzar(SEMILLA);
  const hasta = (maximo: number): number => {
    const tirada = tirarEntero(azar, 0, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const algunos = (de: readonly IdRecurso[], cuantas: number): readonly IdRecurso[] => {
    const elegidos = new Set<IdRecurso>();
    for (let vez = 0; vez < cuantas; vez += 1) {
      const uno = de[hasta(Math.max(0, de.length - 1))];
      if (uno !== undefined) elegidos.add(uno);
    }
    return [...elegidos];
  };
  return Array.from({ length: cuantos }, (_, cual) => {
    const escritos: IdRecurso[] = ['historia'];
    const pases = PASES.slice(0, 4 + hasta(MAS_PASES - 4)).map((id): Pase => {
      const lee = algunos(escritos, hasta(3));
      const escribe = algunos(RECURSOS, 1 + hasta(1));
      escritos.push(...escribe.filter((uno) => !escritos.includes(uno)));
      return { id, lee, escribe, dura: 100 };
    });
    const leidos = new Set(pases.flatMap(({ lee }) => lee));
    const lee = escritos.filter((uno) => uno === 'imagen' || (cual % 4 !== 0 && !leidos.has(uno)));
    const declarados: readonly Pase[] = [...pases, { id: 'presentar', lee, escribe: [], dura: 100 }];
    return compilarPases(declarados, REPARTOS[cual % REPARTOS.length] ?? 'sin-compartir');
  });
}

const turnoDe = ({ pases }: Plan, id: IdPase): number => pases.findIndex((uno) => uno.id === id);

/** El fotograma como lo lee `con-vulkan.cpp`. Lo que tiene memoria propia va detrás de la compartida. */
export function escribirPlan(plan: Plan): string {
  const { pases, estancias, barreras } = plan;
  let libre = picoDe(estancias);
  const sitios = RECURSOS.map((recurso) => {
    const paginas = paginasDe(recurso);
    const suya = estancias.find((una) => una.recurso === recurso);
    if (suya !== undefined) return `${suya.pagina} ${paginas}`;
    libre += paginas;
    return `${libre - paginas} ${paginas}`;
  });
  const lista = (cuales: readonly IdRecurso[]): string =>
    [cuales.length, ...cuales.map((uno) => RECURSOS.indexOf(uno))].join(' ');
  return [
    `${RECURSOS.length} ${pases.length} ${barreras.length}`,
    ...sitios,
    // Quien escribe un recurso choca con todo el que lo toca. Que además lo lea no añade nada.
    ...pases.map(
      ({ lee, escribe }) => `${lista(lee.filter((uno) => !escribe.includes(uno)))} ${lista(escribe)}`,
    ),
    ...barreras.map(({ a, espera }) => `${turnoDe(plan, a)} ${turnoDe(plan, espera)}`),
    '',
  ].join('\n');
}

const pareja = (antes: number, despues: number): string =>
  `${String.fromCodePoint(97 + antes)}${String.fromCodePoint(97 + despues)}`;

/** Las parejas que tienen una barrera, escritas como en `con-vulkan.cpp`: `ac` es el tercer pase esperando al primero. */
export const conBarrera = (plan: Plan): ReadonlySet<string> =>
  new Set(plan.barreras.map(({ a, espera }) => pareja(turnoDe(plan, a), turnoDe(plan, espera))));

/** Las parejas que nunca coinciden, porque una espera a la otra o a alguien que la espera. */
export function enOrden(plan: Plan): ReadonlySet<string> {
  const parejas = new Set<string>();
  const esperados = plan.pases.map(() => new Set<number>());
  plan.pases.forEach(({ id }, despues) => {
    const suyos = esperados[despues] ?? new Set<number>();
    for (const { a, espera } of plan.barreras) {
      if (espera !== id) continue;
      const antes = turnoDe(plan, a);
      for (const uno of [antes, ...(esperados[antes] ?? [])]) suyos.add(uno);
    }
    for (const antes of suyos) parejas.add(pareja(antes, despues));
  });
  return parejas;
}
