/**
 * Con esto se tomó captura.txt. Necesita Chrome y @playwright/test, y no se ejecuta con los demás:
 *
 *     node capturar.mjs <carpeta que tiene node_modules> > captura.txt
 *
 * Abre pagina.html tres veces, y en cada una le deja ver a Chrome un solo controlador de Vulkan: el de NVIDIA,
 * el de AMD y el que calcula en la CPU. En la CPU, Chrome usa SwiftShader, que lo lleva dentro. Recién abierto no
 * siempre encuentra la GPU, así que la página se vuelve a cargar hasta que sale.
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const { chromium } = createRequire(`${resolve(process.argv[2])}/`)('@playwright/test');
const AQUI = import.meta.dirname;
const TIPOS = { html: 'text/html', js: 'text/javascript', wgsl: 'text/plain' };
const servidor = createServer(async (peticion, respuesta) => {
  const nombre = peticion.url.slice(1).split('?')[0];
  const tipo = TIPOS[nombre.split('.').at(-1)];
  if (tipo === undefined || nombre.includes('/')) return respuesta.writeHead(404).end();
  respuesta.setHeader('content-type', `${tipo}; charset=utf-8`).end(await readFile(join(AQUI, nombre)));
}).listen(0);

const columnas = [];
for (const [controlador, pregunta] of [['nvidia', ''], ['radeon', ''], ['lvp', '?cpu']]) {
  const icd = `/usr/share/vulkan/icd.d/${controlador}_icd.json`;
  const navegador = await chromium.launch({
    channel: 'chrome',
    env: { ...process.env, VK_DRIVER_FILES: icd, VK_ICD_FILENAMES: icd },
    args: [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      '--ignore-gpu-blocklist',
      '--use-angle=vulkan',
      '--disable-vulkan-surface',
    ],
  });
  const pagina = await navegador.newPage();
  let filas = [];
  for (let vez = 0; vez < 10 && filas.length < 2; vez++) {
    await pagina.waitForTimeout(500);
    await pagina.goto(`http://localhost:${servidor.address().port}/pagina.html${pregunta}`);
    const tabla = pagina.locator('#tabla');
    await tabla.filter({ hasNotText: 'sumando' }).waitFor();
    filas = (await tabla.textContent()).split('\n').map((fila) => fila.split('\t'));
  }
  if (filas.length < 2) throw new Error(`${controlador}: ${filas.join()}`);
  columnas.push(filas);
  await navegador.close();
}
servidor.close();

for (const [i, [nombre]] of columnas[0].entries()) {
  const valores = columnas.map((columna) => columna[i][1].padStart(20)).join('');
  console.log(`${nombre.padEnd(18)}${valores}`.trimEnd());
}
