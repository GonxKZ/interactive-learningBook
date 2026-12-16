import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { RESORTES } from '#dominio/fisica/resorte.ts';
import type { EN_SU_SITIO, Movil, Postura } from '#ui/movimiento/movil.ts';
import { abrirConModulos } from './modulos.ts';

declare global {
  interface Window {
    /** Lo que deja listo `preparar` en la página. */
    prueba: {
      readonly elemento: HTMLElement;
      readonly Movil: typeof Movil;
      readonly EN_SU_SITIO: typeof EN_SU_SITIO;
      readonly RESORTES: typeof RESORTES;
      /** Lo que está pintando Chrome en este instante. */
      readonly ver: () => Postura;
      /** Salta a un instante del movimiento en curso: así no importa a cuántos hercios vaya la pantalla. */
      readonly ponerEn: (milisegundos: number) => void;
    };
  }
}

async function preparar(pagina: Page): Promise<void> {
  await abrirConModulos(pagina, '<div id="pieza" style="width: 40px; height: 40px"></div>');
  await pagina.evaluate(async () => {
    const [movil, resorte] = await Promise.all([
      import('#ui/movimiento/movil.ts'),
      import('#dominio/fisica/resorte.ts'),
    ]);
    const elemento = document.querySelector<HTMLElement>('#pieza');
    if (elemento === null) throw new Error('Falta la pieza');
    window.prueba = {
      ...movil,
      ...resorte,
      elemento,
      ver: () => {
        const { translate, scale, opacity } = getComputedStyle(elemento);
        const [x = 0, y = 0] = translate === 'none' ? [] : translate.split(' ').map(Number.parseFloat);
        const escala = scale === 'none' ? 1 : Number.parseFloat(scale);
        return { x, y, escala, opacidad: Number(opacity) };
      },
      ponerEn: (milisegundos) => {
        for (const animacion of elemento.getAnimations()) animacion.currentTime = milisegundos;
      },
    };
  });
}

const LEJOS: Postura = { x: 800, y: -300, escala: 0.4, opacidad: 0 };

test.beforeEach(async ({ page }) => {
  await preparar(page);
});

for (const nombre of ['respuesta', 'desplazamiento', 'inercia'] as const) {
  test(`al interrumpir un movimiento de ${nombre} no hay salto ni frenazo`, async ({ page }) => {
    const medidas = await page.evaluate(
      ([lejos, cual]) => {
        const { Movil, EN_SU_SITIO, RESORTES, elemento, ver, ponerEn } = window.prueba;
        const movil = new Movil(elemento);
        return Array.from({ length: 120 }, (_, i) => {
          movil.fijar(EN_SU_SITIO);
          void movil.hacia(lejos, { resorte: RESORTES[cual] });
          ponerEn(1 + i * 3.7);
          const antes = { ...ver(), velocidad: movil.velocidad.x, dice: movil.postura.x };
          void movil.hacia({ x: 120, y: 40, escala: 1, opacidad: 1 });
          return { antes, despues: { ...ver(), velocidad: movil.velocidad.x } };
        });
      },
      [LEJOS, nombre] as const,
    );
    for (const { antes, despues } of medidas) {
      expect(antes.dice).toBeCloseTo(antes.x, 2);
      expect(despues.x).toBeCloseTo(antes.x, 2);
      expect(despues.y).toBeCloseTo(antes.y, 2);
      expect(despues.escala).toBeCloseTo(antes.escala, 4);
      expect(despues.opacidad).toBeCloseTo(antes.opacidad, 4);
      expect(despues.velocidad).toBeCloseTo(antes.velocidad, 2);
    }
    // Y la prueba mira de verdad un movimiento: en algún momento iba deprisa y estaba a medio camino.
    expect(Math.max(...medidas.map(({ antes }) => antes.velocidad))).toBeGreaterThan(1000);
    expect(medidas.some(({ antes }) => antes.x > 200 && antes.x < 600)).toBe(true);
  });
}

test('la velocidad que dice llevar es la que se ve', async ({ page }) => {
  const [dicha, vista] = await page.evaluate((lejos) => {
    const { Movil, elemento, ver, ponerEn } = window.prueba;
    const movil = new Movil(elemento);
    void movil.hacia(lejos);
    ponerEn(80);
    const dicha = movil.velocidad.x;
    ponerEn(60);
    const antes = ver().x;
    ponerEn(100);
    return [dicha, (ver().x - antes) / 0.04];
  }, LEJOS);
  expect(vista / dicha).toBeCloseTo(1, 1);
});

test('la velocidad del dedo manda al soltar, y una que no es un número se ignora', async ({ page }) => {
  const [conImpulso, sinImpulso] = await page.evaluate(() => {
    const { Movil, elemento } = window.prueba;
    const movil = new Movil(elemento);
    void movil.hacia({ x: 100 }, { velocidad: { x: 2400 } });
    const conImpulso = movil.velocidad.x;
    movil.fijar({ x: 0 });
    void movil.hacia({ x: 100 }, { velocidad: { x: Number.NaN, y: Number.POSITIVE_INFINITY } });
    return [conImpulso, { ...movil.velocidad }];
  });
  expect(conImpulso).toBeCloseTo(2400, 6);
  expect(sinImpulso).toMatchObject({ x: 0, y: 0 });
});

test('llega, cumple la promesa y no deja rastro en el elemento', async ({ page }) => {
  const final = await page.evaluate(async (lejos) => {
    const { Movil, EN_SU_SITIO, elemento, ver } = window.prueba;
    elemento.removeAttribute('style');
    const movil = new Movil(elemento);
    await movil.hacia(lejos);
    const llegada = ver();
    const interrumpida = movil.hacia({ x: -50 });
    await Promise.all([movil.hacia(EN_SU_SITIO), interrumpida]);
    return { llegada, estilo: elemento.style.cssText, vivas: elemento.getAnimations().length };
  }, LEJOS);
  expect(final.llegada).toEqual(LEJOS);
  expect(final.estilo).toBe('');
  expect(final.vivas).toBe(0);
});

test('solo toca lo que cambia, y la escala nunca se vuelve negativa', async ({ page }) => {
  const { propiedades, menor } = await page.evaluate(() => {
    const { Movil, RESORTES, elemento, ver, ponerEn } = window.prueba;
    const movil = new Movil(elemento);
    void movil.hacia({ escala: 0 }, { resorte: RESORTES.inercia, velocidad: { escala: -6 } });
    const [animacion] = elemento.getAnimations();
    const efecto = animacion?.effect;
    const fotogramas = efecto instanceof KeyframeEffect ? efecto.getKeyframes() : [];
    const escalas = Array.from({ length: 200 }, (_, i) => {
      ponerEn(i * 4);
      return ver().escala;
    });
    return { propiedades: Object.keys(fotogramas[0] ?? {}), menor: Math.min(...escalas) };
  });
  expect(propiedades).toContain('scale');
  expect(propiedades).not.toContain('translate');
  expect(propiedades).not.toContain('opacity');
  expect(menor).toBe(0);
});

test('un destino que no es un número es un error, y el elemento se queda como estaba', async ({ page }) => {
  const resultado = await page.evaluate(async () => {
    const { Movil, elemento } = window.prueba;
    const movil = new Movil(elemento, { x: 12 });
    const error = await movil.hacia({ y: Number.NaN }).then(
      () => 'ninguno',
      (motivo: unknown) => String(motivo),
    );
    return { error, postura: movil.postura };
  });
  expect(resultado.error).toContain('Postura no válida: y vale NaN');
  expect(resultado.postura).toMatchObject({ x: 12, y: 0 });
});

test.describe('con movimiento reducido', () => {
  test('nada se desplaza, y la opacidad cambia sin saltos ni animaciones acumuladas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const medidas = await page.evaluate((lejos) => {
      const { Movil, elemento, ver, ponerEn } = window.prueba;
      const movil = new Movil(elemento);
      return Array.from({ length: 10 }, (_, i) => {
        const antes = ver().opacidad;
        void movil.hacia(i % 2 === 0 ? lejos : { x: 0, y: 0, escala: 1, opacidad: 1 });
        const salto = Math.abs(ver().opacidad - antes);
        const { x } = ver();
        ponerEn(70);
        const dice = movil.postura.opacidad;
        return { salto, x, dice, opacidad: ver().opacidad, vivas: elemento.getAnimations().length };
      });
    }, LEJOS);
    for (const [i, { salto, x, dice, opacidad, vivas }] of medidas.entries()) {
      expect(salto).toBeLessThan(1e-3);
      expect(x).toBe(i % 2 === 0 ? LEJOS.x : 0);
      expect(dice).toBeCloseTo(opacidad, 4);
      expect(vivas).toBe(1);
    }
    expect(medidas.some(({ opacidad }) => opacidad > 0.1 && opacidad < 0.9)).toBe(true);
  });

  test('si se pide con algo en marcha, llega en el acto', async ({ page }) => {
    await page.evaluate((lejos) => {
      const { Movil, RESORTES, elemento } = window.prueba;
      void new Movil(elemento).hacia(lejos, { resorte: RESORTES.inercia });
      for (const animacion of elemento.getAnimations()) animacion.pause();
    }, LEJOS);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => page.evaluate(() => window.prueba.elemento.getAnimations().length)).toBe(0);
    expect(await page.evaluate(() => window.prueba.ver())).toEqual(LEJOS);
  });
});
