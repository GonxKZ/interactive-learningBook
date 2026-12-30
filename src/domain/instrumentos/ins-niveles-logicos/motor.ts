/**
 * Un mensaje viaja por un cable con ruido. En cada tramo, a cada cifra se le suma o se le quita algo de
 * tensión al azar. Si al final del tramo hay una puerta, lee la cifra y la vuelve a escribir entera; si no
 * la hay, el ruido de un tramo se suma al del siguiente.
 */
import { crearAzar, tirarEntero, type Azar } from '../../azar/azar.ts';
import { TENSIONES } from '../../circuitos/conduccion.ts';
import { voltios } from '../../circuitos/tension.ts';
import type { Motor, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { emitir, leer, margenDe } from './niveles.ts';

export interface Configuracion {
  /** Cuántos símbolos distintos se escriben con la misma alimentación. */
  readonly niveles: number;
  /** ¿Hay una puerta al final de cada tramo? */
  readonly puertas: boolean;
  /** Lo que puede sumar o quitar un tramo, como mucho, en milivoltios. */
  readonly ruido: number;
  readonly tramos: number;
  readonly mensaje: readonly number[];
  readonly semilla: number;
}

/** Una cifra al final de un tramo: con qué tensión llega y con cuál sale hacia el siguiente. */
export interface Muestra {
  readonly llega: number;
  readonly sale: number;
}

export interface Estado {
  readonly niveles: number;
  readonly puertas: boolean;
  readonly ruido: number;
  /** El ruido más grande que ha habido desde el principio. */
  readonly peorRuido: number;
  /** ¿Ha faltado la puerta en algún tramo ya cruzado? */
  readonly sinReparar: boolean;
  readonly tramos: number;
  readonly mensaje: readonly number[];
  /** Lo que había al principio del cable y al final de cada tramo ya cruzado, cifra por cifra. */
  readonly recorrido: readonly (readonly Muestra[])[];
  readonly azar: Azar;
}

export type Accion =
  | { readonly tipo: 'tramo' }
  | { readonly tipo: 'ruido'; readonly mv: number }
  | { readonly tipo: 'puertas'; readonly hay: boolean };

export type Suceso =
  | { readonly tipo: 'no-procede'; readonly motivo: string }
  | { readonly tipo: 'cambia'; readonly texto: string }
  | {
      readonly tipo: 'cruza';
      readonly tramo: number;
      readonly tramos: number;
      readonly bien: number;
      readonly total: number;
      readonly puertas: boolean;
      readonly piezas: readonly string[];
    };

const RUIDO_MAXIMO = 1500;

/** Lo que hay ahora en el cable. */
const ahora = ({ recorrido }: Estado): readonly Muestra[] => recorrido.at(-1) ?? [];
const cruzados = ({ recorrido }: Estado): number => recorrido.length - 1;

/** Lo que leería quien estuviera al final del último tramo cruzado. */
export const recibido = (estado: Estado): readonly (number | null)[] =>
  ahora(estado).map(({ llega }) => leer(estado.niveles, llega));

export const cuantasBien = (estado: Estado): number =>
  recibido(estado).filter((simbolo, i) => simbolo === estado.mensaje[i]).length;

function iniciar({ niveles, puertas, ruido, tramos, mensaje, semilla }: Configuracion): Estado {
  return {
    niveles,
    puertas,
    ruido,
    peorRuido: ruido,
    sinReparar: false,
    tramos,
    mensaje,
    recorrido: [
      mensaje.map((simbolo) => ({ llega: emitir(niveles, simbolo), sale: emitir(niveles, simbolo) })),
    ],
    azar: crearAzar(semilla),
  };
}

const rechazar = (estado: Estado, motivo: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function cruzar(estado: Estado): Transicion<Estado, Suceso> {
  const { niveles, puertas, ruido } = estado;
  let { azar } = estado;
  const muestras = ahora(estado).map(({ sale }): Muestra => {
    const tirada = tirarEntero(azar, -ruido, ruido);
    azar = tirada.azar;
    const llega = Math.max(0, Math.min(TENSIONES.vdd, sale + tirada.valor));
    if (!puertas) return { llega, sale: llega };
    const simbolo = leer(niveles, llega);
    if (simbolo !== null) return { llega, sale: emitir(niveles, simbolo) };
    // En la zona prohibida el fabricante no dice qué lee la puerta: aquí lo decide el azar.
    const cualquiera = tirarEntero(azar, 0, niveles - 1);
    azar = cualquiera.azar;
    return { llega, sale: emitir(niveles, cualquiera.valor) };
  });
  const nuevo: Estado = {
    ...estado,
    sinReparar: estado.sinReparar || !puertas,
    recorrido: [...estado.recorrido, muestras],
    azar,
  };
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'cruza',
        tramo: cruzados(nuevo),
        tramos: estado.tramos,
        bien: cuantasBien(nuevo),
        total: estado.mensaje.length,
        puertas,
        piezas: [`tramo-${cruzados(nuevo)}`],
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (cruzados(estado) >= estado.tramos)
    return rechazar(estado, 'El mensaje ya ha llegado al final del cable.');
  switch (accion.tipo) {
    case 'tramo':
      return cruzar(estado);
    case 'ruido': {
      const { mv } = accion;
      if (!Number.isInteger(mv) || mv < 0 || mv > RUIDO_MAXIMO)
        return rechazar(estado, `El ruido va de 0 V a ${voltios(RUIDO_MAXIMO)} por tramo.`);
      if (mv === estado.ruido) return rechazar(estado, `El ruido ya es de ${voltios(mv)} por tramo.`);
      return {
        estado: { ...estado, ruido: mv, peorRuido: Math.max(estado.peorRuido, mv) },
        sucesos: [
          {
            tipo: 'cambia',
            texto: `En los tramos que quedan, el ruido puede sumar o quitar hasta ${voltios(mv)}.`,
          },
        ],
      };
    }
    case 'puertas':
      if (accion.hay === estado.puertas)
        return rechazar(
          estado,
          accion.hay ? 'Ya hay una puerta al final de cada tramo.' : 'Ya no hay ninguna puerta en el cable.',
        );
      return {
        estado: { ...estado, puertas: accion.hay },
        sucesos: [
          {
            tipo: 'cambia',
            texto: accion.hay
              ? 'Al final de cada tramo que queda hay ahora una puerta que lee la cifra y la vuelve a escribir.'
              : 'Se quitan las puertas: lo que llegue al final de un tramo entra tal cual en el siguiente.',
          },
        ],
      };
  }
}

const enOrden = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i + 1);

const decirSimbolos = (simbolos: readonly (number | null)[]): string =>
  simbolos.map((simbolo) => simbolo ?? 'x').join(' ');

function explicarCifra(niveles: number, enviado: number, leido: number | null): string {
  if (leido === null)
    return `Salió un ${enviado} y ha caído entre ${voltios(TENSIONES.vil)} y ${voltios(TENSIONES.vih)}, donde el fabricante no promete qué lee la puerta.`;
  if (leido === enviado)
    return `Salió un ${enviado} con ${voltios(emitir(niveles, enviado))}, y el ruido no ha bastado para que se lea otra cosa.`;
  return `Salió un ${enviado}, y el ruido la ha llevado hasta la zona del ${leido}. Quien la lea a partir de aquí no puede saberlo.`;
}

function cifra(estado: Estado, numero: number): PiezaViva | null {
  const muestra = ahora(estado)[numero - 1];
  const enviado = estado.mensaje[numero - 1];
  if (muestra === undefined || enviado === undefined) return null;
  const simbolo = leer(estado.niveles, muestra.llega);
  const lectura = simbolo === null ? 'no se puede leer' : `se lee un ${simbolo}`;
  return {
    id: `cifra-${numero}`,
    padre: null,
    nombre: `Cifra ${numero}`,
    valor: `${voltios(muestra.llega)}, ${lectura}`,
    explicacion: explicarCifra(estado.niveles, enviado, simbolo),
    partes: [],
    relaciones: [],
  };
}

function tramo(estado: Estado, numero: number): PiezaViva | null {
  if (numero < 1 || numero > estado.tramos) return null;
  const antes = estado.recorrido[numero - 1];
  const muestras = estado.recorrido[numero];
  const desvio = Math.max(
    0,
    ...(muestras ?? []).map(({ llega }, i) => Math.abs(llega - (antes?.[i]?.sale ?? llega))),
  );
  const ultimo = numero === estado.tramos;
  return {
    id: `tramo-${numero}`,
    padre: 'cable',
    nombre: `Tramo ${numero}`,
    valor: muestras === undefined ? 'por cruzar' : `cruzado, con un desvío de hasta ${voltios(desvio)}`,
    explicacion: estado.puertas
      ? 'Un trozo de cable con una puerta al final, que lee cada cifra y la vuelve a escribir con su tensión entera.'
      : 'Un trozo de cable. Lo que entra por un lado sale por el otro con el ruido añadido.',
    partes: [],
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: ultimo ? 'receptor' : `tramo-${numero + 1}`,
        explicacion: estado.puertas
          ? 'La puerta del final le pasa las cifras ya limpias.'
          : 'Le pasa las cifras con todo el ruido que lleven encima.',
      },
    ],
  };
}

function comoVaElCable(estado: Estado): string {
  const van = `${cruzados(estado)} de ${estado.tramos} tramos cruzados`;
  if (cruzados(estado) === estado.tramos) return van;
  return `${van}, y los demás ${estado.puertas ? 'con una puerta al final' : 'sin puerta'}`;
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'emisor':
      return {
        id,
        padre: null,
        nombre: 'Emisor',
        valor: decirSimbolos(estado.mensaje),
        explicacion: `Escribe cada cifra con una de ${estado.niveles} tensiones distintas.`,
        partes: [],
        relaciones: [
          { tipo: 'alimenta', hacia: 'tramo-1', explicacion: 'Las cifras del mensaje, una detrás de otra.' },
        ],
      };
    case 'cable':
      return {
        id,
        padre: null,
        nombre: 'Cable',
        valor: comoVaElCable(estado),
        explicacion: `En cada tramo, a cada cifra se le suman o se le quitan hasta ${voltios(estado.ruido)} al azar.`,
        partes: enOrden(estado.tramos).map((numero) => `tramo-${numero}`),
        relaciones: [],
      };
    case 'receptor':
      return {
        id,
        padre: null,
        nombre: 'Receptor',
        valor: decirSimbolos(recibido(estado)),
        explicacion: `Lo que leería quien recogiera el mensaje aquí. Coinciden ${cuantasBien(estado)} de ${estado.mensaje.length} cifras.`,
        partes: [],
        relaciones: [],
      };
    default:
      return cifraOTramo(estado, id);
  }
}

function cifraOTramo(estado: Estado, id: string): PiezaViva | null {
  const [, clase, numero] = /^(cifra|tramo)-(\d+)$/u.exec(id) ?? [];
  if (clase === undefined) return null;
  return clase === 'cifra' ? cifra(estado, Number(numero)) : tramo(estado, Number(numero));
}

function contarCifras({ bien, total, puertas }: Extract<Suceso, { readonly tipo: 'cruza' }>): string {
  if (bien === total)
    return `Las ${total} cifras se siguen leyendo bien${puertas ? ', y la puerta del final las vuelve a escribir limpias' : ''}.`;
  const cuantas = bien === 0 ? 'no se lee bien ninguna' : `se ${bien === 1 ? 'lee' : 'leen'} bien ${bien}`;
  return `De las ${total} cifras ${cuantas}.${
    puertas ? ' La puerta del final no lo nota y escribe todas con su tensión entera.' : ''
  }`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-niveles-logicos',
  iniciar,
  reducir,
  siguiente: (estado) => (cruzados(estado) < estado.tramos ? { tipo: 'tramo' } : null),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'tramo':
        return cruzados(estado) < estado.tramos
          ? `El mensaje cruza el tramo ${cruzados(estado) + 1}`
          : 'El mensaje intenta seguir, pero ya no queda cable';
      case 'ruido':
        return `Pone el ruido en ${voltios(accion.mv)} por tramo`;
      case 'puertas':
        return accion.hay ? 'Pone una puerta al final de cada tramo' : 'Quita las puertas del cable';
    }
  },
  narrar: (suceso) => {
    if (suceso.tipo === 'no-procede') return { texto: suceso.motivo };
    if (suceso.tipo === 'cambia') return { texto: suceso.texto };
    return {
      texto: `El mensaje cruza el tramo ${suceso.tramo} de ${suceso.tramos}. ${contarCifras(suceso)}`,
      piezas: suceso.piezas,
    };
  },
  piezas: ({ mensaje }) => [
    'emisor',
    'cable',
    ...enOrden(mensaje.length).map((numero) => `cifra-${numero}`),
    'receptor',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'el ruido que cabe en el margen no pasa de una puerta',
      seCumple: (estado) =>
        ahora(estado).every(({ sale }, i) => sale === emitir(estado.niveles, estado.mensaje[i] ?? -1)),
      exigible: ({ sinReparar, peorRuido, niveles }) => !sinReparar && peorRuido <= margenDe(niveles),
    },
    {
      nombre: 'la tensión del cable nunca se sale de la alimentación',
      seCumple: ({ recorrido }) =>
        recorrido.flat().every(({ llega }) => llega >= 0 && llega <= TENSIONES.vdd),
    },
  ],
};
