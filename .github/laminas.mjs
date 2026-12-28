// Fotografía láminas desde donde las ve quien lee: con las cámaras que calcula el libro, no con la del montaje. Lo hizo lab10.
//   laminas.mjs <puerto> <carpeta> lam-una lam-otra …
// De cada una saca `<id>-libro.png` (en el papel, despiezada y los pasos, en el libro abierto), `<id>-piezas.png` (cada
// pieza, tal como se ve al tocarla) y `<id>-telefono.png`. Lo llama laminas.sh.
import { createRequire } from 'node:module';
import { mkdirSync, realpathSync } from 'node:fs';
const taller = (process.env.TALLER ?? process.cwd()) + '/';
const { chromium } = createRequire(taller + 'package.json')('@playwright/test');
const sharp = createRequire(realpathSync(taller + 'node_modules/astro/package.json'))('sharp');
const [, , puerto, salida, ...pedidas] = process.argv;
const ids = pedidas.filter((x) => !x.startsWith('--'));
const solo = pedidas.find((x) => x.startsWith('--solo='))?.slice(7).split(',') ?? ['libro', 'piezas', 'telefono', 'oscuro'];
mkdirSync(salida, { recursive: true });
const PAGINA = `<!doctype html><html lang="es" data-volumen="7"><head><meta charset="utf-8"><style>
body{background:var(--papel);color:var(--tinta);margin:0;font:18px/1.55 "Estratos Texto",serif}figure{margin:0;width:100vw;height:100vh}</style></head>
<body><figure id="lamina"></figure><script type="module">
import '/src/ui/estilo/letra.css';
import '/src/ui/estilo/tokens.css';
const id = new URLSearchParams(location.search).get('id'), tamano = new URLSearchParams(location.search).get('tamano');
try {
  const [{ leerMontaje }, { abrirMotor }, { planoDe }, { aSuTamano, conPoses, vistaDe }, { PAPELES }, { SE_QUITA }, { niveles }] = await Promise.all([
    import('/src/domain/libro/estados.ts'), import('/src/ui/motor/motor.ts'), import('/src/domain/libro/plano.ts'), import('/src/domain/libro/recorrido.ts'),
    import('/src/domain/libro/estampas.ts'), import('/src/domain/libro/legible.ts'), import('/src/domain/montaje/montaje.ts')]);
  await Promise.all(['600 16px "Estratos Interfaz"', '400 16px "Estratos Código"'].map((letra) => document.fonts.load(letra)));
  const modulo = await import('/contenido/laminas/' + id + '/montaje.ts');
  const lamina = (await import('/contenido/laminas/' + id + '/lamina.ts')).default;
  let guion = null; try { guion = (await import('/contenido/laminas/' + id + '/guion.ts')).guion ?? null; } catch { /* no lo lleva */ }
  const dibujo = leerMontaje(modulo, lamina.recorridos);
  const plano = guion ?? planoDe(lamina, dibujo);
  const punto = innerHeight / PAPELES[tamano].alto;
  const [, ...deDentro] = niveles(dibujo.enReposo).map(({ pose }) => pose);
  const poses = [plano.reposo[tamano], ...deDentro];
  const deCaso = (caso) => { const suyo = plano.casos[caso]; return aSuTamano(suyo.paradas ?? suyo, tamano, punto); };
  const hilo = aSuTamano(plano.paradas, tamano, punto);
  const motor = abrirMotor();
  if (!motor) throw new Error('No hay motor en este navegador');
  const escena = motor.montar(document.querySelector('#lamina'), conPoses(dibujo.enReposo, poses), { margen: 0 });
  const ver = ({ caso, paso, pieza, foco = 0 }) => {
    const [montaje, paradas] = caso === undefined ? [dibujo.enReposo, hilo] : [dibujo.enElPaso(caso, paso), deCaso(caso)];
    const vista = paso === undefined ? { hondura: 0, despieces: poses.map(() => 0), poses } : vistaDe(paso, paradas, poses);
    escena.poner(conPoses(montaje, vista.poses), 'de-golpe');
    escena.fijar({ levanta: 1, materia: 1, sombra: 1, foco, hondura: vista.hondura, letraMinima: SE_QUITA });
    vista.despieces.forEach((despiece, nivel) => escena.fijar({ nivel, despiece, corte: niveles(montaje)[nivel]?.corte?.parte ?? 0 }));
    escena.destacar(pieza ? [pieza] : []);
  };
  Object.assign(globalThis, { motor, ver, listo: true,
    tomas: { casos: (lamina.recorridos ?? []).flatMap(({ id: caso, pasos }) => pasos.map(({ pieza }, paso) => ({ nombre: caso + ' ' + (paso + 1) + ' · ' + pieza, caso, paso, pieza }))),
      piezas: hilo.map(({ pieza }, paso) => ({ nombre: (paso + 1) + ' · ' + pieza, paso, pieza, foco: paso > 0 ? 0.35 : 0 })) } });
} catch (error) { globalThis.fallo = String(error?.stack ?? error); }
</script></body></html>`;
const navegador = await chromium.launch({ channel: 'chrome', args: (process.env.CHROME_ARGS ?? '--enable-gpu --use-angle=gl --ignore-gpu-blocklist').split(' ') });
let mal = 0;
const dice = (...que) => { mal++; console.log(...que); };
const rotulo = (texto, ancho) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="22"><rect width="100%" height="100%" fill="#fff"/><text x="6" y="16" font-family="sans-serif" font-size="13" fill="#000">${texto.replace(/[<&]/gu, '')}</text></svg>`);
const MARCOS = { ancho: [1108, 324], estrecho: [340, 323] };
async function pagina(id, tamano, tema) {
  const [width, height] = MARCOS[tamano];
  const p = await navegador.newPage({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: tema });
  // Sin tarjeta gráfica, el libro se queda con la estampa. Aquí hay que dejar que el motor pinte con el procesador, como en
  // `conElProcesador` de `pruebas/navegador/modulos.ts`.
  if (/swiftshader/u.test(process.env.CHROME_ARGS ?? '')) await p.addInitScript(() => {
    const pedir = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (tipo, opciones) { return pedir.call(this, tipo, { ...opciones, failIfMajorPerformanceCaveat: false }); };
    const extension = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (cual) { return cual === 'WEBGL_debug_renderer_info' ? null : extension.call(this, cual); };
    // SwiftShader toma la profundidad de cada muestra al otro lado del centro del píxel, y las paredes que se ven de canto se
    // comen la letra que tienen encima. Con una muestra por píxel acierta, y los bordes los alisan las imágenes que se suman.
    const reservar = WebGL2RenderingContext.prototype.renderbufferStorageMultisample;
    WebGL2RenderingContext.prototype.renderbufferStorageMultisample = function (donde, cuatro, ...lienzo) { return reservar.call(this, donde, 0, ...lienzo); };
  });
  await p.routeWebSocket(/./u, () => {});
  await p.route('**/taller/como-en-el-libro/**', (ruta) => ruta.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGINA }));
  p.on('console', (m) => { if (m.type() === 'error' && !/guion\.ts|404/u.test(m.text())) dice(id, tema, m.text().slice(0, 300)); });
  p.on('pageerror', (e) => dice(id, 'página:', String(e).slice(0, 400)));
  await p.goto(`http://127.0.0.1:${puerto}/taller/como-en-el-libro/?id=${id}&tamano=${tamano}`, { timeout: 90000 });
  await p.waitForFunction(() => 'listo' in globalThis || 'fallo' in globalThis, null, { timeout: 90000 });
  const fallo = await p.evaluate(() => globalThis.fallo);
  if (fallo !== undefined) { dice(id, fallo); await p.close(); return null; }
  return p;
}
async function toma(p, id, que) {
  await p.evaluate((t) => globalThis.ver(t), que);
  await p.waitForFunction(() => globalThis.motor.enReposo, null, { timeout: 60000 }).catch(() => dice(id, 'no llega al reposo:', que.nombre));
  return { nombre: que.nombre, foto: await p.screenshot() };
}
async function hoja(nombre, tomas, [ancho, alto], porFila, porHoja) {
  const [w, h] = [ancho + 6, alto + 28];
  for (let n = 0; n * porHoja < tomas.length; n++) {
    const suyas = tomas.slice(n * porHoja, (n + 1) * porHoja), columnas = Math.min(porFila, suyas.length);
    await sharp({ create: { width: columnas * w, height: Math.ceil(suyas.length / columnas) * h, channels: 3, background: '#ddd' } })
      .composite(suyas.flatMap(({ nombre: suyo, foto }, i) => { const left = (i % columnas) * w, top = Math.floor(i / columnas) * h; return [{ input: rotulo(suyo, ancho), left, top }, { input: foto, left, top: top + 22 }]; }))
      .png().toFile(`${salida}/${nombre}${n === 0 ? '' : `-${n + 1}`}.png`);
  }
}
async function una(id) {
  const claro = solo.some((x) => x === 'libro' || x === 'piezas') ? await pagina(id, 'ancho', 'light') : null;
  if (claro !== null) {
    const { casos, piezas } = await claro.evaluate(() => globalThis.tomas);
    if (solo.includes('libro')) {
      const tomas = [await toma(claro, id, { nombre: 'en el papel' })];
      for (const que of casos) tomas.push(await toma(claro, id, que));
      if (solo.includes('oscuro')) { const oscuro = await pagina(id, 'ancho', 'dark'); if (oscuro) { tomas.push(await toma(oscuro, id, { nombre: 'oscuro' })); if (casos[0]) tomas.push(await toma(oscuro, id, casos[Math.floor(casos.length / 2)])); await oscuro.close(); } }
      await hoja(`${id}-libro`, tomas, MARCOS.ancho, 2, 12);
    }
    if (solo.includes('piezas')) { const tomas = []; for (const que of piezas) tomas.push(await toma(claro, id, que)); await hoja(`${id}-piezas`, tomas, MARCOS.ancho, 2, 12); }
    await claro.close();
  }
  if (solo.includes('telefono')) {
    const movil = await pagina(id, 'estrecho', 'light');
    if (movil) {
      const { casos, piezas } = await movil.evaluate(() => globalThis.tomas);
      const tomas = [await toma(movil, id, { nombre: 'en el papel' })];
      for (const que of [...casos, ...piezas.slice(1).map((x) => ({ ...x, nombre: `pieza ${x.nombre}` }))]) tomas.push(await toma(movil, id, que));
      await hoja(`${id}-telefono`, tomas, MARCOS.estrecho, 6, 30);
      await movil.close();
    }
  }
  console.log(`${id}: hecha`);
}
const cola = [...ids];
await Promise.all(Array.from({ length: Math.min(2, ids.length) }, async () => { for (let id = cola.shift(); id !== undefined; id = cola.shift()) await una(id).catch((e) => { console.log('otra vez', id, String(e).slice(0, 200)); return una(id); }).catch((e) => dice(id, String(e).slice(0, 300))); }));
await navegador.close(); console.log(`hojas en ${salida}, ${mal} avisos`); process.exit(mal ? 1 : 0);
