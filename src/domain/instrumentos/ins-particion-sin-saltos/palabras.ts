/** Cómo se cuenta cada paso de una partición, antes de darlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';

export function describir(_: Accion, { manera, numeros, dedo, pivote }: Estado): string {
  if (manera === 'hoare') return 'Acercar los dos dedos hasta que se paren';
  const numero = numeros[dedo];
  return numero === undefined || dedo >= numeros.length - 1
    ? `Poner el ${pivote} detrás de los menores`
    : `Mirar el ${numero}`;
}

function alMirar(hecho: Hecho & { tipo: 'mira' }): string {
  const { numero, pivote, menor, apuesta, cambiaCon, siempre, menores } = hecho;
  if (siempre) {
    const cambia =
      cambiaCon === numero
        ? `El ${numero} se cambia consigo mismo.`
        : `El ${numero} y el ${String(cambiaCon)} se cambian, haga falta o no.`;
    return menor
      ? `${cambia} Es menor que ${pivote}, y la cuenta sube a ${menores}.`
      : `${cambia} No es menor que ${pivote}, y la cuenta se queda en ${menores}.`;
  }
  const que = !menor
    ? `El ${numero} no es menor que ${pivote}, y se queda donde está.`
    : cambiaCon === numero
      ? `El ${numero} es menor que ${pivote}, y ya está donde le toca.`
      : `El ${numero} es menor que ${pivote}, y se cambia con el ${String(cambiaCon)}.`;
  if (apuesta === null) return que;
  const adivino = `El adivino había apostado que ${apuesta ? 'sí' : 'no'} lo era`;
  return `${que} ${adivino}, ${apuesta === menor ? 'y acierta' : 'y falla'}.`;
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'mira':
      return alMirar(hecho);
    case 'coloca':
      return hecho.cambiaCon === hecho.pivote
        ? `El ${hecho.pivote} ya está en su sitio, con ${hecho.menores} menores a la izquierda.`
        : `El ${hecho.pivote} se cambia con el ${hecho.cambiaCon} y queda en su sitio, con ${hecho.menores} menores a la izquierda.`;
    case 'dedos':
      return hecho.quedan === null
        ? `Los dedos se paran en el ${hecho.izquierda} y en el ${hecho.derecha}. Cada uno está en el lado que no es, y al cambiarlos se arreglan los dos.`
        : `Los dedos se han cruzado, y ya está. A la izquierda quedan ${hecho.quedan} números.`;
    case 'acabado':
      return 'La lista ya está partida.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
