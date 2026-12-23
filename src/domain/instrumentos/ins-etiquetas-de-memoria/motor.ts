/** Etiquetas de cuatro bits en la memoria y en el puntero, que se comparan en cada uso. */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  cuantosGranos,
  etiquetaDejada,
  ETIQUETAS,
  granoDelByte,
  GRANOS,
  granosDe,
  hueco,
  NOMBRES,
  punteroDe,
  sacarEtiqueta,
  sitioLibre,
} from './estado.ts';
import type { Accion, Configuracion, Estado, Grano, Puntero } from './estado.ts';
import { narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

function iniciar({ semilla, regla, guion }: Configuracion): Estado {
  const granos: Grano[] = [];
  let azar: Azar = crearAzar(semilla);
  while (granos.length < GRANOS) {
    const tirada = tirarEntero(azar, 0, ETIQUETAS - 1);
    azar = tirada.azar;
    // Con la regla de las distintas, tampoco al empezar hay dos iguales seguidas.
    if (regla === 'distinta' && granos.at(-1)?.etiqueta === tirada.valor) continue;
    granos.push({ etiqueta: tirada.valor, dueno: null });
  }
  return { azar, regla, guion, hechas: 0, granos, punteros: [], usos: [] };
}

const pintar = (
  granos: readonly Grano[],
  cuales: readonly number[],
  etiqueta: number,
  dueno: string | null,
): readonly Grano[] => granos.map((grano, i) => (cuales.includes(i) ? { etiqueta, dueno } : grano));

function pedir(estado: Estado, bytes: number): Paso {
  const nombre = NOMBRES[estado.punteros.length];
  if (nombre === undefined) return { estado, sucesos: [{ tipo: 'sin-nombres' }] };
  const cuantos = cuantosGranos(bytes);
  const grano = hueco(estado.granos, cuantos);
  if (grano === null || cuantos < 1) return { estado, sucesos: [{ tipo: 'no-cabe', bytes }] };
  const dejada = etiquetaDejada(estado, grano, cuantos);
  const { valor: etiqueta, azar } =
    dejada === null ? sacarEtiqueta(estado, grano, cuantos) : { valor: dejada, azar: estado.azar };
  const puntero: Puntero = { nombre, grano, bytes, etiqueta, vivo: true };
  const granos = granosDe(puntero);
  return {
    estado: {
      ...estado,
      azar,
      granos: pintar(estado.granos, granos, etiqueta, nombre),
      punteros: [...estado.punteros, puntero],
    },
    sucesos: [{ tipo: 'pedido', puntero: nombre, bytes, granos, etiqueta, nueva: dejada === null }],
  };
}

/** Le da otra etiqueta al sitio de un puntero y lo deja libre. */
function reetiquetar(estado: Estado, puntero: Puntero, tipo: 'liberado' | 'reutilizado'): Paso {
  const granos = granosDe(puntero);
  const antes = estado.granos[puntero.grano]?.etiqueta ?? 0;
  const { valor: etiqueta, azar } = sacarEtiqueta(estado, puntero.grano, granos.length);
  return {
    estado: { ...estado, azar, granos: pintar(estado.granos, granos, etiqueta, null) },
    sucesos: [{ tipo, puntero: puntero.nombre, granos, antes, etiqueta }],
  };
}

function liberar(estado: Estado, puntero: Puntero): Paso {
  const { nombre } = puntero;
  if (!puntero.vivo) return { estado, sucesos: [{ tipo: 'liberar-dos-veces', puntero: nombre }] };
  const muertos = estado.punteros.map((otro) => (otro.nombre === nombre ? { ...otro, vivo: false } : otro));
  return reetiquetar({ ...estado, punteros: muertos }, puntero, 'liberado');
}

function usar(estado: Estado, puntero: Puntero, byte: number): Paso {
  const grano = granoDelByte(puntero, byte);
  const memoria = grano === null ? undefined : estado.granos[grano];
  if (grano === null || memoria === undefined) return { estado, sucesos: [{ tipo: 'sin-dibujar', byte }] };
  const correcto = puntero.vivo && byte >= 0 && byte < puntero.bytes;
  const coincide = memoria.etiqueta === puntero.etiqueta;
  const error = puntero.vivo ? 'se-sale' : 'viejo';
  return {
    estado: { ...estado, usos: [...estado.usos, { puntero: puntero.nombre, byte, correcto, coincide }] },
    sucesos: [
      {
        tipo: 'usado',
        puntero: puntero.nombre,
        byte,
        grano,
        delPuntero: puntero.etiqueta,
        deLaMemoria: memoria.etiqueta,
        caso: correcto ? 'bien' : coincide ? `${error}-y-calla` : `${error}-y-avisa`,
        enSuGrano: granosDe(puntero).includes(grano),
      },
    ],
  };
}

function hacer(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'pedir') return pedir(estado, accion.bytes);
  const puntero = punteroDe(estado, accion.puntero);
  if (puntero === undefined) return { estado, sucesos: [{ tipo: 'no-hay-tal', puntero: accion.puntero }] };
  switch (accion.tipo) {
    case 'liberar':
      return liberar(estado, puntero);
    case 'usar':
      return usar(estado, puntero, accion.byte);
    case 'reutilizar':
      return sitioLibre(estado, puntero)
        ? reetiquetar(estado, puntero, 'reutilizado')
        : { estado, sucesos: [{ tipo: 'ocupado', puntero: puntero.nombre }] };
  }
}

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'pedir':
      return `Pedir ${accion.bytes} bytes`;
    case 'liberar':
      return `Liberar el bloque de ${accion.puntero}`;
    case 'usar':
      return `Usar el byte ${accion.byte} de ${accion.puntero}`;
    case 'reutilizar':
      return `Reutilizar el sitio de ${accion.puntero}`;
  }
}

function reducir(estado: Estado, accion: Accion): Paso {
  const paso = hacer(estado, accion);
  const toca = estado.guion[estado.hechas];
  // Dos acciones que se describen igual son la misma.
  if (toca === undefined || describir(toca) !== describir(accion)) return paso;
  return { ...paso, estado: { ...paso.estado, hechas: estado.hechas + 1 } };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-etiquetas-de-memoria',
  iniciar,
  reducir,
  siguiente: ({ guion, hechas }) => guion[hechas] ?? null,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'Un bloque en uso tiene la etiqueta de su puntero en todos sus granos',
      seCumple: ({ punteros, granos }) =>
        punteros
          .filter(({ vivo }) => vivo)
          .every((puntero) =>
            granosDe(puntero)
              .map((cual) => granos[cual])
              .every((grano) => grano?.etiqueta === puntero.etiqueta && grano.dueno === puntero.nombre),
          ),
    },
    {
      nombre: 'Un uso correcto nunca da aviso',
      seCumple: ({ usos }) => usos.every(({ correcto, coincide }) => !correcto || coincide),
    },
  ],
};
