/**
 * Las cuentas del dibujo del canal, sin nada de pantalla: qué dejó cada ciclo en cada etapa, qué enseña cada
 * instrucción según por dónde va y por qué cable le llega un valor.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { codigoDe, enLaEtapa, idDeRegistro, rotuloDe } from '#dominio/laboratorios/lab02/canal/cauce.ts';
import { hexadecimal } from '#dominio/laboratorios/lab02/canal/relato.ts';
import { ETAPAS } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import type {
  Burbuja,
  CausaDeBurbuja,
  Entrada,
  EstadoDeCanal,
  Etapa,
  InstruccionEnVuelo,
  Origen,
} from '#dominio/laboratorios/lab02/canal/tipos.ts';
import { destinoDe, fuentesDe } from '#dominio/laboratorios/lab02/comun/riscv/instrucciones.ts';
import type { Registro } from '#dominio/laboratorios/lab02/comun/riscv/instrucciones.ts';
import { aNumero } from '#dominio/laboratorios/lab02/comun/riscv/semantica.ts';
import { escritor } from '#dominio/texto/numeros.ts';

// — La huella ——————————————————————————————————————————————————————————————————————————————

/** Lo que hubo en una etapa durante un ciclo que ya pasó. */
export type Huella =
  | { readonly clase: 'nada' }
  | { readonly clase: 'instruccion'; readonly id: number }
  | { readonly clase: 'burbuja'; readonly numero: number; readonly causa: CausaDeBurbuja };

export interface Columna {
  readonly ciclo: number;
  readonly etapas: Readonly<Record<Etapa, Huella>>;
}

const NADA: Huella = { clase: 'nada' };

/** Una burbuja baja una etapa por ciclo hasta WB, salvo la que se tapa en el mismo ciclo en que nació. */
function estuvoEn({ ciclo, etapa, situacion }: Burbuja, cuando: number, donde: Etapa): boolean {
  const lleva = cuando - ciclo;
  if (lleva < 0 || (situacion === 'tapada' && lleva > 0)) return false;
  return ETAPAS.indexOf(etapa) + lleva === ETAPAS.indexOf(donde);
}

function huellaEn({ filas, burbujas }: EstadoDeCanal, cuando: number, donde: Etapa): Huella {
  const fila = filas.find(({ entro, etapas }) => etapas[cuando - entro] === donde);
  if (fila !== undefined) return { clase: 'instruccion', id: fila.id };
  const burbuja = burbujas.find((una) => estuvoEn(una, cuando, donde));
  return burbuja === undefined ? NADA : { clase: 'burbuja', numero: burbuja.numero, causa: burbuja.causa };
}

/** Los últimos ciclos antes de este, del más viejo al más reciente. */
export function huellas(estado: EstadoDeCanal, cuantas: number): readonly Columna[] {
  const primero = Math.max(1, estado.ciclo - cuantas);
  return Array.from({ length: Math.max(0, estado.ciclo - primero) }, (_, i) => {
    const ciclo = primero + i;
    const en = (etapa: Etapa): Huella => huellaEn(estado, ciclo, etapa);
    return { ciclo, etapas: { if: en('if'), id: en('id'), ex: en('ex'), mem: en('mem'), wb: en('wb') } };
  });
}

// — La cinta de lo que ha salido ————————————————————————————————————————————————————————————

/** Lo que ya no está en ninguna etapa: una instrucción terminada o tirada, o un hueco que ha pasado. */
export type Sello =
  | { readonly clase: 'instruccion'; readonly id: number; readonly tirada: boolean }
  | { readonly clase: 'burbuja'; readonly numero: number; readonly causa: CausaDeBurbuja };

/** Todo lo que ha salido del cauce, de lo último a lo primero. */
export function cintaDe({ filas, burbujas, etapas }: EstadoDeCanal): readonly Sello[] {
  const dentro = ETAPAS.map((etapa) => etapas[etapa]);
  const instrucciones = filas
    .filter(({ id }) => !dentro.some((quien) => quien?.tipo === 'instruccion' && quien.id === id))
    .map(({ id, entro, etapas: suyas, salida }) => ({
      sale: entro + suyas.length,
      sello: { clase: 'instruccion', id, tirada: salida.startsWith('anulada') } as const,
    }));
  const huecos = burbujas
    .filter(({ numero }) => !dentro.some((quien) => quien?.tipo === 'burbuja' && quien.numero === numero))
    .map(({ numero, causa, ciclo, etapa, situacion }) => ({
      sale: situacion === 'tapada' ? ciclo : ciclo + ETAPAS.length - ETAPAS.indexOf(etapa),
      sello: { clase: 'burbuja', numero, causa } as const,
    }));
  return [...instrucciones, ...huecos].toSorted((a, b) => b.sale - a.sale).map(({ sello }) => sello);
}

// — Lo que lleva cada instrucción ———————————————————————————————————————————————————————————

const conPocasCifras = escritor({ maximumSignificantDigits: 4 });

/** Un valor tal como cabe en una casilla: el entero, o el número si el registro es de coma flotante. */
export const escrito = ({ banco }: Pick<Registro, 'banco'>, valor: number): string =>
  banco === 'x' ? String(valor) : conPocasCifras(aNumero(valor));

export interface Operando {
  readonly pieza: IdPieza;
  readonly registro: string;
  readonly usado: string;
  /** Lo que ponía en el banco, si ha operado con otra cosa. */
  readonly tachado: string | null;
  readonly origen: Origen;
}

/** Lo que se lee debajo del nombre de una instrucción. */
export type Apunte =
  | { readonly clase: 'busca'; readonly direccion: string }
  | { readonly clase: 'lee'; readonly registros: readonly string[] }
  | { readonly clase: 'espera'; readonly registro: string | null; readonly a: number | null }
  | {
      readonly clase: 'lleva';
      readonly operandos: readonly Operando[];
      /** Adónde va en la memoria una carga o un almacenamiento. */
      readonly direccion: string | null;
      readonly resultado: Resultado | null;
    };

export interface Resultado {
  readonly pieza: IdPieza;
  /** Lo que va delante del valor: el registro que lo recibe, la dirección a la que va. */
  readonly rotulo: string;
  readonly valor: string;
}

function operandosDe({ id, entradas, efecto }: InstruccionEnVuelo): readonly Operando[] {
  if (efecto === null) return [];
  const uno = (entrada: Entrada | null, letra: 'a' | 'b'): readonly Operando[] => {
    if (entrada === null) return [];
    const { registro, leido, usado, origen } = entrada;
    return [
      {
        pieza: `inst-${id}/${letra}`,
        registro: rotuloDe(registro),
        usado: escrito(registro, usado),
        tachado: origen === 'banco' || leido === usado ? null : escrito(registro, leido),
        origen,
      },
    ];
  };
  return [...uno(entradas[0], 'a'), ...uno(entradas[1], 'b')];
}

/** Lo que sale de una instrucción. Una carga lleva primero la dirección y después el dato. */
export function resultadoDe(estado: EstadoDeCanal, instruccion: InstruccionEnVuelo): Resultado | null {
  const { id, indice, efecto, resultado } = instruccion;
  if (efecto === null) return null;
  const pieza: IdPieza = `inst-${id}/resultado`;
  const destino = destinoDe(codigoDe(estado, indice));
  switch (efecto.tipo) {
    case 'bifurcacion':
      return {
        pieza,
        rotulo: '',
        valor: efecto.tomada ? hexadecimal(efecto.destino) : 'no salta',
      };
    case 'almacenamiento':
      return null;
    case 'carga':
      return resultado === null || destino === null
        ? { pieza, rotulo: destino === null ? '' : rotuloDe(destino), valor: '…' }
        : { pieza, rotulo: rotuloDe(destino), valor: escrito(destino, resultado) };
    case 'valor':
    case 'salto':
      return resultado === null
        ? null
        : {
            pieza,
            rotulo: destino === null ? 'zero' : rotuloDe(destino),
            valor: escrito(destino ?? { banco: 'x' }, resultado),
          };
  }
}

/** La burbuja que se ha abierto en este ciclo porque esta instrucción tenía que esperar. */
export const esperaDe = ({ burbujas, ciclo }: EstadoDeCanal, id: number): Burbuja | undefined =>
  burbujas.find((una) => una.afectada === id && una.ciclo === ciclo && una.causa !== 'control');

export function apunteDe(estado: EstadoDeCanal, etapa: Etapa, instruccion: InstruccionEnVuelo): Apunte {
  if (instruccion.efecto !== null)
    return {
      clase: 'lleva',
      operandos: operandosDe(instruccion),
      direccion: 'direccion' in instruccion.efecto ? hexadecimal(instruccion.efecto.direccion) : null,
      resultado: resultadoDe(estado, instruccion),
    };
  if (etapa === 'if') return { clase: 'busca', direccion: hexadecimal(instruccion.pc) };
  const espera = esperaDe(estado, instruccion.id);
  if (espera === undefined)
    return { clase: 'lee', registros: fuentesDe(codigoDe(estado, instruccion.indice)).map(rotuloDe) };
  return { clase: 'espera', registro: registroEsperado(estado, instruccion, espera), a: espera.causante };
}

/** El registro por el que se espera: el que lee la que espera y escribe la que la hace esperar. */
function registroEsperado(
  estado: EstadoDeCanal,
  { indice }: InstruccionEnVuelo,
  { causante }: Burbuja,
): string | null {
  const otra = estado.filas.find(({ id }) => id === causante);
  const destino = otra === undefined ? null : destinoDe(codigoDe(estado, otra.indice));
  if (destino === null) return null;
  const suyo = fuentesDe(codigoDe(estado, indice)).find((una) => idDeRegistro(una) === idDeRegistro(destino));
  return suyo === undefined ? null : rotuloDe(suyo);
}

// — Los atajos ————————————————————————————————————————————————————————————————————————————

export type Salida = Exclude<Origen, 'banco'>;

export interface Atajo {
  readonly sale: Salida;
  /** La etapa donde está la que lo recibe. */
  readonly llega: 'id' | 'ex';
  readonly pieza: IdPieza;
  readonly instruccion: IdPieza;
  readonly valor: string;
}

/** Los valores que en este ciclo han llegado por un atajo. */
export function atajosDe({ etapas, configuracion }: EstadoDeCanal): readonly Atajo[] {
  // La que comparó en ID llega a EX con lo que ya tenía: el atajo fue en el ciclo anterior.
  const donde = (['id', 'ex'] as const).filter((etapa) => {
    const instruccion = enLaEtapa(etapas, etapa);
    if (instruccion === null || instruccion.efecto === null) return false;
    const enId = configuracion.resolucionDeSalto === 'id' && esDeSalto(instruccion);
    return enId === (etapa === 'id');
  });
  return donde.flatMap((llega) => {
    const instruccion = enLaEtapa(etapas, llega);
    if (instruccion === null) return [];
    return operandosDe(instruccion).flatMap(({ origen, pieza, usado }) =>
      origen === 'banco'
        ? []
        : [{ sale: origen, llega, pieza, instruccion: `inst-${instruccion.id}` as const, valor: usado }],
    );
  });
}

const esDeSalto = ({ efecto }: InstruccionEnVuelo): boolean =>
  efecto?.tipo === 'bifurcacion' || efecto?.tipo === 'salto';

// — El banco de registros —————————————————————————————————————————————————————————————————

/** Las instrucciones que están dentro y van a escribir un registro, de la más vieja a la más joven. */
export function pendientesDe(estado: EstadoDeCanal, registro: Registro): readonly number[] {
  return (['mem', 'ex', 'id', 'if'] as const).flatMap((etapa) => {
    const instruccion = enLaEtapa(estado.etapas, etapa);
    const destino = instruccion === null ? null : destinoDe(codigoDe(estado, instruccion.indice));
    return instruccion !== null && destino !== null && idDeRegistro(destino) === idDeRegistro(registro)
      ? [instruccion.id]
      : [];
  });
}

// — Dónde va cada cable ———————————————————————————————————————————————————————————————————

/** Alto de una etapa y de una compuerta, en las unidades del dibujo de los cables. `vista.css` usa la misma proporción. */
export const ALTO = { etapa: 100, compuerta: 41 } as const;
const PASO = ALTO.etapa + ALTO.compuerta;
export const ALTO_DEL_CAUCE = ETAPAS.length * PASO - ALTO.compuerta;
/** Lo que sobresale el cable más largo, de 10 que hay. */
const VUELO: Readonly<Record<Salida, number>> = { 'ex-mem': 6, 'mem-wb': 9, wb: 12 };

const techoDe = (etapa: Etapa): number => ETAPAS.indexOf(etapa) * PASO;
/** A qué altura sale un valor: de la compuerta que lo guarda, o de WB mientras lo escribe. */
const SALE_DE: Readonly<Record<Salida, number>> = {
  'ex-mem': techoDe('mem') - ALTO.compuerta / 2,
  'mem-wb': techoDe('wb') - ALTO.compuerta / 2,
  wb: techoDe('wb') + ALTO.etapa / 2,
};
/** Los tres llegan juntos a los operandos, cada uno un poco más arriba que el anterior. */
const LLEGA_A: Readonly<Record<Salida, number>> = { 'ex-mem': 84, 'mem-wb': 68, wb: 52 };

/** El cable de un atajo, de donde está el valor a la entrada de quien lo usa. Va hacia atrás: sube. */
export function cable(sale: Salida, llega: Atajo['llega']): string {
  const [desde, hasta, vuelo] = [SALE_DE[sale], techoDe(llega) + LLEGA_A[sale], VUELO[sale]];
  return `M0 ${desde}C${vuelo} ${desde} ${vuelo} ${hasta} 0 ${hasta}`;
}

/** La línea que va de la que espera a la que tiene lo que le falta. */
export function lazo(desde: Etapa, hasta: Etapa): string {
  const [arriba, abajo] = [techoDe(desde) + ALTO.etapa / 2, techoDe(hasta) + ALTO.etapa / 4];
  return `M0 ${arriba}C8 ${arriba} 8 ${abajo} 0 ${abajo}`;
}

// — Lo que guarda una compuerta ————————————————————————————————————————————————————————————

/** Lo que deja una etapa para la siguiente, en una palabra. Vacío si no hay nada o lo que baja es un hueco. */
export function guardaDe(estado: EstadoDeCanal, para: Exclude<Etapa, 'if'>): string {
  const instruccion = enLaEtapa(estado.etapas, para);
  if (instruccion === null) return '';
  const { indice, entradas, efecto, resultado } = instruccion;
  const destino = destinoDe(codigoDe(estado, indice));
  switch (para) {
    case 'id':
      return hexadecimal(estado.programa.instrucciones[indice]?.palabra ?? 0);
    case 'ex':
      return entradas.flatMap((una) => (una === null ? [] : [escrito(una.registro, una.leido)])).join(' · ');
    case 'mem':
      if (efecto !== null && 'direccion' in efecto) return hexadecimal(efecto.direccion);
      return resultado === null ? '' : escrito(destino ?? { banco: 'x' }, resultado);
    case 'wb':
      return resultado === null ? '' : escrito(destino ?? { banco: 'x' }, resultado);
  }
}
