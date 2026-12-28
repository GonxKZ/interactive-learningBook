/** Cómo se cuenta cada fila que se mira, antes de mirarla y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { porMirar } from './filas.ts';
import type { Fase } from './filas.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';

const EN_CUALES: Readonly<Record<Fase, string>> = {
  cualquiera: 'Mirar la de en medio',
  primera: 'Buscar la primera, mirando en medio de las de arriba',
  ultima: 'Buscar la última, mirando en medio de las de abajo',
};

export function describir(_: Accion, estado: Estado): string {
  const tramo = porMirar(estado);
  return tramo === null ? 'Seguir buscando' : EN_CUALES[tramo.fase];
}

function alMirar({ fase, final, patron, orden }: Hecho & { readonly tipo: 'mira' }): string {
  const hay = `En medio está «${final}»`;
  if (orden === 'antes') return `${hay}, que va antes que «${patron}». Sobran esa fila y las de arriba.`;
  if (orden === 'despues') return `${hay}, que va después que «${patron}». Sobran esa fila y las de abajo.`;
  switch (fase) {
    case 'cualquiera':
      return `${hay}, que empieza por «${patron}». Las demás que empiecen igual están pegadas a esa, por arriba o por abajo.`;
    case 'primera':
      return `${hay}, que también empieza por «${patron}». La primera es esa o está más arriba.`;
    case 'ultima':
      return `${hay}, que también empieza por «${patron}». La última es esa o está más abajo.`;
  }
}

const LISTA = new Intl.ListFormat('es');

function alAcabar({ patron, sitios }: Hecho & { readonly tipo: 'encuentra' }): string {
  const [unico, ...demas] = sitios;
  if (unico === undefined) return `Ya no queda ninguna, así que «${patron}» no está en el texto.`;
  if (demas.length === 0) return `El patrón «${patron}» está una vez, en el sitio ${unico} del texto.`;
  return `El patrón «${patron}» está ${sitios.length} veces, en los sitios ${LISTA.format(sitios.map(String))} del texto.`;
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'mira':
      return alMirar(hecho);
    case 'encuentra':
      return alAcabar(hecho);
    case 'acabado':
      return 'La búsqueda ya ha acabado.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
