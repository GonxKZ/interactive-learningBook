/**
 * Un catálogo inventado del tamaño del real, para medir donde la biblioteca no está, como en la
 * integración continua: 1.840 entradas, 85 de ellas copias de otra carpeta, con un reparto de tipos,
 * niveles, accesos, licencias y años parecido al de verdad. Los títulos y los autores son palabras
 * sueltas; lo que importa aquí es cuánto pesan y cuánto cuesta filtrarlos.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';
import type { Acceso, Nivel, Prerrequisito, Recurso, TipoDeRecurso } from '#dominio/catalogo/recurso.ts';
import { CARPETAS } from '#dominio/compartido/identificadores.ts';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import { carpeta, hipergrafo, obra, ruta, tema } from '#aplicacion/biblioteca/_pruebas/obras.ts';

const ENTRADAS = 1_840;
const COPIAS = 85;

const PALABRAS = (
  'memory model cache coherence consistency compiler linker loader object lifetime ownership borrowing ' +
  'concurrency parallel lock free wait atomic fence barrier thread scheduler kernel virtual paging ' +
  'allocator garbage collection generics templates concepts metaprogramming semantics syntax grammar ' +
  'parsing lowering register allocation vectorization simd roofline profiling benchmark latency ' +
  'throughput gpu cuda warp tensor kernel heterogeneous embedded real time interrupt bare metal ' +
  'pattern architecture distributed consensus paxos raft replication storage database index layout ' +
  'ámbito vida útil enlace duración memoria núcleo caché coherencia compilación stenström napierała ' +
  'c++26 c2y iso/iec 9899:2024 n5050 posix elf abi x86-64 aarch64 risc-v llvm gcc rust java python'
).split(' ');
const NOMBRES = ['Ada', 'Alan', 'Barbara', 'Leslie', 'Edsger', 'Grace', 'Bjarne', 'Per', 'Maurice', 'Nir'];
const APELLIDOS = [
  'Lovelace',
  'Turing',
  'Liskov',
  'Lamport',
  'Dijkstra',
  'Hopper',
  'Stroustrup',
  'Stenström',
];

const TIPOS: readonly (readonly [TipoDeRecurso, number])[] = [
  ['articulo', 571],
  ['especificacion', 424],
  ['libro', 367],
  ['curso', 359],
  ['comercial', 119],
];
const NIVELES: readonly (readonly [Nivel, number])[] = [
  ['avanzado', 796],
  ['intermedio', 584],
  ['introductorio', 246],
  ['consulta', 214],
];
const ACCESOS_REPARTIDOS: readonly (readonly [Acceso, number])[] = [
  ['obra-abierta', 628],
  ['copia-autorizada', 663],
  ['documentacion-oficial', 428],
  ['referencia-comercial', 119],
  ['documento-de-origen', 2],
];
const FAMILIAS: readonly (readonly [string, number])[] = [
  ['Author-Authorized Free Distribution', 944],
  ['Official Standards / Vendor Docs', 292],
  ['Proprietary / Copyrighted (Official Free or Reference)', 147],
  ['Creative Commons BY-NC', 108],
  ['MIT', 85],
  ['GNU GPL / GFDL', 60],
  ['Creative Commons BY', 59],
  ['Apache-2.0', 53],
  ['MIT / Apache-2.0 Dual', 40],
  ['CC0 / Public Domain', 20],
  ['BSD / ISC', 18],
  ['Creative Commons BY-SA', 14],
];

/** Un dado con semilla que recuerda por dónde va. */
function dado(semilla: number) {
  let azar = crearAzar(semilla);
  const real = (): number => {
    const tirada = tirarReal(azar);
    azar = tirada.azar;
    return tirada.valor;
  };
  const entero = (minimo: number, maximo: number): number =>
    minimo + Math.floor(real() * (maximo - minimo + 1));
  const uno = <Cosa>(lista: readonly Cosa[], otra: Cosa): Cosa => lista[entero(0, lista.length - 1)] ?? otra;
  const repartido = <Cosa>(pesos: readonly (readonly [Cosa, number])[], otra: Cosa): Cosa => {
    let queda = real() * pesos.reduce((suma, [, peso]) => suma + peso, 0);
    for (const [cosa, peso] of pesos) {
      queda -= peso;
      if (queda < 0) return cosa;
    }
    return otra;
  };
  return { real, entero, uno, repartido };
}

export function bibliotecaInventada(semilla = 1_936): Pick<Biblioteca, 'recursos' | 'hipergrafo'> {
  const { real, entero, uno, repartido } = dado(semilla);
  const originales: Recurso[] = Array.from({ length: ENTRADAS - COPIAS }, (_, indice) => {
    const anioOriginal = 2026 - Math.floor(90 * real() ** 2);
    const muchosAutores = real() < 0.02;
    return obra({
      id: `obra-${indice}-${uno(PALABRAS, 'x')}`,
      titulo: Array.from({ length: entero(2, muchosAutores ? 18 : 9) }, () => uno(PALABRAS, 'x')).join(' '),
      autores: Array.from(
        { length: muchosAutores ? entero(15, 26) : entero(1, 4) },
        () => `${uno(NOMBRES, 'Ada')} ${uno(APELLIDOS, 'Lovelace')}`,
      ),
      anioOriginal,
      anio: Math.min(2026, anioOriginal + (real() < 0.3 ? entero(1, 20) : 0)),
      carpeta: uno(CARPETAS, '01_fundamentos_calculo_y_maquina'),
      tipo: repartido(TIPOS, 'articulo'),
      nivel: repartido(NIVELES, 'intermedio'),
      acceso: repartido(ACCESOS_REPARTIDOS, 'obra-abierta'),
      familiaDeLicencia: repartido(FAMILIAS, 'MIT'),
    });
  });
  const conRequisitos = originales.map((original) =>
    real() < 0.3
      ? {
          ...original,
          prerrequisitos: Array.from({ length: entero(1, 2) }, (): Prerrequisito => ({
            clase: 'obra',
            id: uno(originales, original).id,
          })),
        }
      : original,
  );
  const copias: Recurso[] = Array.from({ length: COPIAS }, (_, indice) => {
    const original = uno(conRequisitos, conRequisitos[0] ?? obra({ id: 'vacia' }));
    return {
      ...original,
      id: `${original.id}-copia-${indice}`,
      copiaDe: original.id,
      carpeta: uno(CARPETAS, original.carpeta),
    };
  });
  const todas = [...conRequisitos, ...copias];
  const ids = todas.map(({ id }) => id);

  return {
    recursos: new Map(todas.map((recurso) => [recurso.id, recurso])),
    hipergrafo: hipergrafo({
      carpetas: CARPETAS.map((id) => carpeta(id)),
      hiperaristas: Array.from({ length: 15 }, (_, indice) =>
        tema(`he-tema-${indice}`, {
          recursos: Array.from({ length: entero(15, 22) }, () => uno(ids, 'x')),
        }),
      ),
      rutas: Array.from({ length: 10 }, (_, indice) =>
        ruta(`track-${String(indice + 1).padStart(2, '0')}-ruta`, {
          recursos: Array.from({ length: entero(14, 20) }, () => uno(ids, 'x')),
        }),
      ),
    }),
  };
}
