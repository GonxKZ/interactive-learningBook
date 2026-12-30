/**
 * El diario del lector: lo que hace se escribe en el acto en `localStorage`, y se borra cuando IndexedDB lo
 * tiene. Cada apunte va en su propia clave, para que dos pestañas no se pisen.
 */
import type { Apunte, Diario } from '#aplicacion/progreso/diario.ts';

const PREFIJO = 'estratos:pendiente:';
const claveDe = ({ clase, elemento }: Apunte): string => `${PREFIJO}${clase}:${elemento}`;

function leer(texto: string | null): unknown {
  try {
    return texto === null ? null : JSON.parse(texto);
  } catch {
    return null;
  }
}

/** `abrir` da la caja en cada uso: con las cookies cerradas, solo nombrar `localStorage` ya falla. */
export function crearDiario(abrir: () => Storage): Diario {
  function conCaja<T>(hacer: (caja: Storage) => T, siNoDeja: T): T {
    try {
      return hacer(abrir());
    } catch {
      return siNoDeja;
    }
  }
  const claves = (caja: Storage): readonly string[] =>
    Array.from({ length: caja.length }, (_, i) => caja.key(i) ?? '').filter((clave) =>
      clave.startsWith(PREFIJO),
    );
  return {
    sirve: () =>
      conCaja((caja) => {
        caja.setItem(PREFIJO, '');
        caja.removeItem(PREFIJO);
        return true;
      }, false),
    apuntar: (apunte) =>
      conCaja((caja) => {
        caja.setItem(claveDe(apunte), JSON.stringify(apunte));
        return true;
      }, false),
    tachar: (apunte) => {
      conCaja((caja) => {
        const clave = claveDe(apunte);
        if (caja.getItem(clave) === JSON.stringify(apunte)) caja.removeItem(clave);
      }, undefined);
    },
    pendientes: () => conCaja((caja) => claves(caja).map((clave) => leer(caja.getItem(clave))), []),
    vaciar: () => {
      conCaja((caja) => {
        for (const clave of claves(caja)) caja.removeItem(clave);
      }, undefined);
    },
  };
}
