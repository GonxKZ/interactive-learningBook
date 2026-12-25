/**
 * Las fotos de un simulador, para mirarlo antes de darlo por bueno: algunos de sus momentos en una página, en un
 * teléfono, con la letra al doble y en oscuro, y una lámina dentro del libro. No comprueban nada, que de eso se encarga
 * `vistas.navegador.ts`, y solo salen si se dice dónde dejarlas:
 *
 *   FOTOS=/tmp/fotos pnpm navegador fotos.navegador --grep 'ins-turno:'
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import { ARGUMENTOS_DE_CHROME } from '../../herramientas/auditoria/navegador/auditar.ts';
import type { IdMotor } from '../../src/domain/compartido/identificadores.ts';
import { elegirRepresentativos } from '../../src/ui/laboratorio/revision/elegir.ts';
import { abrirElLibro } from '../laboratorio/en-el-libro.ts';
import { abrirHojas, dibujadas } from '../laboratorio/hojas.ts';
import type { Hojas } from '../laboratorio/hojas.ts';
import { abrirComoPagina, pesoDeCadaMomento } from '../laboratorio/medidas-de-hoja.ts';

const CARPETA = process.env['FOTOS'] ?? '';
const PAGINA = { ancho: 516, alto: 670 };
const TELEFONO = { ancho: 310, alto: 480 };
const PLAZO = 600_000;
/** Los que se ven bien juntos en una imagen. */
const MOMENTOS = 8;

interface Foto {
  readonly nombre: string;
  readonly png: Buffer;
}

async function fotografiar(pagina: Page, cuantas = MOMENTOS): Promise<readonly Foto[]> {
  const nombres = await pagina
    .locator('[data-momento]:visible')
    .evaluateAll((momentos) => momentos.map((momento) => momento.getAttribute('data-momento') ?? ''));
  const dibujos = pagina.locator('.banco__hoja:visible');
  const fotos: Foto[] = [];
  for (const [lugar, nombre] of nombres.slice(0, cuantas).entries()) {
    fotos.push({ nombre, png: await dibujos.nth(lugar).screenshot({ animations: 'disabled' }) });
  }
  return fotos;
}

/** Todas en una sola imagen, cada una con el nombre de su momento encima. */
async function juntar(browser: Browser, fotos: readonly Foto[], archivo: string): Promise<void> {
  const ANCHO = 2000;
  const mesa = await browser.newPage({ viewport: { width: ANCHO, height: 800 } });
  await mesa.setContent(`<style>
      body { display: grid; grid-template-columns: repeat(4, max-content); gap: 12px; inline-size: max-content;
        margin: 0; padding: 8px; background: #d8d4cc; color: #a00; font: 14px sans-serif }
      figure { margin: 0 } img { display: block }
      /* Un título largo se dobla: si ensanchara su columna, encogería todas las fotos. */
      figcaption { inline-size: 0; min-inline-size: 100% }
    </style>
    ${fotos.map(({ png }) => `<figure><figcaption></figcaption><img src="data:image/png;base64,${png.toString('base64')}"></figure>`).join('')}`);
  await mesa.locator('figcaption').evaluateAll(
    (pies, nombres) => {
      for (const [lugar, pie] of pies.entries()) pie.textContent = nombres[lugar] ?? '';
    },
    fotos.map(({ nombre }) => nombre),
  );
  await mesa.evaluate((ancho) => {
    document.body.style.zoom = String(Math.min(1, ancho / document.body.offsetWidth));
  }, ANCHO);
  await mesa.locator('body').screenshot({ path: archivo });
  await mesa.close();
}

/** Pasa las hojas del libro hasta la primera que tiene un dibujo. */
function irAlPrimerDibujo(): void {
  const paginas = document.querySelector('.paginas');
  const dibujo = document.querySelector('.banco__dibujo');
  if (paginas === null || dibujo === null) return;
  const estilo = getComputedStyle(paginas);
  const paso = parseFloat(estilo.columnWidth) + parseFloat(estilo.columnGap);
  const principio = paginas.getBoundingClientRect().left + parseFloat(estilo.paddingInlineStart);
  const desde = dibujo.getBoundingClientRect().left - principio + paginas.scrollLeft;
  paginas.scrollLeft = Math.floor(Math.round(desde / paso) / 2) * 2 * paso;
}

/** Los momentos en los que es más fácil que algo falle, puestos en su propia hoja. */
async function dibujarAlgunos(browser: Browser, hojas: Hojas, mesa: IdMotor): ReturnType<Hojas['dibujar']> {
  const { origen, pagina } = await hojas.dibujar(mesa);
  const enTelefono = await browser.newPage();
  await abrirComoPagina(enTelefono, `${origen}${pagina}`, TELEFONO);
  const momentos = (await enTelefono.evaluate(pesoDeCadaMomento)).map((peso, lugar) => ({ ...peso, lugar }));
  await enTelefono.close();
  const elegidos = elegirRepresentativos(
    momentos,
    MOMENTOS,
    ({ texto }) => texto,
    ({ rareza }) => rareza,
  );
  return hojas.dibujar(mesa, new Set(elegidos.map(({ lugar }) => lugar)));
}

if (CARPETA !== '') {
  let hojas: Hojas | undefined;
  test.use({ launchOptions: { args: [...ARGUMENTOS_DE_CHROME] } });
  test.describe.configure({ timeout: PLAZO });
  test.beforeAll(async () => {
    test.setTimeout(PLAZO);
    hojas = await abrirHojas();
    await mkdir(CARPETA, { recursive: true });
  });
  test.afterAll(async () => {
    await hojas?.cerrar();
  });

  for (const mesa of dibujadas) {
    test(`${mesa}: sus fotos`, async ({ browser }) => {
      if (hojas === undefined) throw new Error('El servidor de las hojas no ha arrancado');
      const archivo = (cual: string): string => join(CARPETA, `${mesa.replaceAll('/', '-')}-${cual}.png`);
      const algunos = await dibujarAlgunos(browser, hojas, mesa);
      const direccion = `${algunos.origen}${algunos.pagina}`;
      const libro = await hojas.ponerEnElLibro(mesa);
      const en = async (hacer: (pagina: Page) => Promise<void>, oscuro = false): Promise<void> => {
        const pagina = await browser.newPage({ colorScheme: oscuro ? 'dark' : 'light' });
        await hacer(pagina);
        await pagina.close();
      };
      await Promise.all([
        en(async (pagina) => {
          await abrirComoPagina(pagina, direccion, PAGINA);
          await juntar(browser, await fotografiar(pagina), archivo('hoja'));
        }),
        en(async (pagina) => {
          await abrirComoPagina(pagina, direccion, TELEFONO);
          await juntar(browser, await fotografiar(pagina), archivo('telefono'));
        }),
        en(async (pagina) => {
          await abrirElLibro(pagina, direccion, { ancho: 340, alto: 700, letra: 200 });
          await juntar(browser, await fotografiar(pagina, 4), archivo('letra-doble'));
        }),
        en(async (pagina) => {
          await abrirComoPagina(pagina, direccion, PAGINA);
          await juntar(browser, await fotografiar(pagina, 4), archivo('oscuro'));
        }, true),
        en(async (pagina) => {
          await abrirElLibro(pagina, `${libro.origen}${libro.pagina}`, {
            ancho: 1366,
            alto: 768,
            letra: 100,
          });
          await pagina.evaluate(irAlPrimerDibujo);
          await pagina.screenshot({ path: archivo('libro') });
        }),
      ]);
    });
  }
}
