/** Lo que se escribe en los ajustes, o la frase que dice qué está mal. */
import { TOPES } from '#dominio/instrumentos/ins-tabla-dinamica/motor.ts';
import type { Cosa } from '#dominio/instrumentos/ins-tabla-dinamica/problemas.ts';

interface Mal {
  readonly error: string;
}

export function leerPalabra(escrito: string): string | Mal {
  const palabra = escrito.trim().normalize('NFC').toLowerCase();
  return /^\p{L}+$/u.test(palabra) && Array.from(palabra).length <= TOPES.letras
    ? palabra
    : { error: `Escribe una palabra de una a ${TOPES.letras} letras.` };
}

const enteros = (escrito: string, menor: number): readonly number[] | null => {
  const trozos = escrito.trim().split(/[\s,]+/u);
  return trozos.every((trozo) => /^\d{1,2}$/u.test(trozo) && Number(trozo) >= menor)
    ? trozos.map(Number)
    : null;
};

export function leerNumeros(escrito: string): readonly number[] | Mal {
  const numeros = enteros(escrito, 0);
  return numeros !== null && numeros.length <= TOPES.numeros
    ? numeros
    : { error: `Escribe de uno a ${TOPES.numeros} números, del 0 al ${TOPES.mayor}.` };
}

export function leerCosas(escrito: string): readonly Cosa[] | Mal {
  const cosas = escrito
    .split('\n')
    .filter((renglon) => renglon.trim() !== '')
    .map((renglon) => enteros(renglon, 1));
  const buenas = cosas.flatMap((cosa) => {
    const [pesa, vale, ...sobra] = cosa ?? [];
    return pesa !== undefined && vale !== undefined && sobra.length === 0 ? [{ pesa, vale }] : [];
  });
  return buenas.length === cosas.length && buenas.length > 0 && buenas.length <= TOPES.cosas
    ? buenas
    : {
        error: `Escribe de una a ${TOPES.cosas} cosas, con dos números del 1 al ${TOPES.mayor} en cada renglón.`,
      };
}
