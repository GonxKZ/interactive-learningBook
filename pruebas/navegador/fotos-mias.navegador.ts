import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import type { Browser } from '@playwright/test';
import { ARGUMENTOS_DE_CHROME, auditarCondicion } from '../../herramientas/auditoria/navegador/auditar.ts';
import { condiciones } from '../../herramientas/auditoria/nucleo/condiciones.ts';
import { elegirRepresentativos } from '../../src/ui/laboratorio/revision/elegir.ts';
import { abrirElLibro, laminasQueNoCaben } from '../laboratorio/en-el-libro.ts';
import { abrirHojas, dibujadas } from '../laboratorio/hojas.ts';
import { abrirComoPagina, dibujosFueraDePagina, momentoDeCada, pesoDeCadaMomento } from '../laboratorio/medidas-de-hoja.ts';

const MESAS: readonly string[] = ['ins-ensamblador-de-dos-pasadas', 'ins-analisis-de-niveles-fortran', 'ins-threaded-code-de-b', ];
const quePasa = ['fotos', 'pagina', 'libro', 'auditoria'];
const VENTANAS = [
  { ancho: 320, alto: 568, letra: 100 },
  { ancho: 390, alto: 844, letra: 100 },
  { ancho: 1366, alto: 768, letra: 100 },
  { ancho: 390, alto: 844, letra: 200 },
] as const;
const CONDICIONES = condiciones({ modo: 'completo', solo: ['320-claro', '320-claro-texto-200', '768-oscuro', '1280-claro', 'impresion-claro'] }).map((una) => ({ ...una, contraste: ['320-claro', '768-oscuro'].includes(una.nombre) }));
test.use({ launchOptions: { args: [...ARGUMENTOS_DE_CHROME] } });

async function auditar(browser: Browser, origen: string, pagina: string): Promise<readonly string[]> {
  const todos: string[] = [];
  for (const condicion of CONDICIONES) {
    const { defectos } = await auditarCondicion(browser, pagina, condicion, { origen, excepciones: [], maximoDeRecortes: 0 });
    const suya = await browser.newPage();
    await suya.goto(`${origen}${pagina}`);
    const vistos = new Map<string, number>();
    for (const { clase, mensaje, implicados } of defectos) {
      if (clase === 'salto' || (condicion.impresion && (clase === 'blanco-pequeno' || clase === 'blancos-juntos'))) continue;
      const clave = `${clase} ${mensaje.replace(/\d+/gu, '#').slice(0, 60)}`;
      vistos.set(clave, (vistos.get(clave) ?? 0) + 1);
      if ((vistos.get(clave) ?? 0) > 2) continue;
      const donde = (await suya.evaluate(momentoDeCada, implicados.map(({ selector }) => selector))).filter((uno) => uno !== null);
      todos.push(`${condicion.nombre} · ${clase} · ${donde.join(' y ')}: ${mensaje}`);
    }
    await suya.close();
  }
  return todos;
}

for (const quiere of MESAS)
test(`fotos de ${quiere}`, async ({ browser }, info) => {
  test.setTimeout(600_000);
  const salida = info.outputDir;
  mkdirSync(salida, { recursive: true });
  const mesa = dibujadas.find((id) => id === quiere);
  if (mesa === undefined) throw new Error(`no está ${quiere}`);
  const hojas = await abrirHojas();
  const dice: string[] = [];
  // «elige»: los mismos momentos que mira la prueba de verdad.
  let suyos: readonly number[] = [];
  {
    const { origen, pagina } = await hojas.dibujar(mesa);
    const enTelefono = await browser.newPage();
    await abrirComoPagina(enTelefono, `${origen}${pagina}`, { ancho: 310, alto: 480 });
    const enPantalla = await enTelefono.evaluate(pesoDeCadaMomento);
    await enTelefono.emulateMedia({ media: 'print' });
    const enPapel = await enTelefono.evaluate(pesoDeCadaMomento);
    await enTelefono.close();
    suyos = elegirRepresentativos(
      enPantalla.map((peso, lugar) => ({ ...peso, lugar, papel: enPapel[lugar]?.rareza ?? 0 })),
      16,
      ({ texto }) => texto,
      ({ rareza }) => rareza,
      ({ papel }) => papel,
    ).map(({ lugar }) => lugar);
    console.log(`momentos: ${suyos.join(',')}`);
  }
  const algunos = await hojas.dibujar(mesa, new Set(suyos));
  const libro = await hojas.ponerEnElLibro(mesa);
  const trabajos: Promise<unknown>[] = [];
  if (quePasa.includes('fotos'))
    trabajos.push(
      (async () => {
        for (const [tema, width] of [['light', 516], ['dark', 342], ['light', 272]] as const) {
          const hoja = await browser.newPage({ viewport: { width, height: 700 }, colorScheme: tema });
          await hoja.goto(`${algunos.origen}${algunos.pagina}`);
          await hoja.evaluate(() => document.fonts.ready.then(() => undefined));
          await hoja.screenshot({ path: `${salida}/hoja-${width}.png`, fullPage: true });
          await hoja.close();
        }
      })(),
    );
  if (quePasa.includes('pagina'))
    trabajos.push(
      (async () => {
        const todas = await hojas.dibujar(mesa);
        const pagina = await browser.newPage();
        for (const caja of [{ ancho: 516, alto: 670 }, { ancho: 310, alto: 480 }]) {
          await abrirComoPagina(pagina, `${todas.origen}${todas.pagina}`, caja);
          dice.push(...(await pagina.evaluate(dibujosFueraDePagina)).slice(0, 8).map((uno) => `página de ${caja.ancho} · ${uno}`));
        }
        await pagina.close();
      })(),
    );
  if (quePasa.includes('libro'))
    trabajos.push(
      (async () => {
        for (const ventana of VENTANAS) {
          const pagina = await browser.newPage({ colorScheme: ventana.ancho === 390 && ventana.letra === 100 ? 'dark' : 'light' });
          await abrirElLibro(pagina, `${libro.origen}${libro.pagina}`, ventana);
          dice.push(...(await pagina.evaluate(laminasQueNoCaben)).map((uno) => `libro ${ventana.ancho}${ventana.letra === 200 ? ' al 200 %' : ''} · ${uno}`));
          const bancos = await pagina.locator('.banco').count();
          for (let cual = 0; cual < bancos; cual += 1) {
            const id = await pagina.locator('.banco').nth(cual).locator('.banco__hoja').first().evaluate((e, k) => (e.id ||= `foto-${k}`), cual);
            await pagina.evaluate((h) => { location.hash = h; }, id);
            await pagina.waitForTimeout(500);
            await pagina.screenshot({ path: `${salida}/libro-${ventana.ancho}${ventana.letra === 200 ? '-al-doble' : ''}-${cual}.png` });
          }
          await pagina.close();
        }
      })(),
    );
  if (quePasa.includes('auditoria')) trabajos.push(auditar(browser, algunos.origen, algunos.pagina).then((suyos) => dice.push(...suyos)));
  await Promise.all(trabajos);
  await hojas.cerrar();
  writeFileSync(`${salida}/defectos.txt`, dice.join('\n'));
  writeFileSync(`${salida}/mesa.txt`, quiere);
  console.log(dice.length === 0 ? `${quiere}: SIN DEFECTOS` : dice.map((uno) => `${quiere} · ${uno.slice(0, 330)}`).join('\n'));
  // Solo se suben las carpetas de lo que falla.
  throw new Error('hechas');
});
