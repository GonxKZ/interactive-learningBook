/**
 * El tubo que une el procesador con la memoria, visto palabra a palabra.
 *
 * La máquina es la CPU mínima. Aquí no interesan sus ciclos, sino lo que cruza el tubo, así que el tiempo
 * va por turnos: en un turno pasa una palabra. Con dos tubos las órdenes están en otra memoria, y la orden
 * siguiente puede viajar a la vez que el dato de la anterior.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { arrancar, celdaDe, ciclo, desensamblar, mandosDe } from '../ins-cpu-minima/maquina.ts';
import type { Maquina } from '../ins-cpu-minima/maquina.ts';
import { SUMAR_LISTA, SUMAR_SEGUIDO } from '../ins-cpu-minima/programas.ts';

export type Programa = 'bucle' | 'seguido';

export interface Configuracion {
  readonly programa: Programa;
  readonly tubos: 1 | 2;
  readonly lista: readonly number[];
}

/** Para qué sirve una palabra: es una orden, un número de la cuenta, o solo ayuda a saber dónde mirar. */
type Clase = 'ordenes' | 'direcciones' | 'datos';

interface Viaje {
  readonly clase: Clase;
  readonly celda: number;
  readonly valor: number;
  readonly sentido: 'viene' | 'va';
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly maquina: Maquina;
  /** Con dos tubos, la memoria de las órdenes. La de la máquina guarda entonces solo los datos. */
  readonly ordenes: readonly number[] | null;
  readonly turnos: number;
  readonly cuenta: Readonly<Record<Clase, number>>;
  /** Lo que ha cruzado en el último turno. */
  readonly ultimos: readonly Viaje[];
}

export type Accion =
  { readonly tipo: 'turno' } | { readonly tipo: 'lista'; readonly lista: readonly number[] };

type Pega = 'empezada' | 'cuantos' | 'cero' | 'no-cabe' | 'la-misma';

export type Suceso =
  | { readonly tipo: 'turno'; readonly viajes: readonly Viaje[]; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'parada' }
  | { readonly tipo: 'otra-lista'; readonly lista: readonly number[]; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'lista-mala'; readonly pega: Pega; readonly numero: number | null };

const PRIMERA = 10;
const MAXIMOS = 5;
const PROGRAMAS: Readonly<Record<Programa, readonly number[]>> = {
  bucle: SUMAR_LISTA,
  seguido: SUMAR_SEGUIDO,
};
/** Las celdas que el bucle lee y escribe solo para saber qué número toca: su primera orden y el uno. */
const PARA_BUSCAR: Readonly<Record<Programa, ReadonlySet<number>>> = {
  bucle: new Set([0, 8]),
  seguido: new Set(),
};

function iniciar(configuracion: Configuracion): Estado {
  const { programa, tubos, lista } = configuracion;
  const memoria = PROGRAMAS[programa].map((numero, celda) =>
    celda < PRIMERA ? numero : (lista[celda - PRIMERA] ?? 0),
  );
  return {
    configuracion,
    maquina: arrancar(memoria),
    ordenes: tubos === 2 ? memoria : null,
    turnos: 0,
    cuenta: { ordenes: 0, direcciones: 0, datos: 0 },
    ultimos: [],
  };
}

/** Un ciclo de la máquina, con cada memoria en su sitio, y lo que ha cruzado si ha cruzado algo. */
function unCiclo(estado: Estado): { readonly estado: Estado; readonly viaje: Viaje | null } {
  const { maquina, ordenes, configuracion } = estado;
  const busca = maquina.fase === 'buscar';
  const memoria = busca && ordenes !== null ? ordenes : maquina.memoria;
  const mandos = mandosDe(maquina);
  const { maquina: despues } = ciclo({ ...maquina, memoria });
  const siguiente = { ...estado, maquina: busca ? { ...despues, memoria: maquina.memoria } : despues };
  const celda = mandos.memoria === null ? null : celdaDe(maquina, mandos);
  if (celda === null) return { estado: siguiente, viaje: null };
  const claseDeDato = PARA_BUSCAR[configuracion.programa].has(celda) ? 'direcciones' : 'datos';
  const clase: Clase = busca ? 'ordenes' : claseDeDato;
  const escribe = mandos.memoria === 'escribe';
  const viaje: Viaje = {
    clase,
    celda,
    valor: escribe ? maquina.acumulador : (memoria[celda] ?? 0),
    sentido: escribe ? 'va' : 'viene',
  };
  const { cuenta } = estado;
  return { estado: { ...siguiente, cuenta: { ...cuenta, [clase]: cuenta[clase] + 1 } }, viaje };
}

/** Deja la máquina justo antes de su próximo viaje, o parada. */
function hastaElViaje(estado: Estado): Estado {
  let ahora = estado;
  while (ahora.maquina.fase !== 'parada' && mandosDe(ahora.maquina).memoria === null)
    ahora = unCiclo(ahora).estado;
  return ahora;
}

function pasarTurno(antes: Estado): Transicion<Estado, Suceso> {
  if (antes.maquina.fase === 'parada') return { estado: antes, sucesos: [{ tipo: 'parada' }] };
  const viajes: Viaje[] = [];
  let ahora = antes;
  const viajar = (): void => {
    const { estado, viaje } = unCiclo(ahora);
    if (viaje !== null) viajes.push(viaje);
    ahora = hastaElViaje(estado);
  };
  viajar();
  const haPasadoUnDato = viajes[0]?.clase !== 'ordenes';
  if (antes.ordenes !== null && haPasadoUnDato && ahora.maquina.fase === 'buscar') viajar();
  const estado: Estado = { ...ahora, turnos: antes.turnos + 1, ultimos: viajes };
  return { estado, sucesos: [{ tipo: 'turno', viajes, piezas: cambiadas(antes, estado) }] };
}

function pegaDe(
  lista: readonly number[],
  { configuracion, turnos }: Estado,
): { pega: Pega; numero: number | null } | null {
  if (turnos > 0) return { pega: 'empezada', numero: null };
  if (lista.length === 0 || lista.length > MAXIMOS) return { pega: 'cuantos', numero: null };
  const grande = lista.find((numero) => !Number.isInteger(numero) || numero < 0 || numero > 255);
  if (grande !== undefined) return { pega: 'no-cabe', numero: grande };
  if (lista.includes(0)) return { pega: 'cero', numero: 0 };
  return lista.join() === configuracion.lista.join() ? { pega: 'la-misma', numero: null } : null;
}

function cambiarLista(estado: Estado, lista: readonly number[]): Transicion<Estado, Suceso> {
  const pega = pegaDe(lista, estado);
  if (pega !== null) return { estado, sucesos: [{ tipo: 'lista-mala', ...pega }] };
  const nuevo = iniciar({ ...estado.configuracion, lista });
  return { estado: nuevo, sucesos: [{ tipo: 'otra-lista', lista, piezas: cambiadas(estado, nuevo) }] };
}

const PARA_QUE: Readonly<Record<Exclude<Clase, 'ordenes'>, string>> = {
  direcciones: 'que solo sirve para saber qué celda toca luego',
  datos: 'un número de la cuenta',
};

function contarViaje({ clase, celda, valor, sentido }: Viaje): string {
  const que = clase === 'ordenes' ? `la orden ${desensamblar(valor)}` : PARA_QUE[clase];
  return sentido === 'viene'
    ? `de la celda ${celda} viene ${valor}, ${que}`
    : `a la celda ${celda} va ${valor}, ${que}`;
}

const enLetra = (lista: readonly number[]): string =>
  lista.length === 0 ? 'una lista vacía' : `la lista ${lista.join(', ')}`;

const conMayuscula = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

const contarTurno = ([primero, segundo]: readonly Viaje[]): string => {
  const frase = primero === undefined ? '' : `${conMayuscula(contarViaje(primero))}.`;
  return segundo === undefined ? frase : `${frase} A la vez, ${contarViaje(segundo)}.`;
};

const POR_QUE_NO: Readonly<Record<Exclude<Pega, 'no-cabe'>, string>> = {
  empezada: 'La lista se cambia antes de empezar. Vuelve al principio y prueba otra vez.',
  cuantos: `La lista necesita entre 1 y ${MAXIMOS} números.`,
  cero: 'Con un 0 en medio, el programa creería que la lista acaba ahí.',
  'la-misma': 'Esa ya es la lista.',
};

const CUENTAS = {
  'cuenta-ordenes': ['ordenes', 'Órdenes', 'Palabras que han cruzado para decirle al procesador qué hacer.'],
  'cuenta-direcciones': [
    'direcciones',
    'Para saber dónde mirar',
    'Palabras que han cruzado solo para averiguar qué celda toca después.',
  ],
  'cuenta-datos': [
    'datos',
    'Números de la cuenta',
    'Palabras que forman parte de la suma: los números de la lista y la suma que se va guardando.',
  ],
} as const;

const piezasDe = ({ ordenes }: Estado): readonly IdPieza[] => [
  'procesador',
  ...(ordenes === null
    ? (['tubo', 'memoria'] as const)
    : (['tubo-de-ordenes', 'memoria-de-ordenes', 'tubo-de-datos', 'memoria-de-datos'] as const)),
  'cuenta-ordenes',
  'cuenta-direcciones',
  'cuenta-datos',
];

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (!piezasDe(estado).includes(id)) return null;
  const { maquina, ordenes, ultimos, cuenta } = estado;
  const pieza = (
    suya: Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> & Partial<PiezaViva>,
  ): PiezaViva => ({
    padre: null,
    partes: [],
    relaciones: [],
    ...suya,
    id,
  });
  const tubo = (nombre: string, memoria: IdPieza, viaje: Viaje | undefined): PiezaViva =>
    pieza({
      nombre,
      valor: viaje === undefined ? 'vacío' : String(viaje.valor),
      explicacion:
        viaje === undefined
          ? 'Por aquí no ha pasado nada en este turno.'
          : `${conMayuscula(contarViaje(viaje))}.`,
      relaciones: [
        { tipo: 'alimenta', hacia: 'procesador', explicacion: 'Las órdenes y los datos llegan por aquí.' },
        ...(id === 'tubo-de-ordenes'
          ? []
          : [
              {
                tipo: 'alimenta' as const,
                hacia: memoria,
                explicacion: 'Por aquí salen también los resultados que se guardan.',
              },
            ]),
      ],
    });
  switch (id) {
    case 'procesador':
      return pieza({
        nombre: 'Procesador',
        valor: maquina.fase === 'parada' ? 'parado' : desensamblar(maquina.instruccion),
        explicacion: `Va por la orden ${desensamblar(maquina.instruccion)} y tiene ${maquina.acumulador} en el acumulador.`,
      });
    case 'tubo':
      return tubo('El tubo', 'memoria', ultimos[0]);
    case 'tubo-de-ordenes':
      return tubo(
        'Tubo de órdenes',
        'memoria-de-ordenes',
        ultimos.find(({ clase }) => clase === 'ordenes'),
      );
    case 'tubo-de-datos':
      return tubo(
        'Tubo de datos',
        'memoria-de-datos',
        ultimos.find(({ clase }) => clase !== 'ordenes'),
      );
    case 'memoria':
    case 'memoria-de-datos':
      return pieza({
        nombre: id === 'memoria' ? 'Memoria' : 'Memoria de datos',
        valor: maquina.memoria.join(' '),
        explicacion: `La suma está en la celda 9 y ahora vale ${maquina.memoria[9] ?? 0}.`,
        termino: 'memoria',
      });
    case 'memoria-de-ordenes':
      return pieza({
        nombre: 'Memoria de órdenes',
        valor: (ordenes ?? []).map(desensamblar).slice(0, PRIMERA).join(', '),
        explicacion: 'El procesador solo la puede leer, y solo para saber qué orden toca.',
        termino: 'memoria',
      });
    case 'cuenta-ordenes':
    case 'cuenta-direcciones':
    case 'cuenta-datos': {
      const [clase, nombre, explicacion] = CUENTAS[id];
      return pieza({ nombre, valor: String(cuenta[clase]), explicacion });
    }
    default:
      return null;
  }
}

function cambiadas(antes: Estado, ahora: Estado): readonly IdPieza[] {
  return piezasDe(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));
}

const totalDe = ({ cuenta: { ordenes, direcciones, datos } }: Estado): number =>
  ordenes + direcciones + datos;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cuello-de-botella',
  iniciar,
  reducir: (estado, accion) =>
    accion.tipo === 'turno' ? pasarTurno(estado) : cambiarLista(estado, accion.lista),
  siguiente: ({ maquina }) => (maquina.fase === 'parada' ? null : { tipo: 'turno' }),
  describir: (accion) =>
    accion.tipo === 'turno' ? 'Un turno del tubo' : `Prueba con ${enLetra(accion.lista)}`,
  reloj: { momento: ({ turnos }) => turnos, describir: (momento) => `turno ${momento}` },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'turno':
        return { texto: contarTurno(suceso.viajes), piezas: suceso.piezas };
      case 'parada':
        return { texto: 'La máquina está parada y por el tubo no pasa nada.' };
      case 'otra-lista':
        return {
          texto: `En la memoria está ahora ${enLetra(suceso.lista)}.`,
          piezas: suceso.piezas,
        };
      case 'lista-mala':
        return {
          texto:
            suceso.pega === 'no-cabe'
              ? `En una celda no cabe ${suceso.numero ?? ''}.`
              : POR_QUE_NO[suceso.pega],
        };
    }
  },
  piezas: piezasDe,
  examinar,
  invariantes: [
    {
      nombre: 'las tres cuentas suman los viajes que ha hecho la máquina',
      seCumple: (estado) => totalDe(estado) === estado.maquina.viajes.ordenes + estado.maquina.viajes.datos,
    },
    {
      nombre: 'por cada tubo pasa como mucho una palabra en cada turno',
      seCumple: (estado) => {
        const { turnos, configuracion, cuenta } = estado;
        const porElMasUsado = Math.max(cuenta.ordenes, cuenta.direcciones + cuenta.datos);
        return configuracion.tubos === 1 ? turnos === totalDe(estado) : turnos >= porElMasUsado;
      },
    },
  ],
};
