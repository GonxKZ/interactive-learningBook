/** Los letreros de las láminas de la pantalla: una ficha recostada, que se lee desde donde se mira la mesa. */
import { caja, letra, medidaDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

export const conComa = (numero: number, decimales = 2): string =>
  String(Number(numero.toFixed(decimales)))
    .replace('.', ',')
    .replace('-', '−');

/** Un letrero recostado que mira a quien lee. `en` es donde se apoya, que es su borde de abajo. */
const RECOSTADO = 56;
const EN_RADIANES = (RECOSTADO * Math.PI) / 180;
export function cartel(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  impresos: readonly (readonly [texto: string, cuerpo: number])[],
  { ancho: comoPoco = 0, ...mas }: Mas & { readonly ancho?: number } = {},
): Solido {
  const altos = impresos.map(([, cuerpo]) => cuerpo * 1.25);
  const fondo = altos.reduce((suma, alto) => suma + alto, 0.3);
  const ancho = Math.max(
    comoPoco,
    ...impresos.map(([texto, cuerpo]) => medidaDe({ renglones: [texto], cuerpo })[0] - 0.7 * cuerpo),
  );
  let va = -fondo / 2 + 0.15;
  const letras = impresos.flatMap(([texto, cuerpo], i) => {
    const alto = altos[i] ?? 0;
    va += alto;
    return texto === '' ? [] : [letra(texto, cuerpo, [0, va - alto / 2])];
  });
  return caja(
    id,
    pieza,
    [x, y + (Math.sin(EN_RADIANES) * fondo) / 2, z - (Math.cos(EN_RADIANES) * fondo) / 2],
    [ancho, 0.1, fondo],
    'papel',
    { giro: [RECOSTADO, 0, 0], impresos: letras, ...mas },
  );
}
