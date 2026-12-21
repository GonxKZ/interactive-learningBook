/**
 * Trazos de un dibujo que pasan por donde hay letras. El medidor toma muestras dentro de la tinta de
 * cada rótulo y pregunta a cada forma del SVG si ese punto cae en su trazo o en el borde de su relleno
 * (con la geometría real, no con su caja). Los rótulos con halo o con fondo propio no llegan aquí.
 */
import { union } from '../caja.ts';
import type { Defecto } from '../defectos.ts';
import { fragmento } from '../formato.ts';
import type { Cruce, Instantanea } from '../instantanea.ts';
import { agrupar, implicado, nombre } from './comun.ts';

/** Con una sola muestra puede ser el redondeo del borde de una letra. */
const MUESTRAS_MINIMAS = 2;

function frase(cruce: Cruce, dibujo: string, texto: string): string {
  if (cruce.parte === 'marcador') return `La punta de flecha de ${dibujo} toca ${texto}`;
  if (cruce.parte === 'trazo') {
    return cruce.posicion === 'debajo'
      ? `El trazo de ${dibujo} atraviesa ${texto}`
      : `El trazo de ${dibujo} pasa por encima de ${texto}`;
  }
  return cruce.posicion === 'debajo'
    ? `${texto} se sale del relleno de ${dibujo}: el borde lo cruza`
    : `${dibujo} tapa parte de ${texto}`;
}

export function cruces(instantanea: Instantanea): readonly Defecto[] {
  const casos = instantanea.cruces.flatMap((cruce) => {
    const trozo = instantanea.textos[cruce.trozo];
    return trozo === undefined ? [] : [{ cruce, trozo }];
  });
  return agrupar(
    casos,
    ({ cruce, trozo }) => `${trozo.elemento}:${cruce.dibujo}:${cruce.posicion}:${cruce.parte}`,
  ).flatMap((grupo) => {
    const [primero] = grupo;
    const muestras = grupo.reduce((suma, { cruce }) => suma + cruce.muestras, 0);
    if (primero === undefined || muestras < MUESTRAS_MINIMAS) return [];
    const texto = `«${fragmento(primero.trozo.texto)}»`;
    return [
      {
        clase: 'cruce',
        mensaje: frase(primero.cruce, nombre(instantanea, primero.cruce.dibujo), texto),
        implicados: [
          implicado(instantanea, primero.trozo.elemento, union(grupo.map(({ trozo }) => trozo.tinta))),
          implicado(instantanea, primero.cruce.dibujo),
        ],
      },
    ];
  });
}
