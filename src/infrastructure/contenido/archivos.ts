/**
 * Dónde está cada dato del libro. Nada se registra a mano: basta con poner el archivo en su sitio.
 *
 *   contenido/plan/volumen-N.ts            plan de un volumen
 *   contenido/ontologia/<id>.ts            un término
 *   contenido/mitos/<nn>.ts                un mito, por su número con dos cifras
 *   contenido/ecuaciones/<id>.ts           una fórmula
 *   contenido/secuencias/<id>.ts           un diagrama de secuencia
 *   contenido/disecciones/<id>.ts          una disección
 *   contenido/laminas/<id>/lamina.ts       una lámina; la carpeta puede tener más archivos suyos
 *   contenido/vN/<id>.mdx                  el texto de un capítulo; ningún otro .mdx puede estar en contenido/
 *   src/domain/laboratorios/<labNN>/laboratorio.ts   la portada de un laboratorio
 *   src/domain/laboratorios/<labNN>/<mesa>/mesa.ts   una de sus mesas
 *   src/domain/instrumentos/<ins-…>/instrumento.ts   un instrumento
 *   ejemplos/<capítulo>/<nombre>/manifiesto.json  un programa; con medidas.json, también una medición
 *   rayosx/<id>/manifiesto.json            unos rayos X
 *
 * Los archivos que empiezan por «_» son ayudas de quien escribe y no se cargan; tampoco las pruebas.
 * Los laboratorios se buscan igual que en `src/ui/laboratorio/registro.ts`, en toda carpeta que no
 * empiece por «.», y el registro de la aplicación dice lo que no encaja.
 */
import { access, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import type { Defecto } from './modulos.ts';

export interface Archivo {
  /** Ruta absoluta. */
  readonly ruta: string;
  /** Ruta desde la raíz del proyecto, para los mensajes. */
  readonly archivo: string;
  /** Lo que el nombre del archivo o de su carpeta dice que es: el id esperado. */
  readonly nombre: string;
}

export interface Capitulo extends Archivo {
  readonly volumen: number;
}

export interface Ejemplo extends Archivo {
  readonly capitulo: string;
  readonly conMedidas: boolean;
}

export interface Archivos {
  readonly planes: readonly Capitulo[];
  readonly terminos: readonly Archivo[];
  readonly mitos: readonly Archivo[];
  readonly ecuaciones: readonly Archivo[];
  readonly secuencias: readonly Archivo[];
  readonly disecciones: readonly Archivo[];
  readonly laminas: readonly Archivo[];
  /** `nombre` es la carpeta del laboratorio. */
  readonly portadas: readonly Archivo[];
  /** `nombre` es «labNN/mesa». */
  readonly mesas: readonly Archivo[];
  readonly instrumentos: readonly Archivo[];
  readonly capitulos: readonly Capitulo[];
  readonly ejemplos: readonly Ejemplo[];
  readonly rayosx: readonly Archivo[];
  /** Archivos con un nombre que no sigue la convención de su carpeta. */
  readonly defectos: readonly Defecto[];
}

async function entradas(
  carpeta: string,
): Promise<readonly { readonly nombre: string; readonly esCarpeta: boolean }[]> {
  try {
    const lista = await readdir(carpeta, { withFileTypes: true });
    return lista
      .map((entrada) => ({ nombre: entrada.name, esCarpeta: entrada.isDirectory() }))
      .sort((a, b) => (a.nombre < b.nombre ? -1 : 1));
  } catch {
    return [];
  }
}

async function existe(ruta: string): Promise<boolean> {
  try {
    await access(ruta);
    return true;
  } catch {
    return false;
  }
}

/**
 * Dónde puede estar un capítulo, dentro de `contenido/`: la misma regla con la que lo admite la
 * construcción en `src/content.config.ts`. Cualquier otro .mdx la detiene.
 */
export const CAPITULO = /^v[1-8]\/([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\.mdx$/u;

const esAyuda = (nombre: string): boolean =>
  nombre.startsWith('_') || nombre.startsWith('.') || /\.(prueba|propiedades)\.ts$/u.test(nombre);

export async function descubrir(raiz: string): Promise<Archivos> {
  const defectos: Defecto[] = [];
  const desdeRaiz = (ruta: string): string => relative(raiz, ruta).split(sep).join('/');
  const archivo = (ruta: string, nombre: string): Archivo => ({ ruta, archivo: desdeRaiz(ruta), nombre });

  /** Los `.ts` de una carpeta, cada uno con su nombre sin extensión. */
  const modulosDe = async (carpeta: string): Promise<Archivo[]> =>
    (await entradas(join(raiz, carpeta)))
      .filter(({ nombre, esCarpeta }) => !esCarpeta && nombre.endsWith('.ts') && !esAyuda(nombre))
      .map(({ nombre }) => archivo(join(raiz, carpeta, nombre), nombre.slice(0, -'.ts'.length)));

  /**
   * Las carpetas que tienen dentro su archivo principal. Una carpeta sin él está a medias y no se avisa:
   * si un capítulo la usa, el aviso sale en la línea del capítulo, que es donde falta.
   */
  const carpetasCon = async (carpeta: string, dentro: string): Promise<Archivo[]> => {
    const encontrados: Archivo[] = [];
    for (const { nombre, esCarpeta } of await entradas(join(raiz, carpeta))) {
      const ruta = join(raiz, carpeta, nombre, dentro);
      if (esCarpeta && !esAyuda(nombre) && (await existe(ruta))) {
        encontrados.push(archivo(ruta, nombre));
      }
    }
    return encontrados;
  };

  /** Lo que encuentra `import.meta.glob` con un comodín en lugar de la subcarpeta: todas menos las ocultas. */
  const comoElRegistro = async (carpeta: string, dentro: string): Promise<Archivo[]> => {
    const encontrados: Archivo[] = [];
    for (const { nombre, esCarpeta } of await entradas(join(raiz, carpeta))) {
      const ruta = join(raiz, carpeta, nombre, dentro);
      if (esCarpeta && !nombre.startsWith('.') && (await existe(ruta)))
        encontrados.push(archivo(ruta, nombre));
    }
    return encontrados;
  };
  const mesas: Archivo[] = [];
  for (const { nombre, esCarpeta } of await entradas(join(raiz, 'src/domain/laboratorios'))) {
    if (!esCarpeta || nombre.startsWith('.')) continue;
    for (const mesa of await comoElRegistro(join('src/domain/laboratorios', nombre), 'mesa.ts')) {
      mesas.push({ ...mesa, nombre: `${nombre}/${mesa.nombre}` });
    }
  }

  const planes: Capitulo[] = [];
  for (const { ruta, archivo: relativo, nombre } of await modulosDe('contenido/plan')) {
    const numero = /^volumen-([1-8])$/u.exec(nombre)?.[1];
    if (numero === undefined) {
      defectos.push({
        archivo: relativo,
        linea: null,
        que: 'El plan solo admite archivos volumen-1.ts a volumen-8.ts',
        arreglo: 'Cámbiale el nombre o, si es una ayuda, empiézalo por «_»',
      });
    } else planes.push({ ruta, archivo: relativo, nombre, volumen: Number(numero) });
  }

  const mitos = await modulosDe('contenido/mitos');
  for (const mito of mitos) {
    if (!/^\d{2}$/u.test(mito.nombre)) {
      defectos.push({
        archivo: mito.archivo,
        linea: null,
        que: 'El archivo de un mito se llama por su número, con dos cifras',
        arreglo: 'Cámbiale el nombre: el mito 6 va en 06.ts',
      });
    }
  }

  /** Los .mdx de una carpeta y de las de dentro, salvo lo que empieza por «_» o por un punto. */
  const mdxDe = async (carpeta: string): Promise<string[]> => {
    const encontrados: string[] = [];
    for (const { nombre, esCarpeta } of await entradas(join(raiz, carpeta))) {
      if (nombre.startsWith('_') || nombre.startsWith('.')) continue;
      if (esCarpeta) encontrados.push(...(await mdxDe(`${carpeta}/${nombre}`)));
      else if (nombre.endsWith('.mdx')) encontrados.push(`${carpeta}/${nombre}`);
    }
    return encontrados;
  };

  const capitulos: Capitulo[] = [];
  for (const ruta of await mdxDe('contenido')) {
    const dentro = ruta.slice('contenido/'.length);
    const nombre = CAPITULO.exec(dentro)?.[1];
    if (nombre === undefined) {
      defectos.push({
        archivo: ruta,
        linea: null,
        que: 'Este .mdx no es un capítulo, y con él la construcción se detiene',
        arreglo:
          'Su sitio es contenido/v1…v8/<nombre>.mdx, con el nombre en minúsculas, cifras y guiones. Si es una nota, empieza su nombre por «_»',
      });
    } else capitulos.push({ ...archivo(join(raiz, ruta), nombre), volumen: Number(dentro.charAt(1)) });
  }

  const ejemplos: Ejemplo[] = [];
  for (const { nombre: capitulo, esCarpeta } of await entradas(join(raiz, 'ejemplos'))) {
    if (!esCarpeta || esAyuda(capitulo)) continue;
    for (const encontrado of await carpetasCon(join('ejemplos', capitulo), 'manifiesto.json')) {
      const conMedidas = await existe(join(raiz, 'ejemplos', capitulo, encontrado.nombre, 'medidas.json'));
      ejemplos.push({ ...encontrado, nombre: `${capitulo}/${encontrado.nombre}`, capitulo, conMedidas });
    }
  }

  return {
    planes,
    terminos: await modulosDe('contenido/ontologia'),
    mitos: mitos.filter((mito) => /^\d{2}$/u.test(mito.nombre)),
    ecuaciones: await modulosDe('contenido/ecuaciones'),
    secuencias: await modulosDe('contenido/secuencias'),
    disecciones: await modulosDe('contenido/disecciones'),
    laminas: await carpetasCon('contenido/laminas', 'lamina.ts'),
    portadas: await comoElRegistro('src/domain/laboratorios', 'laboratorio.ts'),
    mesas,
    instrumentos: await comoElRegistro('src/domain/instrumentos', 'instrumento.ts'),
    capitulos,
    ejemplos,
    rayosx: await carpetasCon('rayosx', 'manifiesto.json'),
    defectos,
  };
}
