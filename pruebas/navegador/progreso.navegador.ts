/**
 * El progreso de la página en Chrome, con los módulos tal como los carga una página de verdad: cada
 * `<script type="module">` se ejecuta aparte, y entre uno y otro el navegador atiende lo pendiente.
 */
import { expect, test } from '@playwright/test';
import type { AlmacenDeProgreso, Marca } from '#aplicacion/progreso/progreso.ts';
import { abrirConModulos } from './modulos.ts';

declare global {
  interface Window {
    /** Lo que ha pedido guardar un componente. */
    guardado: Promise<void>;
    /** El almacén que conecta la composición de la página. */
    real: AlmacenDeProgreso;
  }
}

const MARCA: Marca = { clase: 'marcador', elemento: 'termino:pila', cuando: 1 };

const COMPONENTE = `<script type="module">
  import { progreso } from '#ui/armazon/progreso.ts';
  window.guardado = progreso.guardar(${JSON.stringify(MARCA)});
</script>`;

const COMPOSICION = `<script type="module">
  import { conectarProgreso } from '#ui/armazon/progreso.ts';
  import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
  window.real = crearAlmacenEnMemoria();
  conectarProgreso(window.real);
</script>`;

test('lo que guarda un componente antes de que la página conecte el almacén llega al de verdad', async ({
  page,
}) => {
  await abrirConModulos(page, COMPONENTE + COMPOSICION);
  const marcas = await page.evaluate(async () => {
    await window.guardado;
    return window.real.todas();
  });
  expect(marcas).toEqual([MARCA]);
});

test('si la página no conecta ninguno, el componente no se queda esperando', async ({ page }) => {
  await abrirConModulos(page, COMPONENTE);
  const marcas = await page.evaluate(async () => {
    await window.guardado;
    const { progreso } = await import('#ui/armazon/progreso.ts');
    return progreso.todas();
  });
  expect(marcas).toEqual([MARCA]);
});
