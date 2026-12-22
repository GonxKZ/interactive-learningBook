/**
 * Motor de los bancos: un warp lanza una instrucción de carga sobre la memoria compartida y la memoria
 * la sirve pasada a pasada. En cada pasada, cada banco entrega como mucho una palabra, a todos los
 * carriles que la piden. Lo que no cabe en una pasada espera a la siguiente.
 */
import { crearAzar } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type {
  Motor,
  Narracion,
  PiezaViva,
  RelacionViva,
  Transicion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import { BANCOS, CARRILES, bancoDe, repartir } from '../comun/bancos.ts';
import type { Entrega } from '../comun/bancos.ts';
import { PALABRAS, palabrasAlAzar, palabrasDe, rechazo } from '../comun/patrones.ts';
import type { Patron } from '../comun/patrones.ts';

export interface ConfiguracionDeBancos {
  readonly patron: Patron;
  /** Semilla de las peticiones al azar. */
  readonly semilla: number;
}

/** De dónde han salido las direcciones de la petición. */
export type Origen = Patron | { readonly tipo: 'azar' } | { readonly tipo: 'a-mano' };

export interface EstadoDeBancos {
  readonly origen: Origen;
  /** La palabra que pide cada carril. */
  readonly palabras: readonly number[];
  /** La pasada en la que ha recibido su palabra cada carril, o `null` si todavía espera. */
  readonly recibida: readonly (number | null)[];
  /** Pasadas hechas en esta petición. */
  readonly servidas: number;
  /** Pasadas hechas desde el principio, contando las de peticiones anteriores: es el reloj. */
  readonly pasadas: number;
  readonly azar: Azar;
}

export type AccionDeBancos =
  | { readonly tipo: 'servir' }
  | { readonly tipo: 'servir-todas' }
  | { readonly tipo: 'elegir'; readonly patron: Patron }
  | { readonly tipo: 'rellenar'; readonly relleno: number }
  | { readonly tipo: 'pintar'; readonly carril: number; readonly palabra: number }
  | { readonly tipo: 'sortear' };

export type SucesoDeBancos =
  | {
      readonly tipo: 'pasada';
      readonly numero: number;
      readonly entregas: readonly Entrega[];
      readonly esperan: number;
    }
  /** `bancos` son los que han tenido que entregar en todas las pasadas. */
  | { readonly tipo: 'servida'; readonly pasadas: number; readonly bancos: readonly number[] }
  | { readonly tipo: 'nada-que-servir' }
  /** `cambiados` son los carriles que piden otra palabra, y `servidos`, los que ya tenían la suya. */
  | {
      readonly tipo: 'nuevas-direcciones';
      readonly origen: Patron | { readonly tipo: 'azar' };
      readonly cambiados: readonly number[];
      readonly servidos: readonly number[];
    }
  | {
      readonly tipo: 'pintado';
      readonly carril: number;
      readonly palabra: number;
      readonly servidos: readonly number[];
    }
  | { readonly tipo: 'ya-lo-piden' }
  | { readonly tipo: 'ya-la-pedia'; readonly carril: number; readonly palabra: number }
  | { readonly tipo: 'sin-filas' }
  | { readonly tipo: 'ya-repartida' }
  | { readonly tipo: 'rechazado'; readonly motivo: string };

export type MotorDeBancos = Motor<ConfiguracionDeBancos, EstadoDeBancos, AccionDeBancos, SucesoDeBancos>;

/** Rango de las palabras que se sortean: cuatro por banco. */
const RANGO_AL_AZAR = 128;

const NADIE = Array.from({ length: CARRILES }, () => null);

const plural = (cuantos: number, singular: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? singular : varios}`;

const idPalabra = (palabra: number): IdPieza => `banco-${bancoDe(palabra)}/palabra-${palabra}`;

const pasadasDe = (estado: EstadoDeBancos) => repartir(estado.palabras);

/** Los carriles que ya tienen su palabra. */
const servidosDe = ({ recibida }: EstadoDeBancos): readonly number[] =>
  recibida.flatMap((pasada, carril) => (pasada === null ? [] : [carril]));

/** Dos patrones son el mismo si tienen los mismos campos con los mismos valores. */
function esElMismo(patron: Patron, origen: Origen): boolean {
  const suyo = new Map<string, unknown>(Object.entries(origen));
  return Object.entries(patron).every(([campo, valor]) => suyo.get(campo) === valor);
}

/** Una petición nueva con estas palabras: nadie servido, y el reloj donde estaba. */
const pedir = (estado: EstadoDeBancos, origen: Origen, palabras: readonly number[]): EstadoDeBancos => ({
  ...estado,
  origen,
  palabras,
  recibida: NADIE,
  servidas: 0,
});

/** Todos los carriles cambian de petición a la vez. */
const cambiar = (
  estado: EstadoDeBancos,
  origen: Patron | { readonly tipo: 'azar' },
  palabras: readonly number[],
): Transicion<EstadoDeBancos, SucesoDeBancos> => ({
  estado: pedir(estado, origen, palabras),
  sucesos: [
    {
      tipo: 'nuevas-direcciones',
      origen,
      cambiados: palabras.flatMap((palabra, carril) => (palabra === estado.palabras[carril] ? [] : [carril])),
      servidos: servidosDe(estado),
    },
  ],
});

function servirUna(estado: EstadoDeBancos): Transicion<EstadoDeBancos, SucesoDeBancos> {
  const pasadas = pasadasDe(estado);
  const entregas = pasadas[estado.servidas];
  if (entregas === undefined) return { estado, sucesos: [{ tipo: 'nada-que-servir' }] };
  const numero = estado.servidas + 1;
  const servidos = new Set(entregas.flatMap(({ carriles }) => carriles));
  const recibida = estado.recibida.map((antes, carril) => (servidos.has(carril) ? numero : antes));
  const esperan = recibida.filter((pasada) => pasada === null).length;
  const siguiente = { ...estado, recibida, servidas: numero, pasadas: estado.pasadas + 1 };
  const sucesos: SucesoDeBancos[] = [{ tipo: 'pasada', numero, entregas, esperan }];
  // La última pasada solo la llenan los bancos que han tenido que entregar en todas.
  if (numero === pasadas.length) {
    sucesos.push({ tipo: 'servida', pasadas: numero, bancos: entregas.map(({ banco }) => banco) });
  }
  return { estado: siguiente, sucesos };
}

function reducir(estado: EstadoDeBancos, accion: AccionDeBancos): Transicion<EstadoDeBancos, SucesoDeBancos> {
  switch (accion.tipo) {
    case 'servir':
      return servirUna(estado);
    case 'servir-todas': {
      let actual = servirUna(estado);
      const sucesos = [...actual.sucesos];
      while (actual.sucesos.at(-1)?.tipo === 'pasada') {
        actual = servirUna(actual.estado);
        sucesos.push(...actual.sucesos);
      }
      return { estado: actual.estado, sucesos };
    }
    case 'elegir': {
      const motivo = rechazo(accion.patron);
      if (motivo !== null) return { estado, sucesos: [{ tipo: 'rechazado', motivo }] };
      if (esElMismo(accion.patron, estado.origen)) return { estado, sucesos: [{ tipo: 'ya-lo-piden' }] };
      return cambiar(estado, accion.patron, palabrasDe(accion.patron));
    }
    case 'rellenar': {
      const { origen } = estado;
      if (origen.tipo === 'columna-barajada') return { estado, sucesos: [{ tipo: 'ya-repartida' }] };
      if (origen.tipo !== 'columna' && origen.tipo !== 'bits-al-reves') {
        return { estado, sucesos: [{ tipo: 'sin-filas' }] };
      }
      return reducir(estado, { tipo: 'elegir', patron: { ...origen, relleno: accion.relleno } });
    }
    case 'pintar': {
      const { carril, palabra } = accion;
      if (!Number.isInteger(carril) || carril < 0 || carril >= CARRILES) {
        return { estado, sucesos: [{ tipo: 'rechazado', motivo: 'Los carriles van del 0 al 31.' }] };
      }
      if (!Number.isInteger(palabra) || palabra < 0 || palabra >= PALABRAS) {
        return {
          estado,
          sucesos: [
            { tipo: 'rechazado', motivo: `La memoria del modelo tiene las palabras 0 a ${PALABRAS - 1}.` },
          ],
        };
      }
      if (estado.palabras[carril] === palabra) {
        return { estado, sucesos: [{ tipo: 'ya-la-pedia', carril, palabra }] };
      }
      const palabras = estado.palabras.map((antes, otro) => (otro === carril ? palabra : antes));
      return {
        estado: pedir(estado, { tipo: 'a-mano' }, palabras),
        sucesos: [{ tipo: 'pintado', carril, palabra, servidos: servidosDe(estado) }],
      };
    }
    case 'sortear': {
      const { palabras, azar } = palabrasAlAzar(estado.azar, RANGO_AL_AZAR);
      return cambiar({ ...estado, azar }, { tipo: 'azar' }, palabras);
    }
  }
}

function contarOrigen(origen: Patron | { readonly tipo: 'azar' }): string {
  switch (origen.tipo) {
    case 'paso': {
      if (origen.paso === 0) return `Ahora los 32 carriles piden la palabra ${origen.inicio}.`;
      const inicio = origen.inicio === 0 ? '' : `${origen.inicio} + `;
      const multiplo = origen.paso === 1 ? 'k' : `${origen.paso}·k`;
      return `Ahora el carril k pide la palabra ${inicio}${multiplo}.`;
    }
    case 'columna': {
      const relleno = origen.relleno === 0 ? 'sin relleno' : `con ${origen.relleno} de relleno`;
      return `Ahora cada carril lee su fila en la columna ${origen.columna} de una matriz de 32 columnas ${relleno}.`;
    }
    case 'columna-barajada':
      return `Ahora cada carril lee su fila en la columna ${origen.columna} de una matriz que guarda la columna c de la fila f en el sitio c XOR f.`;
    case 'bits-al-reves': {
      const relleno = origen.relleno === 0 ? '' : ', con una palabra libre cada 32';
      return `Ahora el carril k lee el dato cuyo índice de ${origen.bits} bits es k con los bits al revés${relleno}.`;
    }
    case 'azar':
      return `Ahora cada carril pide una palabra al azar entre la 0 y la ${RANGO_AL_AZAR - 1}.`;
  }
}

function contarPasada(numero: number, entregas: readonly Entrega[], esperan: number): string {
  const [unica] = entregas;
  const carriles = entregas.reduce((suma, { carriles: suyos }) => suma + suyos.length, 0);
  let texto: string;
  if (entregas.length === 1 && unica !== undefined) {
    const destino =
      unica.carriles.length === 1
        ? `al carril ${unica.carriles[0] ?? 0}`
        : `a ${unica.carriles.length} carriles a la vez`;
    texto = `En la pasada ${numero}, el banco ${unica.banco} entrega la palabra ${unica.palabra} ${destino}.`;
  } else {
    texto = `En la pasada ${numero}, ${entregas.length} bancos entregan una palabra cada uno y ${carriles} carriles reciben la suya.`;
  }
  if (esperan === 0) return texto;
  return `${texto} ${esperan === 1 ? 'Queda 1 carril esperando' : `Quedan ${esperan} carriles esperando`} turno.`;
}

function contarServida(pasadas: number, bancos: readonly number[]): string {
  const texto = `La petición queda servida en ${plural(pasadas, 'pasada', 'pasadas')}.`;
  if (pasadas === 1) return texto;
  return bancos.length === 1
    ? `${texto} El banco ${bancos.join()} tenía ${pasadas} palabras distintas que entregar.`
    : `${texto} ${bancos.length} bancos tenían ${pasadas} palabras distintas cada uno.`;
}

/** Cambiar una petición a medias tira lo que ya se había servido, y hay que contarlo. */
const alEmpezarDeCero = (servidos: readonly number[]): string =>
  servidos.length === 0 ? '' : ' Es otra petición y empieza de cero: los 32 carriles esperan su palabra.';

const piezasDeCero = (suyas: readonly IdPieza[], servidos: readonly number[]): readonly IdPieza[] =>
  servidos.length === 0
    ? suyas
    : [...new Set([...suyas, ...servidos.map((carril) => `carril-${carril}`), 'pasadas'])];

function narrar(suceso: SucesoDeBancos): Narracion {
  switch (suceso.tipo) {
    case 'pasada':
      return {
        texto: contarPasada(suceso.numero, suceso.entregas, suceso.esperan),
        piezas: [
          `pasada-${suceso.numero}`,
          ...suceso.entregas.flatMap(({ banco, palabra, carriles }) => [
            `banco-${banco}`,
            idPalabra(palabra),
            ...carriles.map((carril) => `carril-${carril}`),
          ]),
        ],
      };
    case 'servida':
      return { texto: contarServida(suceso.pasadas, suceso.bancos), piezas: ['peticion'] };
    case 'nada-que-servir':
      return {
        texto: 'Todos los carriles tienen ya su palabra y no queda nada que servir.',
      };
    case 'nuevas-direcciones':
      return {
        texto: `${contarOrigen(suceso.origen)}${alEmpezarDeCero(suceso.servidos)}`,
        piezas: piezasDeCero(
          suceso.cambiados.map((carril) => `carril-${carril}`),
          suceso.servidos,
        ),
      };
    case 'pintado':
      return {
        texto: `El carril ${suceso.carril} pide ahora la palabra ${suceso.palabra}, que está en el banco ${bancoDe(suceso.palabra)}.${alEmpezarDeCero(suceso.servidos)}`,
        piezas: piezasDeCero([`carril-${suceso.carril}`, idPalabra(suceso.palabra)], suceso.servidos),
      };
    case 'ya-la-pedia':
      return { texto: `El carril ${suceso.carril} ya pide la palabra ${suceso.palabra}.` };
    case 'ya-lo-piden':
      return { texto: 'Los carriles ya piden justo eso.' };
    case 'ya-repartida':
      return {
        texto:
          'Esta matriz ya reparte la columna por los 32 bancos al barajar sus filas, y no necesita relleno.',
      };
    case 'sin-filas':
      return { texto: 'Este patrón no tiene filas, así que no hay dónde poner relleno.' };
    case 'rechazado':
      return { texto: suceso.motivo };
  }
}

function describirPatron(patron: Patron): string {
  switch (patron.tipo) {
    case 'paso':
      return `Los carriles pasan a pedir con paso ${patron.paso}`;
    case 'columna':
      return `Los carriles pasan a leer la columna ${patron.columna} de una matriz`;
    case 'columna-barajada':
      return `Los carriles pasan a leer la columna ${patron.columna} de una matriz con las filas barajadas`;
    case 'bits-al-reves':
      return 'Los carriles pasan a leer con los bits al revés';
  }
}

function describirRelleno(relleno: number, origen: Origen): string {
  if (origen.tipo === 'columna') {
    return `Cada fila pasa a llevar ${plural(relleno, 'palabra', 'palabras')} de relleno`;
  }
  if (origen.tipo !== 'bits-al-reves') return 'El relleno no cambia nada en esta petición';
  return relleno === 0
    ? 'Los datos pasan a ir seguidos, sin palabras libres'
    : `Detrás de cada 32 datos queda ${plural(relleno, 'palabra libre', 'palabras libres')}`;
}

function describir(accion: AccionDeBancos, estado: EstadoDeBancos): string {
  switch (accion.tipo) {
    case 'servir':
      return estado.servidas < pasadasDe(estado).length
        ? `La memoria sirve la pasada ${estado.servidas + 1}`
        : 'La memoria ya no tiene nada que servir';
    case 'servir-todas':
      return 'La memoria sirve las pasadas que faltan';
    case 'elegir':
      return describirPatron(accion.patron);
    case 'rellenar':
      return describirRelleno(accion.relleno, estado.origen);
    case 'pintar':
      return `El carril ${accion.carril} pasa a pedir la palabra ${accion.palabra}`;
    case 'sortear':
      return 'Cada carril pasa a pedir una palabra al azar';
  }
}

function resumir(origen: Origen): string {
  switch (origen.tipo) {
    case 'paso':
      return `Paso ${origen.paso} desde la palabra ${origen.inicio}`;
    case 'columna':
      return `Columna ${origen.columna}, ${plural(origen.relleno, 'columna', 'columnas')} de relleno`;
    case 'columna-barajada':
      return `Columna ${origen.columna}, filas barajadas con XOR`;
    case 'bits-al-reves':
      return `Bits al revés de ${origen.bits} bits, relleno ${origen.relleno}`;
    case 'azar':
      return 'Al azar';
    case 'a-mano':
      return 'A mano';
  }
}

/** Las palabras que se piden a cada banco, en el orden en que las entrega, con la pasada de cada una. */
function colas(estado: EstadoDeBancos): ReadonlyMap<number, readonly { palabra: number; pasada: number }[]> {
  const resultado = new Map<number, { palabra: number; pasada: number }[]>();
  pasadasDe(estado).forEach((entregas, posicion) => {
    for (const { banco, palabra } of entregas) {
      resultado.set(banco, [...(resultado.get(banco) ?? []), { palabra, pasada: posicion + 1 }]);
    }
  });
  return resultado;
}

function examinarCarril(estado: EstadoDeBancos, carril: number): PiezaViva | null {
  const palabra = estado.palabras[carril];
  if (palabra === undefined) return null;
  const banco = bancoDe(palabra);
  const recibida = estado.recibida[carril] ?? null;
  const cola = colas(estado).get(banco) ?? [];
  const turno = cola.findIndex((pedida) => pedida.palabra === palabra);
  const antes = cola[turno - 1];
  // El banco entrega una por pasada y en orden, así que estas son las que le faltan antes de la suya.
  const pendientes = turno - estado.servidas;
  const relaciones: RelacionViva[] = [
    {
      tipo: 'necesita',
      hacia: idPalabra(palabra),
      explicacion: 'Es la palabra que pide en esta instrucción.',
    },
  ];
  if (antes !== undefined && pendientes > 0) {
    relaciones.push({
      tipo: 'espera',
      hacia: idPalabra(antes.palabra),
      explicacion: `El banco ${banco} entrega antes esa palabra, porque solo da una por pasada.`,
    });
  }
  let explicacion: string;
  if (recibida !== null) explicacion = `Ya tiene su palabra: le llegó en la pasada ${recibida}.`;
  else if (pendientes === 0) explicacion = 'Su palabra sale en la próxima pasada.';
  else {
    explicacion = `Espera su palabra: el banco ${banco} tiene que entregar antes ${plural(pendientes, 'palabra', 'palabras')}.`;
  }
  return {
    id: `carril-${carril}`,
    padre: 'warp',
    nombre: `Carril ${carril}`,
    valor:
      recibida === null
        ? `Espera la palabra ${palabra} del banco ${banco}`
        : `Tiene la palabra ${palabra} del banco ${banco}`,
    explicacion,
    partes: [],
    relaciones,
  };
}

function examinarBanco(estado: EstadoDeBancos, banco: number): PiezaViva {
  const cola = colas(estado).get(banco) ?? [];
  const entregadas = cola.filter(({ pasada }) => pasada <= estado.servidas).length;
  let explicacion: string;
  if (cola.length === 0) explicacion = 'Ningún carril pide una palabra de este banco en esta instrucción.';
  else if (cola.length === 1)
    explicacion = 'Le piden una sola palabra, así que la entrega en la primera pasada.';
  else {
    explicacion = `Le piden ${cola.length} palabras distintas y solo entrega una por pasada, así que necesita ${cola.length} pasadas.`;
  }
  let valor = `${entregadas} de ${cola.length} palabras entregadas`;
  if (cola.length === 0) valor = 'Nadie le pide nada';
  else if (cola.length === 1)
    valor = entregadas === 1 ? 'Su palabra ya ha salido' : 'Tiene 1 palabra que entregar';
  return {
    id: `banco-${banco}`,
    padre: 'memoria-compartida',
    nombre: `Banco ${banco}`,
    valor,
    explicacion,
    categoria: 'implementacion',
    partes: cola.map(({ palabra }) => idPalabra(palabra)),
    relaciones: [],
  };
}

function examinarPalabra(estado: EstadoDeBancos, banco: number, palabra: number): PiezaViva | null {
  const cola = colas(estado).get(banco) ?? [];
  const pedida = cola.find((una) => una.palabra === palabra);
  if (pedida === undefined) return null;
  const carriles = estado.palabras.flatMap((suya, carril) => (suya === palabra ? [carril] : []));
  const [primero] = carriles;
  const quien =
    carriles.length === 1
      ? `La pide el carril ${primero ?? 0}.`
      : `La piden ${carriles.length} carriles, y una sola lectura llega a todos.`;
  const servida = pedida.pasada <= estado.servidas;
  return {
    id: idPalabra(palabra),
    padre: `banco-${banco}`,
    nombre: `Palabra ${palabra}`,
    valor: servida ? `Entregada en la pasada ${pedida.pasada}` : `Sale en la pasada ${pedida.pasada}`,
    explicacion: `${quien} Ocupa los bytes ${palabra * 4} a ${palabra * 4 + 3} de la memoria compartida.`,
    partes: [],
    relaciones: [
      ...carriles.map((carril): RelacionViva => ({
        tipo: 'alimenta',
        hacia: `carril-${carril}`,
        explicacion: 'Le entrega sus 4 bytes.',
      })),
      ...cola
        .filter((otra) => otra.palabra !== palabra)
        .map((otra): RelacionViva => ({
          tipo: 'compite',
          hacia: idPalabra(otra.palabra),
          explicacion: `Están en el mismo banco, que solo entrega una palabra por pasada.`,
        })),
    ],
  };
}

function examinarPasada(estado: EstadoDeBancos, numero: number): PiezaViva | null {
  const entregas = pasadasDe(estado)[numero - 1];
  if (entregas === undefined || numero > estado.servidas) return null;
  const carriles = entregas.reduce((suma, { carriles: suyos }) => suma + suyos.length, 0);
  return {
    id: `pasada-${numero}`,
    padre: 'pasadas',
    nombre: `Pasada ${numero}`,
    valor: `${plural(entregas.length, 'banco', 'bancos')}, ${plural(carriles, 'carril', 'carriles')}`,
    explicacion: `Entregaron una palabra ${plural(entregas.length, 'banco', 'bancos')} y la recibieron ${plural(carriles, 'carril', 'carriles')}.`,
    partes: [],
    relaciones:
      numero < estado.servidas
        ? [
            {
              tipo: 'precede',
              hacia: `pasada-${numero + 1}`,
              explicacion: 'Las pasadas van una detrás de otra.',
            },
          ]
        : [],
  };
}

const servidos = (estado: EstadoDeBancos): number => servidosDe(estado).length;

function examinarPeticion(estado: EstadoDeBancos): PiezaViva {
  const terminada = estado.servidas === pasadasDe(estado).length;
  const ciclos: Cifra = {
    nombre: 'Ciclos que ocupa la memoria',
    valor: String(Math.max(estado.servidas, 2)),
    categoria: 'implementacion',
    matiz:
      'calculado con la regla que salió al medir una RTX 4070 Laptop con 16 warps que repiten la misma carga',
  };
  return {
    id: 'peticion',
    padre: null,
    nombre: 'Petición del warp',
    valor: resumir(estado.origen),
    explicacion:
      'Una instrucción de carga: cada uno de los 32 carriles pide una palabra de 4 bytes de la memoria compartida.',
    cifras: [
      { nombre: 'Pasadas hechas', valor: String(estado.servidas), categoria: 'implementacion' },
      {
        nombre: 'Carriles servidos',
        valor: `${servidos(estado)} de ${CARRILES}`,
        categoria: 'implementacion',
      },
      ...(terminada ? [ciclos] : []),
    ],
    partes: [],
    relaciones: [{ tipo: 'describe', hacia: 'warp', explicacion: 'Dice qué palabra pide cada carril.' }],
  };
}

function examinar(estado: EstadoDeBancos, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'peticion':
      return examinarPeticion(estado);
    case 'warp':
      return {
        id,
        padre: null,
        nombre: 'Warp',
        valor: `${servidos(estado)} de ${CARRILES} carriles servidos`,
        explicacion: 'Sus 32 carriles ejecutan a la vez la misma carga, cada uno con su dirección.',
        partes: estado.palabras.map((_, carril) => `carril-${carril}`),
        relaciones: [],
      };
    case 'memoria-compartida':
      return {
        id,
        padre: null,
        nombre: 'Memoria compartida',
        valor: `${BANCOS} bancos de 4 bytes`,
        explicacion:
          'La palabra n está en el banco n mod 32, y cada banco entrega una palabra en cada pasada.',
        categoria: 'implementacion',
        partes: Array.from({ length: BANCOS }, (_, banco) => `banco-${banco}`),
        relaciones: [],
      };
    case 'pasadas':
      return {
        id,
        padre: null,
        nombre: 'Pasadas',
        valor: `${estado.servidas} hechas`,
        explicacion: 'En cada pasada, cada banco entrega como mucho una palabra.',
        partes: Array.from({ length: estado.servidas }, (_, posicion) => `pasada-${posicion + 1}`),
        relaciones: [],
      };
    default:
      return examinarParte(estado, id);
  }
}

/** Un carril, un banco, una palabra de un banco o una pasada: `carril-3`, `banco-0/palabra-32`. */
function examinarParte(estado: EstadoDeBancos, id: IdPieza): PiezaViva | null {
  const partes = /^(carril|banco|pasada)-(0|[1-9]\d*)(?:\/palabra-(0|[1-9]\d*))?$/u.exec(id);
  if (partes === null) return null;
  const [, clase, numero, palabra] = partes;
  const valor = Number(numero);
  if (palabra !== undefined) {
    return clase === 'banco' ? examinarPalabra(estado, valor, Number(palabra)) : null;
  }
  if (clase === 'carril') return examinarCarril(estado, valor);
  if (clase === 'banco') return valor < BANCOS ? examinarBanco(estado, valor) : null;
  return examinarPasada(estado, valor);
}

/** Para cada pasada servida, los carriles que recibieron algo en ella. */
const porPasada = (estado: EstadoDeBancos): number[][] =>
  Array.from({ length: estado.servidas }, (_, posicion) =>
    estado.recibida.flatMap((pasada, carril) => (pasada === posicion + 1 ? [carril] : [])),
  );

export const motorDeBancos: MotorDeBancos = {
  id: 'lab12/bancos',
  iniciar: ({ patron, semilla }) => ({
    origen: patron,
    palabras: palabrasDe(patron),
    recibida: NADIE,
    servidas: 0,
    pasadas: 0,
    azar: crearAzar(semilla),
  }),
  reducir,
  siguiente: (estado) => (estado.servidas < pasadasDe(estado).length ? { tipo: 'servir' } : null),
  describir,
  reloj: {
    momento: ({ pasadas }) => pasadas,
    describir: (pasadas) => `${plural(pasadas, 'pasada', 'pasadas')} en total`,
  },
  narrar,
  piezas: () => ['peticion', 'warp', 'memoria-compartida', 'pasadas'],
  examinar,
  invariantes: [
    {
      nombre: 'cada banco entrega como mucho una palabra en cada pasada',
      seCumple: (estado) =>
        porPasada(estado).every((carriles) => {
          const entregada = new Map<number, number>();
          return carriles.every((carril) => {
            const palabra = estado.palabras[carril] ?? 0;
            const otra = entregada.get(bancoDe(palabra));
            entregada.set(bancoDe(palabra), palabra);
            return otra === undefined || otra === palabra;
          });
        }),
    },
    {
      nombre: 'los carriles que piden la misma palabra la reciben en la misma pasada',
      seCumple: ({ palabras, recibida }) =>
        palabras.every((palabra, carril) =>
          palabras.every((otra, otro) => otra !== palabra || recibida[otro] === recibida[carril]),
        ),
    },
    {
      nombre: 'ninguna pasada se queda sin entregar nada',
      seCumple: (estado) => porPasada(estado).every((carriles) => carriles.length > 0),
    },
    {
      nombre: 'hacen falta tantas pasadas como palabras distintas entrega el banco que más tiene',
      seCumple: (estado) => {
        const necesarias = pasadasDe(estado).length;
        return (
          estado.servidas <= necesarias && (servidos(estado) < CARRILES || estado.servidas === necesarias)
        );
      },
    },
  ],
};
