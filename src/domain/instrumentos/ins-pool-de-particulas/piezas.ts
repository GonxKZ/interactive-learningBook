/** Lo que se puede señalar: la primera de la lista, la reserva con sus casillas y las dos cuentas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { aQuienSenala, casillas as deCasillas, conEspacios, cuantos, fotogramas } from './palabras.ts';
import { encendidas, estaEncendida, laLista, lasQueCuentaElJuego } from './simulacion.ts';
import type { Casilla, Estado } from './simulacion.ts';

export const idDeCasilla = (cual: number): string => `casilla-${cual}`;

/** Los de la chispa del capítulo: la vida, dos posiciones, dos velocidades y el color. */
export const BYTES = 24;

export const CUENTAS = [
  {
    id: 'cuentas/lista',
    clave: 'conLista',
    nombre: 'Con la lista',
    explicacion:
      'Se mira solo la primera. Si no queda ninguna y hay que cortar una, se miran todas para elegirla.',
  },
  {
    id: 'cuentas/buscando',
    clave: 'buscando',
    nombre: 'Buscando',
    explicacion:
      'Se miran desde la primera del array hasta dar con una apagada. Cuantas más hay encendidas, más lejos cae, y si lo están todas hay que mirarlas todas para saberlo.',
  },
] as const satisfies readonly {
  readonly id: string;
  readonly clave: keyof Estado['miradas'];
  readonly nombre: string;
  readonly explicacion: string;
}[];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

export const piezas = (): readonly string[] => ['libre', 'reserva', 'cuentas'];

/** Una flecha hacia la casilla que dice un número, si es una y no es ella misma. */
const senala = (
  numero: number,
  caben: number,
  desde: number | null,
  explicacion: string,
): readonly RelacionViva[] =>
  numero < caben && numero !== desde ? [{ tipo: 'apunta', hacia: idDeCasilla(numero), explicacion }] : [];

function laPrimera({ libre, casillas }: Estado): PiezaViva {
  const caben = casillas.length;
  const explicacion = (): string => {
    if (libre > caben)
      return 'No es el número de ninguna casilla. Es una posición que alguien ha leído como si lo fuera.';
    if (libre === caben)
      return `Vale ${caben}, una más que la última. Así se sabe que no queda ninguna apagada.`;
    return 'La próxima chispa nace ahí. Es un número de casilla, y es lo único que la reserva guarda aparte.';
  };
  return {
    id: 'libre',
    padre: null,
    nombre: 'La primera apagada',
    valor: aQuienSenala(libre, caben),
    explicacion: explicacion(),
    cifras: [cifra('`libre_` vale', conEspacios(libre))],
    partes: [],
    relaciones: senala(libre, caben, null, 'Es la primera de la lista.'),
  };
}

/** Por qué el juego cuenta más de las que hay. */
function porQueNoCuadra(estado: Estado): string {
  const { tapadas, fuera } = estado;
  const compartida =
    tapadas.length === 0
      ? ''
      : ' Dos han compartido casilla, y lo que le ha pasado a una le ha pasado a la otra.';
  const lejos =
    fuera.length === 0
      ? ''
      : ` ${fuera.length === 1 ? 'Otra se ha escrito' : `Otras ${fuera.length} se han escrito`} fuera, encima de lo que hubiera.`;
  return `El juego cree que hay ${lasQueCuentaElJuego(estado)}.${compartida}${lejos}`;
}

function laReserva(estado: Estado): PiezaViva {
  const { casillas, fotograma, fuera } = estado;
  const vivas = encendidas(estado);
  return {
    id: 'reserva',
    padre: null,
    nombre: 'La reserva',
    valor: `${vivas} de ${casillas.length} encendidas`,
    explicacion:
      lasQueCuentaElJuego(estado) === vivas
        ? 'Se pide de una vez al empezar y no se devuelve hasta el final. Ninguna chispa cambia de casilla mientras vive.'
        : porQueNoCuadra(estado),
    termino: 'pool',
    cifras: [
      cifra('Fotograma', String(fotograma)),
      cifra('En la lista', deCasillas(laLista(estado).length)),
      cifra('Memoria', `${casillas.length * BYTES} bytes`),
      ...(fuera.length === 0 ? [] : [cifra('Fuera de ella', cuantos(fuera.length, 'chispa', 'chispas'))]),
    ],
    partes: casillas.map((_, cual) => idDeCasilla(cual)),
    relaciones: [],
  };
}

function siEstaApagada(
  { siguiente, chispa }: Casilla,
  cual: number,
  caben: number,
): Pick<PiezaViva, 'valor' | 'explicacion'> {
  const antes = chispa === 0 ? 'Aquí todavía no ha nacido ninguna.' : `Aquí estuvo la chispa ${chispa}.`;
  if (siguiente === cual)
    return {
      valor: 'apagada, y se señala a sí misma',
      explicacion: `${antes} Está dos veces en la lista. Las que había detrás de ella ya no se encuentran.`,
    };
  return {
    valor:
      siguiente === caben
        ? 'apagada, la última de la lista'
        : `apagada, y detrás va ${aQuienSenala(siguiente, caben)}`,
    explicacion: `${antes} En los bytes de la posición está escrito el número de la siguiente apagada.`,
  };
}

function unaCasilla({ casillas }: Estado, cual: number, casilla: Casilla): PiezaViva {
  const { queda, vida, chispa, siguiente } = casilla;
  const caben = casillas.length;
  const ficha = { id: idDeCasilla(cual), padre: 'reserva', nombre: `Casilla ${cual}`, partes: [] } as const;
  return estaEncendida(casilla)
    ? {
        ...ficha,
        valor: `chispa ${chispa}, le ${queda === 1 ? 'queda' : 'quedan'} ${fotogramas(queda)}`,
        explicacion: 'Está encendida, y sus bytes son los de su posición, su velocidad y su color.',
        cifras: [cifra('Nació para durar', fotogramas(vida))],
        relaciones: [],
      }
    : {
        ...ficha,
        ...siEstaApagada(casilla, cual, caben),
        cifras: [cifra('Detrás va', conEspacios(siguiente))],
        relaciones: senala(siguiente, caben, cual, 'Lleva escrito su número.'),
      };
}

const lasCuentas = ({ miradas, nacidas, noNacidas, cortadas }: Estado): PiezaViva => ({
  id: 'cuentas',
  padre: null,
  nombre: 'Lo que cuesta encontrar sitio',
  valor: `${nacidas} nacidas`,
  explicacion:
    'Las casillas que se han mirado desde el principio para dar con una apagada, de las dos maneras.',
  cifras: [
    ...CUENTAS.map(({ nombre, clave }) => cifra(nombre, deCasillas(miradas[clave]))),
    cifra('No han nacido', String(noNacidas)),
    cifra('Se han cortado', String(cortadas)),
  ],
  partes: CUENTAS.map(({ id }) => id),
  relaciones: [],
});

function unaCuenta({ miradas }: Estado, id: string): PiezaViva | null {
  const cuenta = CUENTAS.find((una) => una.id === id);
  return cuenta === undefined
    ? null
    : {
        id,
        padre: 'cuentas',
        nombre: cuenta.nombre,
        valor: deCasillas(miradas[cuenta.clave]),
        explicacion: cuenta.explicacion,
        partes: [],
        relaciones: [],
      };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'libre') return laPrimera(estado);
  if (id === 'reserva') return laReserva(estado);
  if (id === 'cuentas') return lasCuentas(estado);
  const cual = estado.casillas.findIndex((_, lugar) => idDeCasilla(lugar) === id);
  const casilla = estado.casillas[cual];
  return casilla === undefined ? unaCuenta(estado, id) : unaCasilla(estado, cual, casilla);
}
