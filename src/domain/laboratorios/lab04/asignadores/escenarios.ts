/** Las escenas de la mesa `asignadores`. Ninguna cifra de las explicaciones está escrita a mano. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { cantidad, numero, tamano } from '../comun/textos.ts';
import { trozosDe } from './asignadores.ts';
import type { EleccionDeAsignador } from './asignadores.ts';
import { bytesResidentes, finDelMonton } from './glibc.ts';
import type { EstadoDeGlibc } from './glibc.ts';
import type { Politica } from './lista.ts';
import { medidasDe } from './motor.ts';
import type {
  AccionDeAsignadores,
  ConfiguracionDeAsignadores,
  EstadoDeAsignadores,
  Orden,
  Puesto,
} from './motor.ts';
import { ARRANCAR_PYTHON, COMPILAR_UN_ARCHIVO, ordenesDeLaTraza } from './trazas.ts';

type Escena = Escenario<ConfiguracionDeAsignadores, EstadoDeAsignadores, AccionDeAsignadores>;
type UnFinal = Final<EstadoDeAsignadores>;

const KIB = 1024;

const pide = (id: string, bytes: number, objeto?: string): Orden => ({
  tipo: 'pedir',
  id,
  bytes,
  ...(objeto === undefined ? {} : { objeto }),
});
/** `piden(120, 'a', 'b')`: un bloque de 120 bytes para cada uno. */
const piden = (bytes: number, ...ids: readonly string[]): readonly Orden[] =>
  ids.map((id) => pide(id, bytes));
const libera = (...ids: readonly string[]): readonly Orden[] => ids.map((id) => ({ tipo: 'liberar', id }));
const cambia = (id: string, bytes: number): Orden => ({ tipo: 'cambiar', id, bytes });
const TODO: Orden = { tipo: 'liberar-todo' };

const listas = (politica: Politica, fusion = true): EleccionDeAsignador => ({
  clase: 'lista',
  politica,
  fusion,
});
/** Un solo asignador, movimiento a movimiento. Las primeras órdenes ya están hechas al empezar. */
const despacio = (
  asignador: EleccionDeAsignador,
  terreno: number,
  ordenes: readonly Orden[],
  yaHechas = 0,
): ConfiguracionDeAsignadores => ({
  terreno,
  asignadores: [asignador],
  ordenes,
  detalle: 'movimiento',
  yaHechas,
});
/** Petición a petición. */
const deprisa = (
  asignadores: ConfiguracionDeAsignadores['asignadores'],
  terreno: number,
  ordenes: readonly Orden[],
): ConfiguracionDeAsignadores => ({ terreno, asignadores, ordenes, detalle: 'peticion' });
const enBytes = (cuantos: number): string => cantidad(cuantos, 'byte', 'bytes');

const VACIO: Puesto = {
  asignador: { clase: 'arena', terreno: 0, avance: 0, bloques: [] },
  pendientes: [],
  ultimo: null,
  miradas: { estaVez: 0, total: 0 },
  cumbre: 0,
  sinAtender: [],
};
const primero = ({ estado }: UnFinal): Puesto => estado.puestos[0] ?? VACIO;
const cupo = (final: UnFinal, id: string): boolean => !primero(final).sinAtender.includes(id);
const libres = (final: UnFinal): number => medidasDe(primero(final)).libres;
const mayor = (final: UnFinal): number => medidasDe(primero(final)).mayor;
/** Dónde empieza un bloque, contando su cabecera. */
const sitioDe = (final: UnFinal, id: string): number =>
  trozosDe(primero(final).asignador).find((trozo) => trozo.clase === 'bloque' && trozo.id === id)?.desde ??
  -1;
const pedidoPor = ({ estado }: UnFinal, id: string): number =>
  estado.ordenes.reduce(
    (bytes, orden) => (orden.tipo === 'pedir' && orden.id === id ? orden.bytes : bytes),
    -1,
  );

const deGlibc = (final: UnFinal): EstadoDeGlibc | null => {
  const { asignador } = primero(final);
  return asignador.clase === 'glibc' ? asignador : null;
};
const monton = (final: UnFinal): number => {
  const estado = deGlibc(final);
  return estado === null ? -1 : finDelMonton(estado);
};
const residentes = (final: UnFinal): number => {
  const estado = deGlibc(final);
  return estado === null ? -1 : bytesResidentes(estado);
};

const LOS_CINCO: ConfiguracionDeAsignadores['asignadores'] = [
  { clase: 'arena' },
  { clase: 'pool', casilla: 128 },
  { clase: 'slab', pagina: 512 },
  { clase: 'buddy', minimo: 16 },
  listas('por-tamanos'),
];
const NOMBRES = ['La arena', 'El pool', 'El slab', 'Las parejas', 'Las listas por tamaños'] as const;
/** Lo que cada asignador tiene ocupado y no es del programa. */
const derroche = ({ estado }: UnFinal): readonly number[] =>
  estado.puestos.map((puesto) => {
    const { dentro, perdidos } = medidasDe(puesto);
    return dentro + perdidos;
  });

const TERRENO_LLENO: readonly Orden[] = [...piden(120, 'a', 'b', 'c', 'd', 'e', 'f'), pide('g', 232)];
const CUATRO_BLOQUES: readonly Orden[] = [...piden(40, 'a', 'b'), pide('c', 168), pide('d', 72)];
const OCHO_DE_CIEN_KIB = piden(100 * KIB, 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h');
const OCHO = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export const escenariosDeAsignadores: readonly [Escena, ...Escena[]] = [
  {
    id: 'todo-se-devuelve-junto',
    titulo: 'Una arena se vacía de golpe',
    invitacion:
      'Mira qué pasa cuando el programa libera `b`, y dónde cae después `d`. Al final, la arena se vacía de una sola vez.',
    configuracion: despacio({ clase: 'arena' }, 1024, [
      pide('a', 100),
      pide('b', 200),
      pide('c', 60),
      ...libera('b'),
      pide('d', 150),
      TODO,
      pide('e', 40),
    ]),
    horizonte: 8,
    fotogramas: [3, 5, 6],
    prediccion: {
      pregunta: '¿Dónde pone la arena el bloque `d`, de 150 bytes, si acaba de liberarse `b`, de 200?',
      opciones: ['En el sitio que ha dejado `b`', 'Detrás de `c`'],
      segun: 'esta-historia',
      correcta: ([final]) => (primero(final).cumbre > pedidoPor(final, 'b') + 200 ? 1 : 0),
      explicacion: ([final]) =>
        `Detrás de \`c\`, y por eso la arena ha llegado hasta el byte ${numero(primero(final).cumbre)}. No apunta dónde está cada bloque, solo hasta dónde ha entregado, así que no sabe que los ${enBytes(pedidoPor(final, 'b'))} de \`b\` están libres. A cambio, vaciarla es mover un puntero: \`e\` vuelve a empezar en el byte ${numero(sitioDe(final, 'e'))}.`,
    },
  },
  {
    id: 'un-hueco-que-no-sirve',
    titulo: 'Sobra sitio y no cabe',
    invitacion:
      'Los siete bloques llenan el terreno. El programa va a liberar tres que no se tocan y luego pedirá uno más grande.',
    configuracion: despacio(
      listas('primero'),
      1024,
      [...TERRENO_LLENO, ...libera('a', 'c', 'e'), pide('h', 300)],
      7,
    ),
    horizonte: 14,
    fotogramas: [3, 9, 14],
    prediccion: {
      pregunta: '¿Cabe `h`, que pide 300 bytes, si quedan libres tres huecos de 128?',
      opciones: ['Sí, porque hay 384 bytes libres', 'No'],
      segun: 'esta-historia',
      correcta: ([final]) => (cupo(final, 'h') ? 0 : 1),
      explicacion: ([final]) =>
        `No. Hay ${enBytes(libres(final))} libres, pero repartidos en tres huecos, y en el mayor caben ${numero(mayor(final))}. El asignador no puede empujar los bloques para juntarlos: el programa ya tiene sus direcciones. A esto se le llama fragmentación externa.`,
    },
  },
  {
    id: 'fundir-vecinos',
    titulo: 'Juntar los huecos vecinos',
    invitacion: 'Los dos liberan los mismos tres bloques seguidos. Solo uno mira si hay huecos al lado.',
    configuracion: despacio(
      listas('primero'),
      1024,
      [...TERRENO_LLENO, ...libera('b', 'd', 'c'), pide('h', 300)],
      7,
    ),
    comparar: {
      rotulos: ['Junta los huecos', 'No los junta'],
      configuracion: despacio(
        listas('primero', false),
        1024,
        [...TERRENO_LLENO, ...libera('b', 'd', 'c'), pide('h', 300)],
        7,
      ),
    },
    horizonte: 14,
    fotogramas: [6, 9, 13],
    prediccion: {
      pregunta: '¿En cuál de los dos cabe después `h`, de 300 bytes?',
      opciones: ['En los dos', 'Solo en el que junta los huecos', 'En ninguno'],
      segun: 'las-dos-historias',
      correcta: ([con, sin]) => {
        if (cupo(con, 'h') === cupo(sin, 'h')) return cupo(con, 'h') ? 0 : 2;
        return cupo(con, 'h') ? 1 : -1;
      },
      explicacion: ([con, sin]) =>
        `Los dos tienen los mismos bytes libres, pero al que no junta le quedan en trozos en los que caben ${numero(mayor(sin))} como mucho. El otro, al liberar \`c\`, vio que tenía un hueco delante y otro detrás e hizo uno solo de los tres; \`h\` empieza ahora en el byte ${numero(sitioDe(con, 'h'))}. Mirar a los lados es barato porque cada trozo lleva su tamaño escrito.`,
    },
  },
  {
    id: 'mitades-y-mas-mitades',
    titulo: 'Partir por la mitad y volver a juntar',
    invitacion:
      'Aquí todo mide una potencia de dos. Al liberar `b` y `c`, fíjate en si se juntan: están uno al lado del otro.',
    configuracion: despacio({ clase: 'buddy', minimo: 32 }, 1024, [
      ...piden(100, 'a', 'b', 'c', 'd'),
      pide('e', 500),
      ...libera('b', 'c'),
      pide('f', 200),
      ...libera('a'),
      pide('g', 200),
    ]),
    horizonte: 40,
    fotogramas: [5, 21, 25, 32],
    prediccion: {
      pregunta: '¿Cabe `f`, de 200 bytes, en los 256 libres y seguidos que dejan `b` y `c`?',
      opciones: ['Sí', 'No'],
      segun: 'esta-historia',
      correcta: ([final]) => (cupo(final, 'f') ? 0 : 1),
      explicacion: ([final]) =>
        `No. \`b\` salió del mismo corte que \`a\`, y \`c\` del mismo que \`d\`, así que no son pareja aunque se toquen. Cuando se libera \`a\`, su pareja ya está libre, se juntan, y \`g\`, que pide lo mismo que \`f\`, empieza en el byte ${numero(sitioDe(final, 'g'))}. Con esa regla, encontrar al vecino cuesta cambiar un solo bit de la dirección.`,
    },
  },
  {
    id: 'objetos-que-se-repiten',
    titulo: 'Objetos que se quedan hechos',
    invitacion:
      'El programa crea y destruye objetos `inodo` sin parar. Cuenta cuántas veces hay que construir uno.',
    configuracion: despacio({ clase: 'slab', pagina: 1024 }, 4096, [
      pide('a', 320, 'inodo'),
      pide('b', 320, 'inodo'),
      ...libera('a'),
      pide('c', 320, 'inodo'),
      ...libera('b', 'c'),
      pide('d', 320, 'inodo'),
      pide('e', 320, 'inodo'),
      pide('f', 320, 'inodo'),
    ]),
    horizonte: 16,
    fotogramas: [3, 6, 8, 16],
    prediccion: {
      pregunta: '¿Cuántos `inodo` se construyen para atender las seis peticiones?',
      opciones: ['Seis, uno por petición', 'Tres'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const { asignador } = primero(final);
        return asignador.clase === 'slab' ? [6, 3].indexOf(asignador.construidos) : -1;
      },
      explicacion: ([final]) => {
        const { asignador } = primero(final);
        const construidos = asignador.clase === 'slab' ? asignador.construidos : -1;
        return `Los ${numero(construidos)} que caben en una página, y se construyen todos al cortarla. Al liberar uno se queda como estaba, con sus cerrojos y sus listas preparados, y el siguiente que lo pide se lo encuentra hecho. En el núcleo de Solaris, para muchos objetos costaba más prepararlos que encontrarles sitio.`;
      },
    },
  },
  {
    id: 'un-solo-objeto-la-retiene',
    titulo: 'Un solo objeto retiene la página',
    invitacion:
      'Cada página tiene tres objetos. El programa libera dos de cada tres y luego pide algo de otro tamaño.',
    configuracion: despacio(
      { clase: 'slab', pagina: 512 },
      2048,
      [
        ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'].map((id) => pide(id, 160, 'mensaje')),
        ...libera('b', 'c', 'e', 'f', 'h', 'i', 'k', 'l'),
        pide('m', 320, 'inodo'),
        ...libera('a'),
        pide('n', 320, 'inodo'),
      ],
      20,
    ),
    horizonte: 8,
    fotogramas: [0, 2, 7],
    prediccion: {
      pregunta: '¿Cabe un `inodo` de 320 bytes, si de los doce objetos quedan cuatro, uno en cada página?',
      opciones: ['Sí: hay sitio de sobra', 'No'],
      segun: 'esta-historia',
      correcta: ([final]) => (cupo(final, 'm') ? 0 : 1),
      explicacion: ([final]) =>
        `No. Los ocho objetos libres siguen siendo de la caché \`mensaje\`, y una página solo cambia de dueño cuando no queda ninguno en uso. Al liberar \`a\` se vacía la primera, y entonces sí: \`n\` empieza en el byte ${numero(sitioDe(final, 'n'))}. Un slab evita que se mezclen los tamaños, y a cambio reparte los huecos por clases.`,
    },
  },
  {
    id: 'el-primero-que-sirva',
    titulo: 'Coger el primero o buscar el más justo',
    invitacion:
      'Los dos tienen los mismos tres huecos. Uno se queda con el primero que sirva; el otro los mira todos y elige el más ajustado.',
    configuracion: despacio(
      listas('primero'),
      512,
      [...CUATRO_BLOQUES, ...libera('a', 'c'), pide('e', 136), pide('f', 168)],
      6,
    ),
    comparar: {
      rotulos: ['El primero que sirva', 'El más justo'],
      configuracion: despacio(
        listas('mejor'),
        512,
        [...CUATRO_BLOQUES, ...libera('a', 'c'), pide('e', 136), pide('f', 168)],
        6,
      ),
    },
    horizonte: 12,
    fotogramas: [4, 9],
    prediccion: {
      pregunta: '¿En cuál caben los dos bloques, `e` y `f`?',
      opciones: ['En los dos', 'Solo en el que coge el primero', 'Solo en el que busca el más justo'],
      segun: 'las-dos-historias',
      correcta: ([rapido, justo]) => {
        if (cupo(rapido, 'f') === cupo(justo, 'f')) return cupo(rapido, 'f') ? 0 : -1;
        return cupo(rapido, 'f') ? 1 : 2;
      },
      explicacion: ([rapido, justo]) =>
        `Solo en el que busca el más justo, que puso \`e\` en el byte ${numero(sitioDe(justo, 'e'))}, en un hueco de su tamaño. El otro lo puso en el byte ${numero(sitioDe(rapido, 'e'))} y estropeó el único hueco en el que cabía \`f\`. Con una sola lista, el precio de acertar es mirar todos los huecos en cada petición.`,
    },
  },
  {
    id: 'el-que-menos-sobra',
    titulo: 'Y ahora, al revés',
    invitacion: 'Los mismos huecos y los mismos dos asignadores. Solo cambia lo que pide el programa.',
    configuracion: despacio(
      listas('primero'),
      512,
      [...CUATRO_BLOQUES, ...libera('a', 'c'), pide('e', 72), pide('f', 104), pide('g', 72)],
      6,
    ),
    comparar: {
      rotulos: ['El primero que sirva', 'El más justo'],
      configuracion: despacio(
        listas('mejor'),
        512,
        [...CUATRO_BLOQUES, ...libera('a', 'c'), pide('e', 72), pide('f', 104), pide('g', 72)],
        6,
      ),
    },
    horizonte: 20,
    fotogramas: [5, 11, 15],
    prediccion: {
      pregunta: '¿Y ahora, en cuál caben `e`, `f` y `g`?',
      opciones: ['En los dos', 'Solo en el que coge el primero', 'Solo en el que busca el más justo'],
      segun: 'las-dos-historias',
      correcta: ([rapido, justo]) => {
        if (cupo(rapido, 'g') === cupo(justo, 'g')) return cupo(rapido, 'g') ? 0 : -1;
        return cupo(rapido, 'g') ? 1 : 2;
      },
      explicacion: ([rapido, justo]) =>
        `Esta vez gana el que coge el primero. Eligiendo siempre lo más ajustado, al otro le han quedado ${enBytes(libres(justo))} libres en trocitos en los que caben ${numero(mayor(justo))} como mucho, y \`g\` pide ${numero(pedidoPor(rapido, 'g'))}. No hay una manera de elegir que gane con todos los programas, porque para acertar habría que saber qué van a pedir después.`,
    },
  },
  {
    id: 'la-misma-lista-para-los-cinco',
    titulo: 'Los cinco arrancan Python',
    invitacion:
      'Son 32 operaciones grabadas mientras arrancaba Python. Los cinco atienden las mismas a la vez: mira adónde se le va la memoria a cada uno.',
    configuracion: deprisa(LOS_CINCO, 4096, ordenesDeLaTraza(ARRANCAR_PYTHON)),
    horizonte: 32,
    fotogramas: [8, 20, 32],
    prediccion: {
      pregunta: '¿Cuál tiene al terminar más bytes ocupados que no son del programa?',
      opciones: ['La arena', 'El pool', 'El slab', 'Las parejas', 'Las listas por tamaños'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const todos = derroche(final);
        return todos.indexOf(Math.max(...todos));
      },
      explicacion: ([final]) => {
        const orden = derroche(final)
          .map((bytes, indice) => ({ bytes, nombre: NOMBRES[indice] ?? '' }))
          .toSorted((a, b) => b.bytes - a.bytes);
        const [peor, segundo] = orden;
        const mejor = orden.at(-1);
        return `${peor?.nombre ?? ''}, con ${enBytes(peor?.bytes ?? 0)}: casi todo lo que pide Python aquí es pequeño y cada petición se lleva una casilla de 128. ${segundo?.nombre ?? ''} va detrás, con ${numero(segundo?.bytes ?? 0)}, porque no aprovecha nada de lo que se libera por el camino. ${mejor?.nombre ?? ''} se quedan en ${numero(mejor?.bytes ?? 0)}, entre cabeceras y redondeos.`;
      },
    },
  },
  {
    id: 'compilar-un-archivo',
    titulo: 'Los cinco compilan un archivo',
    invitacion:
      'Ahora son 32 operaciones de GCC, con tamaños más variados y la mitad de terreno. ¿Aguantan los cinco?',
    configuracion: deprisa(LOS_CINCO, 2048, ordenesDeLaTraza(COMPILAR_UN_ARCHIVO)),
    horizonte: 32,
    fotogramas: [11, 27, 32],
    prediccion: {
      pregunta: '¿Cuántos de los cinco consiguen atender todas las peticiones?',
      opciones: ['Los cinco', 'Cuatro', 'Tres', 'Dos'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) =>
        [5, 4, 3, 2].indexOf(estado.puestos.filter(({ sinAtender }) => sinAtender.length === 0).length),
      explicacion: ([{ estado }]) => {
        const fallos = estado.puestos.map(({ sinAtender }) => sinAtender.length);
        const [arena, conJunta] = [estado.puestos[0], estado.puestos[4]];
        return `Al pool le fallan ${numero(fallos[1] ?? 0)}, las que piden más de una casilla, y al slab ${numero(fallos[2] ?? 0)}, porque sus páginas se han repartido entre tamaños distintos. La arena puede con todas, pero ha llegado hasta el byte ${numero(arena?.cumbre ?? 0)}, y las listas por tamaños, que aprovechan lo liberado, hasta el ${numero(conJunta?.cumbre ?? 0)}.`;
      },
    },
  },
  {
    id: 'el-ultimo-en-salir',
    titulo: 'El último que se fue es el primero en volver',
    invitacion:
      'Es el `malloc` de tu ordenador, si tiene glibc. Se liberan tres bloques vecinos y después se piden otros iguales.',
    configuracion: despacio(
      { clase: 'glibc' },
      0,
      [...piden(40, 'a', 'b', 'c'), ...libera('a', 'b', 'c'), ...piden(40, 'd', 'e')],
      3,
    ),
    horizonte: 12,
    fotogramas: [4, 7, 10],
    prediccion: {
      pregunta: '¿Qué sitio le toca a `d`, si se han liberado `a`, `b` y `c`, en ese orden?',
      opciones: ['El de `a`', 'El de `b`', 'El de `c`', 'Uno nuevo'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const lugar = (sitioDe(final, 'd') - 8) / 48;
        return lugar < 3 ? lugar : 3;
      },
      explicacion: ([final]) =>
        `El de \`c\`, que fue el último en irse: \`d\` empieza en el byte ${numero(sitioDe(final, 'd'))}, y \`e\` en el ${numero(sitioDe(final, 'e'))}, donde estaba \`b\`. Cada hilo guarda aparte lo que acaba de liberar, y para recuperarlo no tiene que esperar a ningún otro. Sale primero lo último que entró, que es lo que más fácil es que siga en la caché del procesador. Tampoco los ha juntado, aunque son vecinos. Y si alguien conserva un puntero a \`c\`, ahora está mirando dentro de \`d\`.`,
    },
  },
  {
    id: 'realloc-mueve-el-bloque',
    titulo: 'Un bloque que quiere crecer',
    invitacion:
      '`v` crece tres veces con `realloc`. En las dos historias se piden los mismos dos bloques; solo cambia cuál va delante.',
    configuracion: despacio(
      { clase: 'glibc' },
      0,
      [pide('n', 40), pide('v', 40), cambia('v', 100), cambia('v', 200), cambia('v', 400)],
      2,
    ),
    comparar: {
      rotulos: ['`v` es el último', '`n` va detrás de `v`'],
      configuracion: despacio(
        { clase: 'glibc' },
        0,
        [pide('v', 40), pide('n', 40), cambia('v', 100), cambia('v', 200), cambia('v', 400)],
        2,
      ),
    },
    horizonte: 8,
    fotogramas: [1, 3],
    prediccion: {
      pregunta: '¿En cuál de las dos cambia `v` de dirección?',
      opciones: [
        'En ninguna: `realloc` lo agranda donde está',
        'Solo cuando tiene a `n` detrás',
        'En las dos',
      ],
      segun: 'las-dos-historias',
      correcta: ([libre, tapado]) => {
        const seMueve = sitioDe(tapado, 'v') !== 8;
        const elOtro = sitioDe(libre, 'v') !== 8 + 48;
        if (seMueve === elOtro) return seMueve ? 2 : 0;
        return seMueve ? 1 : -1;
      },
      explicacion: ([libre, tapado]) =>
        `Cuando es el último, \`v\` crece hacia la parte libre del montón y sigue en el byte ${numero(sitioDe(libre, 'v'))}. Con \`n\` detrás no puede: \`realloc\` pide otro sitio, copia los datos y libera el primero, y \`v\` acaba en el byte ${numero(sitioDe(tapado, 'v'))}. En los pasos siguientes ya no se mueve, porque ha pasado a ser el último. Por eso hay que quedarse siempre con la dirección que devuelve \`realloc\`.`,
    },
  },
  {
    id: 'dos-veces-el-mismo',
    titulo: 'Doscientos kibibytes, dos veces',
    invitacion:
      'El programa pide un bloque grande y lo libera. Luego hace exactamente lo mismo otra vez, y el asignador ya no.',
    configuracion: despacio({ clase: 'glibc' }, 0, [
      pide('a', 200 * KIB),
      ...libera('a'),
      pide('b', 200 * KIB),
      ...libera('b'),
    ]),
    horizonte: 10,
    fotogramas: [2, 3, 6, 8],
    prediccion: {
      pregunta: '¿Vuelve esa memoria al sistema al liberarla?',
      opciones: ['Las dos veces', 'Solo la primera', 'Ninguna: se la queda `malloc`'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const estado = deGlibc(final);
        if (estado === null) return -1;
        const laPrimera = estado.llamadas.munmap === 1;
        const laSegunda = finDelMonton(estado) === 0 || estado.llamadas.munmap === 2;
        if (laPrimera) return laSegunda ? 0 : 1;
        return laSegunda ? -1 : 2;
      },
      explicacion: ([final]) =>
        `Solo la primera. \`a\` pasaba del umbral de ${tamano(128 * KIB)}, tuvo su propia zona y desapareció con ella. Pero al liberarlo glibc subió el umbral a ${tamano(deGlibc(final)?.umbralDeMmap ?? 0)}: si se piden y se liberan bloques así de grandes, sale más caro ir al sistema cada vez. \`b\` ya salió del montón, que mide ${tamano(monton(final))} y no va a encoger hasta que tenga ${tamano(deGlibc(final)?.umbralDeRecorte ?? 0)} libres al final.`,
    },
  },
  {
    id: 'quien-fija-la-cima',
    titulo: 'Un bloque pequeño que retiene ochocientos kibibytes',
    invitacion:
      'Ocho bloques de 100 KiB y uno de 472 bytes, lo que pide `fopen` para un archivo abierto. Se liberan los ocho grandes. Entre las dos historias solo cambia si el pequeño se pidió el primero o el último.',
    configuracion: deprisa([{ clase: 'glibc' }], 0, [
      pide('z', 472),
      ...OCHO_DE_CIEN_KIB,
      ...libera(...OCHO),
    ]),
    comparar: {
      rotulos: ['El pequeño, el primero', 'El pequeño, el último'],
      configuracion: deprisa([{ clase: 'glibc' }], 0, [
        ...OCHO_DE_CIEN_KIB,
        pide('z', 472),
        ...libera(...OCHO),
      ]),
    },
    horizonte: 17,
    fotogramas: [9, 12, 17],
    prediccion: {
      pregunta: '¿En cuál vuelven al sistema los 800 KiB que se liberan?',
      opciones: [
        'En las dos: para eso está `free`',
        'Solo si el pequeño se pidió el primero',
        'Solo si el pequeño se pidió el último',
        'En ninguna: `free` no entrega nada al sistema',
      ],
      segun: 'las-dos-historias',
      correcta: ([debajo, encima]) => {
        const vuelve = (final: UnFinal): boolean => monton(final) < 400 * KIB;
        if (vuelve(debajo)) return vuelve(encima) ? 0 : 1;
        return vuelve(encima) ? 2 : 3;
      },
      explicacion: ([debajo, encima]) =>
        `Con \`z\` abajo, todo lo liberado se junta con la cima; en cuanto pasa de ${tamano(128 * KIB)}, \`free\` la recorta, y el montón acaba en ${tamano(monton(debajo))}. Con \`z\` arriba, el hueco se queda en medio y el montón sigue midiendo ${tamano(monton(encima))}: \`brk\` solo puede mover el final, y en el final hay un bloque en uso. Son ${enBytes(pedidoPor(encima, 'z'))} que sujetan ${tamano(libres(encima))} libres.`,
    },
  },
  {
    id: 'paginas-sin-memoria',
    titulo: 'Entregar la memoria sin mover el montón',
    invitacion:
      'El montón de antes, con `z` arriba. El programa llama a `malloc_trim`. Mira qué cambia y qué se queda igual.',
    configuracion: despacio(
      { clase: 'glibc' },
      0,
      [...OCHO_DE_CIEN_KIB, pide('z', 472), ...libera(...OCHO), { tipo: 'devolver-paginas' }],
      17,
    ),
    horizonte: 3,
    fotogramas: [0, 2],
    prediccion: {
      pregunta: '¿Qué pasa después de `malloc_trim` con los 800 KiB de en medio?',
      opciones: [
        'Nada: `z` sigue arriba y no se pueden entregar',
        'Dejan de gastar memoria física, aunque el montón mida casi lo mismo',
        'El montón encoge y `z` baja',
      ],
      segun: 'esta-historia',
      correcta: ([final]) => {
        if (monton(final) < 400 * KIB) return 2;
        return residentes(final) < 100 * KIB ? 1 : 0;
      },
      explicacion: ([final]) =>
        `El montón mide ${tamano(monton(final))} y solo gasta ${tamano(residentes(final))} de memoria física. \`malloc_trim\` repasa los huecos y le dice al sistema, con \`madvise\`, que puede quedarse con las páginas enteras que hay dentro. Las direcciones siguen siendo del programa: si vuelve a escribir en ellas, el sistema le pondrá páginas nuevas, a cero.`,
    },
  },
  {
    id: 'rompelo-tu',
    titulo: 'Rómpelo tú',
    invitacion:
      'Consigue que falle una petición de 200 bytes con más de la mitad del terreno libre. Pide y libera lo que quieras; si te rindes, dale a seguir y verás una manera.',
    configuracion: deprisa([listas('por-tamanos')], 1024, [
      ...piden(56, 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o'),
      ...libera('a', 'b', 'd', 'e', 'g', 'h', 'j', 'k', 'm', 'n'),
      pide('p', 200),
    ]),
    horizonte: 26,
    fotogramas: [15, 25, 26],
  },
  {
    id: 'libre',
    titulo: 'Tu programa',
    invitacion:
      'Pide, libera, vacíalo todo. Los cinco atienden lo mismo a la vez: busca un programa que le vaya bien a uno y mal a los demás.',
    configuracion: deprisa(LOS_CINCO, 2048, [
      ...piden(100, 'a', 'b', 'c'),
      ...libera('b'),
      pide('d', 60),
      pide('e', 400),
      ...libera('a', 'c'),
      pide('f', 250),
    ]),
    horizonte: 40,
    fotogramas: [3, 6, 9],
  },
];
