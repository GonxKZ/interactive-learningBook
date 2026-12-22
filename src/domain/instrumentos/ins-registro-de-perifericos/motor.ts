/**
 * Un procesador que ejecuta un programa de pocas líneas, un periférico con cinco registros y lo que pasa
 * fuera de los dos. Un paso es un acceso al bus, algo que ocurre fuera o, sin `volatile`, una vuelta a mirar
 * la copia.
 */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Invariante, Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { accesosHechos, claveDeExterno, loQueHay, ordenActual, ordenesDe } from './estado.ts';
import type { Acceso, Configuracion, Estado, Externo, Suceso } from './estado.ts';
import { narrar } from './narracion.ts';
import { loQuePasaFuera, losBits } from './palabras.ts';
import { examinar, PRIMER_NIVEL, todasLasPiezas } from './piezas.ts';
import { calcular, compilar, loQueVale } from './programa.ts';
import type { Orden, Registro } from './programa.ts';

export type { Configuracion, Estado, Externo, Previsto, Suceso } from './estado.ts';

export type Accion = { readonly tipo: 'programa' } | { readonly tipo: 'fuera'; readonly suceso: Externo };

const PROGRAMA: Accion = { tipo: 'programa' };

const iniciar = ({ programa, conVolatile, luces, avisos, letra, fuera }: Configuracion): Estado => ({
  programa,
  conVolatile,
  orden: 0,
  atascado: false,
  luces,
  avisos,
  letra: letra ?? 0,
  hayLetra: letra !== null,
  letrasPerdidas: 0,
  copias: {},
  bus: [],
  porLlegar: fuera,
});

type SinPiezas<Tipo> = Tipo extends unknown ? Omit<Tipo, 'piezas'> : never;
type Hecho = SinPiezas<Suceso>;

interface Cambio {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

/** Añade un acceso. Si repite la lectura anterior y ve lo mismo, solo la cuenta. */
function apuntar(bus: readonly Acceso[], acceso: Omit<Acceso, 'veces'>): readonly Acceso[] {
  const ultimo = bus.at(-1);
  const repite =
    acceso.hace === 'leer' &&
    ultimo?.hace === 'leer' &&
    ultimo.registro === acceso.registro &&
    ultimo.valor === acceso.valor;
  return repite
    ? [...bus.slice(0, -1), { ...ultimo, veces: ultimo.veces + 1 }]
    : [...bus, { ...acceso, veces: 1 }];
}

/** Leer deja una copia en el procesador. Si el registro es DATO, además se lleva la letra. */
function leer(estado: Estado, registro: Registro): Estado {
  const valor = loQueHay(estado, registro);
  return {
    ...estado,
    hayLetra: estado.hayLetra && registro !== 'DATO',
    copias: { ...estado.copias, [registro]: valor },
    bus: apuntar(estado.bus, { hace: 'leer', registro, valor, pisa: 0 }),
  };
}

const conOrdenHecha = (estado: Estado): Estado => ({ ...estado, orden: estado.orden + 1 });

/** Qué queda en el periférico al escribir un número en uno de sus registros. */
function efecto(estado: Estado, registro: Registro, valor: number): Pick<Estado, 'luces' | 'avisos'> {
  const { luces, avisos } = estado;
  switch (registro) {
    case 'LUCES':
      return { luces: valor, avisos };
    case 'PONER':
      return { luces: luces | valor, avisos };
    case 'AVISOS':
      return { luces, avisos: avisos & ~valor };
    case 'ESTADO':
    case 'DATO':
      return { luces, avisos };
  }
}

function escribir(estado: Estado, orden: Extract<Orden, { hace: 'escribir' }>): Cambio {
  const { registro, quiere } = orden;
  const valor = calcular(orden, estado.copias[registro] ?? 0);
  const queda = efecto(estado, registro, valor);
  const cambian = (estado.luces ^ queda.luces) | (estado.avisos ^ queda.avisos);
  const pisa = cambian & ~quiere;
  return {
    estado: conOrdenHecha({
      ...estado,
      ...queda,
      bus: [...estado.bus, { hace: 'escribir', registro, valor, veces: 1, pisa }],
    }),
    hecho: {
      tipo: 'escribe',
      registro,
      valor,
      pone: queda.luces & ~estado.luces & quiere,
      quita: ((estado.luces & ~queda.luces) | (estado.avisos & ~queda.avisos)) & quiere,
      pisa,
      siguen: queda.avisos & quiere & ~valor,
      conCopia: orden.de === 'la-copia',
    },
  };
}

function seguirElPrograma(estado: Estado): Cambio {
  const orden = ordenActual(estado);
  if (orden === undefined) return { estado, hecho: { tipo: 'terminado' } };
  const { registro } = orden;
  if (estado.atascado) return { estado, hecho: { tipo: 'atascado', registro } };
  switch (orden.hace) {
    case 'leer':
      return {
        estado: conOrdenHecha(leer(estado, registro)),
        hecho: {
          tipo: 'lee',
          registro,
          valor: loQueHay(estado, registro),
          habiaLetra: estado.hayLetra && registro === 'DATO',
        },
      };
    case 'preguntar': {
      const sale = (loQueHay(estado, registro) & orden.bits) !== 0;
      const leido = leer(estado, registro);
      return {
        estado: sale ? conOrdenHecha(leido) : leido,
        hecho: { tipo: 'pregunta', registro, bits: orden.bits, sale },
      };
    }
    case 'decidir': {
      const valor = calcular(orden, estado.copias[registro] ?? 0);
      const sale = (valor & orden.bits) !== 0;
      return {
        estado: sale ? conOrdenHecha(estado) : { ...estado, atascado: true },
        hecho: { tipo: 'decide', registro, valor, sale, conCopia: orden.de === 'la-copia' },
      };
    }
    case 'escribir':
      return escribir(estado, orden);
  }
}

const entre = (numero: number, menor: number, mayor: number): boolean =>
  Number.isInteger(numero) && numero >= menor && numero <= mayor;

const esPosible = (suceso: Externo): boolean => {
  switch (suceso.tipo) {
    case 'enciende':
      return entre(suceso.bits, 1, 255);
    case 'avisa':
      return entre(suceso.pata, 0, 7);
    case 'letra':
      return entre(suceso.letra, 0, 255);
  }
};

/** Quita de lo previsto la primera vez que aparece un suceso. Si no estaba, lo ha provocado el lector. */
function sinPrever(estado: Estado, suceso: Externo): Estado {
  const clave = claveDeExterno(suceso);
  const lugar = estado.porLlegar.findIndex((otro) => claveDeExterno(otro.suceso) === clave);
  return lugar === -1 ? estado : { ...estado, porLlegar: estado.porLlegar.toSpliced(lugar, 1) };
}

function ocurrir(previo: Estado, suceso: Externo): Cambio {
  if (!esPosible(suceso)) return { estado: previo, hecho: { tipo: 'imposible' } };
  const estado = sinPrever(previo, suceso);
  if (suceso.tipo === 'letra') {
    const { letra } = suceso;
    return estado.hayLetra
      ? {
          estado: { ...estado, letrasPerdidas: estado.letrasPerdidas + 1 },
          hecho: { tipo: 'letra-perdida', letra },
        }
      : { estado: { ...estado, letra, hayLetra: true }, hecho: { tipo: 'ocurre', suceso, cambia: true } };
  }
  const luces = suceso.tipo === 'enciende' ? estado.luces | suceso.bits : estado.luces;
  const avisos = suceso.tipo === 'avisa' ? estado.avisos | (1 << suceso.pata) : estado.avisos;
  const cambia = luces !== estado.luces || avisos !== estado.avisos;
  return {
    estado: cambia ? { ...estado, luces, avisos } : estado,
    hecho: { tipo: 'ocurre', suceso, cambia },
  };
}

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado, hecho } =
    accion.tipo === 'programa' ? seguirElPrograma(antes) : ocurrir(antes, accion.suceso);
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const piezas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ ...hecho, piezas }] };
}

const puedeSeguir = (estado: Estado): boolean => !estado.atascado && ordenActual(estado) !== undefined;

function siguiente(estado: Estado): Accion | null {
  const hechos = accesosHechos(estado);
  const leToca = estado.porLlegar.find(({ tras }) => tras <= hechos);
  if (leToca !== undefined) return { tipo: 'fuera', suceso: leToca.suceso };
  if (puedeSeguir(estado)) return PROGRAMA;
  const [primero] = estado.porLlegar;
  return primero === undefined ? null : { tipo: 'fuera', suceso: primero.suceso };
}

function alternativas(estado: Estado): readonly Accion[] {
  const distintos = new Map(estado.porLlegar.map(({ suceso }) => [claveDeExterno(suceso), suceso]));
  const deFuera = [...distintos.values()].map((suceso): Accion => ({ tipo: 'fuera', suceso }));
  return puedeSeguir(estado) ? [PROGRAMA, ...deFuera] : deFuera;
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'fuera') {
    return esPosible(accion.suceso) ? loQuePasaFuera(accion.suceso) : 'Ocurre algo que no puede ocurrir';
  }
  const orden = ordenActual(estado);
  if (orden === undefined) return 'El programa ya ha terminado';
  const { registro } = orden;
  if (estado.atascado) return 'El programa sigue dando vueltas';
  switch (orden.hace) {
    case 'leer':
      return `El programa lee ${registro}`;
    case 'preguntar':
      return orden.bits === 0
        ? `El programa lee ${registro} y no mira ningún bit`
        : `El programa mira ${losBits(orden.bits)} de ${registro}`;
    case 'decidir':
      return `El programa decide sin volver a leer ${registro}`;
    case 'escribir':
      return `El programa escribe ${loQueVale(registro, calcular(orden, estado.copias[registro] ?? 0))} en ${registro}`;
  }
}

const conHueco = ({ programa }: Estado): boolean =>
  programa.some(
    ({ tipo, registro }) =>
      (tipo === 'poner-bits' || tipo === 'quitar-bits') && (registro === 'LUCES' || registro === 'AVISOS'),
  );

const salenPorElBus = (ordenes: readonly Orden[]): number =>
  ordenes.filter(({ hace }) => hace !== 'decidir').length;

/** Cuántos accesos hay escritos en las sentencias que ya se han terminado. */
function escritosHastaAhora(estado: Estado): number {
  const leToca = ordenActual(estado)?.sentencia ?? estado.programa.length;
  return salenPorElBus(compilar(estado.programa.slice(0, leToca), true));
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'una escritura no cambia ninguna luz ni ningún aviso que el programa no haya nombrado',
    seCumple: ({ bus }) => bus.every(({ pisa }) => pisa === 0),
    exigible: (estado) => !conHueco(estado),
  },
  {
    nombre: 'cada acceso escrito en el programa sale por el bus',
    seCumple: (estado) => accesosHechos(estado) >= escritosHastaAhora(estado),
    exigible: (estado) =>
      estado.conVolatile ||
      salenPorElBus(ordenesDe(estado)) === salenPorElBus(compilar(estado.programa, true)),
  },
  {
    nombre: 'nadie se queda esperando algo que ya ha ocurrido',
    seCumple: (estado) => {
      const orden = ordenActual(estado);
      if (!estado.atascado || orden?.hace !== 'decidir') return true;
      return (loQueHay(estado, orden.registro) & orden.bits) === 0;
    },
    exigible: ({ conVolatile, atascado }) => conVolatile || !atascado,
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-registro-de-perifericos',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes,
};
