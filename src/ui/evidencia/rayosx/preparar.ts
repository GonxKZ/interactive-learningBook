/**
 * Lo que `<RayosX>` necesita para imprimirse: el código partido en símbolos y, de cada capa, sus líneas coloreadas y
 * con los símbolos de los que salen. Todo viene de la evidencia; aquí no se deduce nada del programa.
 */
import type { Evidencia } from '#aplicacion/libro/libro.ts';
import type { Cita, IdRayosX } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import type { CapaDeRayosX, Profundidad, ProcedenciaDeCapa } from '#dominio/evidencia/evidencia.ts';
import { colorear, lenguajeDe } from '../codigo/colorear.ts';
import type { Lenguaje, TrozoColoreado } from '../codigo/colorear.ts';
import { deQueSale, numerar, repartir, simbolosDe } from './simbolos.ts';
import type { Simbolo, TrozoConSimbolo } from './simbolos.ts';
import { elegirInicial } from './tira.ts';

export interface LineaDelCodigo {
  readonly numero: number;
  readonly trozos: readonly TrozoConSimbolo[];
  readonly sangria: number;
  readonly nota: string | null;
}
export interface LineaPreparada {
  readonly texto: string;
  readonly trozos: readonly TrozoColoreado[];
  /** Columnas en blanco del principio: lo que no cabe sigue debajo, algo más adentro. */
  readonly sangria: number;
  readonly enciende: readonly number[];
  readonly propio: number | null;
  readonly nota: string | null;
  readonly sigueEn: readonly Elemento[];
}
export type Procedencia =
  | { readonly clase: 'generada'; readonly orden: string }
  | { readonly clase: 'explicada'; readonly categoria: CategoriaEpistemica; readonly cita: Cita };
export interface CapaPreparada {
  readonly id: string;
  readonly profundidad: Profundidad;
  readonly variante: string;
  readonly procedencia: ProcedenciaDeCapa;
  readonly lineas: readonly LineaPreparada[];
}
export interface RadiografiaPreparada {
  readonly archivo: string;
  readonly codigo: readonly LineaDelCodigo[];
  readonly digitos: number;
  readonly simbolos: readonly Simbolo[];
  readonly capas: readonly CapaPreparada[];
  /** El símbolo con el que se imprime. */
  readonly inicial: number;
}

const GRAMATICAS: Readonly<Record<string, Lenguaje>> = { llvm: 'llvm', asm: 'asm', riscv: 'riscv' };
/** Los compiladores alinean con tabuladores; aquí, cuatro columnas cada uno. */
const sinTabuladores = (texto: string): string => texto.replaceAll('\t', '    ').trimEnd();
const sangriaDe = (texto: string): number => texto.length - texto.trimStart().length;

const esIdDeRayosX = (id: string): id is IdRayosX => /^rx-[a-z\d-]+$/u.test(id);

async function colorearCapa(
  { gramatica, profundidad, variante, lineas }: CapaDeRayosX,
  textos: readonly string[],
): Promise<readonly (readonly TrozoColoreado[])[]> {
  const lenguaje = profundidad === 'fuente' ? lenguajeDe(variante) : (GRAMATICAS[gramatica] ?? 'texto');
  const coloreadas = await colorear(textos.join('\n'), lenguaje);
  return lineas.map((_, lugar) => coloreadas[lugar] ?? []);
}

/**
 * Las capas pedidas, por su nombre en el manifiesto o por su profundidad, en su orden de siempre: de la más cercana al
 * lector a la más honda. El código está siempre, se pida o no.
 */
function elegirCapas(
  id: string,
  capas: readonly CapaDeRayosX[],
  pedidas: readonly string[] | undefined,
): readonly CapaDeRayosX[] {
  const hondas = capas.filter(({ profundidad }) => profundidad !== 'fuente');
  if (pedidas === undefined) return hondas;
  const esEsa = (capa: CapaDeRayosX, pedida: string): boolean =>
    capa.id === pedida || capa.profundidad === pedida;
  const desconocida = pedidas.find(
    (pedida) => pedida !== 'fuente' && !hondas.some((capa) => esEsa(capa, pedida)),
  );
  if (desconocida !== undefined) {
    throw new Error(
      `${id} no tiene la capa «${desconocida}». Tiene: ${hondas.map((capa) => capa.id).join(', ')}`,
    );
  }
  return hondas.filter((capa) => pedidas.some((pedida) => esEsa(capa, pedida)));
}

export async function prepararRadiografia(
  evidencia: Evidencia,
  { id, capas: pedidas }: { readonly id: string; readonly capas?: readonly string[] | undefined },
): Promise<RadiografiaPreparada> {
  if (!esIdDeRayosX(id)) throw new Error(`«${id}» no son unos rayos X: su nombre empieza por «rx-»`);
  const { capas: todas } = await evidencia.rayosX(id);
  const fuente = todas.find(({ profundidad }) => profundidad === 'fuente');
  if (fuente === undefined) throw new Error(`${id} no trae su código`);
  const elegidas = elegirCapas(id, todas, pedidas);
  const numeradas = numerar(fuente.lineas);
  const textos = new Map(numeradas.map(({ numero, texto }) => [numero, texto]));
  const simbolos = simbolosDe(numeradas, elegidas);
  const delCodigo = await colorearCapa(
    fuente,
    numeradas.map(({ texto }) => texto),
  );
  const capas = await Promise.all(
    elegidas.map(async (capa): Promise<CapaPreparada> => {
      const limpias = capa.lineas.map(({ texto }) => sinTabuladores(texto));
      const coloreadas = await colorearCapa(capa, limpias);
      return {
        id: capa.id,
        profundidad: capa.profundidad,
        variante: capa.variante,
        procedencia: capa.procedencia,
        lineas: capa.lineas.map((linea, lugar) => ({
          texto: limpias[lugar] ?? '',
          trozos: coloreadas[lugar] ?? [],
          sangria: sangriaDe(limpias[lugar] ?? ''),
          ...deQueSale(linea, capa, simbolos, textos),
          nota: linea.nota ?? null,
          sigueEn: linea.sigueEn ?? [],
        })),
      };
    }),
  );
  return {
    archivo: fuente.variante,
    codigo: numeradas.map((linea, lugar) => ({
      numero: linea.numero,
      trozos: repartir(linea, delCodigo[lugar] ?? [], simbolos),
      sangria: sangriaDe(linea.texto),
      nota: fuente.lineas[lugar]?.nota ?? null,
    })),
    digitos: String(numeradas.at(-1)?.numero ?? 1).length,
    simbolos,
    capas,
    inicial: elegirInicial(
      simbolos,
      capas.map(({ lineas, procedencia }) =>
        lineas.map(({ enciende, nota }) => ({
          enciende,
          delAutor: nota !== null || procedencia.clase === 'explicada',
        })),
      ),
    ),
  };
}
