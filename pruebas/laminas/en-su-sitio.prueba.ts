/**
 * Lo que se ve de cada lámina montada, en la página y levantada, sin salirse de su sitio. Se cuenta con los sólidos y
 * la cámara, que son los mismos en el grabado y en el motor: no hace falta un navegador.
 */
import { describe, expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { grabar } from '#dominio/grabado/grabar.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conSuMontaje } from '#dominio/libro/con-su-montaje.ts';
import { conPasoAdelante, fileteDe } from '#dominio/libro/encuadre.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import { nombresDeLaEstampa, PAPELES } from '#dominio/libro/estampas.ts';
import type { Tamano } from '#dominio/libro/estampas.ts';
import { bultosDe, loQueSeSale, masCerca, miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano, conPoses, impresa, vistaDe } from '#dominio/libro/recorrido.ts';
import type { Guion, Parada } from '#dominio/libro/recorrido.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});
const guiones = import.meta.glob<{ guion: Guion }>('/contenido/laminas/*/guion.ts', { eager: true });

function guionDe(ruta: string, lamina: Lamina, modulo: Exportado): Guion | null {
  const escrito = guiones[ruta.replace('montaje.ts', 'guion.ts')];
  if (escrito !== undefined) return escrito.guion;
  const dibujo = leerMontaje(modulo, lamina.recorridos);
  return dibujo === null ? null : conSuMontaje(planoDe(lamina, dibujo), dibujo);
}

const montadas = Object.entries(montajes).flatMap(([ruta, modulo]) => {
  const lamina = laminas[ruta.replace('montaje.ts', 'lamina.ts')];
  const guion = lamina === undefined ? null : guionDe(ruta, lamina, modulo);
  return lamina === undefined || guion === null ? [] : [{ id: lamina.id, lamina, guion }];
});

/** Lo que mide el sitio de una lámina levantada en cada ventana, en píxeles. Se comprueba en Chrome. */
const SITIOS: readonly { readonly ventana: string; readonly tamano: Tamano; readonly papel: Medidas }[] = [
  { ventana: '1366 × 768', tamano: 'ancho', papel: { ancho: 1108, alto: 331 } },
  { ventana: '1440 × 900', tamano: 'ancho', papel: { ancho: 1180, alto: 384 } },
  { ventana: '390 × 844', tamano: 'estrecho', papel: { ancho: 342, alto: 325 } },
];
interface Medidas {
  readonly ancho: number;
  readonly alto: number;
}
const TAMANOS: readonly Tamano[] = ['ancho', 'estrecho'];

/** Todo lo que se puede llegar a ver levantado: la lámina recién levantada, cada parada y cada paso de cada caso. */
function vistasDe({ guion }: (typeof montadas)[number], tamano: Tamano, alto: number) {
  const enReposo = guion.montajeEn(0);
  const [, ...dentro] = niveles(enReposo).map(({ pose }) => pose);
  const { poses } = impresa([guion.reposo[tamano], ...dentro]);
  const mirar = (de: readonly Parada[], montajeEn: (paso: number) => Montaje, caso: string) => {
    const paradas = aSuTamano(de, tamano, alto / PAPELES[tamano].alto);
    return paradas.map(({ pieza, nivel }, i) => {
      const { poses: suyas, despieces } = vistaDe(i, paradas, poses);
      return {
        cual: `${caso}${pieza}`,
        nivel,
        pose: suyas[0],
        despiece: despieces[0] ?? 0,
        montaje: montajeEn(i),
      };
    });
  };
  return [
    ...mirar(guion.paradas, () => enReposo, ''),
    ...Object.entries(guion.casos).flatMap(([caso, { paradas, montajeEn }]) =>
      mirar(paradas, montajeEn, `${caso}: `),
    ),
  ];
}

describe.each(montadas)('$id', (una) => {
  const { lamina, guion } = una;
  const nombreDe = (id: string): string => lamina.piezas.find((pieza) => pieza.id === id)?.nombre ?? id;

  test.each(TAMANOS)('impresa (%s), todo cabe en su papel y ningún nombre estropea el dibujo', (tamano) => {
    const papel = PAPELES[tamano];
    const mirada = miradaDe(camaraDeEstampa(guion.reposo[tamano], papel.ancho, papel.alto));
    expect(loQueSeSale(guion.montajeEn(0).solidos, 0, mirada, papel)).toBe(0);
    // Ni la línea pisa otra pieza o tacha lo que hay escrito, ni el nombre tapa nada.
    const nombres = nombresDeLaEstampa(guion, tamano, nombreDe);
    expect(nombres.filter(({ pisa, tapa, tacha }) => pisa + tapa + tacha > 0)).toEqual([]);
  });

  test('impresa, cada pieza que se nombra tiene su tinta', { timeout: 60_000 }, () => {
    const { ancho, alto } = PAPELES.ancho;
    const montaje = conPoses(guion.montajeEn(0), [guion.reposo.ancho]);
    const { svg, silueta } = grabar(montaje, { ancho, alto, titulo: lamina.titulo });
    const conTinta = new Set(
      [...svg.matchAll(/<g data-pieza="([^"]+)"[^>]*>(?=<(?:path|text|use))/g)].map(([, pieza]) => pieza),
    );
    const nombradas = nombresDeLaEstampa(guion, 'ancho', nombreDe).map(({ pieza }) => pieza);
    expect(nombradas.filter((pieza) => !conTinta.has(pieza))).toEqual([]);
    const fuera = silueta.filter(([x, y]) => x < 0 || y < 0 || x > ancho || y > alto);
    expect(fuera).toEqual([]);
  });

  test.each(SITIOS)('levantada en $ventana, o cabe en su sitio o lleva filete', ({ tamano, papel }) => {
    const aMedias = vistasDe(una, tamano, papel.alto).flatMap(({ cual, nivel, pose, despiece, montaje }) => {
      // Dentro de una pieza siempre hay filete.
      if (nivel > 0 || pose === undefined) return [];
      const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(pose), papel.ancho, papel.alto));
      const seSale = loQueSeSale(montaje.solidos, despiece, mirada, papel);
      const filete = fileteDe(seSale);
      return filete === 0 || filete === 1 ? [] : [`${cual} se sale ${seSale.toFixed(1)} px`];
    });
    expect(aMedias).toEqual([]);
  });

  test.each(TAMANOS)('impresa (%s), se levanta se toque donde se toque', (tamano) => {
    const { ancho, alto } = PAPELES[tamano];
    const mirada = miradaDe(camaraDeEstampa(guion.reposo[tamano], ancho, alto));
    const bultos = bultosDe(guion.montajeEn(0).solidos, 0, mirada);
    const toques = [0.15, 0.5, 0.85].flatMap((x) =>
      [0.15, 0.5, 0.85].map((y) => [x * ancho, y * alto] as const),
    );
    expect(toques.filter((donde) => masCerca(bultos, donde) === null)).toEqual([]);
  });
});
