/**
 * La máquina de Turing como mesa: da un paso, y el lector puede coger el lápiz y escribir en la cinta. El
 * estado es el de `maquina.ts`, que es la configuración completa de Turing más lo que se sabe del final.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Ejecucion, Maquina, Orden } from './maquina.ts';
import { darPaso, defectosDeTabla, empezar, escribir, mirar, SE_PARA } from './maquina.ts';
import { conSigno, loQueHay, loQueManda } from './palabras.ts';
import { aLaVista, examinar, filaQueToca, idDeCasilla } from './piezas.ts';

export type Accion =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'escribir'; readonly casilla: number; readonly simbolo: string };

export type Suceso =
  | { readonly tipo: 'sigue'; readonly fila: number; readonly orden: Orden; readonly casilla: number }
  | { readonly tipo: 'sin-fila'; readonly estado: string; readonly casilla: number; readonly lee: string }
  | { readonly tipo: 'se-para'; readonly pasos: number }
  | { readonly tipo: 'se-repite'; readonly desde: number; readonly cada: number }
  | { readonly tipo: 'escrita' | 'ya-estaba'; readonly casilla: number; readonly simbolo: string }
  | { readonly tipo: 'lejos' | 'media-casilla'; readonly casilla: number }
  | { readonly tipo: 'no-cabe' | 'ya-parada' };

const UN_SIMBOLO = /^[\p{L}\p{N} ]$/u;

interface Reducido {
  readonly estado: Ejecucion;
  readonly sucesos: readonly Suceso[];
}

function avanzar(ejecucion: Ejecucion): Reducido {
  const { cabeza: casilla, cinta, maquina } = ejecucion;
  const estado = darPaso(ejecucion);
  const { fin, ultima, paso } = estado;
  const orden = maquina.tabla[ultima ?? -1];
  if (orden === undefined || paso === ejecucion.paso) {
    return {
      estado,
      sucesos: [{ tipo: 'sin-fila', estado: ejecucion.estado, casilla, lee: mirar(cinta, casilla) }],
    };
  }
  const sigue: Suceso = { tipo: 'sigue', fila: (ultima ?? 0) + 1, orden, casilla };
  if (fin?.tipo === 'se-para') return { estado, sucesos: [sigue, { tipo: 'se-para', pasos: paso }] };
  return {
    estado,
    sucesos:
      fin === null ? [sigue] : [sigue, { tipo: 'se-repite', desde: fin.desde, cada: fin.hasta - fin.desde }],
  };
}

function escribirAMano(ejecucion: Ejecucion, casilla: number, simbolo: string): Reducido {
  const nada = (suceso: Suceso): Reducido => ({ estado: ejecucion, sucesos: [suceso] });
  const { cinta, cabeza, estado, paso } = ejecucion;
  if (!UN_SIMBOLO.test(simbolo)) return nada({ tipo: 'no-cabe' });
  if (!Number.isInteger(casilla)) return nada({ tipo: 'media-casilla', casilla });
  const [primera, ultima] = aLaVista(ejecucion);
  if (casilla < primera || casilla > ultima) return nada({ tipo: 'lejos', casilla });
  if (mirar(cinta, casilla) === simbolo) return nada({ tipo: 'ya-estaba', casilla, simbolo });
  const nueva = escribir(cinta, casilla, simbolo);
  return {
    estado: {
      ...ejecucion,
      cinta: nueva,
      // Si se paró porque lo decía su tabla, parada se queda.
      fin: estado === SE_PARA ? ejecucion.fin : null,
      foto: { paso, estado, cabeza, cinta: nueva },
    },
    sucesos: [{ tipo: 'escrita', casilla, simbolo }],
  };
}

export const motor: Motor<Maquina, Ejecucion, Accion, Suceso> = {
  id: 'ins-maquina-de-turing',
  iniciar: empezar,
  reducir: (ejecucion, accion) => {
    if (accion.tipo === 'escribir') return escribirAMano(ejecucion, accion.casilla, accion.simbolo);
    return ejecucion.fin === null
      ? avanzar(ejecucion)
      : { estado: ejecucion, sucesos: [{ tipo: 'ya-parada' }] };
  },
  siguiente: ({ fin }) => (fin === null ? { tipo: 'paso' } : null),
  describir: (accion, ejecucion) => {
    if (accion.tipo === 'escribir') {
      const { casilla, simbolo } = accion;
      if (!Number.isInteger(casilla)) return 'Se escribe en una casilla que no existe';
      if (!UN_SIMBOLO.test(simbolo)) return 'Se escribe algo que no cabe en una casilla';
      return simbolo === ' '
        ? `Se borra la casilla ${conSigno(casilla)}`
        : `Se escribe ${simbolo} en la casilla ${conSigno(casilla)}`;
    }
    const fila = filaQueToca(ejecucion);
    return fila === null ? 'No hay ninguna fila que seguir' : `Sigue la fila ${fila + 1} de la tabla`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'sigue': {
        const { casilla, fila, orden } = suceso;
        return {
          texto: `En el estado ${orden.estado} lee la casilla ${conSigno(casilla)}, que ${loQueHay(orden.lee)}. La fila ${fila} dice que ${loQueManda(orden, 'que-haga')}.`,
          piezas: [idDeCasilla(casilla), 'cabeza', idDeCasilla(casilla + orden.mueve)],
        };
      }
      case 'sin-fila': {
        const { estado, casilla, lee } = suceso;
        return {
          texto: `En el estado ${estado} lee la casilla ${conSigno(casilla)}, que ${loQueHay(lee)}. No hay ninguna fila para eso, así que se para.`,
          piezas: ['cabeza'],
        };
      }
      case 'se-para':
        return {
          texto: `Se ha parado después de ${suceso.pasos === 1 ? '1 paso' : `${suceso.pasos} pasos`}.`,
        };
      case 'se-repite':
        return {
          texto: `Estado, cabeza y cinta están igual que en el paso ${suceso.desde}. Desde aquí repetirá lo mismo cada ${suceso.cada} pasos y no se parará nunca.`,
        };
      case 'escrita':
        return { texto: `Ahora la casilla ${conSigno(suceso.casilla)} ${loQueHay(suceso.simbolo)}.` };
      case 'ya-estaba':
        return { texto: `La casilla ${conSigno(suceso.casilla)} ya estaba así.` };
      case 'lejos':
        return { texto: `La casilla ${conSigno(suceso.casilla)} queda fuera de lo que se ve aquí.` };
      case 'media-casilla':
        return { texto: 'No hay medias casillas.' };
      case 'no-cabe':
        return { texto: 'En una casilla cabe un solo símbolo, una letra o una cifra.' };
      case 'ya-parada':
        return { texto: 'La máquina ya se ha parado.' };
    }
  },
  piezas: () => ['cinta', 'tabla'],
  examinar,
  invariantes: [
    {
      nombre: 'en cada paso la cabeza se mueve una sola casilla',
      seCumple: ({ maquina, cabeza, paso }) => {
        const lejos = Math.abs(cabeza - (maquina.cabeza ?? 0));
        return lejos <= paso && (paso - lejos) % 2 === 0;
      },
    },
    {
      nombre: 'para cada estado y cada símbolo hay como mucho una fila',
      seCumple: ({ maquina }) =>
        !defectosDeTabla(maquina.tabla).some((defecto) => defecto.startsWith('Las filas')),
    },
  ],
};
