import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { bibliotecaArbitraria } from './_pruebas/arbitrarias.ts';
import { explorarIngenuo } from './_pruebas/referencia.ts';
import { compactar } from './catalogo.ts';
import type { CatalogoCompacto } from './catalogo.ts';
import { explorar } from './explorar.ts';
import { ORDENES } from './filtro.ts';
import type { Filtro } from './filtro.ts';
import { indexar } from './indice.ts';

/** Un filtro que tiene sentido para este catálogo, con alguna opción que no existe y textos que encuentran algo. */
function filtroPara(catalogo: CatalogoCompacto): fc.Arbitrary<Filtro> {
  const elegidas = (opciones: readonly { readonly clave: string }[]) =>
    fc.subarray([...opciones.map(({ clave }) => clave), 'no-existe'], {
      maxLength: Math.min(3, opciones.length + 1),
    });
  const palabras = catalogo.obras.titulos.flatMap((titulo) => titulo.split(' '));
  const texto = fc.oneof(
    fc.constant(''),
    fc
      .array(fc.constantFrom(...palabras, 'stenstrom', 'NAPIERALA', '19', 'zzz', ' '), { maxLength: 3 })
      .map((p) => p.join(' ')),
  );
  const { desde, hasta } = catalogo.anios;
  return fc.record({
    texto,
    selecciones: fc.record({
      carpeta: elegidas(catalogo.opciones.carpeta),
      tipo: elegidas(catalogo.opciones.tipo),
      nivel: elegidas(catalogo.opciones.nivel),
      acceso: elegidas(catalogo.opciones.acceso),
      licencia: elegidas(catalogo.opciones.licencia),
      tema: elegidas(catalogo.opciones.tema),
      ruta: elegidas(catalogo.opciones.ruta),
      capitulo: elegidas(catalogo.opciones.capitulo),
    }),
    anios: fc.option(
      fc.record({
        desde: fc.integer({ min: desde - 5, max: hasta + 5 }),
        hasta: fc.integer({ min: desde - 5, max: hasta + 5 }),
      }),
    ),
    orden: fc.constantFrom(...ORDENES),
  });
}

const catalogoYFiltros = bibliotecaArbitraria
  .map(compactar)
  .chain((catalogo) =>
    fc.tuple(fc.constant(catalogo), fc.array(filtroPara(catalogo), { minLength: 1, maxLength: 8 })),
  );

describe('leyes del explorador', () => {
  test.prop([catalogoYFiltros])('da lo mismo que recorrer las obras una a una', ([catalogo, filtros]) => {
    const indice = indexar(catalogo);
    for (const filtro of filtros) {
      const resultado = explorar(indice, filtro);
      const esperado = explorarIngenuo(catalogo, filtro);
      expect([...resultado.obras]).toEqual(esperado.obras);
      expect(resultado.recuentos).toEqual(esperado.recuentos);
      expect(resultado.porAnio).toEqual(esperado.porAnio);
      expect(resultado.sinCadaCondicion).toEqual(esperado.sinCadaCondicion);
    }
  });

  test.prop([catalogoYFiltros])(
    'lo que se cuenta al lado de una opción es lo que sale al pulsarla',
    ([catalogo, filtros]) => {
      const indice = indexar(catalogo);
      for (const filtro of filtros) {
        const { recuentos } = explorar(indice, filtro);
        for (const [indiceDeOpcion, opcion] of catalogo.opciones.tipo.entries()) {
          const pulsado: Filtro = {
            ...filtro,
            selecciones: {
              ...filtro.selecciones,
              tipo: filtro.selecciones.tipo.includes(opcion.clave)
                ? filtro.selecciones.tipo.filter((clave) => clave !== opcion.clave)
                : [...filtro.selecciones.tipo, opcion.clave],
            },
          };
          expect(explorar(indice, pulsado).obras).toHaveLength(
            recuentos.tipo[indiceDeOpcion]?.quedarian ?? -1,
          );
        }
      }
    },
  );
});
