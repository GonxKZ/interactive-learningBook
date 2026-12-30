/** Una cuenta sin paréntesis: se elige qué operador va encima, y se van juntando todos los árboles que salen. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  abiertosDe,
  cuantosArboles,
  cuentasDe,
  escribirArbol,
  escribirFrase,
  estaEntero,
  partir,
  puedeAcabarEn,
  sonIguales,
  todosLosArboles,
  trozo,
  vale,
} from './cuentas.ts';
import type { Arbol, Frase } from './cuentas.ts';

export interface Configuracion {
  readonly frase: Frase;
}

export interface Estado extends Configuracion {
  /** El que se está haciendo, de arriba abajo. */
  readonly arbol: Arbol;
  /** Los que han salido enteros, en el orden en que se han encontrado y sin repetir. */
  readonly hechos: readonly Arbol[];
}

export type Accion =
  /** Pone ese operador encima del trozo en el que está. */
  { readonly tipo: 'parte'; readonly operador: number } | { readonly tipo: 'otro' };

export type Suceso = (
  | { readonly tipo: 'parte'; readonly signo: string; readonly trozo: string; readonly queda: string }
  | {
      readonly tipo: 'acaba';
      readonly escrito: string;
      readonly vale: string | null;
      readonly nuevo: boolean;
    }
  | { readonly tipo: 'otro' }
  | { readonly tipo: 'no-se-puede'; readonly porque: string }
) & { readonly piezas: readonly IdPieza[] };

export const cuantosHay = ({ frase }: Configuracion): number => cuantosArboles(frase.operadores.length);
const desdeCero = (frase: Frase): Arbol => trozo(0, frase.operadores.length);

export const deCuenta = (operador: number): IdPieza => `arbol/cuenta-${String(operador)}`;
export const deHecho = (lugar: number): IdPieza => `arboles/${String(lugar)}`;

/* — Las piezas ——————————————————————————————————————————————————————————————————— */

const base = { padre: null, partes: [], relaciones: [] } as const;

function deLaFrase({ frase }: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'frase')
    return {
      ...base,
      id,
      nombre: 'La frase',
      valor: `\`${escribirFrase(frase)}\``,
      explicacion: 'Lo que se ha escrito. No dice qué va con qué.',
      partes: [
        ...frase.numeros.map((_, i) => `frase/numero-${String(i)}`),
        ...frase.operadores.map((_, i) => `frase/operador-${String(i)}`),
      ],
    };
  const [, cual, lugar] = /^frase\/(numero|operador)-(\d+)$/u.exec(id) ?? [];
  const numero = frase.numeros[Number(lugar)];
  const operador = frase.operadores[Number(lugar)];
  if (cual === 'numero' && numero !== undefined)
    return {
      ...base,
      id,
      padre: 'frase',
      nombre: 'Un número',
      valor: String(numero),
      explicacion: 'Una hoja del árbol.',
    };
  if (cual === 'operador' && operador !== undefined)
    return {
      ...base,
      id,
      padre: 'frase',
      nombre: 'Un operador',
      valor: `\`${operador}\``,
      explicacion: 'La gramática pide una expresión a cada lado, y no dice hasta dónde llegan.',
    };
  return null;
}

const deQuien = (arbol: Arbol): IdPieza | null => {
  if (arbol.clase === 'numero') return `frase/numero-${String(arbol.lugar)}`;
  return arbol.clase === 'cuenta' ? deCuenta(arbol.operador) : null;
};

function delArbol({ frase, arbol }: Estado, id: IdPieza): PiezaViva | null {
  const cuentas = cuentasDe(arbol);
  if (id === 'arbol')
    return {
      ...base,
      id,
      nombre: 'El árbol',
      valor: `\`${escribirArbol(frase, arbol)}\``,
      explicacion: estaEntero(arbol)
        ? 'Cada operador tiene debajo las dos cosas que junta.'
        : 'Va de arriba abajo: primero se dice qué cuenta se hace la última.',
      partes: cuentas.map(({ cuenta }) => deCuenta(cuenta.operador)),
    };
  const suya = cuentas.find(({ cuenta }) => deCuenta(cuenta.operador) === id);
  if (suya === undefined) return null;
  const { cuenta, hondo } = suya;
  const valor = vale(frase, cuenta);
  return {
    ...base,
    id,
    padre: 'arbol',
    nombre: hondo === 0 ? 'La cuenta que se hace la última' : 'Una cuenta',
    valor: valor ?? (estaEntero(cuenta) ? 'nada' : 'a medias'),
    explicacion: `Es \`${escribirArbol(frase, cuenta)}\`. Se hace cuando ya se sabe lo que valen sus dos lados.`,
    relaciones: [cuenta.izquierda, cuenta.derecha].flatMap((lado, i) => {
      const hacia = deQuien(lado);
      return hacia === null
        ? []
        : [
            {
              tipo: 'necesita' as const,
              hacia,
              explicacion: i === 0 ? 'Su lado izquierdo.' : 'Su lado derecho.',
            },
          ];
    }),
  };
}

function deLosHechos(estado: Estado, id: IdPieza): PiezaViva | null {
  const { frase, hechos } = estado;
  if (id === 'arboles')
    return {
      ...base,
      id,
      nombre: 'Los que han salido',
      valor: `${String(hechos.length)} de ${String(cuantosHay(estado))}`,
      explicacion: 'Todos respetan la gramática. Con más de uno, la gramática es ambigua.',
      partes: hechos.map((_, i) => deHecho(i)),
    };
  const lugar = hechos.findIndex((_, i) => deHecho(i) === id);
  const suyo = hechos[lugar];
  if (suyo === undefined) return null;
  const cuanto = vale(frase, suyo);
  return {
    ...base,
    id,
    padre: 'arboles',
    nombre: `El árbol ${String(lugar + 1)}`,
    valor: cuanto ?? 'nada',
    explicacion: `Es \`${escribirArbol(frase, suyo)}\`.${cuanto === null ? ' Divide entre cero, y no tiene resultado.' : ''}`,
  };
}

const examinar = (estado: Estado, id: IdPieza): PiezaViva | null =>
  deLaFrase(estado, id) ?? delArbol(estado, id) ?? deLosHechos(estado, id);

const RAICES = ['frase', 'arbol', 'arboles'] as const;
const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

/* — Lo que pasa —————————————————————————————————————————————————————————————————— */

function alPartir(estado: Estado, operador: number): Transicion<Estado, Suceso> {
  const { frase, arbol, hechos } = estado;
  const no = (porque: string): Transicion<Estado, Suceso> => ({
    estado,
    sucesos: [{ tipo: 'no-se-puede', porque, piezas: ['arbol'] }],
  });
  if (estaEntero(arbol)) return no('Este árbol ya está entero. Empieza otro.');
  const suyo = abiertosDe(arbol).find(({ desde, hasta }) => desde <= operador && operador < hasta);
  const partido = partir(arbol, operador);
  const signo = frase.operadores[operador];
  if (signo === undefined) return no('Ahí no hay ningún operador.');
  if (suyo === undefined || partido === null) return no('Ese operador ya tiene su sitio en el árbol.');
  const nuevo = estaEntero(partido) && !hechos.some((otro) => sonIguales(otro, partido));
  const cambiado = { ...estado, arbol: partido, hechos: nuevo ? [...hechos, partido] : hechos };
  const cambian = cambiadas(estado, cambiado);
  const parte: Suceso = {
    tipo: 'parte',
    signo,
    trozo: escribirArbol(frase, { clase: 'abierto', ...suyo }),
    queda: escribirArbol(frase, partido),
    piezas: cambian.filter((id) => !id.startsWith('arboles')),
  };
  if (!estaEntero(partido)) return { estado: cambiado, sucesos: [parte] };
  const lugar = cambiado.hechos.findIndex((otro) => sonIguales(otro, partido));
  return {
    estado: cambiado,
    sucesos: [
      parte,
      {
        tipo: 'acaba',
        escrito: escribirArbol(frase, partido),
        vale: vale(frase, partido),
        nuevo,
        piezas: [deHecho(lugar), ...cambian.filter((id) => id.startsWith('arboles'))],
      },
    ],
  };
}

/** El camino hacia el primer árbol que falte. */
function siguiente({ frase, arbol, hechos }: Estado): Accion | null {
  const faltan = todosLosArboles(0, frase.operadores.length).filter(
    (uno) => !hechos.some((otro) => sonIguales(uno, otro)),
  );
  if (faltan.length === 0) return null;
  const destino = faltan.find((uno) => puedeAcabarEn(arbol, uno));
  const [abierto] = abiertosDe(arbol);
  if (destino === undefined || abierto === undefined) return { tipo: 'otro' };
  const cuenta = cuentasDe(destino).find(
    ({ cuenta: { operador } }) => abierto.desde <= operador && operador < abierto.hasta,
  );
  return cuenta === undefined ? null : { tipo: 'parte', operador: cuenta.cuenta.operador };
}

function describir(accion: Accion, { frase }: Estado): string {
  if (accion.tipo === 'otro') return 'Empieza otro árbol';
  const { [accion.operador]: signo } = frase.operadores;
  return signo === undefined
    ? 'Ahí no hay ningún operador'
    : `Pone encima el \`${signo}\` que va detrás del ${String(frase.numeros[accion.operador])}`;
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'parte':
      return `En \`${suceso.trozo}\`, el \`${suceso.signo}\` se hace el último. Queda \`${suceso.queda}\`.`;
    case 'acaba': {
      const cuanto = suceso.vale === null ? 'divide entre cero' : `vale ${suceso.vale}`;
      return suceso.nuevo
        ? `Ya está entero, y ${cuanto}.`
        : `Este ya había salido: \`${suceso.escrito}\`, que ${cuanto}.`;
    }
    case 'otro':
      return 'La misma frase, para agruparla de otra manera.';
    case 'no-se-puede':
      return suceso.porque;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-dos-arboles-para-una-frase',
  iniciar: ({ frase }) => ({ frase, arbol: desdeCero(frase), hechos: [] }),
  reducir: (estado, accion) =>
    accion.tipo === 'parte'
      ? alPartir(estado, accion.operador)
      : {
          estado: { ...estado, arbol: desdeCero(estado.frase) },
          sucesos: [{ tipo: 'otro', piezas: ['arbol'] }],
        },
  siguiente,
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'debajo de cada árbol está la frase entera y en su orden',
      seCumple: ({ frase, arbol, hechos }) =>
        [arbol, ...hechos].every(
          (uno) => escribirArbol(frase, uno).replaceAll(/[()]/gu, '') === escribirFrase(frase),
        ),
    },
    {
      nombre: 'ningún árbol sale dos veces, y no hay más de los que caben',
      seCumple: (estado) =>
        new Set(estado.hechos.map((uno) => JSON.stringify(uno))).size === estado.hechos.length &&
        estado.hechos.length <= cuantosHay(estado),
    },
  ],
};
