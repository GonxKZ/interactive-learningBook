/** Un letrero demasiado pequeño para leerse no se enseña. Con la cámara quieta, está o no está; en marcha, se apaga. */
import { expect, test } from '@playwright/test';
import { abrirConModulos, conElProcesador } from './modulos.ts';

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
test.describe.configure({ timeout: 120_000 });

interface Orden {
  readonly levanta: number;
  readonly enMarcha: boolean;
  readonly altura: number;
  /** Lo que se pide que mida como poco, en veces lo que mide esa letra. */
  readonly parte: number;
}
declare global {
  interface Window {
    /** Lo que mide la letra, en píxeles de la página, y la tinta que deja, de 0 a 255. */
    escribir: (orden: Orden) => { readonly mide: number; readonly tinta: number };
  }
}

const PAGINA = `
  <style>
    :root { --papel: #f8f6f1; --tinta: #1c1f26; --acento: #1d9e60; --tono: 155; color-scheme: light }
    body { margin: 0; background: var(--papel) }
    figure { margin: 0; width: 600px; height: 400px }
  </style>
  <figure id="lamina"></figure>
  <script type="module">
    import { abrirMotor } from '#ui/motor/motor.ts';
    import { tamanoDeLetra } from '#dominio/grabado/letra.ts';
    const motor = abrirMotor();
    const montaje = (texto, altura) => ({
      metros: 1e-3, pose: { mira: [0, 0, 0], distancia: 40, grados: 0, altura },
      solidos: [{ id: 'pieza', forma: 'caja', en: [0, -1, 0], mide: [12, 1, 8], material: 'papel',
        impresos: texto === '' ? [] : [{ texto, en: [0, 0], cuerpo: 2 }] }],
    });
    let escena = null;
    const puntos = (texto, { levanta, altura, enMarcha }, letraMinima) => {
      escena?.retirar();
      escena = motor.montar(document.querySelector('#lamina'), montaje(texto, altura));
      escena.fijar({ levanta, materia: 0, sombra: 0, letraMinima });
      // Una millonésima de grado: la cámara se mueve, y la imagen es la misma.
      escena.ir({ gira: 1e-6 });
      escena.avanzar(0.2);
      if (!enMarcha) escena.avanzar(0.2);
      escena.pintar({ muestras: 1 });
      const { gl } = motor;
      const datos = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, datos);
      return datos;
    };
    globalThis.escribir = ({ parte, ...como }) => {
      const nada = puntos('', como, 0);
      const [lejos, cerca] = [escena.enLienzo(0, [0, 0, -1]), escena.enLienzo(0, [0, 0, 1])];
      const mide = tamanoDeLetra(cerca.y - lejos.y);
      const escrito = puntos('███', como, mide * parte);
      return { mide, tinta: escrito.reduce((peor, x, i) => Math.max(peor, Math.abs(x - nada[i])), 0) };
    };
    document.body.dataset.listo = String(motor !== null);
  </script>`;

test.beforeEach(async ({ page }) => {
  await conElProcesador(page);
  await abrirConModulos(page, PAGINA);
  await expect(page.locator('body')).toHaveAttribute('data-listo', 'true');
});

// De frente y tumbada: cuenta lo que mide la letra tal como se ve.
for (const altura of [88, 30])
  test(`se enseña si mide lo que se pide, con la cámara a ${String(altura)} grados`, async ({ page }) => {
    const con = async (como: Pick<Orden, 'levanta' | 'enMarcha'>, parte: number): Promise<number> =>
      (await page.evaluate((orden) => window.escribir(orden), { ...como, altura, parte })).tinta;
    for (const levanta of [0, 1]) {
      const quieta = { levanta, enMarcha: false };
      const entera = await con(quieta, 0);
      expect(entera).toBeGreaterThan(150);
      expect(await con(quieta, 0.99)).toBe(entera);
      expect(await con(quieta, 1.01)).toBe(0);
      const enMarcha = { levanta, enMarcha: true };
      expect(await con(enMarcha, 0.99)).toBe(entera);
      const aMedias = await con(enMarcha, 1.03);
      expect(aMedias).toBeGreaterThan(entera * 0.2);
      expect(aMedias).toBeLessThan(entera * 0.8);
      expect(await con(enMarcha, 1.07)).toBe(0);
    }
  });
