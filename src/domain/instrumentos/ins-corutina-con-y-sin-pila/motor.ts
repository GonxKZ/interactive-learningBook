/** Un productor y un consumidor en dos máquinas, paso a paso. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import {
  CONSUMIDOR,
  avanzar,
  cadenaDe,
  convertir,
  hitoQueToca,
  iniciar,
  sabeParar,
  sePuedeConvertir,
} from './corutina.ts';
import type { Accion, Configuracion, Estado } from './corutina.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';
import { contar, contarElCambio, loQueToca } from './textos.ts';

export type { Accion, Configuracion, Estado } from './corutina.ts';

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}

const noProcede = (estado: Estado, texto: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ texto, piezas: [] }],
});

function conPiezas(antes: Estado, estado: Estado, texto: string): Transicion<Estado, Suceso> {
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const cambiadas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ texto, piezas: cambiadas }] };
}

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'convertir') {
    const { funcion } = accion;
    if (!sePuedeConvertir(antes, funcion)) return noProcede(antes, 'Esa función no se puede cambiar.');
    const estado = convertir(antes, funcion);
    return conPiezas(antes, estado, contarElCambio(estado, funcion));
  }
  const hito = hitoQueToca(antes);
  if (hito === null) return noProcede(antes, 'El productor ya ha acabado. Cambia el programa para repetir.');
  const estado = avanzar(antes, hito);
  return conPiezas(antes, estado, contar(antes, hito, estado));
}

const iguales = (unos: readonly string[], otros: readonly string[]): boolean =>
  unos.length === otros.length && unos.every((uno, lugar) => uno === otros[lugar]);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-corutina-con-y-sin-pila',
  iniciar,
  reducir,
  siguiente: (estado) => (hitoQueToca(estado) === null ? null : { tipo: 'avanzar' }),
  describir: loQueToca,
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'mientras corre el consumidor, en su pila no hay nada de la corutina',
      seCumple: ({ sin }) => sin.corre !== CONSUMIDOR || sin.marcos.length === 0,
    },
    {
      nombre: 'sin pila, cada función que está a medias tiene su objeto en el montón',
      seCumple: ({ sin }) => sin.marcos.every((funcion) => sin.objetos.includes(funcion)),
      exigible: (estado) => cadenaDe(estado).every((funcion) => sabeParar(estado, funcion)),
    },
    {
      nombre: 'las dos máquinas entregan los mismos valores, si ninguna tiene un error',
      seCumple: ({ con, sin }) => sin.fallo !== null || iguales(con.recibido, sin.recibido),
    },
  ],
};
