/**
 * Defectos que se dan por buenos, siempre con un motivo escrito.
 *
 * Hay dos formas de declararlos. En el propio elemento, que es la buena porque viaja con el componente:
 *
 *     <g data-auditoria="permite-cruce: la flecha atraviesa el rótulo para unirlo a su pieza">
 *
 * vale para el elemento y todo lo que tiene dentro. Y en `herramientas/auditoria/excepciones.ts`, para
 * lo que no se puede marcar en el HTML: un mensaje de consola, una petición, o un elemento que genera
 * algo ajeno. Una excepción que ya no perdona nada también se avisa, para que no se acumulen.
 */
import { CLASES_DE_DEFECTO, esClaseDeDefecto } from './defectos.ts';
import type { ClaseDeDefecto, Defecto } from './defectos.ts';
import type { Instantanea } from './instantanea.ts';

export interface ExcepcionDeArchivo {
  /** Dirección de la página, como «/libro/memoria-virtual/», o un prefijo terminado en «*». */
  readonly pagina: string;
  /** Selector CSS del elemento al que se perdona (y de lo que tiene dentro). */
  readonly selector?: string;
  /** Para lo que no tiene elemento, como la consola o las peticiones: un trozo del mensaje. */
  readonly mensaje?: string;
  readonly defecto: ClaseDeDefecto;
  readonly motivo: string;
  /** Condiciones en que vale, como «320-claro». Si falta, vale en todas. */
  readonly condiciones?: readonly string[];
}

export interface Permiso {
  readonly clase: ClaseDeDefecto;
  readonly motivo: string;
}

const PALABRAS_MINIMAS = 3;
const PREFIJO = 'permite-';

const motivoSuficiente = (motivo: string): boolean =>
  motivo.split(/\s+/u).filter((palabra) => /\p{L}/u.test(palabra)).length >= PALABRAS_MINIMAS;

const MOTIVO_CORTO = 'el motivo tiene que explicar por qué, con al menos tres palabras';

/** Lee el valor de `data-auditoria`: «permite-<clase>: motivo», separados por punto y coma. */
export function leerDeclaracion(valor: string): {
  readonly permisos: readonly Permiso[];
  readonly errores: readonly string[];
} {
  const partes = valor
    .split(';')
    .map((parte) => parte.trim())
    .filter((parte) => parte.length > 0);
  if (partes.length === 0) return { permisos: [], errores: ['El atributo está vacío'] };
  const permisos: Permiso[] = [];
  const errores: string[] = [];
  for (const parte of partes) {
    const dosPuntos = parte.indexOf(':');
    const clave = (dosPuntos === -1 ? parte : parte.slice(0, dosPuntos)).trim();
    const motivo = dosPuntos === -1 ? '' : parte.slice(dosPuntos + 1).trim();
    if (!clave.startsWith(PREFIJO)) {
      errores.push(`«${clave}» no es una excepción: todas empiezan por «${PREFIJO}»`);
      continue;
    }
    const clase = clave.slice(PREFIJO.length);
    if (!esClaseDeDefecto(clase)) {
      errores.push(
        `«${clave}»: no hay ninguna clase de defecto «${clase}» (la lista está en docs/guias/auditoria-visual.md)`,
      );
    } else if (clase === 'excepcion') {
      errores.push(`«${clave}»: las excepciones mal escritas no se pueden perdonar`);
    } else if (dosPuntos === -1) {
      errores.push(`«${clave}» no dice por qué: escríbelo como «${clave}: motivo»`);
    } else if (!motivoSuficiente(motivo)) {
      errores.push(`«${parte}»: ${MOTIVO_CORTO}`);
    } else {
      permisos.push({ clase, motivo });
    }
  }
  return { permisos, errores };
}

/** Errores de forma del archivo de excepciones. Sin ellos, la auditoría no arranca. */
export function validarArchivo(entradas: readonly ExcepcionDeArchivo[]): readonly string[] {
  return entradas.flatMap((entrada, i) => {
    const errores: string[] = [];
    if (entrada.pagina.trim() === '') errores.push('falta la página');
    if (entrada.selector === undefined && entrada.mensaje === undefined) {
      errores.push('tiene que decir a qué elemento (selector) o a qué mensaje (mensaje) se aplica');
    }
    if (entrada.selector !== undefined && entrada.mensaje !== undefined) {
      errores.push('o selector o mensaje, no los dos');
    }
    if (!motivoSuficiente(entrada.motivo)) errores.push(MOTIVO_CORTO);
    if (!CLASES_DE_DEFECTO.includes(entrada.defecto) || entrada.defecto === 'excepcion') {
      errores.push(`no se puede perdonar «${entrada.defecto}»`);
    }
    return errores.map((error) => `Excepción ${i + 1}: ${error}`);
  });
}

/** «/laminas/*» vale para todo lo que empieza por «/laminas/»; sin asterisco, solo esa página. */
export function paginaCoincide(patron: string, pagina: string): boolean {
  return patron.endsWith('*') ? pagina.startsWith(patron.slice(0, -1)) : pagina === patron;
}

export interface Excusados {
  /** Los defectos que siguen en pie, más los errores de las declaraciones. */
  readonly quedan: readonly Defecto[];
  /** Índices en `instantanea.declaraciones` que han perdonado algo. */
  readonly declaracionesUsadas: ReadonlySet<number>;
  /** Índices en el archivo de excepciones que han perdonado algo. */
  readonly archivoUsado: ReadonlySet<number>;
}

/**
 * Quita los defectos perdonados. Basta con que uno de los implicados lo declare: si un rótulo dice que
 * puede cruzar una flecha, el cruce con esa flecha está perdonado.
 */
export function excusar(
  defectos: readonly Defecto[],
  instantanea: Instantanea,
  archivo: readonly ExcepcionDeArchivo[],
): Excusados {
  const leidas = instantanea.declaraciones.map(({ valor }) => leerDeclaracion(valor));
  const declaracionesUsadas = new Set<number>();
  const archivoUsado = new Set<number>();

  const perdonado = (defecto: Defecto): boolean => {
    let si = false;
    for (const { elemento } of defecto.implicados) {
      const medido = elemento === null ? undefined : instantanea.elementos[elemento];
      for (const indice of medido?.declarantes ?? []) {
        if (leidas[indice]?.permisos.some(({ clase }) => clase === defecto.clase) === true) {
          declaracionesUsadas.add(indice);
          si = true;
        }
      }
      for (const indice of medido?.excepcionesDeArchivo ?? []) {
        if (archivo[indice]?.defecto === defecto.clase) {
          archivoUsado.add(indice);
          si = true;
        }
      }
    }
    for (const [indice, entrada] of archivo.entries()) {
      if (
        entrada.mensaje !== undefined &&
        entrada.defecto === defecto.clase &&
        defecto.mensaje.includes(entrada.mensaje)
      ) {
        archivoUsado.add(indice);
        si = true;
      }
    }
    return si;
  };

  const errores: readonly Defecto[] = instantanea.declaraciones.flatMap(({ elemento }, i) => {
    const medido = instantanea.elementos[elemento];
    return (leidas[i]?.errores ?? []).map((error) => ({
      clase: 'excepcion',
      mensaje: `${medido?.descripcion ?? '?'}: ${error}`,
      implicados: [
        {
          elemento,
          selector: medido?.selector ?? '?',
          descripcion: medido?.descripcion ?? '?',
          caja: medido?.caja ?? null,
        },
      ],
    }));
  });

  return {
    quedan: [...defectos.filter((defecto) => !perdonado(defecto)), ...errores],
    declaracionesUsadas,
    archivoUsado,
  };
}
