/**
 * Defectos de un ejemplo: todo lo que impide fiarse de lo que el libro va a mostrar de él.
 *
 * Se mira sin ejecutar nada, así que vale tanto en la integración continua, donde no hay compiladores,
 * como al construir el libro. Cada defecto dice qué pasa y, si hay arreglo, con qué orden se arregla.
 */
import { esNombreEstable } from '../compartido/identificadores.ts';
import { direccionesAbsolutas } from './direcciones.ts';
import { cumple } from './evidencia.ts';
import type {
  Expectativa,
  HuellasDeFuentes,
  ManifiestoDeEjemplo,
  ResultadoDeEjemplo,
  ResultadoDePaso,
  SalidaEsperada,
} from './evidencia.ts';
import { cambiosEntre } from './huella.ts';

/** Lo que hay guardado en un archivo de evidencia. */
export type Guardado<T> =
  | { readonly estado: 'falta' }
  | { readonly estado: 'ilegible'; readonly motivo: string }
  | { readonly estado: 'leido'; readonly valor: T };

export interface CarpetaDeEjemplo {
  /** El identificador que corresponde a la carpeta: «ambito-y-vida/colgante». */
  readonly id: string;
  readonly manifiesto: ManifiestoDeEjemplo;
  /** Todos los archivos de la carpeta, también los de sus subcarpetas, con la ruta desde ella. */
  readonly presentes: readonly string[];
  readonly resultado: Guardado<ResultadoDeEjemplo>;
  /** La huella que corresponde a las fuentes de hoy y de qué está hecha. `null` si falta algún archivo. */
  readonly huella: { readonly valor: string; readonly fuentes: HuellasDeFuentes } | null;
  /** Nombres que no pueden aparecer en lo guardado: el de la persona y el de la máquina. */
  readonly nombresDeLaMaquina: readonly string[];
}

/** Los archivos que escriben las herramientas en la carpeta de un ejemplo. */
export const ARCHIVOS_DE_EVIDENCIA = ['manifiesto.json', 'resultados.json', 'ejecucion.json', 'medidas.json'];

export const LIMITE_DE_SEGUNDOS = { menor: 1, mayor: 3600, omision: 120 } as const;
export const LIMITE_DE_MEMORIA = { menor: 16, mayor: 8192, omision: 2048 } as const;

const HERRAMIENTAS = {
  address: 'AddressSanitizer',
  undefined: 'UndefinedBehaviorSanitizer',
  thread: 'ThreadSanitizer',
  memory: 'MemorySanitizer',
  leak: 'LeakSanitizer',
  valgrind: 'Valgrind',
  miri: 'Miri',
} as const;

const NOMBRE_ESTABLE = 'minúsculas, cifras y guiones, como «memoria-virtual»';
export const RUTA_DE_LA_MAQUINA = /\/(?:home|Users)\/[^/\s'"«»]+\/?/gu;
const LARGO_DE_UNA_CITA = 100;
const miles = (numero: number): string => numero.toLocaleString('es-ES', { useGrouping: true });

/** Un capítulo tiene nombre estable; las carpetas de servicio, como «_modelos», empiezan por _. */
export function esCarpetaDeCapitulo(nombre: string): boolean {
  return esNombreEstable(nombre) || (nombre.startsWith('_') && esNombreEstable(nombre.slice(1)));
}

function describirSalida(salida: SalidaEsperada | undefined): string {
  if (salida === undefined) return '';
  return 'contiene' in salida
    ? ` y escriba «${salida.contiene}»`
    : ` y lo que escriba encaje con /${salida.patron}/`;
}

export function describirExpectativa(espera: Expectativa): string {
  switch (espera.clase) {
    case 'exito':
      return `que termine bien${describirSalida(espera.salida)}`;
    case 'avisa':
      return `que termine bien con el aviso «${espera.diagnostico}»`;
    case 'no-compila':
      return `que no compile y diga «${espera.diagnostico}»`;
    case 'no-enlaza':
      return `que no enlace y diga «${espera.diagnostico}»`;
    case 'termina-con':
      return `que termine con el código ${String(espera.codigo)}${describirSalida(espera.salida)}`;
    case 'muere-por':
      return `que lo mate la señal ${espera.senal}`;
    case 'detectado-por':
      return `que ${HERRAMIENTAS[espera.herramienta]} avise con «${espera.aviso}»`;
  }
}

export function describirDesenlace({ senal, codigoDeSalida, salida, errores }: ResultadoDePaso): string {
  const como =
    senal === null ? `terminó con el código ${String(codigoDeSalida)}` : `lo mató la señal ${senal}`;
  const primera = [errores, salida]
    .flatMap((texto) => texto.split('\n'))
    .map((linea) => linea.trim())
    .find((linea) => linea !== '');
  if (primera === undefined) return `${como} sin escribir nada`;
  const cita = primera.length > LARGO_DE_UNA_CITA ? `${primera.slice(0, LARGO_DE_UNA_CITA - 1)}…` : primera;
  return `${como} y escribió «${cita}»`;
}

/** Lo que está mal en el manifiesto o en la carpeta, sin mirar lo guardado. */
export function defectosDelManifiesto(
  carpeta: Pick<CarpetaDeEjemplo, 'id' | 'manifiesto' | 'presentes'>,
): string[] {
  const { manifiesto, presentes } = carpeta;
  const defectos: string[] = [];
  const [capitulo = '', nombre = '', ...resto] = carpeta.id.split('/');
  if (!esCarpetaDeCapitulo(capitulo))
    defectos.push(`la carpeta «${capitulo}» no tiene un nombre estable: ${NOMBRE_ESTABLE}`);
  if (!esNombreEstable(nombre) || resto.length > 0) {
    defectos.push(
      `la carpeta «${[nombre, ...resto].join('/')}» no tiene un nombre estable: ${NOMBRE_ESTABLE}`,
    );
  }
  if (manifiesto.id !== carpeta.id) {
    defectos.push(`el manifiesto dice que es «${manifiesto.id}», pero está en la carpeta de «${carpeta.id}»`);
  }

  const hay = new Set(presentes);
  const vistos = new Set<string>();
  for (const archivo of manifiesto.archivos) {
    const partes = archivo.split('/');
    if (
      archivo.startsWith('/') ||
      archivo.includes('\\') ||
      partes.some((parte) => parte === '..' || parte === '.' || parte === '')
    ) {
      defectos.push(`«${archivo}» no vale como archivo: tiene que estar dentro de la carpeta del ejemplo`);
    } else if (ARCHIVOS_DE_EVIDENCIA.includes(archivo)) {
      defectos.push(`«${archivo}» lo escriben las herramientas; no puede ser un archivo del ejemplo`);
    } else if (vistos.has(archivo)) {
      defectos.push(`el manifiesto nombra dos veces «${archivo}»`);
    } else if (!hay.has(archivo)) {
      defectos.push(`el manifiesto nombra «${archivo}», que no está en la carpeta`);
    }
    vistos.add(archivo);
  }
  for (const presente of presentes) {
    if (!vistos.has(presente) && !ARCHIVOS_DE_EVIDENCIA.includes(presente)) {
      defectos.push(
        `«${presente}» está en la carpeta, pero el manifiesto no lo nombra: añádelo a «archivos» o bórralo`,
      );
    }
  }

  const pasos = new Set<string>();
  for (const { id, orden, limites } of manifiesto.pasos) {
    if (pasos.has(id)) defectos.push(`hay dos pasos que se llaman «${id}»`);
    else if (!esNombreEstable(id))
      defectos.push(`el paso «${id}» no tiene un nombre estable: ${NOMBRE_ESTABLE}`);
    pasos.add(id);
    for (const [ruta] of orden.matchAll(RUTA_DE_LA_MAQUINA)) {
      defectos.push(
        `la orden del paso «${id}» usa una ruta de esta máquina («${ruta}»): dentro del aislamiento solo existe la carpeta del ejemplo`,
      );
    }
    const { segundos, memoriaMiB } = limites ?? {};
    if (
      segundos !== undefined &&
      !(segundos >= LIMITE_DE_SEGUNDOS.menor && segundos <= LIMITE_DE_SEGUNDOS.mayor)
    ) {
      defectos.push(
        `el paso «${id}» tiene un límite de ${String(segundos)} s: tiene que estar entre ${miles(LIMITE_DE_SEGUNDOS.menor)} y ${miles(LIMITE_DE_SEGUNDOS.mayor)}`,
      );
    }
    if (
      memoriaMiB !== undefined &&
      !(memoriaMiB >= LIMITE_DE_MEMORIA.menor && memoriaMiB <= LIMITE_DE_MEMORIA.mayor)
    ) {
      defectos.push(
        `el paso «${id}» tiene un límite de ${String(memoriaMiB)} MiB: tiene que estar entre ${miles(LIMITE_DE_MEMORIA.menor)} y ${miles(LIMITE_DE_MEMORIA.mayor)}`,
      );
    }
  }
  return defectos;
}

/** Lo que delata la máquina en la que se ejecutó un paso, contado para un mensaje. */
export function delatores(paso: ResultadoDePaso, nombres: readonly string[]): string[] {
  return delatoresEn([paso.orden, paso.salida, paso.errores], nombres);
}

/** Lo mismo, en textos sueltos. */
export function delatoresEn(textos: readonly string[], nombres: readonly string[]): string[] {
  const encontrados: string[] = [];
  for (const texto of textos) {
    for (const [ruta] of texto.matchAll(RUTA_DE_LA_MAQUINA))
      encontrados.push(`una ruta de esta máquina («${ruta}»)`);
  }
  // Una ruta personal ya se ha contado: el nombre que lleva dentro no se cuenta otra vez.
  const sinRutas = textos.map((texto) => texto.replace(RUTA_DE_LA_MAQUINA, ''));
  for (const nombre of nombres) {
    const suelto = new RegExp(
      `(?<![\\p{L}\\p{N}_-])${nombre.replace(/[.*+?^${}()|[\]\\/]/gu, '\\$&')}(?![\\p{L}\\p{N}_-])`,
      'u',
    );
    if (nombre !== '' && sinRutas.some((texto) => suelto.test(texto))) {
      encontrados.push(`el nombre «${nombre}», que es de esta máquina`);
    }
  }
  for (const texto of textos) {
    for (const direccion of direccionesAbsolutas(texto)) {
      encontrados.push(`la dirección de memoria ${direccion}, que cambia en cada ejecución`);
    }
  }
  return encontrados;
}

function defectosDelResultado(carpeta: CarpetaDeEjemplo): string[] {
  const { manifiesto, resultado, huella } = carpeta;
  const rehaz = `«pnpm ejemplos ${carpeta.id}»`;
  if (resultado.estado === 'falta') return [`falta resultados.json: genéralo con ${rehaz}`];
  if (resultado.estado === 'ilegible') {
    return [`resultados.json no se puede leer (${resultado.motivo}): vuelve a generarlo con ${rehaz}`];
  }
  const guardado = resultado.valor;
  if (guardado.id !== carpeta.id)
    return [`resultados.json es de «${guardado.id}»: vuelve a generarlo con ${rehaz}`];
  if (huella !== null && guardado.huella !== huella.valor) {
    const cambios =
      guardado.huellas === undefined
        ? ['ha cambiado el manifiesto o alguno de sus archivos']
        : cambiosEntre(guardado.huellas, huella.fuentes);
    const motivo =
      cambios.length === 0 ? 'la huella no coincide aunque los archivos son los mismos' : cambios.join(', ');
    return [
      `resultados.json es de una versión anterior del ejemplo (${motivo}): vuelve a generarlo con ${rehaz}`,
    ];
  }
  const mismosPasos =
    guardado.pasos.length === manifiesto.pasos.length &&
    manifiesto.pasos.every((paso, indice) => {
      const suyo = guardado.pasos[indice];
      return suyo?.id === paso.id && suyo.orden === paso.orden;
    });
  if (!mismosPasos)
    return [`resultados.json no tiene los mismos pasos que el manifiesto: vuelve a generarlo con ${rehaz}`];

  const defectos: string[] = [];
  manifiesto.pasos.forEach((paso, indice) => {
    const suyo = guardado.pasos[indice];
    if (suyo === undefined) return;
    if (!cumple(paso.espera, suyo)) {
      defectos.push(
        `el paso «${paso.id}» espera ${describirExpectativa(paso.espera)}, pero en resultados.json ${describirDesenlace(suyo)}`,
      );
    }
    for (const delator of delatores(suyo, carpeta.nombresDeLaMaquina)) {
      defectos.push(`el paso «${paso.id}» guarda ${delator}: vuelve a generarlo con ${rehaz}`);
    }
  });
  return defectos;
}

export function defectosDeEjemplo(carpeta: CarpetaDeEjemplo): readonly string[] {
  return [...defectosDelManifiesto(carpeta), ...defectosDelResultado(carpeta)];
}
