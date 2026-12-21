/** Convierte las medidas de los píxeles (`pixeles.ts`) en defectos de contraste y de texto que no se ve. */
import { area, union } from '../caja.ts';
import { contrasteExigido } from '../color.ts';
import type { Defecto } from '../defectos.ts';
import { cifra, fragmento, hexadecimal } from '../formato.ts';
import type { Instantanea } from '../instantanea.ts';
import type { MedidaDeContraste } from '../pixeles.ts';
import { agrupar, implicado } from './comun.ts';

/** Por debajo de esto un signo (un punto, una coma) puede no dejar píxeles distintos del fondo. */
const TINTA_MINIMA = 4;
/** Lo que el redondeo de los colores a 8 bits puede mover una razón. */
const HOLGURA = 0.005;

export function contrastes(
  instantanea: Instantanea,
  medidas: readonly MedidaDeContraste[],
  /** Trozos de los que ya se sabe qué los tapa: no hace falta decir además que no se ven. */
  yaTapados: ReadonlySet<number>,
): readonly Defecto[] {
  const casos = medidas.flatMap((medida) => {
    const trozo = instantanea.textos[medida.indice];
    return trozo === undefined || trozo.deshabilitado ? [] : [{ medida, trozo }];
  });

  const invisibles = casos.filter(
    ({ medida, trozo }) =>
      medida.pixeles === 0 && !yaTapados.has(medida.indice) && area(trozo.tinta) >= TINTA_MINIMA,
  );
  const flojos = casos
    .filter(({ medida }) => medida.pixeles > 0)
    .map((caso) => ({ ...caso, exigido: contrasteExigido(caso.trozo.tamano, caso.trozo.negrita) }))
    .filter(({ medida, exigido }) => medida.contraste < exigido - HOLGURA);

  return [
    ...agrupar(invisibles, ({ trozo }) => String(trozo.elemento)).flatMap((grupo): Defecto[] => {
      const [primero] = grupo;
      if (primero === undefined) return [];
      return [
        {
          clase: 'invisible',
          mensaje: `«${fragmento(primero.trozo.texto)}» no se ve: no deja ni un píxel en la captura. Algo lo tapa o tiene el color de su fondo`,
          implicados: [
            implicado(instantanea, primero.trozo.elemento, union(grupo.map(({ trozo }) => trozo.tinta))),
          ],
        },
      ];
    }),
    ...agrupar(flojos, ({ trozo }) => String(trozo.elemento)).flatMap((grupo): Defecto[] => {
      const peor = grupo.reduce((a, b) =>
        b.medida.contraste / b.exigido < a.medida.contraste / a.exigido ? b : a,
      );
      const { medida, trozo, exigido } = peor;
      const medido = medida.medido ? ', medido en los píxeles: el color declarado no es el que se ve' : '';
      return [
        {
          clase: 'contraste',
          mensaje: `«${fragmento(trozo.texto)}» tiene un contraste de ${cifra(medida.contraste, 2)}:1 (mínimo ${cifra(exigido)}:1): ${hexadecimal(medida.texto)} sobre ${hexadecimal(medida.fondo)}${medido}`,
          implicados: [implicado(instantanea, trozo.elemento, union(grupo.map(({ trozo: t }) => t.tinta)))],
        },
      ];
    }),
  ];
}
