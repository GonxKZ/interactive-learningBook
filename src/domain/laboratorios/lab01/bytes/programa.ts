/** Ejecutar el programa de la mesa `bytes`: qué byte va a qué sitio. Todo puro y sin textos. */
import { patronDe } from '../comun/bits.ts';
import {
  LARGO,
  type Celda,
  type ConfiguracionDeBytes,
  type EstadoDeBytes,
  type HechoDeBytes,
  type Linea,
  type Orden,
  type VariableDeBytes,
} from './estado.ts';
import {
  huellaAlEscribir,
  reglaAlEscribir,
  reglaAlLeer,
  tipoQueHabia,
  type Huella,
  type Regla,
} from './norma.ts';
import { bitsDe, bytesDe, patronEscrito, type Tipo } from './tipos.ts';

type LineaDe<Clase extends Linea['clase']> = Extract<Linea, { clase: Clase }>;

/** El byte de peso 256ᵏ de un número. */
export const byteDe = (patron: bigint, peso: number): number => Number((patron >> BigInt(8 * peso)) & 0xffn);

/** Qué peso tiene, en un número de `cuantos` bytes, el que está `lugar` direcciones después del primero. */
export const pesoDelLugar = (orden: Orden, cuantos: number, lugar: number): number =>
  orden === 'little' ? lugar : cuantos - 1 - lugar;

/** El número que forman unos bytes seguidos si se leen en ese orden. */
export const juntar = (bytes: readonly number[], orden: Orden): bigint =>
  bytes.reduce(
    (suma, byte, lugar) => suma | (BigInt(byte) << BigInt(8 * pesoDelLugar(orden, bytes.length, lugar))),
    0n,
  );

/** El mismo número con los bytes en el orden contrario. */
export const darLaVuelta = (patron: bigint, cuantos: number): bigint =>
  juntar(
    Array.from({ length: cuantos }, (_, lugar) => byteDe(patron, lugar)),
    'big',
  );

/* Empezar ----------------------------------------------------------------------------------------- */

const VACIA: Celda = { valor: 0, escrito: 0, huella: null };

const sinLlegar = (nombre: string, tipo: Tipo): VariableDeBytes => ({
  nombre,
  tipo,
  patron: 0n,
  llegados: Array.from({ length: bytesDe(tipo) }, () => false),
});

const llena = (nombre: string, tipo: Tipo, patron: bigint): VariableDeBytes => ({
  nombre,
  tipo,
  patron,
  llegados: Array.from({ length: bytesDe(tipo) }, () => true),
});

export const estaCompleta = ({ llegados }: VariableDeBytes): boolean => llegados.every(Boolean);

export function empezar({ direccion, orden, lineas, mirando }: ConfiguracionDeBytes): EstadoDeBytes {
  return {
    direccion,
    orden,
    lineas,
    mirando,
    linea: 0,
    hechos: 0,
    memoria: Array.from({ length: LARGO }, () => VACIA),
    variables: lineas.flatMap((linea) =>
      linea.clase === 'declara' || linea.clase === 'lee' ? [sinLlegar(linea.nombre, linea.tipo)] : [],
    ),
    reglas: lineas.map(() => null),
  };
}

/** Un carácter que se puede poner entre comillas en C sin más. */
export const esImprimible = (byte: number): boolean =>
  byte >= 0x20 && byte < 0x7f && byte !== 0x22 && byte !== 0x5c;

/** Si unos bytes se escriben en C como un texto o, si no, como una lista de `uint8_t`. */
export const sonTexto = (bytes: readonly number[]): boolean => bytes.every(esImprimible);

export const variableDe = ({ variables }: EstadoDeBytes, nombre: string): VariableDeBytes | undefined =>
  variables.find((una) => una.nombre === nombre);

/** Cuántos bytes mueve una línea; cero si no toca la tira. */
export function cuantosMueve(estado: Pick<EstadoDeBytes, 'variables'>, linea: Linea): number {
  switch (linea.clase) {
    case 'guarda': {
      const suya = estado.variables.find(({ nombre }) => nombre === linea.nombre);
      return suya === undefined ? 0 : bytesDe(suya.tipo);
    }
    case 'copia':
      return linea.bytes.length;
    case 'lee':
      return bytesDe(linea.tipo);
    case 'declara':
    case 'a-red':
      return 0;
  }
}

/** Si todo lo que mueve la línea cae dentro de la tira. */
export function cabeEnLaTira(estado: Pick<EstadoDeBytes, 'variables'>, linea: Linea): boolean {
  if (linea.clase === 'declara' || linea.clase === 'a-red') return true;
  return Number.isInteger(linea.en) && linea.en >= 0 && linea.en + cuantosMueve(estado, linea) <= LARGO;
}

/** El orden en que una lectura coloca los bytes: el de la máquina, o el que está escrito en la cuenta. */
export function ordenAlLeer({ orden }: Pick<EstadoDeBytes, 'orden'>, { como }: LineaDe<'lee'>): Orden {
  switch (como) {
    case 'memcpy':
    case 'puntero':
      return orden;
    case 'primero-el-mas':
      return 'big';
    case 'primero-el-menos':
      return 'little';
  }
}

/* Avanzar ----------------------------------------------------------------------------------------- */

export interface Paso {
  readonly estado: EstadoDeBytes;
  readonly hechos: readonly HechoDeBytes[];
}

const conVariable = (estado: EstadoDeBytes, nueva: VariableDeBytes): readonly VariableDeBytes[] =>
  estado.variables.map((una) => (una.nombre === nueva.nombre ? nueva : una));

const conByte = (estado: EstadoDeBytes, en: number, valor: number, huella: Huella): readonly Celda[] =>
  estado.memoria.with(en, { valor, escrito: valor, huella });

/** Deja la línea hecha si ya se han movido todos sus bytes, y apunta la regla de C que se le aplica. */
function cerrar(
  estado: EstadoDeBytes,
  cuantos: number,
  hecho: HechoDeBytes,
  alAcabar: (acabado: EstadoDeBytes) => { readonly regla: Regla; readonly hechos: readonly HechoDeBytes[] },
): Paso {
  const hechos = estado.hechos + 1;
  if (hechos < cuantos) return { estado: { ...estado, hechos }, hechos: [hecho] };
  const { regla, hechos: ultimos } = alAcabar(estado);
  return {
    estado: {
      ...estado,
      linea: estado.linea + 1,
      hechos: 0,
      reglas: estado.reglas.with(estado.linea, regla),
    },
    hechos: [hecho, ...ultimos],
  };
}

function guardarByte(estado: EstadoDeBytes, linea: LineaDe<'guarda'>, variable: VariableDeBytes): Paso {
  const { tipo, patron } = variable;
  const [de, lugar] = [bytesDe(tipo), estado.hechos];
  const peso = pesoDelLugar(estado.orden, de, lugar);
  const valor = byteDe(patron, peso);
  const direccion = estado.direccion + linea.en;
  const antes = estado.memoria[linea.en + lugar]?.huella ?? null;
  const huella = huellaAlEscribir(tipo, linea.en, linea.como === 'puntero', antes);
  const despues = { ...estado, memoria: conByte(estado, linea.en + lugar, valor, huella) };
  const regla: Regla = linea.como === 'memcpy' ? 'copia' : reglaAlEscribir(tipo, direccion);
  return cerrar(
    despues,
    de,
    { tipo: 'byte-guardado', linea, con: tipo, direccion: direccion + lugar, valor, peso, de },
    () => ({
      regla,
      hechos: [
        {
          tipo: 'norma',
          regla,
          con: linea.como === 'memcpy' ? null : tipo,
          direccion,
          lee: false,
          habia: null,
        },
      ],
    }),
  );
}

function copiarByte(estado: EstadoDeBytes, linea: LineaDe<'copia'>): Paso {
  const lugar = estado.hechos;
  const valor = linea.bytes[lugar] ?? 0;
  const direccion = estado.direccion + linea.en + lugar;
  const despues = {
    ...estado,
    memoria: conByte(estado, linea.en + lugar, valor, {
      tipo: sonTexto(linea.bytes) ? 'texto' : 'bytes',
      desde: linea.en,
    }),
  };
  return cerrar(despues, linea.bytes.length, { tipo: 'byte-copiado', linea, direccion, valor }, () => ({
    regla: 'copia',
    hechos: [],
  }));
}

function leerByte(estado: EstadoDeBytes, linea: LineaDe<'lee'>, variable: VariableDeBytes): Paso {
  const [de, lugar] = [bytesDe(linea.tipo), estado.hechos];
  const orden = ordenAlLeer(estado, linea);
  const peso = pesoDelLugar(orden, de, lugar);
  const valor = estado.memoria[linea.en + lugar]?.valor ?? 0;
  // La primera vez se empieza de cero, aunque la variable tuviera ya un valor.
  const base = lugar === 0 ? sinLlegar(linea.nombre, linea.tipo) : variable;
  const nueva: VariableDeBytes = {
    ...base,
    patron: base.patron | (BigInt(valor) << BigInt(8 * peso)),
    llegados: base.llegados.with(peso, true),
  };
  const direccion = estado.direccion + linea.en;
  const huellas = estado.memoria.slice(linea.en, linea.en + de).map(({ huella }) => huella);
  const regla = ((): Regla => {
    if (linea.como === 'memcpy') return 'copia';
    if (linea.como !== 'puntero') return 'byte-a-byte';
    return reglaAlLeer(linea.tipo, direccion, linea.en, huellas);
  })();
  return cerrar(
    { ...estado, variables: conVariable(estado, nueva) },
    de,
    { tipo: 'byte-leido', linea, orden, direccion: direccion + lugar, valor, peso, de },
    () => ({
      regla,
      hechos: [
        { tipo: 'leida', variable: nueva },
        {
          tipo: 'norma',
          regla,
          con: linea.como === 'puntero' ? linea.tipo : null,
          direccion,
          lee: true,
          habia: tipoQueHabia(linea.tipo, linea.en, huellas),
        },
      ],
    }),
  );
}

/** Hace el paso siguiente del programa; `null` si ya ha terminado. */
export function avanzar(estado: EstadoDeBytes): Paso | null {
  const linea = estado.lineas[estado.linea];
  if (linea === undefined) return null;
  const siguiente = { ...estado, linea: estado.linea + 1 };
  switch (linea.clase) {
    case 'declara': {
      const patron = patronEscrito(linea.tipo, linea.texto) ?? 0n;
      const variable = llena(linea.nombre, linea.tipo, patron);
      return {
        estado: { ...siguiente, variables: conVariable(estado, variable) },
        hechos: [{ tipo: 'declarada', variable, texto: linea.texto }],
      };
    }
    case 'guarda': {
      const variable = variableDe(estado, linea.nombre);
      return variable === undefined
        ? { estado: siguiente, hechos: [] }
        : guardarByte(estado, linea, variable);
    }
    case 'copia':
      return linea.bytes.length === 0 ? { estado: siguiente, hechos: [] } : copiarByte(estado, linea);
    case 'lee':
      return leerByte(estado, linea, variableDe(estado, linea.nombre) ?? sinLlegar(linea.nombre, linea.tipo));
    case 'a-red': {
      const antes = variableDe(estado, linea.nombre);
      if (antes === undefined) return { estado: siguiente, hechos: [] };
      const patron =
        estado.orden === 'little' ? darLaVuelta(antes.patron, bytesDe(antes.tipo)) : antes.patron;
      const despues = { ...antes, patron: patronDe(patron, bitsDe(antes.tipo)) };
      return {
        estado: { ...siguiente, variables: conVariable(estado, despues) },
        hechos: [{ tipo: 'a-red', orden: estado.orden, antes, despues }],
      };
    }
  }
}
