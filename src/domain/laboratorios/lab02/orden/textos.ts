/** Lo que se lee en la mesa `lab02/orden`: cada paso, contado. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { copiaDe } from '../coherencia/protocolo.ts';
import type { Sistema } from '../coherencia/tipos.ts';
import { enumerar } from '../comun/palabras.ts';
import { columnasDe, instruccionSiguiente, mismoFinal, quienesNoLaVen } from './modelo.ts';
import type { Hecho, Impedimento } from './modelo.ts';
import type {
  Configuracion,
  Escritura,
  Instruccion,
  Lectura,
  Maquina,
  Movimiento,
  Valores,
} from './tipos.ts';

const nombreDe = ({ variables }: Configuracion, variable: number): string => variables[variable] ?? '?';

export function enCodigo(configuracion: Configuracion, instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'escribir':
      return `${nombreDe(configuracion, instruccion.variable)} = ${instruccion.valor}`;
    case 'leer':
      return `${instruccion.registro} = ${nombreDe(configuracion, instruccion.variable)}`;
    case 'barrera':
      return 'mfence';
    case 'intercambiar': {
      const { variable, valor, registro } = instruccion;
      return `${registro === null ? '' : `${registro} = `}xchg(${nombreDe(configuracion, variable)}, ${valor})`;
    }
  }
}

export const enCodigoLaEscritura = (configuracion: Configuracion, { variable, valor }: Escritura): string =>
  `${nombreDe(configuracion, variable)} = ${valor}`;

/** «`r1 = 0` y `r2 = 1`». */
export const enCodigoElFinal = (configuracion: Configuracion, valores: Valores): string =>
  enumerar(columnasDe(configuracion).map(({ nombre }, indice) => `\`${nombre} = ${valores[indice] ?? 0}\``));

export function describirMovimiento(
  configuracion: Configuracion,
  maquina: Maquina,
  { tipo, nucleo }: Movimiento,
): string {
  if (tipo === 'vaciar') {
    const [escritura] = maquina.nucleos[nucleo]?.bufer ?? [];
    return escritura === undefined
      ? `El búfer del núcleo ${nucleo} no tiene nada que sacar`
      : `Sale del búfer del núcleo ${nucleo} \`${enCodigoLaEscritura(configuracion, escritura)}\``;
  }
  const instruccion = instruccionSiguiente(configuracion, maquina, nucleo);
  return instruccion === null
    ? `El núcleo ${nucleo} ya ha terminado`
    : `El núcleo ${nucleo} ejecuta \`${enCodigo(configuracion, instruccion)}\``;
}

export function contarImpedimento(
  configuracion: Configuracion,
  nucleo: number,
  impedimento: Impedimento,
): string {
  switch (impedimento.tipo) {
    case 'no-hay-nucleo':
      return `No hay ningún núcleo ${nucleo}. Van del 0 al ${configuracion.programas.length - 1}.`;
    case 'ha-terminado':
      return `El núcleo ${nucleo} ya ha hecho todo su programa.`;
    case 'espera-al-bufer':
      return `El núcleo ${nucleo} no puede hacer \`${enCodigo(configuracion, impedimento.instruccion)}\` mientras le queden escrituras en el búfer.`;
    case 'bufer-vacio':
      return `En el búfer del núcleo ${nucleo} no hay nada.`;
    case 'sin-buferes':
      return 'Aquí no hay búferes. Cada escritura llega a la memoria en cuanto se hace.';
  }
}

/** Las escrituras en una variable que ya se han hecho y que quien la acaba de leer no puede ver. */
function loQueNoHaVisto(
  configuracion: Configuracion,
  { nucleos }: Maquina,
  quien: number,
  { variable }: Lectura,
): string {
  const escondidas = nucleos.flatMap(({ bufer }, nucleo) => {
    const suya =
      nucleo === quien ? undefined : bufer.findLast((escritura) => escritura.variable === variable);
    return suya === undefined ? [] : [suya];
  });
  return escondidas
    .map(
      (escritura) =>
        ` El núcleo ${escritura.nucleo} ya ha hecho \`${enCodigoLaEscritura(configuracion, escritura)}\`, pero nadie más lo ve mientras siga en su búfer.`,
    )
    .join('');
}

const enSuRegistro = (registro: string | null, { valor }: Lectura): string =>
  registro === null ? '' : ` En \`${registro}\` queda ${numeroEscrito(valor)}.`;

/** El final de «ya está en la memoria»: a la vista de todos o de casi todos. */
function quienLaVe(maquina: Maquina, escritura: Escritura): string {
  const ciegos = quienesNoLaVen(maquina, escritura);
  if (ciegos.length === 0) return ', a la vista de todos.';
  return ciegos.length === maquina.nucleos.length
    ? ', pero todavía no la lee nadie, porque cada núcleo tiene otra suya esperando.'
    : `. La ven todos menos ${losQueTienenOtra(ciegos)}.`;
}

/** «el núcleo 1, que tiene otra suya esperando». */
export const losQueTienenOtra = (nucleos: readonly number[]): string =>
  nucleos.length === 1
    ? `el núcleo ${nucleos.join('')}, que tiene otra suya esperando`
    : `los núcleos ${enumerar(nucleos.map(String))}, que tienen otra suya esperando`;

function contarHecho({
  configuracion,
  maquina,
  nucleo,
  hecho,
  enCaches,
}: Pick<Contado, 'configuracion' | 'maquina' | 'nucleo' | 'hecho' | 'enCaches'>): string {
  const [enDonde, aDonde] =
    enCaches === null ? ['en la memoria', 'a la memoria'] : ['en su caché', 'a su caché'];
  const codigo = (escritura: Escritura): string => `\`${enCodigoLaEscritura(configuracion, escritura)}\``;
  switch (hecho.tipo) {
    case 'escribe':
      return hecho.espera
        ? `El núcleo ${nucleo} hace ${codigo(hecho.escritura)}. La escritura se queda en su búfer, y de momento solo la ve él.`
        : `El núcleo ${nucleo} hace ${codigo(hecho.escritura)}. Llega ${aDonde} en el acto y la ven todos.`;
    case 'lee': {
      const { lectura, registro } = hecho;
      const variable = `\`${nombreDe(configuracion, lectura.variable)}\``;
      if (lectura.de === 'bufer') {
        const fuera = maquina.visibles[lectura.variable]?.valor ?? 0;
        return `El núcleo ${nucleo} lee ${variable} y encuentra su propia escritura, que sigue en el búfer.${enSuRegistro(registro, lectura)} ${enCaches === null ? 'En la memoria' : 'Para las cachés'}, ${variable} vale ${numeroEscrito(fuera)}.`;
      }
      return `El núcleo ${nucleo} lee ${variable} ${enDonde}.${enSuRegistro(registro, lectura)}${loQueNoHaVisto(configuracion, maquina, nucleo, lectura)}`;
    }
    case 'pasa-la-barrera':
      return `El núcleo ${nucleo} pasa la barrera, porque no le queda ninguna escritura en el búfer.`;
    case 'intercambia':
      return `El núcleo ${nucleo} hace ${codigo(hecho.escritura)} con \`xchg\`. Tiene el búfer vacío, y la escritura va directa ${aDonde}.${enSuRegistro(hecho.registro, hecho.habia)}`;
    case 'sale':
      return `Sale del búfer del núcleo ${nucleo} ${codigo(hecho.escritura)}${hecho.quedan === 0 ? '' : ', que era la más antigua'}. Ya está ${enDonde}${quienLaVe(maquina, hecho.escritura)}`;
  }
}

/** Cómo queda en cada caché la línea: «La línea de `x` está en M en la caché del 0 y no está en la del 1». */
function contarCaches(configuracion: Configuracion, caches: Sistema, linea: number): string {
  const situaciones = configuracion.programas.map((_, nucleo) => {
    const { estado, datos } = copiaDe(caches, nucleo, linea);
    return `${datos === null ? 'no está' : `está en ${estado}`} en la ${nucleo === 0 ? 'caché ' : ''}del ${nucleo}`;
  });
  return ` La línea de \`${nombreDe(configuracion, linea)}\` ${enumerar(situaciones)}.`;
}

function contarFinal(
  configuracion: Configuracion,
  final: Valores,
  antes: readonly Valores[],
  alcanzables: readonly Valores[],
  imaginables: number,
): string {
  const acaba = ` Se acabó la ronda, con ${enCodigoElFinal(configuracion, final)}.`;
  if (antes.some((otro) => mismoFinal(otro, final))) return `${acaba} Ese final ya lo tenías.`;
  if (antes.length + 1 < alcanzables.length) return `${acaba} Es un final nuevo.`;
  const huecos = imaginables - alcanzables.length;
  if (huecos === 0) return `${acaba} Era el último que faltaba.`;
  return `${acaba} Con él ya los tienes todos: ${huecos === 1 ? 'el que queda en blanco no sale' : `los ${numeroEscrito(huecos)} que quedan en blanco no salen`} en ningún orden.`;
}

export interface Contado {
  readonly configuracion: Configuracion;
  readonly nucleo: number;
  readonly hecho: Hecho;
  /** Cómo queda todo después. */
  readonly maquina: Maquina;
  readonly enCaches: { readonly caches: Sistema; readonly linea: number } | null;
  readonly final: {
    readonly valores: Valores;
    readonly antes: readonly Valores[];
    readonly alcanzables: readonly Valores[];
    readonly imaginables: number;
  } | null;
}

export function contarMovimiento({
  configuracion,
  nucleo,
  hecho,
  maquina,
  enCaches,
  final,
}: Contado): string {
  return [
    contarHecho({ configuracion, maquina, nucleo, hecho, enCaches }),
    enCaches === null ? '' : contarCaches(configuracion, enCaches.caches, enCaches.linea),
    final === null
      ? ''
      : contarFinal(configuracion, final.valores, final.antes, final.alcanzables, final.imaginables),
  ].join('');
}
