/**
 * La letra impresa en las piezas se lee sobre cualquier material, de día y de noche. Se mide en la imagen, tal como sale
 * en pantalla: una vez con un borrón en lugar del texto, para saber de qué color es la tinta, y otra con el texto, para
 * compararla con lo que tiene alrededor.
 */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { MATERIALES } from '#dominio/montaje/montaje.ts';
import { abrirConModulos, conElProcesador } from './modulos.ts';

test.use({
  viewport: { width: 1200, height: 860 },
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
});
test.describe.configure({ timeout: 240_000 });

/** Lo que pide la norma de accesibilidad para un texto de tamaño corriente. */
const CONTRASTE = 4.5;

/** Cada material, más oscuro, como es, más claro y con el dato encima. */
const VARIANTES = [{ tono: -0.5 }, { tono: 0 }, { tono: 0.6 }, { tono: 0, luz: 1 }];
const TINTAS = ['tinta', 'claro', 'acento'] as const;
const COLUMNAS = 8;
const PIEZAS = MATERIALES.flatMap((material, i) =>
  VARIANTES.map((variante, j) => ({
    id: `${material} ${Object.entries(variante)
      .map((par) => par.join(' '))
      .join(', ')}`,
    material,
    ...variante,
    x: ((i % 4) * 2 + (j % 2) - (COLUMNAS - 1) / 2) * 3.6,
    z: (Math.floor(i / 4) * 2 + Math.floor(j / 2) - (COLUMNAS - 1) / 2) * 2.9,
  })),
);

const pagina = (tokens: string): string => `
  <style>
    ${tokens}
    body { margin: 0; background: var(--papel) }
    figure { margin: 0; width: 1200px; height: 860px }
  </style>
  <figure id="lamina" data-volumen="2"></figure>
  <script type="module">
    import { abrirMotor } from '#ui/motor/motor.ts';
    import { LUZ, ejesDe, enElMontaje } from '#dominio/montaje/camara.ts';
    const motor = abrirMotor();
    const pose = { mira: [0, 0, 0], distancia: 62, grados: -14, altura: 58 };
    const piezas = ${JSON.stringify(PIEZAS)};
    const tintas = ${JSON.stringify(TINTAS)};
    const sitio = (i) => (i - 1) * 0.76;
    // En el grabado, cada pieza con una luz de las que se usan. El dato va siempre encendido del todo.
    const montaje = (texto, { tapado, giro, luces }) => ({
      metros: 1e-3, pose,
      solidos: [
        ...piezas.map(({ id, material, tono, luz, x, z }, i) => ({
          id, pieza: id, forma: 'caja', en: [x, 0, z], giro: [giro, 0, 0], mide: [3.2, 0.6, 2.4], material, tono,
          luz: luces === undefined ? luz : luces[i % luces.length],
          impresos: texto === '' ? [] : tintas.map((tinta, i) => ({ texto, en: [0, sitio(i)], cuerpo: 0.72, tinta })),
        })),
        // Fuera de la imagen, entre la luz y las piezas.
        ...(tapado
          ? [{ id: 'techo', forma: 'caja', material: 'papel', mide: [46, 1, 46],
               en: enElMontaje(ejesDe(pose.grados, pose.altura), LUZ).map((x) => x * 34) }]
          : []),
      ],
    });
    let escena = null;
    const puntos = (texto, como, mandos, destacadas) => puntosDe(montaje(texto, como), mandos, destacadas);
    const puntosDe = (visto, mandos, destacadas, muestras = 4) => {
      escena?.retirar();
      escena = motor.montar(document.querySelector('#lamina'), visto);
      escena.fijar({ levanta: 1, materia: 1, sombra: 0, ...mandos });
      escena.destacar(destacadas);
      // El resalte entra poco a poco: en un segundo ha llegado.
      escena.avanzar(1);
      escena.pintar({ muestras });
      const { gl } = motor;
      const [ancho, alto] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      const datos = new Uint8Array(ancho * alto * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, ancho, alto, gl.RGBA, gl.UNSIGNED_BYTE, datos);
      return { datos, ancho, alto };
    };
    const lineal = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    const claridadEn = ({ datos }, i) =>
      0.2126 * lineal(datos[i] / 255) + 0.7152 * lineal(datos[i + 1] / 255) + 0.0722 * lineal(datos[i + 2] / 255);
    const contraste = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    // Un punto de la cara de arriba de una pieza, que puede estar inclinada, en la imagen.
    const enLaCara = (x, z, giro) => ([a, b]) => {
      const [y, rad] = [0.6, (giro * Math.PI) / 180];
      return escena.enLienzo(0, [x + a, y * Math.cos(rad) - b * Math.sin(rad), z + y * Math.sin(rad) + b * Math.cos(rad)]);
    };
    const parte = (lista, k) => [...lista].sort((a, b) => a - b)[Math.floor((lista.length - 1) * k)] ?? 0;
    // Los puntos que cambian al escribir un texto y no están en la letra ni en su halo, que llega a tres píxeles.
    globalThis.manchas = (como) => {
      // Antes, otra lámina con más letra: de ella no puede quedar nada.
      puntosDe(montaje('█'.repeat(8), como), {}, [], 1);
      const [sin, con] = [puntos('', como, {}, []), puntos('H  H', como, {}, [])];
      const { ancho, alto } = sin;
      const cambia = Uint8Array.from({ length: ancho * alto }, (_, i) =>
        Math.max(...[0, 1, 2].map((k) => Math.abs(sin.datos[i * 4 + k] - con.datos[i * 4 + k]))));
      const escala = ancho / motor.gl.canvas.getBoundingClientRect().width;
      return piezas.flatMap(({ id, x, z }) =>
        tintas.map((tinta, i) => {
          const renglon = [[-1.5, -0.38], [1.5, -0.38], [1.5, 0.38], [-1.5, 0.38]].map(([a, b]) => [a, sitio(i) + b]);
          const esquinas = renglon.map(enLaCara(x, z, como.giro));
          const [xs, ys] = [esquinas.map((p) => p.x * escala), esquinas.map((p) => alto - 1 - p.y * escala)];
          const suyos = [];
          for (let py = Math.ceil(Math.min(...ys)); py <= Math.max(...ys); py += 1)
            for (let px = Math.ceil(Math.min(...xs)); px <= Math.max(...xs); px += 1) suyos.push([px, py]);
          const cuanto = ([px, py]) => cambia[py * ancho + px] ?? 0;
          // El renglón va inclinado, y en su recuadro entra también letra del de al lado. Si la otra tinta destaca más, la
          // suya se quedaría en la mitad: se mira solo en su renglón.
          const enSuRenglon = Array.from({ length: 200 * 24 }, (_, k) => {
            const p = enLaCara(x, z, como.giro)([(k % 200) / 66 - 1.5, sitio(i) + (Math.floor(k / 200) - 11.5) / 32]);
            return [Math.round(p.x * escala), Math.round(alto - 1 - p.y * escala)];
          });
          const tintaDeVerdad = Math.max(...enSuRenglon.map(cuanto));
          const esLetra = (p) => cuanto(p) >= tintaDeVerdad / 2;
          const lejos = suyos.filter(([px, py]) => {
            if (cuanto([px, py]) <= 2) return false;
            for (let dy = -3; dy <= 3; dy += 1)
              for (let dx = -3; dx <= 3; dx += 1) if (esLetra([px + dx, py + dy])) return false;
            return true;
          });
          return { quien: id + ', en ' + tinta, tinta: tintaDeVerdad, lejos: lejos.length };
        }),
      );
    };
    // Cuántos puntos cambian al escribir en las hojas de debajo de un montón, cerrado y abierto, y en la de encima.
    globalThis.monton = (distancia, materia) => {
      const hojas = (hueco, escrita) => puntosDe({
        metros: 1e-3, pose: { mira: [0, 0, 0], distancia, grados: -14, altura: 40 },
        // La de encima va la primera, y así su letra ocupa siempre el mismo sitio entre las que se guardan dibujadas.
        solidos: Array.from({ length: 8 }, (_, i) => ({
          id: 'hoja ' + i, pieza: 'hoja ' + i, forma: 'caja', en: [0, (7 - i) * hueco, 0], mide: [6, 0.04, 4.4], material: 'papel',
          impresos: escrita(i) ? [{ texto: 'R' + i, en: [-1.6, 1.4], cuerpo: 1.1 }] : [],
        })),
      // De cerca, el montón llena la imagen. Con dos muestras ya hay una corrida respecto a la otra.
      }, { materia }, [], 2).datos;
      const distintos = (a, b) => a.reduce((n, x, i) => n + (Math.abs(x - b[i]) > 2 ? 1 : 0), 0);
      const [todas, laDeEncima, ninguna] = [() => true, (i) => i === 0, () => false];
      const cerrado = hojas(0.06, laDeEncima);
      return {
        encima: distintos(cerrado, hojas(0.06, ninguna)),
        cerrado: distintos(cerrado, hojas(0.06, todas)),
        abierto: distintos(hojas(2, laDeEncima), hojas(2, todas)),
      };
    };
    // Un papel lleno de tinta, mirado desde arriba, con una rejilla de copias debajo y sin ella: cuántos puntos de tinta tiene
    // sin la rejilla, y cuántos de esos se quedan en blanco al ponerla.
    globalThis.sobreCopias = (correr) => {
      const vista = (conRejilla) => puntosDe({
        metros: 1e-2, pose: { mira: [correr, 0, 0], distancia: 40, grados: 0, altura: 60 },
        solidos: [
          ...(conRejilla
            ? [{ id: 'rejilla', forma: 'caja', en: [-8.1, 0, -1.89], mide: [0.5, 0.4, 0.42], material: 'cobre',
                 copias: { cuantas: [28, 1, 8], paso: [0.6, 1, 0.54] } }]
            : []),
          // Van en medio porque la marca de un punto que comparten dos cuerpos es la media de sus números. Si el papel fuera el
          // siguiente a la rejilla, se redondearía a la suya.
          ...Array.from({ length: 10 }, (_, i) => ({
            id: 'suelta ' + i, forma: 'caja', en: [i * 2 - 9, 0, 4], mide: [1, 0.3, 0.6], material: 'papel' })),
          { id: 'papel', forma: 'caja', en: [correr, 0.7, 0], mide: [6.5, 0.08, 2.5], material: 'papel',
            impresos: [-0.8, 0, 0.8].map((z) => ({ texto: '█'.repeat(10), en: [0, z], cuerpo: 0.9 })) },
        ],
      }, {}, [], 1);
      const [sin, con] = [vista(false), vista(true)];
      const escala = sin.ancho / motor.gl.canvas.getBoundingClientRect().width;
      const [lejos, cerca] = [[-2.6, -1.1], [2.6, 1.1]].map(([a, z]) => escena.enLienzo(0, [correr + a, 0.78, z]));
      const derecha = escena.enLienzo(0, [correr + 2.6, 0.78, -1.1]).x;
      const cuenta = { tinta: 0, comidos: 0 };
      for (let y = Math.ceil(lejos.y * escala); y <= cerca.y * escala; y += 1)
        for (let x = Math.ceil(lejos.x * escala); x <= derecha * escala; x += 1) {
          const i = ((sin.alto - 1 - y) * sin.ancho + x) * 4;
          if (claridadEn(sin, i) > 0.1) continue;
          cuenta.tinta += 1;
          if (claridadEn(con, i) > 0.2) cuenta.comidos += 1;
        }
      return cuenta;
    };
    globalThis.medir = (como, mandos, destacadas) => {
      const borron = puntos('███', como, mandos, destacadas);
      const letra = puntos('HTH', como, mandos, destacadas);
      const escala = letra.ancho / motor.gl.canvas.getBoundingClientRect().width;
      const claridades = (imagen, x, z, i, w, h) => {
        const renglon = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => [a, sitio(i) + b]);
        const esquinas = renglon.map(enLaCara(x, z, como.giro));
        const [xs, ys] = [esquinas.map((p) => p.x * escala), esquinas.map((p) => p.y * escala)];
        const salida = [];
        for (let py = Math.ceil(Math.min(...ys)); py <= Math.max(...ys); py += 1)
          for (let px = Math.ceil(Math.min(...xs)); px <= Math.max(...xs); px += 1)
            salida.push(claridadEn(imagen, ((imagen.alto - 1 - py) * imagen.ancho + px) * 4));
        return salida;
      };
      return piezas.flatMap(({ id, x, z }) =>
        tintas.map((tinta, i) => {
          const impresa = parte(claridades(borron, x, z, i, 0.1, 0.1), 0.5);
          const todas = claridades(letra, x, z, i, 0.6, 0.2);
          // La letra ocupa algo menos de la mitad de su hueco. Lo demás es la pieza.
          const [razon, debajo] = [parte(todas.map((c) => contraste(c, impresa)), 0.7), parte(todas, 0.7)];
          return { quien: id + ', en ' + tinta, contraste: razon, impresa, debajo };
        }),
      );
    };
    // Una cara de cada material, a medias entre la luz y la sombra de un listón: el borde le pasa por mitad del texto.
    const EN_DOS = [['papel', 0], ['papel', -0.35], ['papel', -0.5], ['papel', -0.65], ['cobre', 0], ['dato', 0]];
    const sitioDe = (i) => [((i % 2) * 2 - 1) * 9.5, (Math.floor(i / 2) - 1) * 8.4];
    const enDos = (texto, conSombra, enBlanco = false) => ({
      metros: 1e-3, pose: { ...pose, distancia: 52 },
      solidos: EN_DOS.map((una) => (enBlanco ? EN_DOS[0] : una)).flatMap(([material, tono], i) => {
        const [x, z] = sitioDe(i);
        const haciaLaLuz = enElMontaje(ejesDe(pose.grados, pose.altura), LUZ).map((v) => v * 30);
        return [
          { id: 'cara-' + i, pieza: 'cara-' + i, forma: 'caja', en: [x, 0, z], mide: [16, 0.6, 5], material, tono,
            impresos: texto === '' ? [] : tintas.map((tinta, j) => ({ texto, en: [0, (j - 1) * 1.55], cuerpo: 1.4, tinta })) },
          { id: 'liston-' + i, forma: 'caja', material: 'papel', mide: [8, 0.1, 6],
            en: [x + 4 + haciaLaLuz[0], 0.6 + haciaLaLuz[1], z + haciaLaLuz[2]] },
        ].slice(0, conSombra ? 2 : 1);
      }),
    });
    globalThis.partidas = () => {
      const TEXTO = 'I I I I I I';
      const como = { claridad: 0.6 };
      const [sin, borron, letra] = ['', '█'.repeat(11), TEXTO].map((texto) => puntosDe(enDos(texto, true), como, []));
      // En un papel liso y sin sombra no hay halo: lo que cambia es la tinta, y se ve cuánta lleva cada punto.
      const [liso, escrito] = ['', TEXTO].map((texto) => puntosDe(enDos(texto, false, true), como, []));
      const { ancho, alto } = letra;
      const escala = ancho / motor.gl.canvas.getBoundingClientRect().width;
      return EN_DOS.flatMap(([material, tono], i) => tintas.map((tinta, j) => {
        const [x, z] = sitioDe(i);
        const donde = (a, b) => { const p = enLaCara(x, z, 0)([a, (j - 1) * 1.55 + b]); return [Math.round(p.x * escala), Math.round(alto - 1 - p.y * escala)]; };
        const claridad = (imagen, [px, py]) => claridadEn(imagen, (py * ancho + px) * 4);
        const mitad = 11 * 1.4 * 0.62 / 2;
        const alLargo = Array.from({ length: 9 }, (_, k) => donde((k / 4 - 1) * mitad * 0.7, 0));
        const [caras, impresas] = [sin, borron].map((imagen) => alLargo.map((p) => claridad(imagen, p)));
        const impresa = parte(impresas, 0.5);
        // Los puntos de su renglón, que va inclinado: en un recuadro recto entraría también la letra del de al lado.
        const suyos = [...new Map(Array.from({ length: 400 * 40 }, (_, k) => {
          const p = donde(((k % 400) / 200 - 1) * mitad * 0.7, Math.floor(k / 400) / 50 - 0.4);
          return [p.join(), p];
        })).values()];
        const cambia = (p) => Math.abs(claridad(escrito, p) - claridad(liso, p));
        const tope = Math.max(...suyos.map(cambia));
        const enElTrazo = (p) => cambia(p) > tope * 0.85;
        // Lo que rodea a cada trazo sin llevar nada de tinta.
        const alrededor = suyos.filter(([px, py]) => {
          if (cambia([px, py]) > tope * 0.04) return false;
          for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (enElTrazo([px + dx, py + dy])) return true;
          return false;
        }).map((p) => contraste(claridad(letra, p), impresa));
        return { quien: material + ' ' + tono + ', en ' + tinta, caras, impresas, alrededor: alrededor.length, peor: parte(alrededor, 0.05) };
      }));
    };
    // Si cada letra es clara, con todo encendido y al apagarlo en la misma escena.
    globalThis.alApagar = () => {
      puntosDe(montaje('███', { tapado: false, giro: 0 }), {}, []);
      const { gl } = motor;
      const escala = gl.drawingBufferWidth / gl.canvas.getBoundingClientRect().width;
      return [0, 0.35].map((foco) => {
        escena.fijar({ foco }); escena.avanzar(1); escena.pintar({ muestras: 4 });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return piezas.flatMap(({ id, x, z }) => tintas.map((tinta, i) => {
          const p = enLaCara(x, z, 0)([0, sitio(i)]);
          const punto = new Uint8Array(4);
          gl.readPixels(Math.round(p.x * escala), Math.round(gl.drawingBufferHeight - 1 - p.y * escala), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punto);
          return { quien: id + ', en ' + tinta, clara: claridadEn({ datos: punto }, 0) > 0.2 };
        }));
      });
    };
    // Con qué claridad cambia de tinta un texto, al ir aclarando la escena y al volver a oscurecerla.
    globalThis.cambios = () => {
      puntosDe(enDos('█'.repeat(11), false), {}, [], 1);
      const { gl } = motor;
      const escala = gl.drawingBufferWidth / gl.canvas.getBoundingClientRect().width;
      const pasos = Array.from({ length: 34 }, (_, i) => 0.08 * 1.13 ** i);
      const recorrer = (luces) => luces.map((claridad) => {
        escena.fijar({ claridad }); escena.avanzar(0); escena.pintar({ muestras: 1 });
        return EN_DOS.map((_, i) => {
          const [x, z] = sitioDe(i);
          const p = enLaCara(x, z, 0)([0, 0]);
          const punto = new Uint8Array(4);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.readPixels(Math.round(p.x * escala), Math.round(gl.drawingBufferHeight - 1 - p.y * escala), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punto);
          return claridadEn({ datos: punto }, 0) < 0.179;
        });
      });
      const [sube, baja] = [recorrer(pasos), recorrer(pasos.toReversed())];
      const deUna = (lista, i, luces) => lista.flatMap((estado, k) => (k > 0 && estado[i] !== lista[k - 1][i] ? [luces[k]] : []));
      return EN_DOS.map(([material, tono], i) => ({ material: material + ' ' + tono, sube: deUna(sube, i, pasos), baja: deUna(baja, i, pasos.toReversed()) }));
    };
    document.body.dataset.listo = String(motor !== null);
  </script>`;

interface Medida {
  readonly quien: string;
  readonly contraste: number;
  readonly impresa: number;
  readonly debajo: number;
}
/** Un texto en una cara a la que una sombra parte en dos. */
interface Partida {
  readonly quien: string;
  /** La claridad de la cara y la de la tinta en nueve sitios, de un lado del texto al otro. */
  readonly caras: readonly number[];
  readonly impresas: readonly number[];
  /** Cuántos puntos rodean a sus trazos, y el contraste de los que menos tienen. */
  readonly alrededor: number;
  readonly peor: number;
}
interface Como {
  readonly tapado: boolean;
  /** Grados que se inclina la cara hacia quien mira. */
  readonly giro: number;
  /** Las luces que se reparten las piezas, si no llevan la suya. */
  readonly luces?: readonly number[];
}
declare global {
  interface Window {
    manchas: (como: Como) => { readonly quien: string; readonly tinta: number; readonly lejos: number }[];
    monton: (
      distancia: number,
      materia: number,
    ) => { readonly encima: number; readonly cerrado: number; readonly abierto: number };
    sobreCopias: (correr: number) => { readonly tinta: number; readonly comidos: number };
    partidas: () => readonly Partida[];
    alApagar: () => readonly (readonly { readonly quien: string; readonly clara: boolean }[])[];
    cambios: () => readonly {
      readonly material: string;
      readonly sube: readonly number[];
      readonly baja: readonly number[];
    }[];
    medir: (como: Como, mandos: Readonly<Record<string, number>>, destacadas: readonly string[]) => Medida[];
  }
}

const ESTADOS = [
  { nombre: 'en reposo', tapado: false, mandos: {}, resaltada: false, pide: CONTRASTE },
  { nombre: 'resaltada', tapado: false, mandos: { foco: 1 }, resaltada: true, pide: CONTRASTE },
  { nombre: 'en sombra', tapado: true, mandos: {}, resaltada: false, pide: CONTRASTE },
  // Al señalar una pieza, el libro retira las demás hacia el papel, y su letra con ellas.
  { nombre: 'apagada', tapado: false, mandos: { foco: 0.35 }, resaltada: false, pide: 3 },
];

/** `escala` es cuánto mide el dibujo respecto a la ventana entera. Con el procesador, uno a la mitad tarda cuatro veces menos. */
async function abrir(page: Page, colorScheme: 'light' | 'dark', escala = 1): Promise<void> {
  await page.emulateMedia({ colorScheme });
  await conElProcesador(page);
  await abrirConModulos(page, pagina(await readFile('src/ui/estilo/tokens.css', 'utf8')));
  await expect(page.locator('body')).toHaveAttribute('data-listo', 'true');
  await page.locator('figure').evaluate((figura, parte) => {
    figura.style.width = `${String(1200 * parte)}px`;
    figura.style.height = `${String(860 * parte)}px`;
  }, escala);
}

for (const tema of ['light', 'dark'] as const)
  for (const { nombre, ...como } of [
    { nombre: 'a la luz', tapado: false, giro: 0 },
    { nombre: 'en sombra', tapado: true, giro: 0 },
    { nombre: 'con la cara a 60 grados', tapado: false, giro: 60 },
  ])
    test(`la letra es solo tinta y no mancha la cara, ${nombre}, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({
      page,
    }) => {
      await abrir(page, tema);
      const vistas = await page.evaluate((asi) => window.manchas(asi), como);
      const carpeta = process.env['CAPTURA'];
      if (carpeta !== undefined) await page.screenshot({ path: `${carpeta}/${tema}-${nombre}.png` });
      expect(vistas).toHaveLength(PIEZAS.length * TINTAS.length);
      expect(vistas.filter(({ tinta }) => tinta < 24).map(({ quien }) => quien)).toEqual([]);
      expect(vistas.filter(({ lejos }) => lejos > 0).map((v) => `${v.quien}: ${String(v.lejos)}`)).toEqual(
        [],
      );
    });

for (const tema of ['light', 'dark'] as const)
  for (const { nombre, tapado, mandos, resaltada, pide } of ESTADOS)
    test(`se lee en todos los materiales, ${nombre}, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({
      page,
    }) => {
      await abrir(page, tema);
      const medidas = await page.evaluate(([como, orden, cuales]) => window.medir(como, orden, cuales), [
        { tapado, giro: 0 },
        mandos,
        resaltada ? PIEZAS.map(({ id }) => id) : [],
      ] as const);
      const carpeta = process.env['CAPTURA'];
      if (carpeta !== undefined) await page.screenshot({ path: `${carpeta}/${tema}-${nombre}.png` });
      const cifra = (x: number): string => x.toFixed(3);
      const mal = medidas
        .filter(({ contraste }) => contraste < pide)
        .map(
          (m) => `${m.quien}: ${cifra(m.contraste)} (letra ${cifra(m.impresa)}, pieza ${cifra(m.debajo)})`,
        );
      expect(medidas).toHaveLength(PIEZAS.length * TINTAS.length);
      expect(mal).toEqual([]);
    });

for (const tema of ['light', 'dark'] as const)
  test(`al apagarse una pieza, su letra no pasa de blanca a negra ni al revés, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({
    page,
  }) => {
    await abrir(page, tema, 0.5);
    const [encendidas = [], apagadas = []] = await page.evaluate(() => window.alApagar());
    // Tiene que haber de las dos: si no, la prueba no diría nada.
    expect(new Set(encendidas.map(({ clara }) => clara)).size).toBe(2);
    expect(apagadas).toHaveLength(encendidas.length);
    const cambian = apagadas
      .filter(({ clara }, i) => clara !== encendidas[i]?.clara)
      .map(({ quien }) => quien);
    expect(cambian).toEqual([]);
  });

for (const tema of ['light', 'dark'] as const)
  test(`una sombra no parte un texto en dos tintas, y se lee a los dos lados, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({
    page,
  }) => {
    await abrir(page, tema, 0.5);
    const textos = await page.evaluate(() => window.partidas());
    const carpeta = process.env['CAPTURA'];
    if (carpeta !== undefined) await page.screenshot({ path: `${carpeta}/${tema}-partidas.png` });
    // El borde de la sombra pasa de verdad por en medio: en alguna cara, un lado pide letra negra y el otro, blanca.
    const enDosTintas = textos.filter(({ caras }) => Math.max(...caras) > 0.22 && Math.min(...caras) < 0.14);
    expect(
      enDosTintas.length,
      JSON.stringify(textos.map(({ quien, caras }) => [quien, Math.max(...caras), Math.min(...caras)])),
    ).toBeGreaterThan(0);
    for (const { quien, impresas, alrededor, peor } of textos) {
      expect
        .soft(Math.max(...impresas) - Math.min(...impresas), `${quien}: una sola tinta`)
        .toBeLessThan(0.02);
      expect(alrededor, quien).toBeGreaterThan(40);
      expect.soft(peor, `${quien}: lo que rodea a la letra`).toBeGreaterThan(CONTRASTE);
    }
  });

test('un texto no vuelve a cambiar de tinta hasta que la otra se lee claramente mejor', async ({ page }) => {
  await abrir(page, 'light', 0.25);
  const visto = await page.evaluate(() => window.cambios());
  const quienesCambian = visto.filter(({ sube }) => sube.length > 0);
  expect(quienesCambian.length, JSON.stringify(visto)).toBeGreaterThan(2);
  for (const { material, sube, baja } of quienesCambian) {
    expect(sube, material).toHaveLength(1);
    expect(baja, material).toHaveLength(1);
    // Al aclarar la escena se pone negra más tarde de lo que, al oscurecerla, deja de serlo.
    expect((sube[0] ?? 0) / (baja[0] ?? 1), material).toBeGreaterThan(1.2);
  }
});

// Las que lleva alguna pieza en las láminas. Levantar una no cambia el color de su letra: es la misma que en la estampa.
const LUCES = [0, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 1];
// Las paredes llevan muchas más líneas que las caras tumbadas.
for (const [cara, giro] of [
  ['tumbada', 0],
  ['de pie', 90],
] as const)
  for (const tema of ['light', 'dark'] as const)
    test(`se lee en el grabado con cualquier luz, ${cara}, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({
      page,
    }) => {
      await abrir(page, tema);
      const medidas = await page.evaluate(
        ([luces, grados]) => window.medir({ tapado: false, giro: grados, luces }, { materia: 0 }, []),
        [LUCES, giro] as const,
      );
      const carpeta = process.env['CAPTURA'];
      if (carpeta !== undefined) await page.screenshot({ path: `${carpeta}/${tema}-grabado-${cara}.png` });
      expect(medidas).toHaveLength(PIEZAS.length * TINTAS.length);
      const mal = medidas.flatMap(({ quien, contraste, impresa, debajo }, i) => {
        const luz = String(LUCES[Math.floor(i / TINTAS.length) % LUCES.length]);
        const cifras = [contraste, impresa, debajo].map((x) => x.toFixed(3)).join(', ');
        return contraste < CONTRASTE ? [`${quien}, con luz ${luz}: ${cifras}`] : [];
      });
      expect(mal).toEqual([]);
    });

// A la distancia más grande, entre una hoja y la siguiente no llega a haber ni un píxel.
for (const distancia of [14, 45, 140])
  test(`en un montón de hojas cerrado, la letra de las de abajo no se ve, a ${String(distancia)}`, async ({
    page,
  }) => {
    await abrir(page, 'light');
    for (const materia of [0, 1]) {
      const { encima, cerrado, abierto } = await page.evaluate(
        ([lejos, cuanta]) => window.monton(lejos, cuanta),
        [distancia, materia] as const,
      );
      expect(encima, 'la de encima se lee').toBeGreaterThan(40);
      expect(abierto, 'con el montón abierto se leen todas').toBeGreaterThan(encima * 2);
      expect(cerrado, 'cerrado solo se lee la de encima').toBe(0);
    }
  });

test('encima de una rejilla de copias, a la letra no le falta ni un punto', async ({ page }) => {
  await abrir(page, 'light', 0.5);
  // Según dónde caiga la cámara, unas paredes u otras de la rejilla se ven de canto.
  for (const correr of [0, 0.15, 0.3]) {
    const { tinta, comidos } = await page.evaluate((cuanto) => window.sobreCopias(cuanto), correr);
    expect.soft(tinta, 'el papel lleva letra').toBeGreaterThan(2000);
    expect.soft(comidos, `puntos en blanco, con la cámara corrida ${String(correr)}`).toBe(0);
  }
});
