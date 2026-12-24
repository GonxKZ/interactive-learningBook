/** Un programa que cambia la tabla de colores mientras la tarjeta la consulta para mandar cada píxel. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CASILLAS, COLUMNAS, LINEAS, PIXELES, casillasDe } from './paisaje.ts';
import type { Cambio } from './paisaje.ts';
import { RAICES, examinar, todas } from './piezas.ts';

/** Cuándo se escribe en la tabla: en cuanto empieza la imagen, o solo mientras el monitor vuelve arriba. */
export type Cuando = 'en-cuanto-puede' | 'en-la-vuelta';

export interface Configuracion {
  readonly cambio: Cambio;
  readonly cuando: Cuando;
  /** Las casillas que da tiempo a escribir en un turno. */
  readonly porTurno: number;
  /** Los turnos que tarda el monitor en volver arriba. */
  readonly vuelta: number;
}

/** Cómo ha salido una imagen acabada. */
export interface Imagen {
  /** Los puntos de nieve que lleva. */
  readonly nieve: number;
  /** Unas casillas tenían ya el color nuevo y otras no. */
  readonly mezclada: boolean;
}

export interface Estado extends Configuracion {
  readonly turno: number;
  /** Cuántas veces se ha cambiado cada casilla. De ahí sale su color. */
  readonly veces: readonly number[];
  /** El cambio que se está haciendo o que se acaba de hacer, contando desde 1. */
  readonly cual: number;
  /** La casilla que toca escribir, o `null` si no hay nada a medias. */
  readonly toca: number | null;
  /** En el turno anterior también se escribía, y la tarjeta ya sabe por qué casilla va. */
  readonly seguido: boolean;
  /** En cada píxel, las veces que se había cambiado su casilla cuando se leyó, o `null` si aún no se ha leído. */
  readonly leido: readonly (number | null)[];
  /** Los píxeles de esta imagen que han salido mal. */
  readonly nieve: readonly number[];
  readonly ultima: Imagen | null;
  readonly imagenes: number;
  readonly nevadas: number;
  readonly mezcladas: number;
  readonly outs: number;
}

export type Accion = { readonly tipo: 'turno' } | { readonly tipo: 'imagen' };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export interface Tanda {
  readonly primera: number;
  readonly ultima: number;
  readonly outs: number;
  /** Con esta tanda se acaba el cambio. */
  readonly acaba: boolean;
}

export type Suceso =
  | ({
      readonly tipo: 'turno';
      readonly tanda: Tanda | null;
      /** Queda algo a medias y se está esperando a la vuelta. */
      readonly aMedias: boolean;
      readonly lee: number | null;
      readonly nieve: number;
      readonly cierra: Imagen | null;
    } & ConPiezas)
  | ({ readonly tipo: 'imagen'; readonly turnos: number; readonly imagen: Imagen } & ConPiezas);

const entre = (valor: number, minimo: number, maximo: number): number =>
  Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, Math.trunc(valor))) : minimo;

const SIN_LEER: readonly null[] = PIXELES.map(() => null);

export const turnosPorImagen = ({ vuelta }: Pick<Configuracion, 'vuelta'>): number => LINEAS + vuelta;

/** La línea que se va a leer, o `null` si el monitor está volviendo arriba. */
export function lectura(estado: Pick<Estado, 'turno' | 'vuelta'>): number | null {
  const linea = estado.turno % turnosPorImagen(estado);
  return linea < LINEAS ? linea : null;
}

const iniciar = ({ cambio, cuando, porTurno, vuelta }: Configuracion): Estado => ({
  cambio,
  cuando,
  porTurno: entre(porTurno, 1, CASILLAS),
  vuelta: entre(vuelta, 1, 4),
  turno: 0,
  veces: Array.from({ length: CASILLAS }, () => 0),
  cual: 0,
  toca: null,
  seguido: false,
  leido: SIN_LEER,
  nieve: [],
  ultima: null,
  imagenes: 0,
  nevadas: 0,
  mezcladas: 0,
  outs: 0,
});

/** Empieza un cambio en cada imagen: con la primera línea, o en cuanto el monitor acaba la última. */
function empezar(estado: Estado): Estado {
  const lugar = estado.turno % turnosPorImagen(estado);
  const suTurno = estado.cuando === 'en-la-vuelta' ? LINEAS : 0;
  return estado.toca === null && lugar === suTurno ? { ...estado, cual: estado.cual + 1, toca: 0 } : estado;
}

/** Un `OUT` para decir por qué casilla se empieza y tres por cada color. Las siguientes van solas. */
export const outsDe = (casillas: number, seguido: boolean): number => 3 * casillas + (seguido ? 0 : 1);

function escribir(antes: Estado): { readonly estado: Estado; readonly tanda: Tanda | null } {
  const estado = empezar(antes);
  const espera = estado.cuando === 'en-la-vuelta' && lectura(estado) !== null;
  if (estado.toca === null || espera) return { estado: { ...estado, seguido: false }, tanda: null };
  const primera = estado.toca;
  const cuantas = casillasDe(estado.cambio);
  const ultima = Math.min(cuantas, primera + estado.porTurno) - 1;
  const outs = outsDe(ultima - primera + 1, estado.seguido);
  const acaba = ultima === cuantas - 1;
  return {
    estado: {
      ...estado,
      veces: estado.veces.map((una, casilla) =>
        casilla >= primera && casilla <= ultima ? estado.cual : una,
      ),
      toca: acaba ? null : ultima + 1,
      seguido: !acaba,
      outs: estado.outs + outs,
    },
    tanda: { primera, ultima, outs, acaba },
  };
}

/** Por cada casilla que se escribe mientras se lee, un píxel de la línea sale mal. */
export const nieveEn = (linea: number, { primera, ultima }: Tanda): readonly number[] =>
  Array.from(
    { length: Math.min(COLUMNAS, ultima - primera + 1) },
    (_, cual) => linea * COLUMNAS + (((primera + cual) * 3 + linea * 2) % COLUMNAS),
  )
    .filter((pixel, cual, todos) => todos.indexOf(pixel) === cual)
    .toSorted((a, b) => a - b);

function estaMezclada({ cambio }: Estado, leido: readonly (number | null)[]): boolean {
  const cuantas = casillasDe(cambio);
  return new Set(leido.filter((_, pixel) => (PIXELES[pixel] ?? CASILLAS) < cuantas)).size > 1;
}

interface Leido {
  readonly estado: Estado;
  readonly lee: number | null;
  readonly nieve: number;
  readonly cierra: Imagen | null;
}

function leer(estado: Estado, tanda: Tanda | null): Leido {
  const lee = lectura(estado);
  const turno = estado.turno + 1;
  if (lee === null) return { estado: { ...estado, turno }, lee, nieve: 0, cierra: null };
  const mal = tanda === null ? [] : nieveEn(lee, tanda);
  const leido = (lee === 0 ? SIN_LEER : estado.leido).map((antes, pixel) =>
    Math.floor(pixel / COLUMNAS) === lee ? (estado.veces[PIXELES[pixel] ?? 0] ?? 0) : antes,
  );
  const nieve = [...(lee === 0 ? [] : estado.nieve), ...mal];
  const seguida: Estado = { ...estado, turno, leido, nieve };
  if (lee < LINEAS - 1) return { estado: seguida, lee, nieve: mal.length, cierra: null };
  const cierra: Imagen = { nieve: nieve.length, mezclada: estaMezclada(estado, leido) };
  return {
    estado: {
      ...seguida,
      ultima: cierra,
      imagenes: estado.imagenes + 1,
      nevadas: estado.nevadas + (cierra.nieve > 0 ? 1 : 0),
      mezcladas: estado.mezcladas + (cierra.mezclada ? 1 : 0),
    },
    lee,
    nieve: mal.length,
    cierra,
  };
}

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function darUnTurno(antes: Estado): Transicion<Estado, Suceso> {
  const { estado: escrito, tanda } = escribir(antes);
  const { estado, lee, nieve, cierra } = leer(escrito, tanda);
  const aMedias = tanda === null && escrito.toca !== null;
  return {
    estado,
    sucesos: [{ tipo: 'turno', tanda, aMedias, lee, nieve, cierra, piezas: cambiadas(antes, estado) }],
  };
}

function acabarLaImagen(antes: Estado): Transicion<Estado, Suceso> {
  let estado = antes;
  while (estado.imagenes === antes.imagenes) estado = darUnTurno(estado).estado;
  return {
    estado,
    sucesos: [
      {
        tipo: 'imagen',
        turnos: estado.turno - antes.turno,
        imagen: estado.ultima ?? { nieve: 0, mezclada: false },
        piezas: cambiadas(antes, estado),
      },
    ],
  };
}

const puntos = (cuantos: number): string => (cuantos === 1 ? 'un punto' : `${cuantos} puntos`);

export function comoHaSalido({ nieve, mezclada }: Imagen): string {
  const colores = mezclada ? 'con unos colores nuevos y otros viejos' : 'con todos los colores a juego';
  return nieve === 0 ? colores : `${colores} y ${puntos(nieve)} de nieve`;
}

function loDelPrograma({ tanda, aMedias }: Extract<Suceso, { readonly tipo: 'turno' }>): string {
  if (tanda === null) {
    return aMedias
      ? 'El programa espera a la vuelta con el cambio a medias.'
      : 'El programa no tiene nada que escribir.';
  }
  const { primera, ultima, outs, acaba } = tanda;
  const cuales = primera === ultima ? `la casilla ${primera}` : `las casillas ${primera} a ${ultima}`;
  return `El programa escribe ${cuales}, ${outs} \`OUT\`${acaba ? ', y acaba el cambio' : ''}.`;
}

function loDelMonitor({ lee, nieve, cierra }: Extract<Suceso, { readonly tipo: 'turno' }>): string {
  if (lee === null) return 'El monitor vuelve arriba.';
  const mal = nieve === 0 ? '' : `, y ${nieve === 1 ? 'sale' : 'salen'} ${puntos(nieve)} de nieve`;
  return `Se manda la línea ${lee}${mal}.${cierra === null ? '' : ` La imagen acaba ${comoHaSalido(cierra)}.`}`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-paleta-y-ciclo-de-color',
  iniciar,
  reducir: (estado, accion) => (accion.tipo === 'turno' ? darUnTurno(estado) : acabarLaImagen(estado)),
  siguiente: () => ({ tipo: 'turno' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'imagen') return 'Acaba la imagen de un golpe';
    const linea = lectura(estado);
    return linea === null ? 'El monitor sigue volviendo arriba' : `Se manda la línea ${linea}`;
  },
  narrar: (suceso) =>
    suceso.tipo === 'turno'
      ? { texto: `${loDelPrograma(suceso)} ${loDelMonitor(suceso)}`, piezas: suceso.piezas }
      : {
          texto: `${suceso.turnos === 1 ? 'Pasa un turno' : `Pasan ${suceso.turnos} turnos`} y la imagen acaba ${comoHaSalido(suceso.imagen)}.`,
          piezas: suceso.piezas,
        },
  reloj: { momento: ({ turno }) => turno, describir: (turno) => `turno ${turno}` },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'no hay nieve si nadie toca la tabla mientras se manda la imagen',
      seCumple: ({ nevadas, nieve }) => nevadas === 0 && nieve.length === 0,
      exigible: ({ cuando }) => cuando === 'en-la-vuelta',
    },
    {
      nombre: 'las casillas que no entran en el cambio se quedan como estaban',
      seCumple: ({ cambio, veces }) =>
        veces.every((una, casilla) => casilla < casillasDe(cambio) || una === 0),
    },
  ],
};
