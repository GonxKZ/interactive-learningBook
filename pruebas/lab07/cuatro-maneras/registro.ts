/**
 * Lo que hace el motor con un programa, escrito como lo escriben los programas de verdad.
 *
 * Hay un trozo por línea, separados por «|»: `~n1` cuando pasa el destructor de n1, `-n1` cuando se devuelve su
 * memoria, `*` cuando se devuelve un bloque de control pedido aparte, `=n1` cuando se lee y `#2` con lo que
 * marca el contador de cada variable compartida (`#2,1` en Rust, con los débiles).
 */
import { ambitoDe } from '#dominio/laboratorios/lab07/cuatro-maneras/ambito.ts';
import { motorDeCuatroManeras as motor } from '#dominio/laboratorios/lab07/cuatro-maneras/motor.ts';
import type {
  Ejecucion,
  Estado,
  Fallo,
  Hecho,
  Lenguaje,
} from '#dominio/laboratorios/lab07/cuatro-maneras/tipos.ts';
import { configuracionDe } from './historias.ts';
import type { Historia } from './historias.ts';

/** `u`: usa algo ya liberado; `d`: lo libera dos veces; `n`: sigue un puntero nulo. */
export type Falla = 'u' | 'd' | 'n';

export interface Registro {
  readonly registro: string;
  /** Por qué se ha parado el programa, si se ha parado. */
  readonly falla: Falla | null;
  /** Nombres de lo que sigue en memoria al acabar `main`. */
  readonly queda: string;
  /** Peticiones de memoria sin devolver y sin nadie que las sujete, contadas por LeakSanitizer. */
  readonly fugas: number;
}

/** Compacta un registro para guardarlo: los pasos en los que no pasa nada se cuentan. */
export const resumir = ({ registro, falla, queda, fugas }: Registro): string =>
  `${registro.replaceAll(/\|{2,}/gu, (barras) => `|${barras.length}`)}${falla === null ? '' : `!${falla}`}${queda === '' ? '' : `$${queda}`}${fugas === 0 ? '' : `%${fugas}`}`;

function escribirHecho(lenguaje: Lenguaje, hecho: Hecho): string {
  const cuentaMemoria = lenguaje !== 'java' && lenguaje !== 'python';
  switch (hecho.tipo) {
    case 'destruye':
      return `~${hecho.objeto}`;
    case 'libera':
      return cuentaMemoria ? `-${hecho.objeto}` : '';
    case 'libera-el-bloque':
      return '*';
    case 'lee':
      return `=${hecho.objeto}`;
    case 'recolecta':
      return hecho.liberados.map((id) => `~${id}`).join('');
    case 'apunta':
    case 'deja':
    case 'cambia-de-dueno':
    case 'cuenta':
    case 'retiene':
    case 'lee-nada':
    case 'se-pierden':
    case 'falla':
      return '';
  }
}

/** Un recolector no promete ningún orden: lo que ocurre dentro de un mismo paso se ordena por nombre. */
export const sinOrden = (registro: string): string =>
  registro.replaceAll(/(?:[~=]n\d+)+/gu, (paso) => (paso.match(/[~=]n\d+/gu) ?? []).sort().join(''));

const FALLAS: Readonly<Partial<Record<Fallo['tipo'], Falla>>> = {
  'uso-despues-de-liberar': 'u',
  'liberado-dos-veces': 'd',
  'puntero-nulo': 'n',
};

const primera = ({ ejecuciones }: Estado): Ejecucion | undefined => ejecuciones[0];

function* pasosDe(
  historia: Historia,
  lenguaje: Lenguaje,
): Generator<{ estado: Estado; hechos: readonly Hecho[] }> {
  let estado: Estado = motor.iniciar(configuracionDe(historia, [lenguaje]));
  while (!estado.terminado) {
    const paso = motor.reducir(estado, { tipo: 'instruccion-entera' });
    ({ estado } = paso);
    yield {
      estado,
      hechos: paso.sucesos.flatMap((suceso) => (suceso.tipo === 'hecho' ? [suceso.hecho] : [])),
    };
  }
}

const compartidas = (historia: Historia, linea: number): readonly string[] =>
  ambitoDe(historia.programa.slice(0, linea + 1))
    .flat()
    .filter(({ vinculo }) => vinculo === 'compartido')
    .map(({ nombre }) => nombre);

/** Las variables compartidas a las que se puede preguntar por su contador detrás de una línea. */
export function compartidasTras(
  historia: Historia,
  lenguaje: 'cpp' | 'rust',
  linea: number,
): readonly string[] {
  const nombres = compartidas(historia, linea);
  if (lenguaje === 'cpp') return nombres;
  // En Rust no se puede ni mirar una variable que se ha movido.
  const conValor = new Set<string>();
  let ambito = 0;
  for (const instruccion of historia.programa.slice(0, linea + 1)) {
    if (instruccion.tipo === 'crear') conValor.add(instruccion.variable);
    if (instruccion.tipo === 'soltar' && instruccion.lugar.campo === undefined) {
      conValor.delete(instruccion.lugar.variable);
    }
    if (instruccion.tipo === 'asignar') {
      if (instruccion.paso === 'mover') conValor.delete(instruccion.de);
      if (instruccion.hacia.campo === undefined) conValor.add(instruccion.hacia.variable);
    }
    ambito += 1;
  }
  return ambito === 0 ? [] : nombres.filter((nombre) => conValor.has(nombre));
}

function escribirCuentas(
  historia: Historia,
  lenguaje: Lenguaje,
  linea: number,
  ejecucion: Ejecucion,
): string {
  if (lenguaje !== 'cpp' && lenguaje !== 'rust') return '';
  return compartidasTras(historia, lenguaje, linea)
    .map((nombre) => {
      const id = ejecucion.marcos.flat().find((una) => una.nombre === nombre)?.puntero?.objeto;
      const cuentas = ejecucion.objetos.find((objeto) => objeto.id === id)?.cuentas ?? {
        fuertes: 0,
        debiles: 0,
      };
      return lenguaje === 'cpp' ? `#${cuentas.fuertes}` : `#${cuentas.fuertes},${cuentas.debiles}`;
    })
    .join('');
}

/** Lo mismo que guarda `contrastar.ts`, pero contado por el motor. */
export function registroDelMotor(historia: Historia, lenguaje: Lenguaje): string {
  const lineas: string[] = [];
  let ultimo: Ejecucion | undefined;
  for (const { estado, hechos } of pasosDe(historia, lenguaje)) {
    ultimo = primera(estado);
    const escritos = hechos.map((hecho) => escribirHecho(lenguaje, hecho)).join('');
    const enMain = lineas.length < historia.programa.length;
    const falla = ultimo?.fallo !== null;
    const cuentas =
      ultimo === undefined || falla || !enMain
        ? ''
        : escribirCuentas(historia, lenguaje, lineas.length, ultimo);
    lineas.push(`${escritos}${cuentas}${falla ? '' : '|'}`);
  }
  if (ultimo === undefined) return '';
  const falla = ultimo.fallo === null ? null : (FALLAS[ultimo.fallo.tipo] ?? null);
  const quedan = ultimo.objetos.filter(({ ocupa }) => ocupa);
  const cuentaFugas = lenguaje === 'c' || lenguaje === 'cpp';
  return resumir({
    registro: lineas.join(''),
    falla,
    // El armazón de Rust no lo apunta: allí se sabe por lo que no se ha devuelto.
    queda: falla !== null || lenguaje === 'rust' ? '' : quedan.map(({ id }) => id).join(' '),
    fugas:
      falla !== null || !cuentaFugas
        ? 0
        : quedan.length + ultimo.objetos.filter(({ bloque }) => bloque).length,
  });
}

/** Los errores de Rust como los guarda `contrastar.ts`: código y línea, una vez cada pareja. */
export function erroresDelMotor(historia: Historia): string {
  const { errores } = motor.iniciar(configuracionDe(historia, ['rust']));
  return [...new Set(errores.map(({ codigo, instruccion }) => `${codigo}@${instruccion}`))].sort().join(' ');
}
