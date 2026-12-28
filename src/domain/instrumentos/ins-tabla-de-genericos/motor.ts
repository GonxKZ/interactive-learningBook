/** Una pila genérica en siete lenguajes: se escribe, se comprueba, se convierte en código y se pone en marcha. */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { DE, LENGUAJES, funcionesPara } from './lenguajes.ts';
import type { Pareja } from './lenguajes.ts';
import { FASES, examinar, haLlegadoA, piezas, todasLasPiezas } from './piezas.ts';
import type { Estado, Fase } from './piezas.ts';
import {
  SIN_NUMEROS,
  cabeElIntruso,
  contarElCodigo,
  contarElUso,
  contarLaAduana,
  contarLaMirada,
  contarLasPilas,
} from './relato.ts';

export type { Estado } from './piezas.ts';

export interface Configuracion {
  readonly pareja: Pareja;
  readonly intruso: boolean;
}

export type Accion = { readonly tipo: 'avanzar' } | { readonly tipo: 'colar' };

export interface Suceso {
  readonly tipo: Exclude<Fase, 'escrita'> | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly string[];
}

type Paso = Transicion<Estado, Suceso>;

const iniciar = ({ pareja, intruso }: Configuracion): Estado => ({
  pareja,
  intruso: intruso && cabeElIntruso(pareja),
  fase: 'escrita',
});

const noProcede = (estado: Estado, texto: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

const CONTAR: Readonly<Record<Exclude<Fase, 'escrita'>, (pareja: Pareja) => string>> = {
  mirada: contarLaMirada,
  codigo: contarElCodigo,
  'en-marcha': contarLasPilas,
  colado: contarLaAduana,
  usado: contarElUso,
};

function pasarA(antes: Estado, fase: Exclude<Fase, 'escrita'>): Paso {
  const estado: Estado = { ...antes, fase, intruso: antes.intruso || fase === 'colado' };
  const ids = [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)])];
  const cambiadas = ids.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ tipo: fase, texto: CONTAR[fase](estado.pareja), piezas: cambiadas }] };
}

/** `null` cuando no queda nada por ver. */
function loSiguiente({ fase, intruso }: Estado): Exclude<Fase, 'escrita'> | null {
  if (fase === 'en-marcha' && !intruso) return null;
  const siguiente = FASES[FASES.indexOf(fase) + 1];
  return siguiente === undefined || siguiente === 'escrita' ? null : siguiente;
}

function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'avanzar') {
    const fase = loSiguiente(estado);
    return fase === null ? noProcede(estado, 'Ya está todo en marcha.') : pasarA(estado, fase);
  }
  if (!cabeElIntruso(estado.pareja)) return noProcede(estado, SIN_NUMEROS);
  if (!haLlegadoA(estado, 'en-marcha')) return noProcede(estado, 'Todavía no hay ninguna pila en marcha.');
  return haLlegadoA(estado, 'colado') ? noProcede(estado, 'Ya se ha intentado.') : pasarA(estado, 'colado');
}

const LO_QUE_TOCA: Readonly<Record<Exclude<Fase, 'escrita'>, string>> = {
  mirada: 'Comprobar la pila',
  codigo: 'Convertirla en código',
  'en-marcha': 'Ponerla en marcha',
  colado: 'Meter un texto entre los números',
  usado: 'Sumarle 1 al último',
};

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'colar') return LO_QUE_TOCA.colado;
  const fase = loSiguiente(estado);
  return fase === null ? 'Seguir' : LO_QUE_TOCA[fase];
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tabla-de-genericos',
  iniciar,
  reducir,
  siguiente: (estado) => (loSiguiente(estado) === null ? null : { tipo: 'avanzar' }),
  describir,
  narrar: ({ texto, piezas: tocadas }) => (tocadas.length === 0 ? { texto } : { texto, piezas: tocadas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'nadie hace más funciones que tipos hay',
      seCumple: ({ pareja }) =>
        LENGUAJES.every((lenguaje) => {
          const distintos = new Set(pareja.map((tipo) => DE[lenguaje].tipos[tipo])).size;
          return funcionesPara(lenguaje, pareja) <= distintos;
        }),
    },
    {
      nombre: 'el texto solo se mete si alguien lo ha pedido, y en una pila de números',
      seCumple: (estado) =>
        (!haLlegadoA(estado, 'colado') || estado.intruso) &&
        (!estado.intruso || cabeElIntruso(estado.pareja)),
    },
  ],
};
