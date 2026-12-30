/**
 * Audita una página en una condición: la abre en Chrome como la abriría un lector en ese aparato, la
 * deja quieta, la mide desde dentro, analiza lo medido, mira el contraste en los píxeles y recorta una
 * imagen de cada defecto.
 */
import { chromium } from '@playwright/test';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { union } from '../nucleo/caja.ts';
import type { Caja } from '../nucleo/caja.ts';
import type { Condicion } from '../nucleo/condiciones.ts';
import type { Defecto } from '../nucleo/defectos.ts';
import { excusar } from '../nucleo/excepciones.ts';
import type { ExcepcionDeArchivo } from '../nucleo/excepciones.ts';
import { cifra, fragmento } from '../nucleo/formato.ts';
import { marcar } from '../nucleo/imagen.ts';
import type { Instantanea } from '../nucleo/instantanea.ts';
import { medirContraste } from '../nucleo/pixeles.ts';
import type { MedidaDeContraste, TextoParaContraste } from '../nucleo/pixeles.ts';
import { codificarPng, decodificarPng } from '../nucleo/png.ts';
import { analizar } from '../nucleo/analisis/todos.ts';
import { contrastes } from '../nucleo/analisis/contraste.ts';
import {
  anadirEstilo,
  aquietar,
  desmarcar,
  desplazarA,
  islasPendientes,
  letrasCargadas,
  marcarAutoPintado,
  marcarParaCapturas,
  medidasParaRecorrer,
  observarSaltos,
  quitarFondosDeImpresion,
  saltosAnotados,
} from './en-pagina.ts';
import { fotografiar } from './foto.ts';
import { conPlazo } from './plazo.ts';
import type { Salto } from './en-pagina.ts';
import { medir } from './medidor.ts';

export interface DefectoConRecorte extends Defecto {
  /** Imagen PNG de la zona, con los implicados marcados. `null` si no ocupa sitio en la página. */
  readonly recorte: Buffer | null;
}

export interface ResultadoDeCondicion {
  readonly pagina: string;
  readonly condicion: string;
  readonly defectos: readonly DefectoConRecorte[];
  /** Declaraciones `data-auditoria` de la página y si alguna perdonó algo en esta condición. */
  readonly declaraciones: readonly {
    readonly selector: string;
    readonly valor: string;
    readonly usada: boolean;
  }[];
  /** Excepciones del archivo (por su número) que perdonaron algo. */
  readonly archivoUsado: readonly number[];
  readonly milisegundos: number;
}

export interface OpcionesDeCondicion {
  readonly origen: string;
  /** Las excepciones del archivo que valen para esta página y esta condición, con su número. */
  readonly excepciones: readonly { readonly indice: number; readonly excepcion: ExcepcionDeArchivo }[];
  /** Cuántos recortes se guardan como mucho por condición. */
  readonly maximoDeRecortes: number;
}

/** Lo que las capturas de contraste esconden o vacían. Ninguna regla cambia la disposición. */
const ESCONDER_FIJOS = `[data-auditoria-fijo], [data-auditoria-fijo] * { visibility: hidden !important; }`;
/**
 * Sin `::first-line`: con ella, Chrome deja de pintar los degradados que llevan una variable dentro de la primera línea, y
 * las letras se medían sobre lo que tapan. La primera línea hereda el relleno de su párrafo, que ya es transparente.
 */
const TEXTO_TRANSPARENTE = `
*, *::before, *::after, *::placeholder, *::first-letter { -webkit-text-fill-color: transparent !important; }
text, tspan, textPath { fill: transparent !important; }
[data-auditoria-texto-recortado] { background-image: none !important; background-color: transparent !important; }
`;
const SIN_FONDOS_DE_IMPRESION = `[data-auditoria-sin-fondo] { background: none !important; }`;
/** Lo que se salta el navegador fuera de la ventana (`content-visibility: auto`) se pinta entero. */
const TODO_PINTADO = `[data-auditoria-pintar] { content-visibility: visible !important; }`;

const ALTO_DE_FRANJA = 2048;
const MARGEN_DE_RECORTE = 24;
const MAGENTA = { r: 255, g: 0, b: 170 } as const;

/**
 * Sin suavizado de subpíxel: con él, los bordes de cada letra salen con flecos de color (naranja a un
 * lado, azul al otro) y ya no se puede comprobar en los píxeles que la letra es del color que dice el
 * CSS. El contraste de WCAG se define con colores, no con el suavizado de la pantalla.
 */
export const ARGUMENTOS_DE_CHROME: readonly string[] = ['--disable-lcd-text'];

/** El Chrome del sistema, como el de los lectores, con los argumentos que necesita la auditoría. */
export async function lanzarNavegador(): Promise<Browser> {
  return chromium.launch({ channel: 'chrome', args: [...ARGUMENTOS_DE_CHROME] });
}

export async function nuevoContexto(navegador: Browser, condicion: Condicion): Promise<BrowserContext> {
  return navegador.newContext({
    viewport: { width: condicion.ancho, height: condicion.alto },
    deviceScaleFactor: 1,
    colorScheme: condicion.tema === 'oscuro' ? 'dark' : 'light',
    reducedMotion: condicion.movimientoReducido ? 'reduce' : 'no-preference',
    forcedColors: condicion.coloresForzados ? 'active' : 'none',
    javaScriptEnabled: !condicion.sinJs,
    locale: 'es-ES',
    serviceWorkers: 'block',
  });
}

/** Lo que pasa por la consola y por la red mientras la página carga y se mide. */
function vigilar(pagina: Page, origen: string) {
  const defectos: Defecto[] = [];
  let enVuelo = 0;
  let ultimoMovimiento = Date.now();
  const anotar = (clase: 'consola' | 'peticion', mensaje: string): void => {
    if (!defectos.some((d) => d.mensaje === mensaje)) defectos.push({ clase, mensaje, implicados: [] });
  };
  pagina.on('console', (mensaje) => {
    const tipo = mensaje.type();
    // Chrome escribe «Failed to load resource» por cada petición fallida, y esas ya las cuenta la red
    // con la dirección y el motivo: contarlas aquí también daría dos avisos por una sola causa.
    if (mensaje.text().startsWith('Failed to load resource')) return;
    if (tipo === 'error' || tipo === 'warning') {
      anotar(
        'consola',
        `La consola escribió ${tipo === 'error' ? 'un error' : 'un aviso'}: «${fragmento(mensaje.text(), 160)}»`,
      );
    }
  });
  pagina.on('pageerror', (error) =>
    anotar('consola', `Error sin capturar: «${fragmento(error.message, 160)}»`),
  );
  pagina.on('request', () => {
    enVuelo += 1;
    ultimoMovimiento = Date.now();
  });
  const terminar = (): void => {
    enVuelo = Math.max(0, enVuelo - 1);
    ultimoMovimiento = Date.now();
  };
  pagina.on('requestfinished', terminar);
  pagina.on('requestfailed', (peticion) => {
    terminar();
    const motivo = peticion.failure()?.errorText ?? 'sin motivo';
    // Lo de otro sitio ya lo ha anotado `cortarAjenas`, y una petición cancelada (ERR_ABORTED) no es un
    // fallo: la cancela la propia página o Chrome cuando ya no la necesita.
    if (new URL(peticion.url()).origin !== origen || motivo === 'net::ERR_ABORTED') return;
    anotar('peticion', `No se pudo cargar ${peticion.url().replace(origen, '')} (${motivo})`);
  });
  pagina.on('response', (respuesta) => {
    if (respuesta.status() >= 400)
      anotar('peticion', `${respuesta.url().replace(origen, '')} respondió ${respuesta.status()}`);
  });
  return {
    defectos,
    /** Espera a que la red lleve un rato quieta, con un límite. */
    calma: async (quieto = 150, limite = 5000): Promise<void> => {
      const inicio = Date.now();
      while (Date.now() - inicio < limite) {
        if (enVuelo === 0 && Date.now() - ultimoMovimiento >= quieto) return;
        await new Promise((resolver) => setTimeout(resolver, 25));
      }
    },
    /** Nada sale de la máquina: lo que pide otro sitio se anota y se corta. */
    cortarAjenas: () =>
      pagina.route(
        (url) => url.protocol.startsWith('http') && url.origin !== origen,
        (ruta) => {
          anotar('peticion', `La página pidió algo a otro sitio: ${ruta.request().url()}`);
          return ruta.abort('blockedbyclient');
        },
      ),
  };
}

/** Dos fotogramas: lo que Chrome necesita para pintar lo que acaba de cambiar. */
const FOTOGRAMAS = 40;

/**
 * Abre la página y la deja lista para medir: letras cargadas, islas hidratadas, todo quieto. Las esperas
 * se hacen desde aquí y no dentro de la página: sin JavaScript, la página no ejecuta ni temporizadores
 * ni fotogramas.
 */
async function abrir(
  pagina: Page,
  url: string,
  condicion: Condicion,
  calma: () => Promise<void>,
): Promise<readonly Salto[]> {
  if (condicion.texto200) {
    const cdp = await pagina.context().newCDPSession(pagina);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  }
  if (condicion.impresion) await pagina.emulateMedia({ media: 'print' });
  await pagina.addInitScript(observarSaltos);
  await pagina.goto(url, { waitUntil: 'load' });
  // Un recorrido de arriba abajo, como un lector con prisa: se hidratan las islas que esperan a verse
  // y cargan las imágenes perezosas.
  const { alto, ventana } = await pagina.evaluate(medidasParaRecorrer);
  const paso = Math.max(200, Math.floor(ventana * 0.8));
  for (let y = paso; y < alto; y += paso) {
    await pagina.evaluate(desplazarA, y);
    await pagina.waitForTimeout(FOTOGRAMAS);
  }
  await pagina.evaluate(desplazarA, 0);
  await calma();
  // Las islas pueden pedir más cosas al hidratarse: se espera a que dejen de cambiar.
  for (let intento = 0, antes = -1; intento < 20; intento += 1) {
    const pendientes = await pagina.evaluate(islasPendientes);
    if (pendientes === 0 || pendientes === antes) break;
    antes = pendientes;
    await calma();
  }
  for (let intento = 0; intento < 100 && !(await pagina.evaluate(letrasCargadas)); intento += 1) {
    await pagina.waitForTimeout(FOTOGRAMAS);
  }
  // Los saltos se leen aquí, una vez cargada e hidratada la página, antes de que la propia auditoría
  // inyecte estilos, detenga animaciones o cancele y reanude animaciones infinitas al capturar.
  await pagina.waitForTimeout(FOTOGRAMAS);
  const saltos = condicion.impresion ? [] : await pagina.evaluate(saltosAnotados);
  await pagina.evaluate(marcarAutoPintado);
  await pagina.evaluate(anadirEstilo, TODO_PINTADO);
  if (condicion.impresion) {
    await pagina.evaluate(quitarFondosDeImpresion);
    await pagina.evaluate(anadirEstilo, SIN_FONDOS_DE_IMPRESION);
  }
  await pagina.evaluate(aquietar);
  await pagina.waitForTimeout(FOTOGRAMAS);
  return saltos;
}

/** Franjas de como mucho 2048 px de alto que no parten ningún texto. */
function franjas(
  textos: readonly TextoParaContraste[],
  anchoDocumento: number,
  altoDocumento: number,
): { caja: Caja; textos: TextoParaContraste[] }[] {
  const ordenados = [...textos].sort((a, b) => a.tinta.y - b.tinta.y);
  const resultado: { caja: Caja; textos: TextoParaContraste[] }[] = [];
  let actual: TextoParaContraste[] = [];
  const cerrar = (): void => {
    const caja = union(actual.map(({ tinta }) => tinta));
    if (caja !== null) {
      const x = Math.max(0, Math.floor(caja.x));
      const y = Math.max(0, Math.floor(caja.y));
      const derecha = Math.min(anchoDocumento, Math.ceil(caja.x + caja.ancho));
      const abajo = Math.min(altoDocumento, Math.ceil(caja.y + caja.alto));
      if (derecha > x && abajo > y)
        resultado.push({ caja: { x, y, ancho: derecha - x, alto: abajo - y }, textos: actual });
    }
    actual = [];
  };
  for (const texto of ordenados) {
    const caja = union([...actual.map(({ tinta }) => tinta), texto.tinta]);
    if (actual.length > 0 && caja !== null && caja.alto > ALTO_DE_FRANJA) cerrar();
    actual.push(texto);
  }
  if (actual.length > 0) cerrar();
  return resultado;
}

async function capturar(pagina: Page, caja: Caja, estilo: string): Promise<Buffer> {
  return fotografiar(({ timeout }) =>
    pagina.screenshot({
      clip: { x: caja.x, y: caja.y, width: caja.ancho, height: caja.alto },
      fullPage: true,
      animations: 'disabled',
      caret: 'hide',
      style: estilo,
      timeout,
    }),
  );
}

/**
 * Contraste en los píxeles. Primero el documento, con lo fijo escondido para que no tape lo que pasa
 * por debajo; después lo fijo y la capa superior, tal como se ven ahora.
 */
async function medirContrastes(
  pagina: Page,
  instantanea: Instantanea,
): Promise<readonly MedidaDeContraste[]> {
  const modal = await pagina.evaluate(marcarParaCapturas);
  try {
    const anchoDocumento = Math.max(instantanea.documento.ancho, instantanea.ventana.ancho);
    const altoDocumento = Math.max(instantanea.documento.alto, instantanea.ventana.alto);
    const medibles = instantanea.textos.flatMap((trozo, indice): TextoParaContraste[] =>
      trozo.visible === null ? [] : [{ indice, tinta: trozo.visible, color: trozo.color }],
    );
    const aparte = (indice: number): boolean => {
      const trozo = instantanea.textos[indice];
      return trozo !== undefined && (trozo.fijo || trozo.enCapaSuperior);
    };
    const pasadas = [
      { textos: modal ? [] : medibles.filter(({ indice }) => !aparte(indice)), esconder: ESCONDER_FIJOS },
      { textos: medibles.filter(({ indice }) => aparte(indice)), esconder: '' },
    ];
    const medidas: MedidaDeContraste[] = [];
    for (const { textos, esconder } of pasadas) {
      for (const franja of franjas(textos, anchoDocumento, altoDocumento)) {
        const a = decodificarPng(await capturar(pagina, franja.caja, esconder));
        const b = decodificarPng(await capturar(pagina, franja.caja, `${esconder}\n${TEXTO_TRANSPARENTE}`));
        medidas.push(...medirContraste(a, b, franja.caja, franja.textos));
      }
    }
    return medidas;
  } finally {
    await pagina.evaluate(desmarcar);
  }
}

/** Un salto de disposición en forma de defecto, con lo que se movió. */
function defectoDeSaltos(saltos: Awaited<ReturnType<typeof saltosAnotados>>): Defecto | null {
  const total = saltos.reduce((suma, { valor }) => suma + valor, 0);
  if (total < 0.001) return null;
  const fuentes = saltos.flatMap(({ fuentes: f }) => f);
  const nombres = [...new Set(fuentes.map(({ selector }) => selector))].slice(0, 5);
  return {
    clase: 'salto',
    mensaje: `La disposición saltó sin que el lector hiciera nada: CLS de ${cifra(total, 3)}${nombres.length > 0 ? `. Se movió ${nombres.join(', ')}` : ''}`,
    implicados: fuentes.slice(0, 5).map(({ selector, x, y, ancho, alto }) => ({
      elemento: null,
      selector,
      descripcion: selector,
      caja: { x, y, ancho, alto },
    })),
  };
}

/** Una imagen de la zona del defecto, con cada implicado recuadrado en magenta. */
async function recortar(
  pagina: Page,
  defecto: Defecto,
  documento: { ancho: number; alto: number },
): Promise<Buffer | null> {
  const cajas = defecto.implicados.flatMap(({ caja }) => (caja === null ? [] : [caja]));
  const todo = union(cajas);
  if (todo === null) return null;
  const zona = todo.ancho * todo.alto > 1600 * 1200 && cajas[0] !== undefined ? cajas[0] : todo;
  const x = Math.max(0, Math.floor(zona.x - MARGEN_DE_RECORTE));
  const y = Math.max(0, Math.floor(zona.y - MARGEN_DE_RECORTE));
  const derecha = Math.min(documento.ancho, Math.ceil(zona.x + zona.ancho + MARGEN_DE_RECORTE), x + 1600);
  const abajo = Math.min(documento.alto, Math.ceil(zona.y + zona.alto + MARGEN_DE_RECORTE), y + 1200);
  if (derecha <= x || abajo <= y) return null;
  const caja = { x, y, ancho: derecha - x, alto: abajo - y };
  const imagen = decodificarPng(await capturar(pagina, caja, ''));
  const relativas = cajas.map((c) => ({ ...c, x: c.x - x, y: c.y - y }));
  return codificarPng(marcar(imagen, relativas, MAGENTA, 2));
}

/** Una mesa grande, en una máquina ocupada, pasa de dos minutos. Caben dos veces en el plazo de la prueba, que es de veinte. */
const PLAZO = 480_000;

export function auditarCondicion(
  navegador: Browser,
  pagina: string,
  condicion: Condicion,
  opciones: OpcionesDeCondicion,
): Promise<ResultadoDeCondicion> {
  const abrirContexto = (): Promise<BrowserContext> => nuevoContexto(navegador, condicion);
  return conPlazo(PLAZO, abrirContexto, async (contexto) => {
    const inicio = Date.now();
    const pestana = await contexto.newPage();
    const vigia = vigilar(pestana, opciones.origen);
    await vigia.cortarAjenas();
    const saltos = await abrir(pestana, `${opciones.origen}${pagina}`, condicion, () => vigia.calma());

    const instantanea = await pestana.evaluate(medir, {
      excepciones: opciones.excepciones.flatMap(({ indice, excepcion }) =>
        excepcion.selector === undefined ? [] : [{ indice, selector: excepcion.selector }],
      ),
    });
    const geometricos = analizar(instantanea);
    const yaTapados = new Set(instantanea.tapados.map(({ trozo }) => trozo));
    const deContraste = condicion.contraste
      ? contrastes(instantanea, await medirContrastes(pestana, instantanea), yaTapados)
      : [];
    const salto = condicion.impresion ? null : defectoDeSaltos(saltos);

    // Las excepciones del archivo se buscan por su número en la lista completa.
    const archivo: ExcepcionDeArchivo[] = [];
    for (const { indice, excepcion } of opciones.excepciones) archivo[indice] = excepcion;
    const excusados = excusar(
      [...geometricos, ...deContraste, ...(salto === null ? [] : [salto]), ...vigia.defectos],
      instantanea,
      archivo,
    );

    const documento = {
      ancho: Math.max(instantanea.documento.ancho, instantanea.ventana.ancho),
      alto: Math.max(instantanea.documento.alto, instantanea.ventana.alto),
    };
    const defectos: DefectoConRecorte[] = [];
    for (const [i, defecto] of excusados.quedan.entries()) {
      defectos.push({
        ...defecto,
        recorte: i < opciones.maximoDeRecortes ? await recortar(pestana, defecto, documento) : null,
      });
    }
    return {
      pagina,
      condicion: condicion.nombre,
      defectos,
      declaraciones: instantanea.declaraciones.map(({ elemento, valor }, i) => ({
        selector: instantanea.elementos[elemento]?.selector ?? '?',
        valor,
        usada: excusados.declaracionesUsadas.has(i),
      })),
      archivoUsado: [...excusados.archivoUsado],
      milisegundos: Date.now() - inicio,
    };
  });
}
