/** Cómo se cuenta cada mirada. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Suceso } from './motor.ts';
import { medida, NOMBRES, quedan } from './palabras.ts';
import type { Estado } from './simulacion.ts';
import { huecoDelante, loQueAvanza, sinMirar } from './trayecto.ts';
import type { Configuracion } from './trayecto.ts';

const CARA = { 1: 'la cara de delante', 2: 'la cara de detrás' } as const;
export const nombreDeCara = (cual: 1 | 2): string => CARA[cual];

/** Lo que tiene delante cuando no toca nada. */
export function dondeVa(configuracion: Configuracion, x: number): string {
  const hueco = huecoDelante(configuracion, x);
  if (hueco < 0) return 'Ha cruzado la cara de delante sin tocarla, y está entre las dos.';
  return `Hasta ${NOMBRES[configuracion.pared].pared} ${quedan(configuracion, hueco)}.`;
}

function texto({ lance, configuracion, x }: Suceso): string {
  const { cuerpo, pared, deLaPared, alOtroLado, delante } = NOMBRES[configuracion.pared];
  const m = (cuanto: number): string => medida(configuracion, cuanto);
  switch (lance.tipo) {
    case 'nada': {
      const suelto = sinMirar(configuracion, lance.avanza);
      const saltado = suelto > 0 ? ` Por el camino ${quedan(configuracion, suelto)} sin mirar.` : '';
      return `${cuerpo} avanza ${m(lance.avanza)} y no toca nada.${saltado} ${dondeVa(configuracion, x)}`;
    }
    case 'cara':
      return `${cuerpo} avanza ${m(lance.avanza)} y toca ${CARA[lance.cual]} ${deLaPared}. Ahí se para.`;
    case 'dentro':
      return `${cuerpo} avanza ${m(lance.avanza)} y aparece metida en ${pared}. Para sacarla por arriba hay que moverla ${m(lance.porDelante)}, y por abajo, ${m(lance.porDetras)}.`;
    case 'sacado':
      return `Se la saca por donde menos hay que moverla. Son ${m(lance.cuanto)} hacia ${lance.detras ? 'abajo' : 'arriba'}, y se queda ${lance.detras ? alOtroLado : delante}.`;
    case 'frenado':
      return `${cuerpo} iba a avanzar ${m(lance.queria)}, y hasta ${pared} solo ${quedan(configuracion, lance.avanza)}. Avanza eso y se queda apoyada.`;
    case 'pasado':
      return `${cuerpo} avanza ${m(lance.avanza)} y ya está ${alOtroLado}. Nunca se la ha visto tocándo${configuracion.pared === 'maciza' ? 'lo' : 'la'}.`;
    case 'nada-que-hacer':
      return `${cuerpo} ya no avanza más.`;
  }
}

export const narrar = (suceso: Suceso): Narracion => ({
  texto: texto(suceso),
  piezas:
    suceso.lance.tipo === 'sacado' || suceso.lance.tipo === 'nada-que-hacer'
      ? ['cuerpo']
      : ['cuerpo', `mirada/${suceso.mirada}`],
});

export function describir({ configuracion, fase }: Estado): string {
  const { deLaPared } = NOMBRES[configuracion.pared];
  if (fase.tipo === 'dentro') return `Sacarla ${deLaPared} por el lado más corto`;
  if (fase.tipo !== 'vuela') return 'Ya no avanza más';
  const cuanto = medida(configuracion, loQueAvanza(configuracion));
  return configuracion.remedio === 'especulativo'
    ? `Avanzar ${cuanto}, o el hueco si es menor`
    : `Avanzar ${cuanto} y mirar`;
}
