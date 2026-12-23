/** Abre la lámina de un simulador con el sitio que tiene en una página del libro, y hace en ella lo que haría un lector. */
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/** El ancho de la ventana y lo que mide la caja de una página del libro en ella. */
export interface Medida {
  readonly ventana: number;
  readonly ancho: number;
  readonly alto: number;
}

const PORTATIL: Medida = { ventana: 1366, ancho: 486, alto: 561 };
export const PAGINAS: readonly Medida[] = [
  { ventana: 320, ancho: 270, alto: 410 },
  { ventana: 390, ancho: 340, alto: 686 },
  PORTATIL,
  { ventana: 1920, ancho: 694, alto: 833 },
];

/** La lámina de una escena, en marcha y sin su pregunta. */
export async function abrirLamina(
  pagina: Page,
  url: string,
  escena: string,
  { ventana, ancho, alto }: Medida = PORTATIL,
): Promise<Locator> {
  await pagina.setViewportSize({ width: ventana, height: 900 });
  await pagina.goto(url);
  await pagina.addStyleTag({
    content: `:root { --caja-alto: ${alto}px } main { inline-size: ${ancho}px !important; padding: 0 !important }`,
  });
  const lamina = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await lamina.scrollIntoViewIfNeeded();
  await expect(lamina).toHaveAttribute('data-viva', '', { timeout: 60_000 });
  const mirar = lamina.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if ((await mirar.count()) > 0) await mirar.click();
  return lamina;
}

export const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);

/** Las flechas mueven la línea de tiempo; `End` la lleva al último paso y `Home`, al principio. */
export async function pulsar(donde: Locator, tecla: string, veces = 1): Promise<void> {
  const tiempo = donde.getByRole('slider').last();
  await tiempo.focus();
  for (let vez = 0; vez < veces; vez += 1) await tiempo.press(tecla);
}

/** Al empezar, a los tres pasos y al final, cada dibujo mide lo mismo, cabe en la página y no se sale a lo ancho. */
export async function mideSiempreLoMismo(lamina: Locator, clase: string, alto: number): Promise<void> {
  const altos = async (): Promise<readonly number[]> =>
    lamina.locator(clase).evaluateAll((dibujos) =>
      dibujos.map((uno) => {
        if (uno.scrollWidth > uno.clientWidth) throw new Error('El dibujo se sale a lo ancho');
        return Math.round(uno.getBoundingClientRect().height);
      }),
    );
  const alEmpezar = await altos();
  expect(Math.max(...alEmpezar)).toBeLessThan(alto);
  await pulsar(lamina, 'ArrowRight', 3);
  expect(await altos()).toEqual(alEmpezar);
  await pulsar(lamina, 'End');
  expect(await altos()).toEqual(alEmpezar);
}
