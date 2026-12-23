/**
 * Dice, sin construir el sitio, lo que detendría la página de un capítulo.
 *
 * Recorre el capítulo como lo dibuja la página: con el mismo procesador de MDX, los mismos
 * complementos y, en cada componente, las mismas funciones con las que él se comprueba. No dibuja nada
 * que se vaya a ver: de cada pieza deja solo las etiquetas que esas funciones miran.
 *
 * Lo que ya ha dicho la lectura del libro no se repite. Que ningún componente se quede fuera lo vigila
 * pruebas/contenido/pagina.prueba.ts.
 */
import { readdir } from 'node:fs/promises';
import { unified } from '@astrojs/markdown-remark';
import type { ElementContent, Root, RootContent } from 'hast';
import remarkFrontmatter from 'remark-frontmatter';
// Sus tipos añaden al árbol los componentes de MDX.
import type {} from 'remark-mdx';
import { EvidenciaPendiente } from '#aplicacion/libro/evidencia-pendiente.ts';
import type { Biblioteca, EjemploComprobado, Evidencia, Libro } from '#aplicacion/libro/libro.ts';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import type { ValorDeAtributo } from '#dominio/conexiones/capitulo.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import type { CapituloLeido, Lectura } from '#infra/contenido/contenido.ts';
import { atributosDe } from '#infra/contenido/lector.ts';
import type { Hallazgo } from '#infra/contenido/revision.ts';
import { abrirAlcance } from '#ui/editorial/alcance.ts';
import type { Alcance, Defecto } from '#ui/editorial/alcance.ts';
import { aciertos } from '#ui/editorial/apuestas.ts';
import { prepararBytes } from '#ui/editorial/bytes/preparar.ts';
import {
  citarObra,
  clasificar,
  comprobarComparativa,
  comprobarExplicacion,
  comprobarPrediccion,
  construirTermino,
  enlazarCapitulo,
  mencionarHito,
  reclamarTema,
  salidaDelPaso,
  usarTermino,
} from '#ui/editorial/comprobaciones.ts';
import { nombrador } from '#ui/editorial/consultas.ts';
import { prepararCronologia } from '#ui/editorial/cronologias.ts';
import { prepararEcuacion } from '#ui/editorial/ecuacion/preparar.ts';
import { comprobarEjercicio } from '#ui/editorial/ejercicios.ts';
import { prepararMito } from '#ui/editorial/mitos.ts';
import { dejarPieza, enBloque, recogerPiezas, separarPiezas } from '#ui/editorial/piezas.ts';
import { temasFueraDeSitio } from '#ui/editorial/rematar.ts';
import { rotularTabla } from '#ui/editorial/tablas.ts';
import { comprobarLeyenda, elegirTrozo, idDeEjemplo } from '#ui/evidencia/codigo/preparar.ts';
import { prepararEjecucion } from '#ui/evidencia/ejecucion/preparar.ts';
import { prepararMedicion } from '#ui/evidencia/medicion/preparar.ts';
import { prepararRadiografia } from '#ui/evidencia/rayosx/preparar.ts';
import { elegirPaso } from '#ui/evidencia/salida/preparar.ts';
import { MARKDOWN } from '../../integraciones/markdown.ts';

type Atributos = Readonly<Record<string, ValorDeAtributo>>;

interface Uso {
  readonly atributos: Atributos;
  /** Lo que lleva dentro, ya dibujado. */
  readonly dentro: string;
  readonly vacio: boolean;
  /** La página: la llave con la que sus componentes se encuentran. */
  readonly pagina: object;
  readonly alcance: Alcance;
  readonly evidencia: Evidencia;
}

type Dibujante = (uso: Uso) => string | Promise<string>;

const TABLAS = new URL('../../contenido/tablas/', import.meta.url);
let leidas: Promise<ReadonlyMap<string, TablaExplicada>> | null = null;

const conCampos = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null;

/** Lo que lleva dentro ya lo miran los tipos: aquí basta con saber que el archivo es de una tabla. */
const traeTabla = (modulo: unknown): modulo is { readonly default: TablaExplicada } =>
  conCampos(modulo) &&
  conCampos(modulo['default']) &&
  typeof modulo['default']['id'] === 'string' &&
  Array.isArray(modulo['default']['filas']);

/** Las mismas que `registro-de-tablas.ts`, que las pide a Vite y aquí no lo hay. */
function tablasDelLibro(): Promise<ReadonlyMap<string, TablaExplicada>> {
  leidas ??= (async () => {
    const archivos = (await readdir(TABLAS)).filter((archivo) => /^tab-.*\.ts$/u.test(archivo));
    const tablas = await Promise.all(
      archivos.map(async (archivo) => {
        const modulo: unknown = await import(new URL(archivo, TABLAS).href);
        if (!traeTabla(modulo)) throw new Error(`contenido/tablas/${archivo} no exporta una tabla`);
        return modulo.default;
      }),
    );
    return new Map(tablas.map((tabla) => [tabla.id, tabla]));
  })();
  return leidas;
}

/** A un componente le falta un atributo o no es lo que tiene que ser. Eso ya lo dice la lectura. */
class NoSePuedeMirar extends Error {}

function texto(atributos: Atributos, nombre: string): string {
  const valor = atributos[nombre];
  if (typeof valor !== 'string') throw new NoSePuedeMirar();
  return valor;
}

function textoOpcional(atributos: Atributos, nombre: string): string | undefined {
  return atributos[nombre] === undefined ? undefined : texto(atributos, nombre);
}

function numeroOTexto(atributos: Atributos, nombre: string): number | string | undefined {
  const valor = atributos[nombre];
  return typeof valor === 'number' ? valor : textoOpcional(atributos, nombre);
}

function numeroOpcional(atributos: Atributos, nombre: string): number | undefined {
  const valor = atributos[nombre];
  if (valor !== undefined && typeof valor !== 'number') throw new NoSePuedeMirar();
  return valor;
}

const enlace = (dentro: string): string => `<a>${dentro}</a>`;

const pieza =
  (clase: 'respuesta' | 'pista' | 'solucion'): Dibujante =>
  ({ pagina, dentro }) =>
    dejarPieza(pagina, { clase, contenido: enBloque(dentro) });

/** Lo que hace cada componente de la página que comprueba algo al dibujarse. */
export const DIBUJANTES: Readonly<Record<string, Dibujante>> = {
  T: ({ atributos, alcance, dentro }) => {
    usarTermino(alcance, texto(atributos, 'id'), textoOpcional(atributos, 'adelanto'));
    return enlace(dentro);
  },
  Define: ({ atributos, alcance, dentro }) => {
    construirTermino(alcance, texto(atributos, 'id'));
    return `<dfn>${dentro}</dfn>`;
  },
  F: ({ atributos, alcance }) => {
    citarObra(alcance, texto(atributos, 'id'), texto(atributos, 'en'));
    return enlace('');
  },
  Hito: ({ atributos, alcance, dentro }) => {
    mencionarHito(alcance, texto(atributos, 'id'));
    return enlace(dentro);
  },
  C: ({ atributos, alcance, dentro }) => {
    const { escrito } = enlazarCapitulo(alcance, texto(atributos, 'id'), textoOpcional(atributos, 'a'));
    return escrito ? enlace(dentro) : `<span>${dentro}</span>`;
  },
  Epi: ({ atributos, alcance, dentro }) => {
    clasificar(alcance, texto(atributos, 'c'));
    return `<span>${dentro}<button></button></span>`;
  },
  Desarrolla: ({ atributos, alcance }) => {
    const tema = texto(atributos, 'tema');
    reclamarTema(alcance, tema);
    return `<span hidden data-tema="${tema}"></span>`;
  },
  Opcion: ({ atributos, pagina, dentro }) =>
    dejarPieza(pagina, {
      clase: 'opcion',
      contenido: dentro.trim(),
      correcta: atributos['correcta'] === true,
      salida: textoOpcional(atributos, 'salida'),
    }),
  Respuesta: pieza('respuesta'),
  Pista: pieza('pista'),
  Solucion: pieza('solucion'),
  Predice: async ({ atributos, alcance, pagina, dentro }) => {
    const id = texto(atributos, 'id');
    const pregunta = texto(atributos, 'pregunta');
    const paso = textoOpcional(atributos, 'paso');
    const escrito = textoOpcional(atributos, 'ejemplo');
    const ejemplo = escrito === undefined ? undefined : idDeEjemplo(escrito);
    const { piezas, sobra } = recogerPiezas(pagina, dentro);
    const opciones = piezas.flatMap((una) => (una.clase === 'opcion' ? [una] : []));
    const salida =
      ejemplo === undefined || paso === undefined ? null : await salidaDelPaso(alcance, ejemplo, paso);
    comprobarPrediccion(alcance, {
      id,
      ejemplo,
      paso,
      piezas,
      sobra,
      aciertos: aciertos(opciones, salida),
      salida,
    });
    const { fragmentos, errores } = analizarMarcado(pregunta);
    if (errores.length > 0) throw new Error(`${errores.join('. ')}. El texto es: ${pregunta}`);
    const nombrar = nombrador(alcance.libro);
    for (const fragmento of fragmentos) if (fragmento.clase === 'termino') nombrar(fragmento.id);
    return '<x-predice></x-predice>';
  },
  Ejercicio: ({ atributos, alcance, pagina, dentro }) => {
    comprobarEjercicio(alcance, {
      id: texto(atributos, 'id'),
      titulo: texto(atributos, 'titulo'),
      tipo: texto(atributos, 'tipo'),
      ...separarPiezas(pagina, dentro),
    });
    return '<x-ejercicio></x-ejercicio>';
  },
  Ecuacion: ({ atributos, alcance }) => {
    prepararEcuacion(alcance, texto(atributos, 'id'));
    return '<figure></figure>';
  },
  Mito: async ({ atributos, alcance }) => {
    const { n } = atributos;
    if (typeof n !== 'number') throw new NoSePuedeMirar();
    await prepararMito(alcance, n);
    return '<x-mito></x-mito>';
  },
  Cronologia: ({ atributos, alcance }) => {
    const { hitos } = atributos;
    if (typeof hitos !== 'object' || hitos === null) throw new NoSePuedeMirar();
    prepararCronologia(alcance, hitos.map(String));
    return '<x-cronologia></x-cronologia>';
  },
  Comparativa: async ({ atributos, alcance, dentro }) => {
    comprobarComparativa(alcance, texto(atributos, 'titulo'), dentro);
    const id = textoOpcional(atributos, 'id');
    if (id !== undefined) comprobarExplicacion(alcance, id, rotularTabla(dentro), await tablasDelLibro());
    return `<figure>${dentro}</figure>`;
  },
  Codigo: async ({ atributos, evidencia, dentro, vacio }) => {
    const { llamadas } = atributos;
    const peticion = {
      ejemplo: texto(atributos, 'ejemplo'),
      archivo: texto(atributos, 'archivo'),
      region: textoOpcional(atributos, 'region'),
      resalta: textoOpcional(atributos, 'resalta'),
      compara: textoOpcional(atributos, 'compara'),
      llamadas: typeof llamadas === 'object' && llamadas !== null ? llamadas : undefined,
    };
    elegirTrozo(await evidencia.ejemplo(idDeEjemplo(peticion.ejemplo)), peticion);
    comprobarLeyenda(peticion, vacio ? null : dentro);
    return `<figure>${dentro}</figure>`;
  },
  Bytes: ({ atributos, alcance }) => {
    prepararBytes(alcance, {
      valor: numeroOTexto(atributos, 'valor'),
      bytes: textoOpcional(atributos, 'bytes'),
      tipo: texto(atributos, 'tipo'),
      orden: textoOpcional(atributos, 'orden'),
    });
    return '<figure></figure>';
  },
  Salida: async ({ atributos, evidencia }) => {
    const peticion = { ejemplo: texto(atributos, 'ejemplo'), paso: textoOpcional(atributos, 'paso') };
    elegirPaso(await evidencia.ejemplo(idDeEjemplo(peticion.ejemplo)), peticion);
    return '<figure></figure>';
  },
  Ejecucion: async ({ atributos, evidencia }) => {
    await prepararEjecucion(evidencia, {
      id: texto(atributos, 'id'),
      desde: numeroOpcional(atributos, 'desde'),
      hasta: numeroOpcional(atributos, 'hasta'),
    });
    return '<figure></figure>';
  },
  RayosX: async ({ atributos, evidencia }) => {
    const { capas } = atributos;
    await prepararRadiografia(evidencia, {
      id: texto(atributos, 'id'),
      capas: Array.isArray(capas) ? capas.map(String) : undefined,
    });
    return '<figure></figure>';
  },
  Medicion: async ({ atributos, evidencia }) => {
    prepararMedicion(await evidencia.medicion(idDeEjemplo(texto(atributos, 'id'))));
    return '<figure></figure>';
  },
};

interface Analizado {
  readonly arbol: Root;
  /** Lo que ha detenido a un complemento, como una fórmula mal escrita. El árbol se queda como estaba. */
  readonly fallo: unknown;
}

/** Analiza el MDX como la página, y se queda con el árbol en lugar de compilarlo. */
async function abrirProcesador(): Promise<(capitulo: CapituloLeido) => Promise<Analizado>> {
  const arboles: Root[] = [];
  const guardarlo = () => (entero: Root) => {
    arboles.push(entero);
  };
  const llevarselo = () => (entero: Root) => {
    arboles.push({ type: 'root', children: entero.children });
    entero.children = [];
  };
  const procesador = await unified({
    ...MARKDOWN,
    remarkPlugins: [remarkFrontmatter, ...MARKDOWN.remarkPlugins],
    rehypePlugins: [guardarlo, ...MARKDOWN.rehypePlugins, llevarselo],
  }).createMdxRenderer?.({ syntaxHighlight: false }, { optimize: false });
  return async ({ fuente, archivo }) => {
    let fallo: unknown = null;
    try {
      await procesador?.process(fuente, archivo, {});
    } catch (error) {
      fallo = error;
    }
    // Sin árbol no hay nada que revisar, y callarlo daría por bueno el capítulo.
    const arbol = arboles.splice(0).at(-1);
    if (arbol === undefined) throw new Error(`No se ha podido analizar ${archivo}`, { cause: fallo });
    return { arbol, fallo };
  };
}

const escapar = (escrito: string): string =>
  escrito.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

type NodoDeHtml = RootContent | ElementContent;

/** Lee cada ejemplo una sola vez, aunque lo usen varios listados. */
function sinRepetir(evidencia: Evidencia): Evidencia {
  const leidos = new Map<IdEjemplo, Promise<EjemploComprobado>>();
  return {
    ...evidencia,
    ejemplo: (id) => {
      const leido = leidos.get(id) ?? evidencia.ejemplo(id);
      leidos.set(id, leido);
      return leido;
    },
  };
}

type Anotar = (
  linea: number | null,
  que: string,
  arreglo: string,
  valor: string | null,
  clase?: Hallazgo['clase'],
) => void;

async function recorrer(
  { id, fuente, archivo }: CapituloLeido,
  arbol: Root,
  libro: Libro,
  evidencia: Evidencia,
  anotar: Anotar,
): Promise<void> {
  const pagina = {};
  const abierto = abrirAlcance(pagina, `/libro/${id}/`, {
    libro,
    evidencia,
    capitulo: id,
    fuente: { archivo, texto: fuente },
  });
  const anotador =
    (linea: number | null) =>
    ({ componente, atributo, valor, problema, esperado }: Defecto): void => {
      anotar(linea, `<${componente} ${atributo}="${valor}">: ${problema}`, esperado, valor);
    };

  const dibujarTodos = async (nodos: readonly NodoDeHtml[]): Promise<string> => {
    // De uno en uno: el orden decide qué término se ha adelantado ya y cuál de dos ids iguales sobra.
    let html = '';
    for (const nodo of nodos) html += await dibujar(nodo);
    return html;
  };
  const dibujar = async (nodo: NodoDeHtml): Promise<string> => {
    if (nodo.type === 'text') return escapar(nodo.value);
    if (nodo.type === 'element') {
      const dentro = await dibujarTodos(nodo.children);
      return `<${nodo.tagName}>${dentro}</${nodo.tagName}>`;
    }
    if (nodo.type !== 'mdxJsxFlowElement' && nodo.type !== 'mdxJsxTextElement') return '';
    const dentro = await dibujarTodos(nodo.children);
    if (nodo.name === null) return dentro;
    const linea = nodo.position?.start.line ?? null;
    const dibujante = DIBUJANTES[nodo.name];
    const sinMas = /^[a-z]/u.test(nodo.name)
      ? `<${nodo.name}>${dentro}</${nodo.name}>`
      : `<x-${nodo.name.toLowerCase()}>${dentro}</x-${nodo.name.toLowerCase()}>`;
    if (dibujante === undefined) return sinMas;
    const atributos = atributosDe(nodo.attributes);
    try {
      const alcance = { ...abierto, anotar: anotador(linea) };
      return await dibujante({
        atributos,
        dentro,
        vacio: nodo.children.length === 0,
        pagina,
        alcance,
        evidencia,
      });
    } catch (error) {
      if (error instanceof EvidenciaPendiente) {
        anotar(
          linea,
          `<${nodo.name}>: ${error.message}`,
          'Mientras tanto, la página deja su sitio',
          null,
          'por-hacer',
        );
      } else if (!(error instanceof NoSePuedeMirar)) {
        const motivo = error instanceof Error ? error.message : String(error);
        const { ejemplo } = atributos;
        anotar(
          linea,
          `<${nodo.name}>: ${motivo}`,
          'Corrígelo aquí o en el ejemplo: así la página no se puede construir',
          typeof ejemplo === 'string' ? ejemplo : null,
        );
      }
      return sinMas;
    }
  };

  for (const tema of temasFueraDeSitio(await dibujarTodos(arbol.children))) {
    anotar(
      null,
      `<Desarrolla tema="${tema}">: no va justo debajo de un titular`,
      'Ponlo justo debajo del titular del apartado que desarrolla el tema',
      tema,
    );
  }
}

export interface LoQueSeRevisa {
  readonly lectura: Lectura;
  readonly biblioteca: Biblioteca;
  readonly evidencia: Evidencia;
  /** Los capítulos que interesan; `null` si son todos. */
  readonly elegidos: ReadonlySet<string> | null;
  /** Lo que ya ha encontrado la lectura del libro. */
  readonly yaDicho: readonly Hallazgo[];
}

export async function revisarPaginas({
  lectura,
  biblioteca,
  evidencia,
  elegidos,
  yaDicho,
}: LoQueSeRevisa): Promise<readonly Hallazgo[]> {
  const libro: Libro = { biblioteca, contenido: lectura.contenido };
  const enElPlan = new Set(capitulosDe(lectura.contenido.plan).map(({ id }) => id));
  const guardada = sinRepetir(evidencia);
  const analizar = await abrirProcesador();
  const hallazgos: Hallazgo[] = [];

  for (const capitulo of lectura.capitulos) {
    const { id, archivo, legible } = capitulo;
    if (!legible || !enElPlan.has(id) || elegidos?.has(id) === false) continue;
    // Un consejo no cuenta: donde la página se detiene hace falta el error.
    const suyos = yaDicho.filter((uno) => uno.archivo === archivo && uno.clase !== 'repasar');
    const dichos = new Set<string>();
    const anotar: Anotar = (linea, que, arreglo, valor, clase = 'error') => {
      // Como la página, lo mismo se dice una vez, donde aparece primero.
      if (dichos.has(que)) return;
      dichos.add(que);
      const repetido = suyos.some(
        (uno) => uno.linea === linea && valor !== null && uno.que.includes(`«${valor}»`),
      );
      if (!repetido) hallazgos.push({ clase, capitulo: id, archivo, linea, que, arreglo, falta: null });
    };
    const { arbol, fallo } = await analizar(capitulo);
    if (typeof fallo === 'object' && fallo !== null) {
      const linea = 'line' in fallo && typeof fallo.line === 'number' ? fallo.line : null;
      // Un titular con una fórmula ya lo dice la lectura.
      if (!suyos.some((uno) => uno.linea === linea && uno.que.includes('lleva una fórmula'))) {
        const motivo = 'reason' in fallo ? fallo.reason : fallo;
        anotar(linea, String(motivo), 'Corrige esa fórmula o esos dólares', null);
      }
    }
    await recorrer(capitulo, arbol, libro, guardada, anotar);
  }
  return hallazgos;
}
