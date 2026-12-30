/**
 * Qué dibujos hay que volver a mirar en Chrome cuando cambian unos archivos, y por qué.
 *
 *   node herramientas/calidad/dibujos-afectados.ts HEAD^1
 *
 * Cada uno tarda más de un minuto, y casi todos los PR tocan uno solo. Si un archivo lo usa la prueba que los mira, o
 * si no se sabe a quién afecta, se miran todos.
 */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { cambiadosDesde } from './elegir.ts';
import { alcanzados, idDe, lectorDeImportados } from './mesas-afectadas.ts';

const PRUEBA = 'pruebas/navegador/vistas.navegador.ts';
/** La otra prueba que va mesa por mesa. Lo demás que usa es lo del libro, y ya lo alcanza la primera. */
const LA_DEL_SITIO = ['pruebas/navegador/sitio-de-tu-historia.navegador.ts', 'pruebas/laboratorio/sitio.ts'];
/** De donde sale un dibujo: el motor, la vista y su hoja de estilos, que nadie importa. */
const ENTRADAS = [
  'src/domain/laboratorios/*/*/mesa.ts',
  'src/domain/instrumentos/*/instrumento.ts',
  'src/ui/{instrumentos/*,laboratorios/*/*}/{Vista.tsx,vista.css}',
];
const EN_LA_CARPETA_DE = /^src\/ui\/(?:instrumentos\/([^/]+)|laboratorios\/([^/]+\/[^/]+))\//u;

/** Lo que no puede cambiar un dibujo, si la prueba no lo usa: los textos y las demás pruebas. */
const NO_DIBUJA = [
  /^(?:contenido|docs|ejemplos|pruebas|rayosx)\//u,
  /\.md$/u,
  /\.(?:prueba|propiedades)\.tsx?$/u,
  /\/_pruebas\//u,
];
/** Aquí todo se importa por su nombre: a lo que no llega ningún dibujo no lo usa ninguno. */
const SOLO_SE_IMPORTA = /^src\/(?:domain|application|ui\/evidencia\/ejecucion)\/.*\.ts$/u;

export interface Encargo {
  readonly cuales: 'todos' | readonly string[];
  /** Una frase, para que se lea al lado de lo que se ha mirado. */
  readonly porque: string;
}

export interface Relaciones {
  /** Si un archivo lo usa la prueba que mira los dibujos. */
  readonly loUsaLaPrueba: (ruta: string) => boolean;
  /** Los dibujos que llegan a un archivo desde su motor o desde su vista. */
  readonly llegan: (ruta: string) => readonly string[];
}

export function dibujosAfectados(
  cambiados: readonly string[],
  { loUsaLaPrueba, llegan }: Relaciones,
): Encargo {
  const comun = cambiados.find(loUsaLaPrueba);
  if (comun !== undefined)
    return { cuales: 'todos', porque: `cambia ${comun}, que se usa para mirarlos todos` };
  const afectados = new Set<string>();
  for (const ruta of cambiados) {
    if (NO_DIBUJA.some((patron) => patron.test(ruta))) continue;
    const [, instrumento, mesa] = EN_LA_CARPETA_DE.exec(ruta) ?? [];
    const suyos = [instrumento ?? mesa ?? [], llegan(ruta)].flat();
    if (suyos.length === 0 && !SOLO_SE_IMPORTA.test(ruta)) {
      return { cuales: 'todos', porque: `cambia ${ruta}, y no se sabe a cuáles afecta` };
    }
    for (const id of suyos) afectados.add(id);
  }
  return afectados.size === 0
    ? { cuales: [], porque: 'nada de lo que cambia llega a un dibujo' }
    : { cuales: [...afectados].sort(), porque: 'son los que usan algo de lo que cambia' };
}

/** Lo que un archivo carga por su ruta en vez de importarlo: `vite.ssrLoadModule('/src/ui/…/hoja.tsx')`. */
const cargadosPorSuRuta = (texto: string): readonly string[] =>
  [...texto.matchAll(/'\/(src\/[^'*]+\.(?:tsx?|astro))'/gu)].flatMap(([, ruta]) => ruta ?? []);

/** Quién usa a quién en el libro de ahora. Se recorre entero una vez, y vale para todo lo que se pregunte. */
export function relacionesDelLibro(): Relaciones {
  const importadosPor = lectorDeImportados();
  const deLaPrueba = alcanzados(PRUEBA, (ruta) => [
    ...importadosPor(ruta),
    ...(ruta.startsWith('pruebas/') ? cargadosPorSuRuta(readFileSync(ruta, 'utf8')) : []),
  ]);
  const recorrer = () =>
    globSync(ENTRADAS).map((entrada) => ({
      id: idDe(entrada),
      archivos: alcanzados(entrada, importadosPor),
    }));
  // Es lo que más tarda, y no hace falta si lo que cambia ya obliga a mirarlos todos.
  let alcances: ReturnType<typeof recorrer> | null = null;
  return {
    loUsaLaPrueba: (ruta) => deLaPrueba.has(ruta) || LA_DEL_SITIO.includes(ruta),
    llegan: (ruta) => {
      alcances ??= recorrer();
      return alcances.flatMap(({ id, archivos }) => (archivos.has(ruta) ? id : []));
    },
  };
}

export function dibujosAfectadosPor(
  cambiados: readonly string[],
  relaciones: Relaciones = relacionesDelLibro(),
): Encargo {
  const { cuales, porque } = dibujosAfectados(cambiados, relaciones);
  if (cuales === 'todos') return { cuales, porque };
  // De una mesa sin dibujo, o de uno que se borra, no hay nada que mirar.
  const dibujados = cuales.filter(
    (id) =>
      existsSync(`src/ui/instrumentos/${id}/Vista.tsx`) || existsSync(`src/ui/laboratorios/${id}/Vista.tsx`),
  );
  return dibujados.length === 0 && cuales.length > 0
    ? { cuales: [], porque: 'todavía no hay dibujo de lo que cambia' }
    : { cuales: dibujados, porque };
}

if (import.meta.main) {
  const [ref] = process.argv.slice(2);
  if (ref === undefined) throw new Error('Falta la referencia con la que comparar');
  const { cuales, porque } = dibujosAfectadosPor(cambiadosDesde(ref));
  const lista = cuales === 'todos' ? cuales : cuales.join(',') || 'ninguno';
  console.log(`cuales=${lista}\nporque=${porque}`);
}
