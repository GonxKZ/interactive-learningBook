/** Un programa que anda por un nivel. Lo guarda con números que eligen teselas, o con todos sus puntos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  FILAS,
  GUARDADAS,
  HIERBA,
  LADO,
  LADRILLO,
  LARGO,
  NOMBRES,
  VISTAS,
  casillaDe,
  estaEncendido,
} from './nivel.ts';
import { RAICES, examinar, todas } from './piezas.ts';

/** Lo que hay en la memoria de la pantalla: números de tesela, o los puntos ya dibujados. */
export type Manera = 'numeros' | 'puntos';

export interface Configuracion {
  readonly manera: Manera;
  /** Los puntos que se anda en cada imagen. */
  readonly velocidad: number;
  /** En cada imagen la hierba cambia de dibujo. */
  readonly sopla: boolean;
}

export interface Estado extends Configuracion {
  readonly imagenes: number;
  /** El punto del nivel que está en el borde izquierdo de la pantalla. */
  readonly origen: number;
  /** El número de cada casilla que se ve, y de la columna tapada, fila a fila. */
  readonly casillas: readonly number[];
  /** Cuál de sus dos dibujos tiene puesto cada tesela. */
  readonly dibujos: readonly number[];
  /** Las casillas de la memoria que se escribieron la última vez. */
  readonly escritas: readonly number[];
  /** Los bytes de la última vez, y los de siempre. */
  readonly ultimos: number;
  readonly bytes: number;
  /** El lector ha cambiado alguna casilla, y la pantalla ya no es la del nivel. */
  readonly tocada: boolean;
}

/** Las teselas que el lector puede cambiar de dibujo. */
export type Cambiable = typeof LADRILLO | typeof HIERBA;

export type Accion =
  | { readonly tipo: 'imagen' }
  | { readonly tipo: 'pon' }
  | { readonly tipo: 'dibuja'; readonly tesela: Cambiable };

interface Escrito {
  readonly manera: Manera;
  readonly bytes: number;
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | (Escrito & {
      readonly tipo: 'imagen';
      readonly velocidad: number;
      /** Los puntos que corre la imagen el registro. */
      readonly corrida: number;
      /** La columna del nivel que ha entrado, si han hecho falta números nuevos. */
      readonly entra: number | null;
      readonly sopla: boolean;
    })
  | (Escrito & { readonly tipo: 'pon'; readonly numero: number })
  | (Escrito & { readonly tipo: 'dibuja'; readonly tesela: Cambiable; readonly cuantas: number });

const entre = (valor: number, minimo: number, maximo: number): number =>
  Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, Math.trunc(valor))) : minimo;

/** Los puntos que la imagen está corrida dentro de una casilla. */
export const corridaDe = ({ origen }: Pick<Estado, 'origen'>): number => origen % LADO;

/** La casilla del nivel que hay en el borde izquierdo. */
export const primeraDe = ({ origen }: Pick<Estado, 'origen'>): number => Math.floor(origen / LADO) % LARGO;

const delNivel = (primera: number): readonly number[] =>
  Array.from({ length: FILAS * GUARDADAS }, (_, lugar) =>
    casillaDe(Math.floor(lugar / GUARDADAS), primera + (lugar % GUARDADAS)),
  );

const iniciar = ({ manera, velocidad, sopla }: Configuracion): Estado => ({
  manera,
  velocidad: entre(velocidad, sopla ? 0 : 1, LADO),
  sopla,
  imagenes: 0,
  origen: 0,
  casillas: delNivel(0),
  dibujos: NOMBRES.map(() => 0),
  escritas: [],
  ultimos: 0,
  bytes: 0,
  tocada: false,
});

/** Las columnas de ocho puntos de la pantalla en las que cae una casilla. Si está corrida, son dos. */
function columnasDe(columna: number, corrida: number): readonly number[] {
  const desde = columna * LADO - corrida;
  return [...new Set([Math.floor(desde / LADO), Math.floor((desde + LADO - 1) / LADO)])].filter(
    (una) => una >= 0 && una < VISTAS,
  );
}

/** Los trozos de pantalla, de ocho bytes, que hay que volver a dibujar si cambian esas casillas. */
const trozosDe = (cuales: readonly number[], corrida: number): readonly number[] =>
  [
    ...new Set(
      cuales.flatMap((lugar) =>
        columnasDe(lugar % GUARDADAS, corrida).map(
          (columna) => Math.floor(lugar / GUARDADAS) * VISTAS + columna,
        ),
      ),
    ),
  ].toSorted((a, b) => a - b);

const TODOS: readonly number[] = Array.from({ length: FILAS * VISTAS }, (_, trozo) => trozo);

const lasDe = ({ casillas }: Pick<Estado, 'casillas'>, tesela: number): readonly number[] =>
  casillas.flatMap((una, lugar) => (una === tesela ? [lugar] : []));

/** Un byte de la pantalla dibujada: los ocho puntos de una línea de un trozo, de izquierda a derecha. */
export function puntosDe(
  estado: Pick<Estado, 'origen' | 'casillas' | 'dibujos'>,
  trozo: number,
  linea: number,
): readonly boolean[] {
  const [fila, columna] = [Math.floor(trozo / VISTAS), trozo % VISTAS];
  return Array.from({ length: LADO }, (_, punto) => {
    const x = columna * LADO + punto + corridaDe(estado);
    const tesela = estado.casillas[fila * GUARDADAS + Math.floor(x / LADO)] ?? 0;
    return estaEncendido(tesela, estado.dibujos[tesela] ?? 0, x % LADO, linea);
  });
}

function apuntar(estado: Estado, escritas: readonly number[], bytes: number): Estado {
  return { ...estado, escritas, ultimos: bytes, bytes: estado.bytes + bytes };
}

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

const conOtroDibujo = ({ dibujos }: Estado, tesela: number): readonly number[] =>
  dibujos.map((suyo, una) => (una === tesela ? 1 - suyo : suyo));

/** Las casillas se mueven una a la izquierda y por la derecha entra una columna del nivel. */
const correr = ({ casillas }: Estado, primera: number): readonly number[] =>
  casillas.map((_, lugar) =>
    lugar % GUARDADAS === GUARDADAS - 1
      ? casillaDe(Math.floor(lugar / GUARDADAS), primera + GUARDADAS - 1)
      : (casillas[lugar + 1] ?? 0),
  );

function otraImagen(antes: Estado): Transicion<Estado, Suceso> {
  const { manera, velocidad, sopla } = antes;
  const origen = antes.origen + velocidad;
  const salta = Math.floor(origen / LADO) > Math.floor(antes.origen / LADO);
  const primera = primeraDe({ origen });
  const movida: Estado = {
    ...antes,
    origen,
    imagenes: antes.imagenes + 1,
    casillas: salta ? correr(antes, primera) : antes.casillas,
    dibujos: sopla ? conOtroDibujo(antes, HIERBA) : antes.dibujos,
  };
  const corrida = corridaDe(movida);
  let escritas: readonly number[];
  let bytes: number;
  if (manera === 'numeros') {
    escritas = salta ? movida.casillas.map((_, lugar) => lugar) : [];
    bytes = escritas.length + (corrida === corridaDe(antes) ? 0 : 1) + (sopla ? LADO : 0);
  } else {
    escritas = velocidad > 0 ? TODOS : trozosDe(lasDe(movida, HIERBA), corrida);
    bytes = escritas.length * LADO;
  }
  const estado = apuntar(movida, escritas, bytes);
  const entra = salta ? (primera + GUARDADAS - 1) % LARGO : null;
  const piezas = cambiadas(antes, estado);
  return {
    estado,
    sucesos: [{ tipo: 'imagen', manera, velocidad, corrida, entra, sopla, bytes, piezas }],
  };
}

/** La casilla que cambia el lector: la de en medio de la pantalla. */
export const EN_MEDIO = GUARDADAS + 3;

const loQuePone = ({ casillas }: Estado): number => (casillas[EN_MEDIO] === LADRILLO ? 0 : LADRILLO);

function ponUna(antes: Estado): Transicion<Estado, Suceso> {
  const { manera } = antes;
  const numero = loQuePone(antes);
  const casillas = antes.casillas.map((una, lugar) => (lugar === EN_MEDIO ? numero : una));
  const escritas = manera === 'numeros' ? [EN_MEDIO] : trozosDe([EN_MEDIO], corridaDe(antes));
  const bytes = manera === 'numeros' ? 1 : escritas.length * LADO;
  const estado = apuntar({ ...antes, casillas, tocada: true }, escritas, bytes);
  return { estado, sucesos: [{ tipo: 'pon', manera, numero, bytes, piezas: cambiadas(antes, estado) }] };
}

function cambiaElDibujo(antes: Estado, tesela: Cambiable): Transicion<Estado, Suceso> {
  const { manera } = antes;
  const suyas = lasDe(antes, tesela);
  const escritas = manera === 'numeros' ? [] : trozosDe(suyas, corridaDe(antes));
  const bytes = manera === 'numeros' ? LADO : escritas.length * LADO;
  const estado = apuntar({ ...antes, dibujos: conOtroDibujo(antes, tesela) }, escritas, bytes);
  const piezas = cambiadas(antes, estado);
  return { estado, sucesos: [{ tipo: 'dibuja', manera, tesela, cuantas: suyas.length, bytes, piezas }] };
}

export const enBytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);

const enPuntos = (cuantos: number): string => (cuantos === 1 ? '1 punto' : `${cuantos} puntos`);

function contarLaImagen(suceso: Extract<Suceso, { readonly tipo: 'imagen' }>): string {
  const { manera, velocidad, corrida, entra, sopla, bytes } = suceso;
  const viento = sopla ? ` La hierba cambia de dibujo${manera === 'numeros' ? ', y son 8 bytes' : ''}.` : '';
  if (manera === 'puntos') {
    const que = velocidad > 0 ? 'Se dibuja otra vez la pantalla entera' : 'Se dibuja otra vez cada hierba';
    return `${que}, ${enBytes(bytes)}.${viento}`;
  }
  if (velocidad === 0) return viento.trim();
  if (entra === null) {
    return `El registro corre la imagen ${enPuntos(corrida)}. Los números siguen donde estaban.${viento}`;
  }
  const registro = corrida === 0 ? 'La imagen queda sin correr' : `El registro la corre ${enPuntos(corrida)}`;
  return `Los números se mueven una casilla y entra la columna ${entra} del nivel. ${registro}.${viento}`;
}

function contar(suceso: Suceso): string {
  if (suceso.tipo === 'imagen') return contarLaImagen(suceso);
  const { manera, bytes } = suceso;
  if (suceso.tipo === 'pon') {
    const que = `${suceso.numero === 0 ? 'cielo' : 'un ladrillo'} en la casilla de en medio`;
    return manera === 'numeros'
      ? `Se escribe un ${suceso.numero} y ya hay ${que}. Es 1 byte.`
      : `Se dibuja ${que}, ${enBytes(bytes)}.`;
  }
  const { tesela, cuantas } = suceso;
  const nombre = NOMBRES[tesela];
  return manera === 'numeros'
    ? `La tesela ${tesela} tiene otro dibujo. Son ${enBytes(bytes)}, y cambian todas las casillas con un ${tesela}, que ahora son ${cuantas}.`
    : `Se dibuja otra vez cada ${nombre}, ${enBytes(bytes)}.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-mapa-de-mosaicos',
  iniciar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'imagen':
        return otraImagen(estado);
      case 'pon':
        return ponUna(estado);
      case 'dibuja':
        return cambiaElDibujo(estado, accion.tesela);
    }
  },
  siguiente: () => ({ tipo: 'imagen' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'imagen':
        return `Sale la imagen ${estado.imagenes + 1}`;
      case 'pon':
        return loQuePone(estado) === 0 ? 'Quita el ladrillo de en medio' : 'Pon un ladrillo en medio';
      case 'dibuja':
        return `Cambia el dibujo de${accion.tesela === LADRILLO ? 'l ladrillo' : ' la hierba'}`;
    }
  },
  narrar: (suceso) => ({ texto: contar(suceso), piezas: suceso.piezas }),
  reloj: {
    momento: ({ imagenes }) => imagenes,
    describir: (imagenes) => `imagen ${imagenes}`,
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'mientras nadie toque una casilla, se ve el trozo del nivel que empieza en el origen',
      seCumple: (estado) => {
        const suyas = delNivel(primeraDe(estado));
        return estado.tocada || estado.casillas.every((una, lugar) => una === suyas[lugar]);
      },
    },
    {
      nombre: 'cada casilla guarda el número de una tesela que existe',
      seCumple: ({ casillas }) => casillas.every((una) => NOMBRES[una] !== undefined),
    },
  ],
};
