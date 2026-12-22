import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { ALINEACION, PAGINA, RESERVA, TRAMO, paginasDe, redondear } from './medidas.ts';
import { describir, narrar } from './palabras.ts';
import { examinar } from './piezas.ts';

export type Accion =
  | { readonly tipo: 'pedir'; readonly bytes: number }
  | { readonly tipo: 'escribir'; readonly letra: string }
  | { readonly tipo: 'marcar' | 'volver' | 'vaciar' | 'entregar' };

export interface Configuracion {
  /** Lo que hará el programa si nadie toca nada. */
  readonly guion: readonly Accion[];
}

export interface Objeto {
  readonly letra: string;
  readonly inicio: number;
  /** Lo que ocupa, redondeado a un múltiplo de 16. */
  readonly mide: number;
  readonly pedido: number;
  readonly escrito: boolean;
}

export interface Estado {
  /** Primer byte sin repartir. */
  readonly avance: number;
  /** Bytes del principio de la reserva que se pueden leer y escribir. */
  readonly comprometido: number;
  /** Las páginas que tienen marco, de menor a mayor. */
  readonly conMarco: readonly number[];
  readonly objetos: readonly Objeto[];
  /** El avance que se apuntó para volver a él. */
  readonly marca: number | null;
  readonly guion: readonly Accion[];
  /** Cuántos objetos se han pedido. De aquí sale el nombre del siguiente. */
  readonly pedidos: number;
}

export type Suceso =
  | {
      readonly tipo: 'pide';
      readonly objeto: Objeto;
      readonly avance: number;
      /** Lo comprometido antes y después de esta petición. */
      readonly antes: number;
      readonly despues: number;
    }
  | {
      readonly tipo: 'escribe';
      readonly objeto: Objeto;
      readonly paginas: number;
      readonly nuevas: readonly number[];
    }
  | { readonly tipo: 'marca'; readonly avance: number }
  | {
      readonly tipo: 'vuelve' | 'vacia';
      readonly avance: number;
      readonly sueltos: readonly string[];
      readonly habiaMarca: boolean;
    }
  | { readonly tipo: 'entrega'; readonly paginas: readonly number[] }
  | { readonly tipo: 'no-cabe'; readonly bytes: number; readonly quedan: number }
  | { readonly tipo: 'no-existe' | 'ya-escrito'; readonly letra: string }
  | { readonly tipo: 'nada-que-entregar'; readonly hayMarcos: boolean }
  | { readonly tipo: 'medida-imposible' | 'en-la-marca' | 'sin-marca' | 'marca-repetida' | 'ya-vacia' };

const ABECEDARIO = 'abcdefghijklmnopqrstuvwxyz';

/** `a`, `b`… y después de la `z`, `a2`, `b2`: ningún objeto hereda el nombre de otro. */
function nombre(lugar: number): string {
  const vuelta = Math.floor(lugar / ABECEDARIO.length);
  return ABECEDARIO.charAt(lugar % ABECEDARIO.length) + (vuelta === 0 ? '' : String(vuelta + 1));
}

const noProcede = (estado: Estado, suceso: Suceso): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [suceso],
});

function pedir(estado: Estado, bytes: number): Transicion<Estado, Suceso> {
  const { avance, comprometido, objetos, pedidos } = estado;
  if (!Number.isInteger(bytes) || bytes < 1) return noProcede(estado, { tipo: 'medida-imposible' });
  const mide = redondear(bytes, ALINEACION);
  if (avance + mide > RESERVA) return noProcede(estado, { tipo: 'no-cabe', bytes, quedan: RESERVA - avance });
  const objeto = { letra: nombre(pedidos), inicio: avance, mide, pedido: bytes, escrito: false };
  const despues = Math.max(comprometido, redondear(avance + mide, TRAMO));
  return {
    estado: {
      ...estado,
      avance: avance + mide,
      comprometido: despues,
      objetos: [...objetos, objeto],
      pedidos: pedidos + 1,
    },
    sucesos: [{ tipo: 'pide', objeto, avance: avance + mide, antes: comprometido, despues }],
  };
}

function escribir(estado: Estado, letra: string): Transicion<Estado, Suceso> {
  const objeto = estado.objetos.find((uno) => uno.letra === letra);
  if (!objeto) return noProcede(estado, { tipo: 'no-existe', letra });
  if (objeto.escrito) return noProcede(estado, { tipo: 'ya-escrito', letra });
  const suyas = paginasDe(objeto);
  const nuevas = suyas.filter((pagina) => !estado.conMarco.includes(pagina));
  return {
    estado: {
      ...estado,
      conMarco: [...estado.conMarco, ...nuevas].toSorted((una, otra) => una - otra),
      objetos: estado.objetos.map((uno) => (uno === objeto ? { ...uno, escrito: true } : uno)),
    },
    sucesos: [{ tipo: 'escribe', objeto, paginas: suyas.length, nuevas }],
  };
}

/** Lleva el avance a un sitio anterior: lo que empieza de ahí en adelante deja de contar. */
function retroceder(estado: Estado, avance: number, tipo: 'vuelve' | 'vacia'): Transicion<Estado, Suceso> {
  const sueltos = estado.objetos.filter(({ inicio }) => inicio >= avance).map(({ letra }) => letra);
  return {
    estado: {
      ...estado,
      avance,
      marca: null,
      objetos: estado.objetos.filter(({ inicio }) => inicio < avance),
    },
    sucesos: [
      sueltos.length === 0
        ? { tipo: 'en-la-marca' }
        : { tipo, avance, sueltos, habiaMarca: estado.marca !== null },
    ],
  };
}

function entregar(estado: Estado): Transicion<Estado, Suceso> {
  const { avance, conMarco } = estado;
  const primera = Math.ceil(avance / PAGINA);
  const paginas = conMarco.filter((pagina) => pagina >= primera);
  if (paginas.length === 0)
    return noProcede(estado, { tipo: 'nada-que-entregar', hayMarcos: conMarco.length > 0 });
  return {
    estado: { ...estado, conMarco: conMarco.filter((pagina) => pagina < primera) },
    sucesos: [{ tipo: 'entrega', paginas }],
  };
}

function aplicar(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { avance, marca } = estado;
  switch (accion.tipo) {
    case 'pedir':
      return pedir(estado, accion.bytes);
    case 'escribir':
      return escribir(estado, accion.letra);
    case 'marcar':
      return marca === avance
        ? noProcede(estado, { tipo: 'marca-repetida' })
        : { estado: { ...estado, marca: avance }, sucesos: [{ tipo: 'marca', avance }] };
    case 'volver':
      return marca === null ? noProcede(estado, { tipo: 'sin-marca' }) : retroceder(estado, marca, 'vuelve');
    case 'vaciar':
      return avance === 0 ? noProcede(estado, { tipo: 'ya-vacia' }) : retroceder(estado, 0, 'vacia');
    case 'entregar':
      return entregar(estado);
  }
}

function esLoMismo(una: Accion, otra: Accion | undefined): boolean {
  if (una.tipo === 'pedir') return otra?.tipo === 'pedir' && otra.bytes === una.bytes;
  if (una.tipo === 'escribir') return otra?.tipo === 'escribir' && otra.letra === una.letra;
  return otra?.tipo === una.tipo;
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-arena-que-reserva-direcciones',
  iniciar: ({ guion }) => ({
    avance: 0,
    comprometido: 0,
    conMarco: [],
    objetos: [],
    marca: null,
    guion,
    pedidos: 0,
  }),
  // Quien hace lo que tocaba sigue el guion, y quien hace otra cosa lo abandona.
  reducir: (estado, accion) => {
    const { estado: nuevo, sucesos } = aplicar(estado, accion);
    if (nuevo === estado) return { estado, sucesos };
    const guion = esLoMismo(accion, estado.guion[0]) ? estado.guion.slice(1) : [];
    return { estado: { ...nuevo, guion }, sucesos };
  },
  siguiente: ({ guion }) => guion[0] ?? null,
  describir,
  narrar,
  piezas: () => ['reserva', 'avance', 'comprometido', 'residente', 'objetos', 'marca'],
  examinar,
  invariantes: [
    {
      nombre: 'los objetos van uno detrás de otro, desde el principio hasta el avance',
      seCumple: ({ objetos, avance }) => {
        let final = 0;
        for (const { inicio, mide } of objetos) {
          if (inicio !== final) return false;
          final += mide;
        }
        return final === avance;
      },
    },
    {
      nombre: 'solo tiene marco lo que está comprometido, y solo se compromete lo reservado',
      seCumple: ({ conMarco, comprometido }) =>
        comprometido <= RESERVA && conMarco.every((pagina) => (pagina + 1) * PAGINA <= comprometido),
    },
    {
      nombre: 'todas las páginas de un objeto escrito tienen marco',
      seCumple: ({ objetos, conMarco }) =>
        objetos.every(
          (objeto) => !objeto.escrito || paginasDe(objeto).every((una) => conMarco.includes(una)),
        ),
    },
    {
      nombre: 'la marca nunca está por delante del avance',
      seCumple: ({ marca, avance }) => marca === null || marca <= avance,
    },
  ],
};

const KIB = 1024;
const pide = (bytes: number): Accion => ({ tipo: 'pedir', bytes });
const escribe = (letra: string): Accion => ({ tipo: 'escribir', letra });

export const mesaDeLaArena: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-arena-que-reserva-direcciones',
    titulo: 'Una arena que reserva direcciones',
    resumen:
      'Una arena de 1 MiB de direcciones con sus tres medidas: lo repartido, lo comprometido y lo que ocupa marcos.',
    representa: [
      'Pedir solo mueve el avance, y cuando pasa de lo comprometido se abre otro tramo de 64 KiB, como en el programa del capítulo.',
      'Una página consigue su marco la primera vez que se escribe en ella, con un fallo de página.',
      'Vaciar y volver a una marca mueven el avance y no entregan ningún marco.',
    ],
    omite: [
      'La reserva mide 1 MiB para que se vean todas las páginas. La del programa mide 64 GiB, y a él también le cuesta lo mismo reservarla.',
      'Se guarda una sola marca. Un programa puede tener tantas como funciones a medias.',
      'No aparecen las tablas de páginas, que también ocupan memoria, ni las páginas enormes, con las que un solo fallo puede traer 2 MiB.',
    ],
    fuentes: [{ recurso: '04-guia_curso-2022-fleury-arena', lugar: '«Implementation Notes»' }],
  },
  motor,
  escenarios: [
    {
      id: 'avanza-sin-gastar',
      titulo: 'Pedir y tocar son dos cosas',
      invitacion:
        'Se piden dos objetos pequeños y se escriben. Después se pide uno de 512 KiB, y en una de las dos historias nadie lo toca. Compara cuántos marcos usa cada una.',
      configuracion: { guion: [pide(100), escribe('a'), pide(5000), escribe('b'), pide(512 * KIB)] },
      comparar: {
        rotulos: ['Se pide y no se toca', 'Se pide y se escribe'],
        configuracion: {
          guion: [pide(100), escribe('a'), pide(5000), escribe('b'), pide(512 * KIB), escribe('c')],
        },
      },
      horizonte: 6,
      fotogramas: [0, 1, 2, 5],
    },
    {
      id: 'vaciar-no-entrega',
      titulo: 'La arena vacía que sigue ocupando',
      invitacion: 'Un objeto de 200 KiB se pide, se escribe y se suelta al vaciar. Mira qué medidas bajan.',
      configuracion: { guion: [pide(200 * KIB), escribe('a'), { tipo: 'vaciar' }, pide(16)] },
      horizonte: 4,
      fotogramas: [0, 2, 3, 4],
      prediccion: {
        pregunta: '¿Cuántos marcos sigue usando la arena al final, con un objeto de 16 bytes dentro?',
        opciones: ['Ninguno', 'Uno, el del objeto nuevo', 'Los 50 que llegó a usar'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => Math.min(estado.conMarco.length, 2),
        explicacion: ([{ estado }]) =>
          `Usa ${estado.conMarco.length}. Vaciar solo pone el avance a cero, y el sistema operativo no se entera. Las páginas vuelven cuando el programa las entrega.`,
      },
    },
    {
      id: 'volver-a-una-marca',
      titulo: 'Volver a una marca',
      invitacion:
        'Se pide un objeto, se apunta el avance, se piden dos más y se vuelve. Fíjate en qué objetos quedan.',
      configuracion: {
        guion: [pide(200), { tipo: 'marcar' }, pide(1000), pide(3000), { tipo: 'volver' }, pide(500)],
      },
      horizonte: 6,
      fotogramas: [0, 2, 4, 5, 6],
      prediccion: {
        pregunta: '¿En qué byte empieza el último objeto, el de 500 bytes?',
        opciones: [
          'En el 0, al principio',
          'En el 208, donde estaba la marca',
          'En el 4224, detrás de los otros',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ({ 0: 0, 208: 1 })[estado.objetos.at(-1)?.inicio ?? -1] ?? 2,
        explicacion: ([{ estado }]) =>
          `Empieza en el ${estado.objetos.at(-1)?.inicio ?? 0}. Los 200 bytes del primero ocupan 208, ahí se puso la marca, y al volver se ha soltado de golpe lo que vino después.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tu propia arena',
      invitacion: 'Pide, escribe, marca, vuelve, vacía y entrega en el orden que quieras.',
      configuracion: {
        guion: [
          pide(5000),
          escribe('a'),
          { tipo: 'marcar' },
          pide(100 * KIB),
          escribe('b'),
          { tipo: 'volver' },
          { tipo: 'entregar' },
        ],
      },
      horizonte: 7,
      fotogramas: [0, 2, 5, 7],
    },
  ],
};

export default registrar(mesaDeLaArena);
