/**
 * Lo que hay que mirar en una ejecución grabada antes de enseñarla, y los comentarios que el autor pone
 * a sus líneas. Los comentarios no se guardan con la grabación: se leen del manifiesto cada vez, así que
 * corregir uno no obliga a grabar nada.
 */
import { delatoresEn, RUTA_DE_LA_MAQUINA } from './defectos.ts';
import type { Guardado } from './defectos.ts';
import type {
  ComentarioDeEjecucion,
  DatoEnMemoria,
  Ejecucion,
  HuellasDeFuentes,
  InstanteDeEjecucion,
  LenguajeObservable,
  ManifiestoDeEjemplo,
} from './evidencia.ts';
import { cambiosEntre } from './huella.ts';
import { analizarRegiones } from './region.ts';
import { buscarTrozo, describirHallazgo } from './trozo.ts';

export interface CarpetaDeEjecucion {
  readonly id: string;
  readonly manifiesto: ManifiestoDeEjemplo;
  /** El texto de cada archivo del ejemplo, por su nombre. */
  readonly fuentes: ReadonlyMap<string, string>;
  readonly ejecucion: Guardado<Ejecucion>;
  /** La huella de lo que decide la grabación. `null` si no se pide ninguna o falta algún archivo. */
  readonly huella: { readonly valor: string; readonly fuentes: HuellasDeFuentes } | null;
  readonly nombresDeLaMaquina: readonly string[];
}

/** Por archivo, la primera y la última línea en las que se para el depurador. `null` si en todas. */
export function lineasPedidas(
  { ejecucion }: ManifiestoDeEjemplo,
  fuentes: ReadonlyMap<string, string>,
): Readonly<Record<string, readonly [number, number]>> | null {
  const nombre = ejecucion?.region;
  if (nombre === undefined) return null;
  return Object.fromEntries(
    [...fuentes].flatMap(([archivo, codigo]) => {
      const lineas = analizarRegiones(codigo).regiones.get(nombre)?.lineas;
      return lineas === undefined ? [] : [[archivo, [lineas[0].numero, (lineas.at(-1) ?? lineas[0]).numero]]];
    }),
  );
}

interface LineaDeComentario {
  readonly archivo: string;
  readonly linea: number;
}

/** La línea de la que habla un comentario, o por qué no se sabe cuál es. */
function lineaDe(
  { en, archivo: declarado }: ComentarioDeEjecucion,
  fuentes: ReadonlyMap<string, string>,
): LineaDeComentario | string {
  const quien = `el comentario de «${en}»`;
  if (declarado !== undefined && !fuentes.has(declarado))
    return `${quien} es de «${declarado}», que no está entre los archivos del ejemplo`;
  const candidatos = [...fuentes].filter(([archivo]) => declarado === undefined || archivo === declarado);
  const hallazgos = candidatos.map(([archivo, codigo]) => {
    // Dos apariciones en la misma línea señalan la misma línea.
    const vistas = new Set<number>();
    const tramos = buscarTrozo(codigo, en).filter(({ linea }) => !vistas.has(linea) && vistas.add(linea));
    return { archivo, tramos };
  });
  const [primero, segundo] = hallazgos.filter(({ tramos }) => tramos.length > 0);
  if (primero !== undefined && segundo !== undefined) {
    return `${quien} puede ser de ${primero.archivo} o de ${segundo.archivo}: di de cuál con «archivo»`;
  }
  const donde = primero?.archivo ?? candidatos.map(([archivo]) => archivo).join(' ni en ');
  const [tramo] = primero?.tramos ?? [];
  const problema = describirHallazgo(en, donde, primero?.tramos ?? []);
  return tramo === undefined || problema !== null
    ? `${quien} no encuentra su línea: ${String(problema)}`
    : { archivo: donde, linea: tramo.linea };
}

const sitiosDe = (
  { ejecucion }: ManifiestoDeEjemplo,
  fuentes: ReadonlyMap<string, string>,
): readonly { readonly comentario: ComentarioDeEjecucion; readonly sitio: LineaDeComentario | string }[] =>
  (ejecucion?.comentarios ?? []).map((comentario) => ({ comentario, sitio: lineaDe(comentario, fuentes) }));

/** Con qué se lanza un programa que no es un ejecutable. */
const LANZADORES: Partial<Record<LenguajeObservable, string>> = { python: 'python3', java: 'java' };

/** Lo que está mal en la clave «ejecucion» del manifiesto, sin mirar lo grabado. */
export function defectosDeLaConfiguracion(
  manifiesto: ManifiestoDeEjemplo,
  fuentes: ReadonlyMap<string, string>,
): readonly string[] {
  const { ejecucion } = manifiesto;
  if (ejecucion === undefined) return [];
  const defectos: string[] = [];
  for (const [ruta] of `${ejecucion.preparar ?? ''}\n${ejecucion.programa}`.matchAll(RUTA_DE_LA_MAQUINA)) {
    defectos.push(
      `la ejecución usa una ruta de esta máquina («${ruta}»): dentro del aislamiento solo existe la carpeta del ejemplo`,
    );
  }
  const lanzador = LANZADORES[ejecucion.lenguaje];
  if (lanzador !== undefined && !ejecucion.programa.startsWith(`${lanzador} `)) {
    defectos.push(`«programa» tiene que ser la orden que lo lanza, que empieza por «${lanzador} »`);
  }
  const lineas = lineasPedidas(manifiesto, fuentes);
  if (lineas !== null && Object.keys(lineas).length === 0) {
    defectos.push(
      `la ejecución pide la región «${String(ejecucion.region)}», que no marca ningún archivo del ejemplo`,
    );
  }
  for (const { sitio } of sitiosDe(manifiesto, fuentes)) if (typeof sitio === 'string') defectos.push(sitio);
  return defectos;
}

const estaEn = ({ hilos: [hilo] }: InstanteDeEjecucion, { archivo, linea }: LineaDeComentario): boolean =>
  hilo.archivo === archivo && hilo.linea === linea;

/** La grabación con lo que el autor dice de cada línea, en todos los instantes en que el programa está en ella. */
export function conComentarios(
  grabada: Ejecucion,
  manifiesto: ManifiestoDeEjemplo,
  fuentes: ReadonlyMap<string, string>,
): Ejecucion {
  const sitios = sitiosDe(manifiesto, fuentes);
  const comentar = (instante: InstanteDeEjecucion): InstanteDeEjecucion => {
    const suyo = sitios.find(({ sitio }) => typeof sitio !== 'string' && estaEn(instante, sitio));
    return { ...instante, comentario: suyo?.comentario.texto ?? null };
  };
  const [primero, ...demas] = grabada.instantes;
  return { ...grabada, instantes: [comentar(primero), ...demas.map(comentar)] };
}

/** Todos los datos de un instante, con sus partes detrás de cada uno. */
export function* datosDeInstante({
  hilos,
  regiones,
  dinamica,
}: InstanteDeEjecucion): Generator<DatoEnMemoria> {
  const bajar = function* (datos: readonly DatoEnMemoria[]): Generator<DatoEnMemoria> {
    for (const dato of datos) {
      yield dato;
      yield* bajar(dato.partes);
    }
  };
  for (const { pila } of hilos) for (const { datos } of pila) yield* bajar(datos);
  for (const { datos } of regiones) yield* bajar(datos);
  for (const { contenido } of dinamica) yield* bajar(contenido);
}

/** Lo primero que está mal en los nombres de un instante: un dato repetido o un puntero que señala algo que no está. */
function nombreRoto(instante: InstanteDeEjecucion): string | null {
  const hay = new Set(instante.dinamica.map(({ id }) => id));
  const datos = [...datosDeInstante(instante)];
  for (const { id } of datos) {
    if (hay.has(id)) return `hay dos datos con el identificador «${id}»`;
    hay.add(id);
  }
  // A un texto se le señala por la letra, que no es una pieza: «marco-1/saludo:4[2]».
  const existe = (id: string): boolean => hay.has(id) || hay.has(id.replace(/\[\d+\]$/u, ''));
  const suelto = datos.find(({ apuntaA }) => apuntaA !== null && !existe(apuntaA));
  return suelto === undefined ? null : `«${suelto.id}» apunta a «${String(suelto.apuntaA)}», que no existe`;
}

export function defectosDeEjecucion(carpeta: CarpetaDeEjecucion): readonly string[] {
  const { manifiesto, fuentes, ejecucion, huella } = carpeta;
  if (manifiesto.ejecucion === undefined) {
    return ejecucion.estado === 'falta'
      ? []
      : [
          'hay un ejecucion.json, pero el manifiesto no pide ninguna ejecución: bórralo o escribe la clave «ejecucion»',
        ];
  }
  const deLaConfiguracion = defectosDeLaConfiguracion(manifiesto, fuentes);
  if (deLaConfiguracion.length > 0) return deLaConfiguracion;

  const rehaz = `vuelve a generarlo con «pnpm ejecuciones ${carpeta.id}»`;
  if (ejecucion.estado === 'falta')
    return [`falta ejecucion.json: genéralo con «pnpm ejecuciones ${carpeta.id}»`];
  if (ejecucion.estado === 'ilegible')
    return [`ejecucion.json no se puede leer (${ejecucion.motivo}): ${rehaz}`];
  const grabada = ejecucion.valor;
  if (grabada.id !== carpeta.id) return [`ejecucion.json es de «${grabada.id}»: ${rehaz}`];
  if (huella !== null && grabada.huella !== huella.valor) {
    const cambios = grabada.huellas === undefined ? [] : cambiosEntre(grabada.huellas, huella.fuentes);
    const motivo =
      cambios.length === 0 ? 'ha cambiado el manifiesto o alguno de sus archivos' : cambios.join(', ');
    return [`ejecucion.json es de una versión anterior del ejemplo (${motivo}): ${rehaz}`];
  }

  const defectos: string[] = [];
  for (const { comentario, sitio } of sitiosDe(manifiesto, fuentes)) {
    if (typeof sitio === 'string' || grabada.instantes.some((instante) => estaEn(instante, sitio))) continue;
    defectos.push(
      `el comentario de «${comentario.en}» no se verá nunca: el programa no se para en esa línea (${sitio.archivo}, ${String(sitio.linea)})`,
    );
  }
  const textos = grabada.instantes.flatMap((instante) => [
    instante.salida,
    ...[...datosDeInstante(instante)].map(({ valor }) => valor),
  ]);
  for (const delator of new Set(delatoresEn([...new Set(textos)], carpeta.nombresDeLaMaquina))) {
    defectos.push(`ejecucion.json guarda ${delator}: ${rehaz}`);
  }
  grabada.instantes.forEach((instante, indice) => {
    const roto = nombreRoto(instante);
    if (roto !== null) defectos.push(`en el instante ${String(indice + 1)}, ${roto}: ${rehaz}`);
  });
  return defectos;
}
