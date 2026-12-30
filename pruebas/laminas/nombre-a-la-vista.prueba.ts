/**
 * El nombre de la pieza de la que se habla está siempre escrito, entero, sin taparla y sin que su línea pase por encima de
 * lo que hay escrito en el dibujo, en todos los pasos de todas las láminas y a cada ancho. Se cuenta con la misma cámara y
 * el mismo sitio que en la página: no hace falta un navegador.
 */
import { expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { aCuanto } from '#dominio/grabado/letra.ts';
import { conSuMontaje } from '#dominio/libro/con-su-montaje.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import { SE_QUITA, topeDe } from '#dominio/libro/legible.ts';
import { letrasALaVista } from '#dominio/libro/letras-a-la-vista.ts';
import { anclasDe, bultosDe, duenoDe, fueraDe, miradaDe, tachados } from '#dominio/libro/llamadas.ts';
import type { Ancla } from '#dominio/libro/llamadas.ts';
import { medidasDelNombre, nombrar, paginaDeNombres } from '#dominio/libro/nombrar.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano, vistaDe } from '#dominio/libro/recorrido.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import { ANCHOS } from './anchos.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});
const guiones = import.meta.glob<Guion>('/contenido/laminas/*/guion.ts', { eager: true, import: 'guion' });

/** Lo que puede tapar un nombre de su propia pieza: una esquina, y nunca lo que hay que mirar. */
const ESQUINA = 0.25;

/** Lo que está mal en cada paso, o nada. */
function defectos({ piezas }: Lamina, guion: Guion): readonly string[] {
  const nombres = new Map(piezas.map(({ id, nombre }) => [id, nombre.replaceAll('`', '')]));
  const [, ...deDentro] = niveles(guion.montajeEn(0)).map(({ pose }) => pose);
  return Object.entries({ 'el hilo': guion, ...guion.casos }).flatMap(([caso, trazado]) =>
    Object.entries(ANCHOS).flatMap(([ventana, { tamano, ancho, alto, letra }]) => {
      const paradas = aSuTamano(trazado.paradas, tamano, alto / PAPELES[tamano].alto);
      const pagina = paginaDeNombres({ ancho, alto }, tamano === 'ancho');
      return paradas.flatMap(({ pieza, nivel, ancla }, i) => {
        const { poses, despieces } = vistaDe(i, paradas, [guion.reposo[tamano], ...deDentro]);
        const [pose, despiece = 0] = [poses[nivel], despieces[nivel]];
        const { solidos = [] } = niveles(trazado.montajeEn(i))[nivel] ?? {};
        const donde = `${ventana} ${caso} ${String(i + 1)}: ${nombres.get(pieza) ?? pieza}`;
        if (pose === undefined) return [`${donde}, sin cámara`];
        const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(pose), ancho, alto));
        const bultos = bultosDe(solidos, despiece, mirada);
        const suyo = ancla === undefined ? null : mirada.proyector(ancla);
        const enLaPagina =
          suyo !== null && suyo.x >= 0 && suyo.y >= 0 && suyo.x <= ancho && suyo.y <= alto && suyo.fondo > 0;
        const letras = letrasALaVista(solidos, despiece, mirada, (mide, { solido, cual }) =>
          aCuanto(mide, topeDe(guion.topes, solido, cual), SE_QUITA),
        );
        const otras = (): readonly Ancla[] => anclasDe(pieza, solidos, despiece, mirada, fueraDe(letras));
        const anclas: readonly Ancla[] = enLaPagina
          ? [{ quien: duenoDe(pieza, [suyo.x, suyo.y], bultos), en: [suyo.x, suyo.y] }]
          : otras();
        const medidas = medidasDelNombre(nombres.get(pieza) ?? '', letra);
        const { caja, tapa, linea } = nombrar({ pieza, medidas, anclas, otras }, bultos, pagina, letras);
        const tacha = linea === null ? 0 : tachados(...linea, letras);
        const [x0, y0, x1, y1] = caja;
        return [
          x0 < 0 || y0 < 0 || x1 > ancho || y1 > alto ? `${donde}, se sale` : '',
          x1 - x0 < letra || y1 - y0 < letra ? `${donde}, no se escribe` : '',
          tapa > ESQUINA ? `${donde}, tapa el ${(tapa * 100).toFixed(0)} % de la suya` : '',
          tacha > 0 ? `${donde}, su línea tacha ${String(tacha)}` : '',
        ].filter(Boolean);
      });
    }),
  );
}

const montadas = Object.entries(montajes).flatMap(([ruta, modulo]) => {
  const lamina = laminas[ruta.replace('montaje.ts', 'lamina.ts')];
  if (lamina === undefined) return [];
  const escrito = guiones[ruta.replace('montaje.ts', 'guion.ts')];
  const dibujo = escrito === undefined ? leerMontaje(modulo, lamina.recorridos) : null;
  const guion = escrito ?? (dibujo === null ? null : () => conSuMontaje(planoDe(lamina, dibujo), dibujo));
  return guion === null ? [] : [{ id: lamina.id, lamina, guion }];
});

test('hay láminas que mirar', () => {
  expect(montadas.length).toBeGreaterThan(40);
});

test.each(montadas)('en $id, cada paso lleva escrito el nombre de su pieza', { timeout: 60_000 }, (una) => {
  const guion = typeof una.guion === 'function' ? una.guion() : una.guion;
  expect(defectos(una.lamina, guion)).toEqual([]);
});
