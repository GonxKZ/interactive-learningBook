/**
 * Lo que queda debajo de otra cosa en la propia disposición de la página: el medidor pregunta al
 * navegador qué elemento hay encima en varios puntos de la tinta de cada texto y en el centro de cada
 * control. Lo fijo no entra aquí (su posición depende del desplazamiento): lo decide `fijos.ts`.
 */
import { union } from '../caja.ts';
import type { Defecto } from '../defectos.ts';
import { fragmento } from '../formato.ts';
import type { Instantanea } from '../instantanea.ts';
import { agrupar, implicado, nombre } from './comun.ts';

function textosTapados(instantanea: Instantanea): readonly Defecto[] {
  const casos = instantanea.tapados.flatMap((tapado) => {
    const trozo = instantanea.textos[tapado.trozo];
    return trozo === undefined ? [] : [{ ...tapado, trozo }];
  });
  return agrupar(casos, ({ trozo, tapa }) => `${trozo.elemento}:${tapa}`).flatMap((grupo) => {
    const [primero] = grupo;
    if (primero === undefined) return [];
    const puntos = grupo.reduce((suma, { puntos: p }) => suma + p, 0);
    const de = grupo.reduce((suma, { de: d }) => suma + d, 0);
    return [
      {
        clase: 'tapado',
        mensaje: `«${fragmento(primero.trozo.texto)}» queda debajo de ${nombre(instantanea, primero.tapa)} en ${puntos} de ${de} puntos`,
        implicados: [
          implicado(instantanea, primero.trozo.elemento, union(grupo.map(({ trozo }) => trozo.tinta))),
          implicado(instantanea, primero.tapa),
        ],
      },
    ];
  });
}

function controlesSinAlcance(instantanea: Instantanea): readonly Defecto[] {
  return instantanea.controles
    .filter(({ alcance, deshabilitado }) => alcance === null && !deshabilitado)
    .map(({ elemento, caja, tapadoPor }): Defecto => {
      const quien = nombre(instantanea, elemento);
      return tapadoPor === null
        ? {
            clase: 'tapado',
            mensaje: `${quien} no responde al puntero en su centro`,
            implicados: [implicado(instantanea, elemento, caja)],
          }
        : {
            clase: 'tapado',
            mensaje: `${quien} no se puede pulsar: en su centro responde ${nombre(instantanea, tapadoPor)}`,
            implicados: [implicado(instantanea, elemento, caja), implicado(instantanea, tapadoPor)],
          };
    });
}

export function tapados(instantanea: Instantanea): readonly Defecto[] {
  return [...textosTapados(instantanea), ...controlesSinAlcance(instantanea)];
}
