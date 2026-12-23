/**
 * Unos rayos X listos para enseñar: el código, las capas generadas con las notas del autor en su línea y las
 * capas que explica alguien. Los textos del autor no se guardan con lo generado: se leen del manifiesto cada
 * vez, así que corregir una frase no obliga a compilar nada.
 */
import { delatoresEn } from './defectos.ts';
import type { Guardado } from './defectos.ts';
import { PROFUNDIDADES } from './evidencia.ts';
import type {
  CapaDeRayosX,
  CapaExplicadaPedida,
  HuellasDeFuentes,
  LineaDeCapa,
  NotaDeRayosX,
  RayosX,
  Tramo,
} from './evidencia.ts';
import { cambiosEntre } from './huella.ts';
import { CAPA_DEL_CODIGO, defectosDeRayosX } from './rayosx.ts';
import type { CarpetaDeRayosX } from './rayosx.ts';
import { analizarRegiones } from './region.ts';
import { buscarTrozo, textoDeTramo } from './trozo.ts';

export interface CarpetaDeRadiografia extends CarpetaDeRayosX {
  /** Lo que hay en capas.json. */
  readonly capas: Guardado<RayosX>;
  /** La huella de lo que decide las capas. `null` si falta el archivo de la construcción. */
  readonly huella: { readonly valor: string; readonly fuentes: HuellasDeFuentes } | null;
  readonly nombresDeLaMaquina: readonly string[];
}

const antes = (linea: number, columna: number, otraLinea: number, otraColumna: number): boolean =>
  linea < otraLinea || (linea === otraLinea && columna < otraColumna);

/** Si dos trozos del código comparten alguna letra. */
export const seTocan = (uno: Tramo, otro: Tramo): boolean =>
  antes(uno.linea, uno.columna, otro.lineaFinal, otro.columnaFinal) &&
  antes(otro.linea, otro.columna, uno.lineaFinal, uno.columnaFinal);

/** Los compiladores separan con tabuladores y las personas, con espacios. */
const conEspacios = (texto: string): string => texto.replaceAll(/\s+/gu, ' ').trim();

const NUMERO = /0x[\da-f]+|\d+(?:\.\d+)?(?:e[+-]?\d+)?/giu;
/** Si una línea dice algo sin partir ningún número: «addl $1» no está en «addl $12». */
function dice(texto: string, buscado: string): boolean {
  const linea = conEspacios(texto);
  const numeros = [...linea.matchAll(NUMERO)].map(
    ({ 0: { length }, index }) => [index, index + length] as const,
  );
  const parte = (corte: number): boolean => numeros.some(([desde, hasta]) => desde < corte && corte < hasta);
  for (let lugar = linea.indexOf(buscado); lugar !== -1; lugar = linea.indexOf(buscado, lugar + 1)) {
    if (!parte(lugar) && !parte(lugar + buscado.length)) return true;
  }
  return false;
}

const CUANTAS_SE_ENSENAN = 6;
const citar = (lineas: readonly LineaDeCapa[]): string => {
  const citadas = lineas.slice(0, CUANTAS_SE_ENSENAN).map(({ texto }) => `«${conEspacios(texto)}»`);
  const resto = lineas.length - citadas.length;
  return `${citadas.join(', ')}${resto > 0 ? ` y ${String(resto)} más` : ''}`;
};

const CUANTAS_OTRAS = 3;
const LARGO_DE_UN_NOMBRE = 50;
/** El trozo de código, en una línea y recortado. */
function nombrar(codigo: string, origen: Tramo): string {
  const texto = conEspacios(textoDeTramo(codigo, origen));
  return texto.length > LARGO_DE_UN_NOMBRE ? `${texto.slice(0, LARGO_DE_UN_NOMBRE - 1)}…` : texto;
}

/** La línea a la que se refiere una nota, o por qué no se sabe cuál es. */
function lineaDeLaNota(
  { contiene, de }: NotaDeRayosX,
  { id, lineas }: CapaDeRayosX,
  codigo: string,
): number | string {
  const tramo = de === undefined ? undefined : buscarTrozo(codigo, de)[0];
  const candidatas = lineas.filter(
    ({ origenes }) => tramo === undefined || origenes.some((origen) => seTocan(origen, tramo)),
  );
  const buscado = conEspacios(contiene);
  const encontradas = candidatas.filter(({ texto }) => dice(texto, buscado));
  const [primera, segunda] = encontradas;
  const deDonde = de === undefined ? '' : ` que sale de «${conEspacios(de)}»`;
  if (primera === undefined) {
    const pistas = [
      candidatas.length === 0 ? 'no sale ninguna de ahí' : `las que hay son ${citar(candidatas)}`,
      ...lineas
        .filter(({ texto }) => tramo !== undefined && dice(texto, buscado))
        .slice(0, CUANTAS_OTRAS)
        .map(({ texto, origenes: [origen] }) => {
          const suyo =
            origen === undefined ? 'no se sabe de dónde sale' : `sale de «${nombrar(codigo, origen)}»`;
          return `sí lo dice «${conEspacios(texto)}», que ${suyo}`;
        }),
    ];
    return `la nota de «${contiene}» no encuentra su línea en la capa «${id}»: ninguna${deDonde} lo dice (${pistas.join('; ')})`;
  }
  if (segunda !== undefined) {
    return `la nota de «${contiene}» puede ser de ${String(encontradas.length)} líneas de la capa «${id}» (${citar(encontradas)}): alarga «contiene»${de === undefined ? ' o di de dónde sale con «de»' : ''} hasta que solo encaje una`;
  }
  return lineas.indexOf(primera);
}

interface ConNotas {
  readonly capa: CapaDeRayosX;
  readonly defectos: readonly string[];
}

function ponerNotas(capa: CapaDeRayosX, notas: readonly NotaDeRayosX[], codigo: string): ConNotas {
  const porLinea = new Map<number, NotaDeRayosX>();
  const defectos: string[] = [];
  for (const nota of notas.filter((una) => una.capa === capa.id)) {
    const linea = lineaDeLaNota(nota, capa, codigo);
    if (typeof linea === 'string') defectos.push(linea);
    else if (porLinea.has(linea)) {
      defectos.push(
        `las notas de «${String(porLinea.get(linea)?.contiene)}» y de «${nota.contiene}» caen en la misma línea de la capa «${capa.id}»: júntalas en una`,
      );
    } else porLinea.set(linea, nota);
  }
  const lineas = capa.lineas.map((linea, indice): LineaDeCapa => {
    const nota = porLinea.get(indice);
    if (nota === undefined) return linea;
    return {
      ...linea,
      nota: nota.texto,
      ...(nota.sigueEn === undefined ? {} : { sigueEn: nota.sigueEn }),
    };
  });
  return { capa: { ...capa, lineas }, defectos };
}

/** El propio código, línea a línea; solo la región, si se pide una. */
function capaDelCodigo(codigo: string, archivo: string, region: string | undefined): CapaDeRayosX {
  const elegidas = region === undefined ? undefined : analizarRegiones(codigo).regiones.get(region)?.lineas;
  const todas = codigo
    .replace(/\n$/u, '')
    .split('\n')
    .map((texto, indice) => ({ numero: indice + 1, texto }));
  return {
    id: CAPA_DEL_CODIGO,
    profundidad: 'fuente',
    variante: archivo,
    gramatica: archivo.slice(archivo.lastIndexOf('.') + 1),
    procedencia: { clase: 'generada', orden: `cat ${archivo}` },
    lineas: (elegidas ?? todas).map(({ numero, texto }) => ({
      texto,
      origenes:
        texto.trim() === ''
          ? []
          : [
              {
                linea: numero,
                columna: texto.length - texto.trimStart().length + 1,
                lineaFinal: numero,
                columnaFinal: texto.trimEnd().length + 1,
              },
            ],
    })),
  };
}

const capaExplicada = (
  { id, explica, variante, categoria, cita, lineas }: CapaExplicadaPedida,
  codigo: string,
): CapaDeRayosX => ({
  id,
  profundidad: explica,
  variante,
  gramatica: 'texto',
  procedencia: { clase: 'explicada', categoria, cita },
  lineas: lineas.map(({ texto, en, sigueEn }) => ({
    texto,
    origenes: en === undefined ? [] : buscarTrozo(codigo, en).slice(0, 1),
    ...(sigueEn === undefined ? {} : { sigueEn }),
  })),
});

function montar(
  { manifiesto }: CarpetaDeRadiografia,
  codigo: string,
  generado: RayosX,
): { readonly rayosX: RayosX; readonly defectos: readonly string[] } {
  const { archivo, region, notas = [], explicadas = [] } = manifiesto;
  const conNotas = [capaDelCodigo(codigo, archivo, region), ...generado.capas].map((capa) =>
    ponerNotas(capa, notas, codigo),
  );
  const capas = [
    ...conNotas.map(({ capa }) => capa),
    ...explicadas.map((explicada) => capaExplicada(explicada, codigo)),
  ];
  const hondura = ({ profundidad }: CapaDeRayosX): number => PROFUNDIDADES.indexOf(profundidad);
  return {
    rayosX: { ...generado, capas: capas.sort((una, otra) => hondura(una) - hondura(otra)) },
    defectos: conNotas.flatMap(({ defectos }) => defectos),
  };
}

/** Todo lo que impide enseñar unos rayos X: el manifiesto, lo guardado y las notas que no encuentran su línea. */
export function defectosDeRadiografia(carpeta: CarpetaDeRadiografia): readonly string[] {
  const delManifiesto = defectosDeRayosX(carpeta);
  const { capas, codigo, huella } = carpeta;
  if (delManifiesto.length > 0 || codigo === null) return delManifiesto;
  const rehaz = `vuelve a generarlo con «pnpm rayosx ${carpeta.id}»`;
  if (capas.estado === 'falta') return [`falta capas.json: genéralo con «pnpm rayosx ${carpeta.id}»`];
  if (capas.estado === 'ilegible') return [`capas.json no se puede leer (${capas.motivo}): ${rehaz}`];
  const generado = capas.valor;
  if (generado.id !== carpeta.id) return [`capas.json es de «${generado.id}»: ${rehaz}`];
  if (huella !== null && generado.huella !== huella.valor) {
    const cambios = generado.huellas === undefined ? [] : cambiosEntre(generado.huellas, huella.fuentes);
    const motivo =
      cambios.length === 0 ? 'ha cambiado el manifiesto o el archivo de la construcción' : cambios.join(', ');
    return [`capas.json es de una versión anterior (${motivo}): ${rehaz}`];
  }
  const vacia = generado.capas.find(({ lineas }) => lineas.every(({ texto }) => texto === ''));
  if (vacia !== undefined) return [`capas.json trae vacía la capa «${vacia.id}»: ${rehaz}`];
  const textos = generado.capas.flatMap(({ lineas }) => lineas.map(({ texto }) => texto));
  return [
    ...[...new Set(delatoresEn(textos, carpeta.nombresDeLaMaquina))].map(
      (delator) => `capas.json guarda ${delator}: ${rehaz}`,
    ),
    ...montar(carpeta, codigo, generado).defectos,
  ];
}

/** Los rayos X completos. Solo tiene sentido si `defectosDeRadiografia` no ha encontrado nada. */
export function radiografia(carpeta: CarpetaDeRadiografia): RayosX | null {
  const { capas, codigo } = carpeta;
  return capas.estado !== 'leido' || codigo === null ? null : montar(carpeta, codigo, capas.valor).rayosX;
}
