import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { avisos, callados, GRANO, granosDe, punteroDe } from './estado.ts';
import type { Estado } from './estado.ts';
import { idDeGrano, idDePuntero } from './narracion.ts';

export const piezas = (): readonly IdPieza[] => ['memoria', 'punteros', 'cuenta'];

function examinarGrano(estado: Estado, id: string, cual: number): PiezaViva | null {
  const grano = estado.granos[cual];
  if (grano === undefined) return null;
  const desde = cual * GRANO;
  return {
    id,
    padre: 'memoria',
    nombre: `Grano ${cual + 1}`,
    valor: `etiqueta ${grano.etiqueta}, ${grano.dueno === null ? 'libre' : `de ${grano.dueno}`}`,
    explicacion: `Los bytes del ${desde} al ${desde + GRANO - 1}. Comparten una sola etiqueta de cuatro bits, que no ocupa ninguno de los 16.`,
    partes: [],
    relaciones: [],
    termino: 'etiquetado-de-memoria',
  };
}

function examinarPuntero(estado: Estado, id: string, nombre: string): PiezaViva | null {
  const puntero = punteroDe(estado, nombre);
  if (puntero === undefined) return null;
  const relaciones: readonly RelacionViva[] = granosDe(puntero).map((grano) => ({
    tipo: 'apunta',
    hacia: idDeGrano(grano),
    explicacion:
      estado.granos[grano]?.etiqueta === puntero.etiqueta
        ? 'Las dos etiquetas coinciden, así que el procesador le deja pasar.'
        : 'Las etiquetas no coinciden. Si lo usa, el procesador avisa.',
  }));
  const estadoDelBloque = puntero.vivo ? '' : ', liberado';
  return {
    id,
    padre: 'punteros',
    nombre: `Puntero ${nombre}`,
    valor: `etiqueta ${puntero.etiqueta}, ${puntero.bytes} bytes desde el grano ${puntero.grano + 1}${estadoDelBloque}`,
    explicacion: puntero.vivo
      ? 'Lleva la etiqueta en cuatro bits de arriba que la dirección no necesita.'
      : 'Su bloque ya se liberó. El puntero no se ha enterado y conserva la etiqueta que le dieron.',
    partes: [],
    relaciones,
    termino: 'puntero-etiquetado',
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'memoria': {
      const ocupados = estado.granos.filter(({ dueno }) => dueno !== null).length;
      return {
        id,
        padre: null,
        nombre: 'La memoria',
        valor: `${ocupados} de ${estado.granos.length} granos ocupados`,
        explicacion: '128 bytes en granos de 16. Un bloque ocupa siempre granos enteros.',
        partes: estado.granos.map((_, grano) => idDeGrano(grano)),
        relaciones: [],
        termino: 'etiquetado-de-memoria',
      };
    }
    case 'punteros': {
      const nombres = estado.punteros.map(({ nombre }) => nombre);
      return {
        id,
        padre: null,
        nombre: 'Los punteros',
        valor: nombres.length === 0 ? 'ninguno' : nombres.join(', '),
        explicacion: 'Los que ha dado `malloc`, también los de los bloques que ya se liberaron.',
        partes: nombres.map(idDePuntero),
        relaciones: [],
      };
    }
    case 'cuenta':
      return {
        id,
        padre: null,
        nombre: 'Los usos equivocados',
        valor: `${avisos(estado)} con aviso, ${callados(estado)} sin él`,
        explicacion:
          'Cuántas veces se ha usado un byte que no era del bloque, o un bloque ya liberado, y qué ha hecho el procesador.',
        partes: [],
        relaciones: [],
      };
    default: {
      const grano = /^memoria\/grano-(\d)$/u.exec(id)?.[1];
      if (grano !== undefined) return examinarGrano(estado, id, Number(grano) - 1);
      const puntero = /^punteros\/([a-h])$/u.exec(id)?.[1];
      return puntero === undefined ? null : examinarPuntero(estado, id, puntero.toUpperCase());
    }
  }
}
