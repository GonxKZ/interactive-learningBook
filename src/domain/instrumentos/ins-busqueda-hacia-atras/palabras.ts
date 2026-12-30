/** Cómo se cuenta cada letra que se lee, antes de leerla y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';

export const enFilas = (cuantas: number): string => `${cuantas} ${cuantas === 1 ? 'fila' : 'filas'}`;

export function describir(_: Accion, { patron, leidas }: Estado): string {
  const letra = patron.at(-1 - leidas);
  if (letra === undefined || leidas >= patron.length) return 'Seguir leyendo el patrón';
  return leidas === 0 ? `Leer la última letra, la ${letra}` : `Leer la ${letra} que hay delante`;
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'lee': {
      const { letra, trozo, desde, hasta, saltos, acaba } = hecho;
      if (saltos.length === 0) {
        const nada = `En esas filas no hay ninguna ${letra} en L, así que «${trozo}» no está en el texto.`;
        return acaba ? nada : `${nada} No hace falta seguir leyendo.`;
      }
      const quedan = `Las filas que empiezan por «${trozo}» van de la ${desde} a la ${hasta - 1}.`;
      const una = `La fila que empieza por «${trozo}» es la ${desde}.`;
      const fin = acaba
        ? ` El patrón está ${saltos.length === 1 ? 'una vez' : `${saltos.length} veces`}.`
        : '';
      return `${saltos.length === 1 ? una : quedan}${fin}`;
    }
    case 'no-esta':
      return `En el texto no hay ninguna ${hecho.letra}, y no hay nada que buscar.`;
    case 'acabado':
      return 'La búsqueda ya ha acabado.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
