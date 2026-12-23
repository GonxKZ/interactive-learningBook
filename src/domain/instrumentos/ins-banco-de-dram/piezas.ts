/** Qué hay en el banco en un instante, y lo que nunca puede ocurrir en él. */
import type { Invariante, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import {
  entreAperturas,
  enSuBufer,
  FILAS,
  FILAS_POR_SUBARRAY,
  subarrayDe,
  UMBRAL,
  vecinasDe,
} from './motor.ts';
import { comoSeLee, miles } from './textos.ts';
import type { Configuracion, Estado, Golpeo } from './tipos.ts';

const SALP = 'kim-mutlu-2012-salp-dram';
const ROWHAMMER = 'kim-mutlu-2014-rowhammer';

const sinRepetir = (numeros: readonly number[]): readonly number[] =>
  [...new Set(numeros)].sort((a, b) => a - b);

/** Hasta aquí es una cola corta, en la que el lector puede pedir más líneas. */
const COLA_CORTA = 8;
const MAS_ALLA = 100;

/** Otra fila, del subarray de la primera, que nadie ha pedido y que el lector puede pedir. `null` si aquí no se pide. */
export function filaDeMas({ cola, golpeo }: Configuracion): number | null {
  const [primera] = cola;
  if (golpeo !== null || primera === undefined || cola.length > COLA_CORTA) return null;
  return primera + MAS_ALLA < FILAS ? primera + MAS_ALLA : primera - MAS_ALLA;
}

/** Las filas que alguien ha pedido, abierto o golpeado, la que se puede pedir y las que reciben golpes. */
function filasEnJuego({ configuracion, pendientes, atendidas, abiertas, golpes }: Estado): readonly number[] {
  const { golpeo } = configuracion;
  const deMas = filaDeMas(configuracion);
  const pedidas = [...pendientes, ...atendidas, ...abiertas].map(({ fila }) => fila);
  if (golpeo === null) return sinRepetir(deMas === null ? pedidas : [...pedidas, deMas]);
  return sinRepetir([
    ...pedidas,
    ...golpeo.filas,
    ...golpeo.filas.flatMap(vecinasDe),
    ...golpes.map(({ fila }) => fila),
  ]);
}

const nombreDelBufer = ({ configuracion }: Estado, fila: number): string =>
  configuracion.bufer === 'uno-por-banco' ? 'bufer' : `bufer-${subarrayDe(fila)}`;

const buferes = (estado: Estado): readonly string[] =>
  estado.configuracion.bufer === 'uno-por-banco'
    ? ['bufer']
    : sinRepetir(filasEnJuego(estado).map(subarrayDe)).map((subarray) => `bufer-${subarray}`);

function controlador({ pendientes }: Estado): PiezaViva {
  return {
    id: 'controlador',
    padre: null,
    nombre: 'Controlador de memoria',
    ingles: 'memory controller',
    valor: pendientes.length === 0 ? 'cola vacía' : `${pendientes.length} en la cola`,
    explicacion:
      'Recibe las peticiones y decide qué orden darle al banco. Atiende siempre a la primera de su cola.',
    partes: pendientes.map(({ numero }) => `peticion-${numero}`),
    relaciones: [
      { tipo: 'controla', hacia: 'banco', explicacion: 'Le manda abrir, leer, cerrar y repasar.' },
    ],
    cita: { recurso: ROWHAMMER, lugar: '§2.3, p. 2' },
  };
}

function banco(estado: Estado): PiezaViva {
  return {
    id: 'banco',
    padre: null,
    nombre: 'Banco',
    ingles: 'bank',
    valor: `${miles(estado.aperturas)} ${estado.aperturas === 1 ? 'apertura' : 'aperturas'}`,
    explicacion: `Una cuadrícula de 32\u202f768 filas. Aquí solo se dibujan ${
      filaDeMas(estado.configuracion) === null
        ? 'las que alguien pide o las que sufren por ello'
        : 'las que alguien pide y una más, que puedes pedir tú'
    }.`,
    termino: 'banco-de-memoria',
    partes: [...buferes(estado), ...filasEnJuego(estado).map((fila) => `fila-${fila}`)],
    relaciones: [],
    cita: { recurso: ROWHAMMER, lugar: '§2.2, p. 2' },
  };
}

function procesador({ atendidas }: Estado): PiezaViva {
  return {
    id: 'procesador',
    padre: null,
    nombre: 'Procesador',
    valor: atendidas.length === 1 ? '1 línea recibida' : `${atendidas.length} líneas recibidas`,
    explicacion: 'Quien ha pedido las líneas. Las va recibiendo en el orden en que el banco las entrega.',
    partes: atendidas.map(({ numero }) => `peticion-${numero}`),
    relaciones: [{ tipo: 'alimenta', hacia: 'controlador', explicacion: 'Le manda sus peticiones.' }],
  };
}

function bufer(estado: Estado, id: string): PiezaViva {
  const abierta = estado.abiertas.find(({ fila }) => nombreDelBufer(estado, fila) === id);
  const subarray = id === 'bufer' ? null : Number(id.slice('bufer-'.length));
  return {
    id,
    padre: 'banco',
    nombre: subarray === null ? 'Búfer de fila' : `Búfer del subarray ${subarray}`,
    ingles: 'row buffer',
    valor: abierta === undefined ? 'vacío' : `fila ${abierta.fila}`,
    explicacion:
      subarray === null
        ? 'La hilera de amplificadores del banco. En ella cabe una fila, y todas las lecturas salen de ahí.'
        : `Los amplificadores de las filas ${miles(subarray * FILAS_POR_SUBARRAY)} a ${miles((subarray + 1) * FILAS_POR_SUBARRAY - 1)}. Trabajan sin esperar a los demás.`,
    termino: 'bufer-de-fila',
    partes: [],
    relaciones: [],
    cita: { recurso: SALP, lugar: '§1 y §2.1, pp. 1-3' },
  };
}

function fila(estado: Estado, numero: number): PiezaViva {
  const { abiertas, golpes, estropeadas, configuracion } = estado;
  const abierta = abiertas.some((otra) => otra.fila === numero);
  const recibidos = golpes.find((golpe) => golpe.fila === numero)?.cuantos ?? 0;
  const golpea = configuracion.golpeo?.filas.includes(numero) === true;
  const sufre = configuracion.golpeo !== null && !golpea;
  const estropeada = estropeadas.includes(numero);
  const valores = [
    ...(estropeada ? ['ha perdido bits'] : []),
    ...(abierta ? ['abierta'] : []),
    ...(sufre && recibidos > 0 && !estropeada
      ? [recibidos === 1 ? '1 golpe' : `${miles(recibidos)} golpes`]
      : []),
  ];
  const enElBufer: RelacionViva = {
    tipo: 'copia',
    hacia: nombreDelBufer(estado, numero),
    explicacion: 'Lo que guardaba está ahora en los amplificadores, que la están rellenando.',
  };
  return {
    id: `fila-${numero}`,
    padre: 'banco',
    nombre: `Fila ${miles(numero)}`,
    ingles: 'row',
    valor: valores.length === 0 ? 'cerrada' : valores.join(', '),
    explicacion: estropeada
      ? 'Nadie ha escrito en ella, y algún bit suyo ha cambiado.'
      : 'Todas sus celdas se abren y se cierran juntas, porque cuelgan del mismo cable.',
    partes: [],
    relaciones: [
      ...(abierta ? [enElBufer] : []),
      ...(golpea ? vecinasDe(numero) : []).map((vecina): RelacionViva => ({
        tipo: 'invalida',
        hacia: `fila-${vecina}`,
        explicacion: 'Cada vez que se abre, algunas celdas de esa fila pierden un poco de carga.',
        cita: { recurso: ROWHAMMER, lugar: '§3, p. 3' },
      })),
    ],
    cita: { recurso: ROWHAMMER, lugar: '§2.2, p. 2' },
  };
}

function peticion(estado: Estado, numero: number): PiezaViva | null {
  const atendida = estado.atendidas.find((otra) => otra.numero === numero);
  const pendiente = estado.pendientes.find((otra) => otra.numero === numero);
  const suya = atendida ?? pendiente;
  if (suya === undefined) return null;
  const enMarcha = estado.encargo !== null && pendiente === estado.pendientes[0];
  const espero = atendida?.espero ?? 0;
  return {
    id: `peticion-${numero}`,
    padre: atendida === undefined ? 'controlador' : 'procesador',
    nombre: `Petición ${numero}`,
    valor: atendida === undefined ? (enMarcha ? 'la están atendiendo' : 'espera') : comoSeLee(atendida.tardo),
    explicacion: `Quiere una línea de 64 bytes de la fila ${miles(suya.fila)}.`,
    cifras:
      espero === 0
        ? []
        : [
            {
              nombre: 'Lo que esperó a que le tocara',
              valor: comoSeLee(espero),
              categoria: 'implementacion',
            },
          ],
    partes: [],
    relaciones:
      atendida === undefined
        ? [
            {
              tipo: 'espera',
              hacia: `fila-${suya.fila}`,
              explicacion: 'No se puede leer hasta que esa fila esté abierta.',
            },
          ]
        : [],
  };
}

export const piezas = (_estado: Estado): readonly string[] => ['controlador', 'banco', 'procesador'];

const numeroDe = (id: string, clase: string): number | null => {
  const cifras = new RegExp(`^${clase}-(0|[1-9]\\d*)$`, 'u').exec(id)?.[1];
  return cifras === undefined ? null : Number(cifras);
};

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'controlador') return controlador(estado);
  if (id === 'banco') return banco(estado);
  if (id === 'procesador') return procesador(estado);
  if (buferes(estado).includes(id)) return bufer(estado, id);
  const deFila = numeroDe(id, 'fila');
  if (deFila !== null && filasEnJuego(estado).includes(deFila)) return fila(estado, deFila);
  const dePeticion = numeroDe(id, 'peticion');
  return dePeticion === null ? null : peticion(estado, dePeticion);
}

/** Los que recibe en cada vuelta la fila que peor lo pasa: dos si está entre las dos golpeadas, y si no, uno. */
function golpesPorVuelta({ filas: [una, otra] }: Golpeo): number {
  return vecinasDe(una).some((vecina) => vecinasDe(otra).includes(vecina)) ? 2 : 1;
}

/** Si entre un repaso y el siguiente no da tiempo a abrir una fila tantas veces como para estropear a la de al lado. */
function elRepasoLlegaATiempo({ configuracion }: Estado): boolean {
  const { golpeo, refresco, tiempos } = configuracion;
  if (golpeo === null) return true;
  if (refresco === null) return false;
  const vueltas = refresco.cada / (2 * entreAperturas(tiempos));
  return vueltas * golpesPorVuelta(golpeo) < UMBRAL;
}

export const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'en cada búfer hay una fila como mucho',
    seCumple: (estado) => estado.abiertas.every((abierta) => enSuBufer(estado, abierta.fila) === abierta),
  },
  {
    nombre: 'ninguna fila se cierra antes de que sus celdas se hayan rellenado',
    seCumple: ({ ultimoCierre, configuracion }) =>
      ultimoCierre === null || ultimoCierre >= configuracion.tiempos.rellenar,
  },
  {
    nombre: 'cada petición está en la cola o se ha atendido, una sola vez',
    seCumple: ({ pendientes, atendidas, configuracion }) => {
      const numeros = [...pendientes, ...atendidas].map(({ numero }) => numero);
      return (
        numeros.length >= configuracion.cola.length &&
        new Set(numeros).size === numeros.length &&
        numeros.every((numero) => numero <= numeros.length)
      );
    },
  },
  {
    nombre: 'nadie cambia un bit que no ha escrito',
    seCumple: ({ estropeadas }) => estropeadas.length === 0,
    exigible: elRepasoLlegaATiempo,
  },
];
