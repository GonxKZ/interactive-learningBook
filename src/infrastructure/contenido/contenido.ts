/**
 * Abre el contenido del libro: el plan, los datos, el texto de los capítulos y el índice de conexiones.
 *
 * Todo se descubre por la ruta del archivo (ver `archivos.ts`) y se comprueba al cargarlo. Lo que no se
 * sostiene no entra en el contenido y se devuelve como defecto, con su archivo y su línea, para que
 * quien construye decida si parar. El índice solo enlaza elementos que existen: quien lo consulta puede
 * dar por hecho que cada destino tiene su página.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';
import { fichasDelRegistro, registrarModulos } from '#aplicacion/laboratorio/registro.ts';
import type { Registro } from '#aplicacion/laboratorio/registro.ts';
import type { Biblioteca, Contenido } from '#aplicacion/libro/libro.ts';
import type { IdCapitulo } from '#dominio/compartido/identificadores.ts';
import { aportaCapitulo } from '#dominio/conexiones/capitulo.ts';
import type { TextoAportado } from '#dominio/conexiones/capitulo.ts';
import type { Conexion, Elemento } from '#dominio/conexiones/conexiones.ts';
import {
  aportaDiseccion,
  aportaEcuacion,
  aportaFicha,
  aportaHipergrafo,
  aportaLaboratorio,
  aportaLamina,
  aportaMito,
  aportaPlan,
  aportaSecuencia,
  aportaTermino,
  claveDe,
} from '#dominio/conexiones/datos.ts';
import type { Aportacion } from '#dominio/conexiones/datos.ts';
import { reunir } from '#dominio/conexiones/reunir.ts';
import type { Seccion } from '#dominio/conexiones/sentidos.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { descubrir } from './archivos.ts';
import type { Archivo, Capitulo } from './archivos.ts';
import * as esquemas from './esquemas.ts';
import { generacion } from './generacion.ts';
import { leerCapitulo } from './lector.ts';
import { crearLocalizador, lineaQueNombra } from './localizador.ts';
import type { CapituloLeido as LecturaDelMdx } from './lector.ts';
import { cargar, motivoDe } from './modulos.ts';
import type { Carga, Defecto } from './modulos.ts';

export type { Defecto } from './modulos.ts';
export { olvidarContenido } from './generacion.ts';

export interface OpcionesDeContenido {
  /** Carpeta del proyecto. Por omisión, la carpeta desde la que se ejecuta. */
  readonly raiz?: string;
  /** Quién analiza cada MDX. Por omisión, aquí mismo; la orden de la terminal lo reparte entre hilos. */
  readonly analizar?: Analizador;
}

export type Analizador = (id: IdCapitulo, fuente: string) => LecturaDelMdx | Promise<LecturaDelMdx>;

export interface CapituloLeido extends LecturaDelMdx {
  readonly id: IdCapitulo;
  readonly volumen: number;
  /** Ruta desde la raíz del proyecto. */
  readonly archivo: string;
  readonly fuente: string;
  /** Lo que su texto aporta al índice. */
  readonly aportado: TextoAportado;
}

/** Una conexión con un extremo que no existe, y dónde está escrita. */
export interface ConexionRota {
  readonly conexion: Conexion;
  readonly archivo: string;
  readonly linea: number | null;
}

export interface PlanLeido {
  readonly archivo: string;
  readonly fuente: string;
  /** La constante de la que se leyó, si el archivo no tiene `export default`. */
  readonly exportacion: string | null;
}

export interface Lectura {
  readonly contenido: Contenido;
  readonly capitulos: readonly CapituloLeido[];
  /** Texto de cada archivo del plan, por número de volumen, para situar sus capítulos. */
  readonly planes: ReadonlyMap<number, PlanLeido>;
  /** El texto de cada archivo de datos cargado, para situar lo que se diga de él. */
  readonly fuentes: ReadonlyMap<string, string>;
  /** Los laboratorios y los instrumentos, como los ve la interfaz: con sus escenas a mano. */
  readonly registro: Registro;
  readonly defectos: readonly Defecto[];
  readonly rotas: readonly ConexionRota[];
  /** Las citas a una obra repetida en la biblioteca, que tiene su página en otra; una por archivo y obra. */
  readonly copias: readonly ConexionRota[];
}

/**
 * Camino, dentro del plan de un volumen, del dato que da lugar a una conexión: el capítulo de `desde` y,
 * dentro de él, la lista que nombra a `hacia`. Así el aviso apunta a la línea exacta.
 */
export function caminoEnElPlan(volumen: PlanDeVolumen, { desde, hacia }: Conexion): readonly PropertyKey[] {
  const indice = volumen.capitulos.findIndex(({ id }) => `capitulo:${id}` === desde);
  const capitulo = volumen.capitulos[indice];
  if (capitulo === undefined) return [];
  const buscado = hacia.slice(hacia.indexOf(':') + 1);
  for (const clave of Object.keys(capitulo)) {
    const valor: unknown = Reflect.get(capitulo, clave);
    const posicion = Array.isArray(valor) ? valor.findIndex((uno) => String(uno) === buscado) : -1;
    if (posicion !== -1) return ['capitulos', indice, clave, posicion];
  }
  return ['capitulos', indice];
}

const manifiestoDeEjemplo = z.looseObject({ id: z.string(), titulo: z.string() });
const manifiestoDeRayosX = z.looseObject({ id: z.string().optional(), titulo: z.string() });

async function leerJson<T>(
  origen: Archivo,
  esquema: z.ZodType<T>,
): Promise<{ valor: T } | { defecto: Defecto }> {
  try {
    const resultado = esquema.safeParse(JSON.parse(await readFile(origen.ruta, 'utf8')));
    if (resultado.success) return { valor: resultado.data };
    const campos = resultado.error.issues.map((problema) => problema.path.join('.')).join(', ');
    return {
      defecto: {
        archivo: origen.archivo,
        linea: null,
        que: `Al manifiesto le falta ${campos}`,
        arreglo: 'Añade id y titulo',
      },
    };
  } catch (error) {
    return {
      defecto: {
        archivo: origen.archivo,
        linea: null,
        que: `No es JSON válido: ${motivoDe(error)}`,
        arreglo: 'Corrige la sintaxis',
      },
    };
  }
}

interface Origen {
  readonly aportacion: Aportacion;
  readonly archivo: string;
  readonly linea: (conexion: Conexion) => number | null;
}

/** Dónde se explica cómo se organiza un laboratorio. */
const CONVENCION_DE_LABORATORIOS = 'Sigue la convención de docs/guias/componentes/laboratorios.md';

/** La carpeta de un laboratorio o de un instrumento: lo que va antes de la primera barra de su nombre. */
const carpetaDe = ({ nombre }: Archivo): string => nombre.split('/')[0] ?? nombre;

interface Cargado<T> {
  readonly origen: Archivo;
  readonly carga: Carga<T>;
}

export async function leerContenido(
  biblioteca: Biblioteca,
  opciones: OpcionesDeContenido = {},
): Promise<Lectura> {
  const raiz = resolve(opciones.raiz ?? process.cwd());
  const archivos = await descubrir(raiz);
  const defectos: Defecto[] = [...archivos.defectos];
  const origenes: Origen[] = [];
  const fuentes = new Map<string, string>();
  /** En un archivo de datos, una conexión está en la línea que nombra su destino. */
  const nombrando =
    (fuente: string) =>
    ({ hacia }: Conexion): number | null =>
      lineaQueNombra(fuente, hacia);

  const cargados = <O extends Archivo, T>(lista: readonly O[], esquema: z.ZodType<T>) =>
    Promise.all(
      lista.map(async (origen) => ({ origen, carga: await cargar(origen.ruta, origen.archivo, esquema) })),
    );

  const [
    planes,
    terminos,
    mitos,
    ecuaciones,
    secuencias,
    disecciones,
    laminas,
    portadas,
    mesas,
    instrumentos,
  ] = await Promise.all([
    cargados(archivos.planes, esquemas.volumen),
    cargados(archivos.terminos, esquemas.termino),
    cargados(archivos.mitos, esquemas.mito),
    cargados(archivos.ecuaciones, esquemas.ecuacion),
    cargados(archivos.secuencias, esquemas.secuencia),
    cargados(archivos.disecciones, esquemas.diseccion),
    cargados(archivos.laminas, esquemas.lamina),
    cargados(archivos.portadas, esquemas.portada),
    cargados(archivos.mesas, esquemas.mesa),
    cargados(archivos.instrumentos, esquemas.mesa),
  ]);

  const plan: PlanDeVolumen[] = [];
  const fuentesDelPlan = new Map<number, PlanLeido>();
  for (const { origen, carga } of planes) {
    // Un plan sin «export default» se usa igual si se puede: si no, cada capítulo suyo que otro nombre
    // saldría como inexistente, y el defecto es solo de este archivo.
    if (carga.defectos !== undefined) defectos.push(...carga.defectos);
    const leido = carga.defectos === undefined ? { ...carga, exportacion: null } : (carga.rescatado ?? null);
    if (leido === null) continue;
    const volumen = leido.valor;
    const localizar = crearLocalizador(leido.fuente, leido.exportacion);
    if (volumen.numero !== origen.volumen) {
      defectos.push({
        archivo: origen.archivo,
        linea: localizar(['numero']),
        que: `El archivo es del volumen ${String(origen.volumen)} y su plan dice ${String(volumen.numero)}`,
        arreglo: 'Corrige «numero» o el nombre del archivo',
      });
      continue;
    }
    plan.push(volumen);
    fuentesDelPlan.set(volumen.numero, {
      archivo: origen.archivo,
      fuente: leido.fuente,
      exportacion: leido.exportacion,
    });
    origenes.push({
      aportacion: aportaPlan([volumen]),
      archivo: origen.archivo,
      linea: (conexion) => localizar(caminoEnElPlan(volumen, conexion)),
    });
  }
  const planDe = new Map(
    plan.flatMap((volumen) => volumen.capitulos).map((capitulo) => [capitulo.id, capitulo]),
  );

  /**
   * Lo que se cargó sin defectos y cuyo id es el que dice el nombre de su archivo. Como dos archivos de
   * una carpeta no se llaman igual, tampoco puede haber dos datos con el mismo id.
   */
  const validos = <T, Id extends string | number>(
    lista: readonly Cargado<T>[],
    idDe: (dato: T) => Id,
    caminoDelId: readonly PropertyKey[] = ['id'],
    esperado: (origen: Archivo) => string | number = (origen) => origen.nombre,
  ): readonly { readonly id: Id; readonly dato: T; readonly origen: Archivo; readonly fuente: string }[] =>
    lista.flatMap(({ origen, carga }) => {
      if (carga.defectos !== undefined) {
        defectos.push(...carga.defectos);
        return [];
      }
      const id = idDe(carga.valor);
      if (id === esperado(origen)) return [{ id, dato: carga.valor, origen, fuente: carga.fuente }];
      defectos.push({
        archivo: origen.archivo,
        linea: crearLocalizador(carga.fuente)(caminoDelId),
        que: `El id «${String(id)}» no es el que dice el nombre de su archivo, «${String(esperado(origen))}»`,
        arreglo: 'Cambia el id o el nombre del archivo para que coincidan',
      });
      return [];
    });

  /** Guarda por su id lo válido y anota lo que aporta al índice. */
  const porId = <T, Id extends string | number>(
    lista: readonly Cargado<T>[],
    idDe: (dato: T) => Id,
    aporta: (dato: T) => Aportacion,
    caminoDelId?: readonly PropertyKey[],
    esperado?: (origen: Archivo) => string | number,
  ): Map<Id, T> => {
    const mapa = new Map<Id, T>();
    for (const { id, dato, origen, fuente } of validos(lista, idDe, caminoDelId, esperado)) {
      mapa.set(id, dato);
      fuentes.set(origen.archivo, fuente);
      origenes.push({ aportacion: aporta(dato), archivo: origen.archivo, linea: nombrando(fuente) });
    }
    return mapa;
  };

  const porTermino = porId(terminos, ({ id }) => id, aportaTermino);
  const porMito = porId(
    mitos,
    ({ id }) => id,
    aportaMito,
    ['id'],
    (origen) => Number(origen.nombre),
  );
  const porEcuacion = porId(ecuaciones, ({ id }) => id, aportaEcuacion);
  const porSecuencia = porId(secuencias, ({ id }) => id, aportaSecuencia);
  const porDiseccion = porId(disecciones, ({ id }) => id, aportaDiseccion);
  const porLamina = porId(laminas, ({ id }) => id, aportaLamina);

  // Los laboratorios los casa el registro de la aplicación, el mismo que usa la interfaz: que no haya dos.
  const conDefectos = new Set<string>();
  const cargadosBien = <T>(lista: readonly Cargado<T>[]) =>
    lista.flatMap(({ origen, carga }) => {
      if (carga.defectos === undefined) return [{ origen, dato: carga.valor, fuente: carga.fuente }];
      defectos.push(...carga.defectos);
      conDefectos.add(carpetaDe(origen));
      return [];
    });
  const bienPortadas = cargadosBien(portadas);
  const bienMesas = cargadosBien(mesas);
  const bienInstrumentos = cargadosBien(instrumentos);
  const modulos = <T>(lista: readonly { readonly origen: Archivo; readonly dato: T }[]) =>
    Object.fromEntries(lista.map(({ origen, dato }) => [`/${origen.archivo}`, dato]));
  const registro = registrarModulos({
    portadas: modulos(bienPortadas),
    mesas: modulos(bienMesas),
    instrumentos: modulos(bienInstrumentos),
  });
  // Se le pregunta carpeta a carpeta para decir dónde está cada cosa que no encaja. Si un archivo ya no
  // se pudo cargar, lo que diría el registro de su carpeta sería una consecuencia, y se calla.
  const anotarDelRegistro = (archivo: string, suyo: Registro): void => {
    for (const que of suyo.defectos) {
      defectos.push({ archivo, linea: null, que, arreglo: CONVENCION_DE_LABORATORIOS });
    }
  };
  for (const carpeta of new Set([...portadas, ...mesas].map(({ origen }) => carpetaDe(origen)))) {
    if (conDefectos.has(carpeta)) continue;
    const deAqui = <T>(lista: readonly { readonly origen: Archivo; readonly dato: T }[]) =>
      modulos(lista.filter(({ origen }) => carpetaDe(origen) === carpeta));
    anotarDelRegistro(
      `src/domain/laboratorios/${carpeta}/`,
      registrarModulos({ portadas: deAqui(bienPortadas), mesas: deAqui(bienMesas), instrumentos: {} }),
    );
  }
  for (const instrumento of bienInstrumentos) {
    anotarDelRegistro(
      instrumento.origen.archivo,
      registrarModulos({ portadas: {}, mesas: {}, instrumentos: modulos([instrumento]) }),
    );
  }
  const fichas = fichasDelRegistro(registro);
  const conPortada = new Set<string>(fichas.laboratorios.keys());
  const conFicha = new Set<string>(fichas.mesas.keys());
  for (const { origen, dato, fuente } of bienPortadas) {
    if (!conPortada.has(origen.nombre)) continue;
    origenes.push({ aportacion: aportaLaboratorio(dato), archivo: origen.archivo, linea: nombrando(fuente) });
  }
  for (const { origen, dato, fuente } of [...bienMesas, ...bienInstrumentos]) {
    if (!conFicha.has(origen.nombre)) continue;
    origenes.push({ aportacion: aportaFicha(dato.ficha), archivo: origen.archivo, linea: nombrando(fuente) });
  }

  const capitulos: CapituloLeido[] = [];
  const secciones = new Map<IdCapitulo, readonly Seccion[]>();
  const vistosCapitulos = new Map<IdCapitulo, string>();
  const incrustados = new Map<Elemento, string>();
  const unicos = archivos.capitulos.filter((origen) => {
    const otro = vistosCapitulos.get(origen.nombre);
    if (otro !== undefined) {
      defectos.push({
        archivo: origen.archivo,
        linea: null,
        que: `Ya hay un capítulo «${origen.nombre}» en ${otro}`,
        arreglo: 'Cambia el nombre de uno de los dos archivos',
      });
      return false;
    }
    vistosCapitulos.set(origen.nombre, origen.archivo);
    return true;
  });
  const analizar = opciones.analizar ?? leerCapitulo;
  const leidos = await Promise.all(
    unicos.map((origen) => leerUnCapitulo(origen, planDe.get(origen.nombre) ?? null, analizar)),
  );
  for (const capitulo of leidos) {
    const { archivo } = capitulo;
    capitulos.push(capitulo);
    secciones.set(capitulo.id, capitulo.secciones);
    for (const { linea, que, arreglo } of [...capitulo.defectos, ...capitulo.aportado.defectos]) {
      defectos.push({ archivo, linea, que, arreglo });
    }
    for (const [elemento, titulo] of capitulo.aportado.incrustados) incrustados.set(elemento, titulo);
    origenes.push({
      aportacion: capitulo.aportado,
      archivo,
      linea: capitulo.aportado.lineaDe,
    });
  }

  const evidencias: Elemento[] = [];
  for (const origen of archivos.ejemplos) {
    const leido = await leerJson(origen, manifiestoDeEjemplo);
    if ('defecto' in leido) {
      defectos.push(leido.defecto);
      continue;
    }
    if (leido.valor.id !== origen.nombre) {
      defectos.push({
        archivo: origen.archivo,
        linea: null,
        que: `El manifiesto dice ser «${leido.valor.id}» y está en la carpeta de «${origen.nombre}»`,
        arreglo: `Cambia su id a «${origen.nombre}»`,
      });
      continue;
    }
    evidencias.push(`ejemplo:${origen.nombre}`);
    incrustados.set(`ejemplo:${origen.nombre}`, leido.valor.titulo);
    if (origen.conMedidas) {
      evidencias.push(`medicion:${origen.nombre}`);
      incrustados.set(`medicion:${origen.nombre}`, leido.valor.titulo);
    }
  }
  for (const origen of archivos.rayosx) {
    const leido = await leerJson(origen, manifiestoDeRayosX);
    if ('defecto' in leido) {
      defectos.push(leido.defecto);
      continue;
    }
    if (leido.valor.id !== undefined && leido.valor.id !== origen.nombre) {
      defectos.push({
        archivo: origen.archivo,
        linea: null,
        que: `El manifiesto dice ser «${leido.valor.id}» y está en la carpeta «${origen.nombre}»`,
        arreglo: `Cambia su id a «${origen.nombre}»`,
      });
      continue;
    }
    evidencias.push(`rayosx:${origen.nombre}`);
    incrustados.set(`rayosx:${origen.nombre}`, leido.valor.titulo);
  }

  const { indice, rotas } = reunir([
    ...origenes.map((origen) => origen.aportacion),
    aportaHipergrafo(biblioteca.hipergrafo, biblioteca.recursos.keys()),
    { elementos: evidencias, conexiones: [] },
  ]);
  // Cada conexión rota se sitúa en el primer archivo que la escribe.
  const pendientes = new Set(rotas.map(claveDe));
  const situadas: ConexionRota[] = [];
  const repetidas = new Set<Elemento>(
    [...biblioteca.recursos.values()].flatMap(({ id, copiaDe }) =>
      copiaDe === null ? [] : [`recurso:${id}` as const],
    ),
  );
  const copias: ConexionRota[] = [];
  for (const { aportacion, archivo, linea } of origenes) {
    const dichas = new Set<Elemento>();
    for (const conexion of aportacion.conexiones) {
      const { hacia } = conexion;
      if (pendientes.delete(claveDe(conexion))) situadas.push({ conexion, archivo, linea: linea(conexion) });
      if (repetidas.has(hacia) && !dichas.has(hacia)) {
        dichas.add(hacia);
        copias.push({ conexion, archivo, linea: linea(conexion) });
      }
    }
  }

  return {
    contenido: {
      plan,
      secciones,
      terminos: porTermino,
      mitos: porMito,
      laminas: porLamina,
      disecciones: porDiseccion,
      ecuaciones: porEcuacion,
      secuencias: porSecuencia,
      laboratorios: fichas.laboratorios,
      mesas: fichas.mesas,
      incrustados,
      conexiones: indice,
    },
    capitulos,
    planes: fuentesDelPlan,
    fuentes,
    registro,
    defectos,
    rotas: situadas,
    copias,
  };
}

async function leerUnCapitulo(
  origen: Capitulo,
  plan: Parameters<typeof aportaCapitulo>[1],
  analizar: Analizador,
): Promise<CapituloLeido> {
  const fuente = await readFile(origen.ruta, 'utf8');
  const leido = await analizar(origen.nombre, fuente);
  return {
    ...leido,
    id: origen.nombre,
    volumen: origen.volumen,
    archivo: origen.archivo,
    fuente,
    aportado: aportaCapitulo(origen.nombre, plan, leido.secciones, leido.apariciones),
  };
}

interface Guardado {
  readonly biblioteca: Biblioteca;
  readonly generacion: number;
  readonly lectura: Promise<Lectura>;
}

const guardados = new Map<string, Guardado>();

/** El contenido del libro, leído una sola vez por construcción y de nuevo si algo cambia en desarrollo. */
export async function abrirContenido(
  biblioteca: Biblioteca,
  opciones: OpcionesDeContenido = {},
): Promise<Contenido> {
  const raiz = resolve(opciones.raiz ?? process.cwd());
  const guardado = guardados.get(raiz);
  if (guardado?.biblioteca === biblioteca && guardado.generacion === generacion())
    return (await guardado.lectura).contenido;
  const lectura = leerContenido(biblioteca, { raiz });
  guardados.set(raiz, { biblioteca, generacion: generacion(), lectura });
  return (await lectura).contenido;
}
