import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { buscarHueco, juntar, kibDe, ordenPara, paginasDe, partir, puedeJuntarse } from './buddy.ts';
import type { Bloque, Dueno } from './buddy.ts';
import { ORDEN_MAXIMO, describir, narrar } from './palabras.ts';
import { examinar } from './piezas.ts';

/** Lo que el lector o el guion pueden encargar. */
export type Encargo =
  { readonly tipo: 'pedir'; readonly kib: number } | { readonly tipo: 'liberar'; readonly letra: string };

/** `seguir` da el paso siguiente de lo que esté a medias: un corte, una entrega o una unión. */
export type Accion = Encargo | { readonly tipo: 'seguir' };

export interface Configuracion {
  /** El terreno empieza repartido en bloques de una página, de `a` a `p`, o entero y libre. */
  readonly lleno: boolean;
  /** Lo que hará el programa si nadie toca nada. */
  readonly guion: readonly Encargo[];
}

export type Tarea =
  | {
      readonly tipo: 'repartir';
      readonly dueno: Dueno;
      /** Dónde empieza el bloque elegido, que se irá partiendo hasta llegar a `orden`. */
      readonly inicio: number;
      readonly orden: number;
    }
  | { readonly tipo: 'juntar'; readonly inicio: number };

export interface Estado {
  /** Ordenados por dónde empiezan. Llenan el terreno. */
  readonly bloques: readonly Bloque[];
  readonly tarea: Tarea | null;
  readonly guion: readonly Encargo[];
  /** Lugar en el abecedario de la letra que se dará a la próxima petición. */
  readonly turno: number;
  readonly sinServir: number;
}

export type Suceso =
  | { readonly tipo: 'elige'; readonly dueno: Dueno; readonly bloque: Bloque; readonly orden: number }
  | { readonly tipo: 'parte'; readonly bloque: Bloque }
  | { readonly tipo: 'entrega'; readonly bloque: Bloque; readonly dueno: Dueno }
  | { readonly tipo: 'libera'; readonly bloque: Bloque; readonly dueno: Dueno; readonly seJunta: boolean }
  | { readonly tipo: 'junta'; readonly bloque: Bloque; readonly sigue: boolean }
  | { readonly tipo: 'no-cabe'; readonly kib: number; readonly orden: number; readonly libres: number }
  | { readonly tipo: 'a-medias'; readonly tarea: Tarea }
  | { readonly tipo: 'medida-imposible' | 'nada-a-medias' }
  | { readonly tipo: 'no-existe'; readonly letra: string };

const ABECEDARIO = 'abcdefghijklmnopqrstuvwxyz';

const letraEn = (lugar: number): string => ABECEDARIO.charAt(lugar % ABECEDARIO.length);

/** La siguiente letra que no esté usando ningún bloque. Hay más letras que páginas: se encuentra siempre. */
function proximoTurno({ bloques, turno }: Estado): number {
  let lugar = turno;
  while (bloques.some(({ dueno }) => dueno?.letra === letraEn(lugar))) lugar += 1;
  return lugar % ABECEDARIO.length;
}

const iniciar = ({ lleno, guion }: Configuracion): Estado => {
  const paginas = paginasDe(ORDEN_MAXIMO);
  return {
    bloques: lleno
      ? Array.from({ length: paginas }, (_, inicio) => ({
          inicio,
          orden: 0,
          dueno: { letra: letraEn(inicio), kib: kibDe(0) },
        }))
      : [{ inicio: 0, orden: ORDEN_MAXIMO, dueno: null }],
    tarea: null,
    guion,
    turno: lleno ? paginas : 0,
    sinServir: 0,
  };
};

const esLoMismo = (uno: Encargo, otro: Encargo | undefined): boolean =>
  uno.tipo === 'pedir'
    ? otro?.tipo === 'pedir' && otro.kib === uno.kib
    : otro?.tipo === 'liberar' && otro.letra === uno.letra;

/** Quien hace lo que tocaba sigue el guion. Quien hace otra cosa lo abandona. */
const guionTras = (guion: readonly Encargo[], encargo: Encargo): readonly Encargo[] =>
  esLoMismo(encargo, guion[0]) ? guion.slice(1) : [];

function pedir(estado: Estado, encargo: Encargo & { tipo: 'pedir' }): Transicion<Estado, Suceso> {
  const { kib } = encargo;
  if (!Number.isInteger(kib) || kib < 1 || kib > kibDe(ORDEN_MAXIMO))
    return { estado, sucesos: [{ tipo: 'medida-imposible' }] };
  const guion = guionTras(estado.guion, encargo);
  const orden = ordenPara(kib);
  const hueco = buscarHueco(estado.bloques, orden);
  if (hueco === null) {
    const libres = estado.bloques.reduce(
      (suma, bloque) => suma + (bloque.dueno === null ? kibDe(bloque.orden) : 0),
      0,
    );
    return {
      estado: { ...estado, guion, sinServir: estado.sinServir + 1 },
      sucesos: [{ tipo: 'no-cabe', kib, orden, libres }],
    };
  }
  const turno = proximoTurno(estado);
  const dueno = { letra: letraEn(turno), kib };
  return {
    estado: {
      ...estado,
      guion,
      turno: (turno + 1) % ABECEDARIO.length,
      tarea: { tipo: 'repartir', dueno, inicio: hueco.inicio, orden },
    },
    sucesos: [{ tipo: 'elige', dueno, bloque: hueco, orden }],
  };
}

const tareaDeJuntar = (bloques: readonly Bloque[], inicio: number): Tarea | null =>
  puedeJuntarse(bloques, inicio) ? { tipo: 'juntar', inicio } : null;

function liberar(estado: Estado, encargo: Encargo & { tipo: 'liberar' }): Transicion<Estado, Suceso> {
  const suyo = estado.bloques.find(({ dueno }) => dueno?.letra === encargo.letra);
  if (!suyo?.dueno) return { estado, sucesos: [{ tipo: 'no-existe', letra: encargo.letra }] };
  const { dueno } = suyo;
  const bloque = { ...suyo, dueno: null };
  const bloques = estado.bloques.map((otro) => (otro === suyo ? bloque : otro));
  const tarea = tareaDeJuntar(bloques, suyo.inicio);
  return {
    estado: { ...estado, bloques, guion: guionTras(estado.guion, encargo), tarea },
    sucesos: [{ tipo: 'libera', bloque, dueno, seJunta: tarea !== null }],
  };
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { tarea, bloques } = estado;
  const bloque = tarea && bloques.find(({ inicio }) => inicio === tarea.inicio);
  if (!bloque) return { estado, sucesos: [{ tipo: 'nada-a-medias' }] };
  if (tarea.tipo === 'juntar') {
    const juntos = juntar(bloques, tarea.inicio);
    const inicio = Math.floor(tarea.inicio / paginasDe(bloque.orden + 1)) * paginasDe(bloque.orden + 1);
    const siguiente = tareaDeJuntar(juntos, inicio);
    return {
      estado: { ...estado, bloques: juntos, tarea: siguiente },
      sucesos: [
        {
          tipo: 'junta',
          bloque: { inicio, orden: bloque.orden + 1, dueno: null },
          sigue: siguiente !== null,
        },
      ],
    };
  }
  if (bloque.orden > tarea.orden)
    return {
      estado: { ...estado, bloques: partir(bloques, tarea.inicio) },
      sucesos: [{ tipo: 'parte', bloque }],
    };
  const { dueno } = tarea;
  return {
    estado: {
      ...estado,
      bloques: bloques.map((otro) => (otro === bloque ? { ...bloque, dueno } : otro)),
      tarea: null,
    },
    sucesos: [{ tipo: 'entrega', bloque, dueno }],
  };
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-sistema-buddy',
  iniciar,
  reducir: (estado, accion) => {
    if (accion.tipo === 'seguir') return seguir(estado);
    if (estado.tarea !== null) return { estado, sucesos: [{ tipo: 'a-medias', tarea: estado.tarea }] };
    return accion.tipo === 'pedir' ? pedir(estado, accion) : liberar(estado, accion);
  },
  siguiente: ({ tarea, guion }) => (tarea === null ? (guion[0] ?? null) : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas: () => ['terreno', 'listas', 'sin-servir'],
  examinar,
  invariantes: [
    {
      nombre: 'los bloques llenan el terreno sin pisarse',
      seCumple: ({ bloques }) => {
        let final = 0;
        for (const { inicio, orden } of bloques) {
          if (inicio !== final) return false;
          final += paginasDe(orden);
        }
        return final === paginasDe(ORDEN_MAXIMO);
      },
    },
    {
      nombre: 'cada bloque empieza en un múltiplo de lo que mide',
      seCumple: ({ bloques }) => bloques.every(({ inicio, orden }) => inicio % paginasDe(orden) === 0),
    },
    {
      nombre: 'cuando no hay nada a medias, no quedan dos parejas libres sin juntar',
      seCumple: ({ bloques, tarea }) =>
        tarea !== null || !bloques.some(({ inicio }) => puedeJuntarse(bloques, inicio)),
    },
    {
      nombre: 'nadie recibe menos de lo que pidió, ni un bloque mayor del que le hacía falta',
      seCumple: ({ bloques }) =>
        bloques.every(({ orden, dueno }) => dueno === null || ordenPara(dueno.kib) === orden),
    },
  ],
};

const pide = (kib: number): Encargo => ({ tipo: 'pedir', kib });
const libera = (letra: string): Encargo => ({ tipo: 'liberar', letra });

export const mesaDelBuddy: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-sistema-buddy',
    titulo: 'Un sistema buddy de 64 KiB',
    resumen:
      'Un terreno de 64 KiB que se parte por la mitad para servir cada petición y se vuelve a juntar al liberar.',
    representa: [
      'Los bloques miden una potencia de dos y empiezan en un múltiplo de lo que miden.',
      'Para servir una petición se parte el bloque libre más pequeño que valga, tantas veces como haga falta.',
      'Al liberar un bloque se junta con su pareja si está libre y entera, y el resultado hace lo mismo con la suya.',
    ],
    omite: [
      'El terreno tiene 16 páginas. Linux reparte así millones de marcos de página, con bloques de hasta 4 MiB.',
      'Entre dos huecos iguales se elige el que empieza antes. Linux se queda con el que esté el primero en la lista de ese tamaño, que depende de lo que se haya liberado.',
      'No hay cerrojos ni páginas apartadas para cada procesador, que en un sistema de verdad ahorran casi todas las visitas a estas listas.',
    ],
    fuentes: [
      { recurso: '03-libro-2023-ostep-17-vm-freespace', lugar: '§17.4, «Buddy Allocation»' },
      { recurso: '03-libro-2004-gorman-understand', lugar: 'cap. 6' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'vecinos-que-no-son-pareja',
      titulo: 'Medio terreno libre y ningún sitio',
      invitacion:
        'Las 16 páginas están repartidas, una a una, de `a` a `p`. Libera la mitad de forma que no se pueda pedir ni un solo bloque de 8 KiB.',
      configuracion: { lleno: true, guion: [libera('b'), libera('c'), pide(8)] },
      horizonte: 3,
      fotogramas: [0, 2, 3],
    },
    {
      id: 'partir-y-juntar',
      titulo: 'Partir y volver a juntar',
      invitacion: 'Se piden 5 KiB de un terreno entero y después se liberan. Sigue cada corte y cada unión.',
      configuracion: { lleno: false, guion: [pide(5), libera('a')] },
      horizonte: 9,
      fotogramas: [0, 2, 5, 7, 9],
      prediccion: {
        pregunta: '¿Cómo queda el terreno después de liberar los 5 KiB?',
        opciones: [
          'En cuatro trozos, como lo dejaron los cortes',
          'En dos mitades de 32 KiB',
          'En un solo bloque de 64 KiB',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ({ 1: 2, 2: 1 })[estado.bloques.length] ?? 0,
        explicacion: ([{ estado }]) =>
          `Queda en ${estado.bloques.length === 1 ? 'un solo bloque' : `${estado.bloques.length} bloques`}. El de 8 KiB encuentra libre a su pareja y se juntan, el de 16 que sale de ahí también, y el de 32 lo mismo. Juntar deshace los cortes uno a uno.`,
      },
    },
    {
      id: 'con-su-pareja-o-con-el-vecino',
      titulo: 'Con su pareja o con el vecino',
      invitacion:
        'En las dos historias se liberan 4 KiB y los 4 siguientes, y después se piden 8. Compara lo que ocurre al liberar el segundo.',
      configuracion: { lleno: true, guion: [libera('c'), libera('d'), pide(8)] },
      comparar: {
        rotulos: ['Se liberan `c` y `d`', 'Se liberan `b` y `c`'],
        configuracion: { lleno: true, guion: [libera('b'), libera('c'), pide(8)] },
      },
      horizonte: 5,
      fotogramas: [0, 2, 3, 5],
      prediccion: {
        pregunta: '¿En qué historia se podrán pedir 8 KiB al final?',
        opciones: [
          'En las dos',
          'Solo si se liberan `c` y `d`',
          'Solo si se liberan `b` y `c`',
          'En ninguna',
        ],
        segun: 'las-dos-historias',
        correcta: ([una, otra]) => (una.estado.sinServir > 0 ? 2 : 0) + (otra.estado.sinServir > 0 ? 1 : 0),
        explicacion: ([una, otra]) => {
          const dice = (sinServir: number): string => (sinServir > 0 ? 'no hay sitio' : 'hay sitio');
          return `Al liberar \`c\` y \`d\`, ${dice(una.estado.sinServir)} para los 8 KiB, y al liberar \`b\` y \`c\`, ${dice(otra.estado.sinServir)}. \`c\` y \`d\` salieron de partir el mismo bloque. \`b\` y \`c\` son vecinos, pero la pareja de \`b\` es \`a\`.`;
        },
      },
    },
    {
      id: 'libre',
      titulo: 'Tu propia lista de peticiones',
      invitacion:
        'El guion es el del ejercicio de lápiz, con 5, 12, 3 y 20 KiB. Síguelo o pide y libera lo que quieras.',
      configuracion: {
        lleno: false,
        guion: [pide(5), pide(12), pide(3), pide(20), libera('b'), libera('a')],
      },
      horizonte: 14,
      fotogramas: [0, 5, 7, 10, 12, 14],
    },
  ],
};

export default registrar(mesaDelBuddy);
