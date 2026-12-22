import { campo, de, direccionEn, trozo } from './bits.ts';
import type { Campo } from './tipos.ts';
import { registro64, SE_CUMPLE } from './x86-nombres.ts';
import type {
  Ancho,
  Aritmetica,
  Desplaza,
  EnMemoria,
  EnRegistro,
  InstruccionX86,
  Operacion,
  Operando,
  SinOperandos,
} from './x86-tipos.ts';

/** Leer los bytes de una instrucción de x86-64, de izquierda a derecha, que es como hay que leerlos. */

export interface LeidaX86 {
  readonly largo: number;
  readonly campos: readonly Campo[];
  /** `null` si no la conoce. `largo` dice entonces hasta dónde ha tenido que mirar. */
  readonly instruccion: InstruccionX86 | null;
}

const ARITMETICAS = [
  'add',
  'or',
  'adc',
  'sbb',
  'and',
  'sub',
  'xor',
  'cmp',
] as const satisfies readonly Aritmetica[];
const DESPLAZAMIENTOS = [
  'rol',
  'ror',
  'rcl',
  'rcr',
  'shl',
  'shr',
  undefined,
  'sar',
] as const satisfies readonly (Desplaza | undefined)[];
const DE_BITS = ['bt', 'bts', 'btr', 'btc'] as const;
const ESCALAS = [1, 2, 4, 8] as const;

interface Prefijos {
  readonly grande: boolean;
  readonly corto: boolean;
  readonly repite: boolean;
  readonly segmento: EnMemoria['segmento'];
  readonly hayRex: boolean;
  /** Los cuartos bits de los números de registro, ya con su peso. */
  readonly r: 0 | 8;
  readonly x: 0 | 8;
  readonly b: 0 | 8;
}

/** Va leyendo bytes y apuntando qué era cada uno. Si se acaban, lee ceros: quien llama mira cuánto ha leído. */
class Lector {
  readonly campos: Campo[] = [];
  lugar = 0;
  readonly #bytes: readonly number[];

  constructor(bytes: readonly number[]) {
    this.#bytes = bytes;
  }

  mirar(): number {
    return this.#bytes[this.lugar] ?? 0;
  }

  apuntar(id: string, nombre: string, alto: number, bajo: number, significa: string): void {
    const primero = 8 * this.lugar;
    this.campos.push(campo(this.#bytes, id, nombre, [[primero + alto, primero + bajo]], significa));
  }

  /** Un byte entero que es un solo campo. */
  byte(id: string, nombre: string, significa: string): number {
    const valor = this.mirar();
    this.apuntar(id, nombre, 7, 0, significa);
    this.lugar += 1;
    return valor;
  }

  /** Un número de varios bytes, con el de menos peso delante. */
  numero(id: string, nombre: string, cuantos: Ancho): bigint {
    const suyos = Array.from({ length: cuantos }, (_, lugar) => BigInt(this.#bytes[this.lugar + lugar] ?? 0));
    const valor = BigInt.asIntN(
      8 * cuantos,
      suyos.reduce((suma, byte, lugar) => suma + (byte << BigInt(8 * lugar)), 0n),
    );
    const orden = cuantos === 1 ? '' : ' El byte de menos peso va delante.';
    this.apuntar(id, nombre, 8 * cuantos - 1, 0, `Vale ${String(valor).replace('-', '−')}.${orden}`);
    this.lugar += cuantos;
    return valor;
  }
}

function leerPrefijos(lector: Lector): Prefijos {
  let corto = false;
  let repite = false;
  let segmento: Prefijos['segmento'] = null;
  for (let numero = 1; lector.lugar < 15; numero += 1) {
    const id = `prefijo-${numero}`;
    const byte = lector.mirar();
    if (byte === 0x66) {
      corto = true;
      lector.byte(id, 'Prefijo de tamaño', 'Pide operandos de 16 bits, o completa el código de operación.');
    } else if (byte === 0x2e || byte === 0x64 || byte === 0x65) {
      segmento = byte === 0x2e ? 'cs' : byte === 0x64 ? 'fs' : 'gs';
      lector.byte(id, 'Prefijo de segmento', `Suma a la dirección lo que guarda el registro ${segmento}.`);
    } else if (byte === 0xf3) {
      repite = true;
      lector.byte(
        id,
        'Prefijo de repetición',
        'Repite la instrucción tantas veces como diga rcx, o completa el código de operación.',
      );
    } else break;
  }
  const byte = lector.mirar();
  const comunes = { corto, repite, segmento };
  if (trozo(byte, 7, 4) !== 4) return { ...comunes, grande: false, hayRex: false, r: 0, x: 0, b: 0 };
  const bit = (cual: number): 0 | 8 => (trozo(byte, cual, cual) === 1 ? 8 : 0);
  lector.apuntar(
    'rex',
    'Prefijo REX',
    7,
    4,
    'Los bits 0100 delante del código de operación anuncian que es un REX.',
  );
  lector.apuntar(
    'w',
    'W',
    3,
    3,
    bit(3) === 8 ? 'Un 1: los operandos son de 64 bits.' : 'Un 0: el tamaño de siempre, 32 bits.',
  );
  lector.apuntar('r', 'R', 2, 2, 'El cuarto bit del registro que nombra reg.');
  lector.apuntar('x', 'X', 1, 1, 'El cuarto bit del registro que hace de índice.');
  lector.apuntar('b', 'B', 0, 0, 'El cuarto bit del registro que nombran rm o la base.');
  lector.lugar += 1;
  return { ...comunes, grande: bit(3) === 8, hayRex: true, r: bit(2), x: bit(1), b: bit(0) };
}

interface Modrm {
  /** Los tres bits del centro, sin REX: en algunas familias completan el código de operación. */
  readonly extra: number;
  readonly reg: number;
  readonly rm: { readonly registro: number } | Omit<EnMemoria, 'ancho'>;
}

const QUIEN_ES = (tresBits: number, cuarto: 0 | 8): string =>
  `${tresBits.toString(2).padStart(3, '0')}${cuarto === 8 ? ', con el 1 de REX delante,' : ''} es ${registro64(tresBits + cuarto)}.`;

function leerModrm(lector: Lector, prefijos: Prefijos, extiende: string | null): Modrm {
  const byte = lector.mirar();
  const mod = trozo(byte, 7, 6);
  const extra = trozo(byte, 5, 3);
  const rm = trozo(byte, 2, 0);
  const conSib = mod !== 3 && rm === 4;
  const desdeElPc = mod === 0 && rm === 5;
  const modos = [
    desdeElPc ? 'En memoria, contando desde la instrucción siguiente.' : 'En memoria, sin desplazamiento.',
    'En memoria, con un desplazamiento de un byte.',
    'En memoria, con un desplazamiento de cuatro bytes.',
    'El otro operando es un registro.',
  ];
  lector.apuntar('mod', 'Modo', 7, 6, de(modos, mod));
  lector.apuntar(
    'reg',
    extiende === null ? 'Registro' : 'Más código de operación',
    5,
    3,
    extiende ?? QUIEN_ES(extra, prefijos.r),
  );
  const quienRm = conSib
    ? 'La dirección la explica el byte siguiente.'
    : desdeElPc
      ? 'Aquí no es rbp: la dirección sale del contador de programa.'
      : QUIEN_ES(rm, prefijos.b);
  lector.apuntar('rm', 'Registro o memoria', 2, 0, quienRm);
  lector.lugar += 1;
  const comunes = { extra, reg: extra + prefijos.r };
  if (mod === 3) return { ...comunes, rm: { registro: rm + prefijos.b } };

  let base: number | null = desdeElPc ? null : rm + prefijos.b;
  let indice: number | null = null;
  let escala: EnMemoria['escala'] = 1;
  let sibDeMas = false;
  if (conSib) {
    const sib = lector.mirar();
    const cualIndice = trozo(sib, 5, 3) + prefijos.x;
    const cualBase = trozo(sib, 2, 0);
    escala = ESCALAS[trozo(sib, 7, 6)] ?? 1;
    indice = cualIndice === 4 ? null : cualIndice;
    base = mod === 0 && cualBase === 5 ? null : cualBase + prefijos.b;
    sibDeMas = indice === null && (escala !== 1 || (base !== null && cualBase !== 4));
    lector.apuntar('escala', 'Escala', 7, 6, `El índice se multiplica por ${escala}.`);
    lector.apuntar(
      'indice',
      'Índice',
      5,
      3,
      indice === null ? '100 quiere decir que no hay índice.' : QUIEN_ES(trozo(sib, 5, 3), prefijos.x),
    );
    lector.apuntar(
      'base',
      'Base',
      2,
      0,
      base === null ? 'Con este modo, 101 quiere decir que no hay base.' : QUIEN_ES(cualBase, prefijos.b),
    );
    lector.lugar += 1;
  }
  const ancho = mod === 1 ? 1 : mod === 2 || base === null ? 4 : 0;
  const desplazamiento = ancho === 0 ? 0 : Number(lector.numero('desplazamiento', 'Desplazamiento', ancho));
  return {
    ...comunes,
    rm: {
      tipo: 'memoria',
      base,
      indice,
      escala,
      desplazamiento,
      desdeElPc,
      segmento: prefijos.segmento,
      sibDeMas,
    },
  };
}

/** Todo lo que hace falta para leer lo que viene detrás del código de operación. */
interface Contexto {
  readonly lector: Lector;
  readonly prefijos: Prefijos;
  readonly direccion: bigint;
  /** El ancho de los operandos cuando no son de un byte. */
  readonly normal: 2 | 4 | 8;
}
type Hallada = InstruccionX86 | null;

const instruccion = (
  operacion: Operacion,
  ancho: Ancho,
  operandos: readonly Operando[] = [],
  resto: Partial<InstruccionX86> = {},
): InstruccionX86 => ({ operacion, ancho, operandos, condicion: 0, repite: false, ...resto });

const enRegistro = (numero: number, ancho: Ancho, { hayRex }: Prefijos): EnRegistro => ({
  tipo: 'registro',
  numero,
  ancho,
  // Sin REX, los bytes 4 a 7 son los segundos bytes de los cuatro primeros registros.
  segundoByte: ancho === 1 && !hayRex && numero >= 4 && numero < 8,
});
const operandoRm = (rm: Modrm['rm'], ancho: Ancho, prefijos: Prefijos): EnRegistro | EnMemoria =>
  'registro' in rm ? enRegistro(rm.registro, ancho, prefijos) : { ...rm, ancho };

/** Los inmediatos no pasan de cuatro bytes: en las de 64 bits se extiende el signo. */
function inmediato({ lector }: Contexto, ancho: Ancho): Operando {
  const valor = lector.numero('inmediato', 'Inmediato', ancho === 8 ? 4 : ancho);
  return { tipo: 'inmediato', valor: ancho === 2 || ancho === 4 ? BigInt.asUintN(8 * ancho, valor) : valor };
}
/** Un número de bits, que nunca es negativo. */
const cuantosBits = ({ lector }: Contexto): Operando => ({
  tipo: 'inmediato',
  valor: BigInt.asUintN(8, lector.numero('inmediato', 'Cuántos bits', 1)),
});

function salto({ lector, direccion, prefijos }: Contexto, bytes: 1 | 4): Operando | null {
  const distancia = Number(lector.numero('inmediato', 'Distancia', bytes));
  return prefijos.corto
    ? null
    : { tipo: 'destino', direccion: direccionEn(direccion + BigInt(lector.lugar), distancia) };
}

const CODIGO = 'Código de operación';

function codigoConRegistro({ lector, prefijos }: Contexto, operacion: string): number {
  const bajo = trozo(lector.mirar(), 2, 0);
  lector.apuntar('codigo', CODIGO, 7, 3, `Es ${operacion}.`);
  lector.apuntar(
    'registro',
    'Registro',
    2,
    0,
    `${QUIEN_ES(bajo, prefijos.b)} Va dentro del código para ahorrar un byte.`,
  );
  lector.lugar += 1;
  return bajo + prefijos.b;
}

function codigoConCondicion({ lector }: Contexto, operacion: string): number {
  const condicion = trozo(lector.mirar(), 3, 0);
  lector.apuntar('codigo', CODIGO, 7, 4, `Es ${operacion}.`);
  lector.apuntar('condicion', 'Condición', 3, 0, `Se cumple si ${de(SE_CUMPLE, condicion)}.`);
  lector.lugar += 1;
  return condicion;
}

/** Las dos formas de siempre: ModR/M con un registro y otra cosa, que puede estar en memoria. */
function conModrm(
  contexto: Contexto,
  operacion: Operacion,
  ancho: Ancho,
  alReves: boolean,
  resto: Partial<InstruccionX86> = {},
): InstruccionX86 {
  const { lector, prefijos } = contexto;
  const { reg, rm } = leerModrm(lector, prefijos, null);
  const otro = operandoRm(rm, ancho, prefijos);
  const suyo = enRegistro(reg, ancho, prefijos);
  return instruccion(operacion, ancho, alReves ? [suyo, otro] : [otro, suyo], resto);
}

function grupo3(contexto: Contexto, ancho: Ancho): Hallada {
  const { lector, prefijos } = contexto;
  const nombres = ['test', undefined, 'not', 'neg', 'mul', 'imul', 'div', 'idiv'] as const;
  const operacion = nombres[trozo(lector.mirar(), 5, 3)];
  const { rm } = leerModrm(lector, prefijos, `Elige ${operacion ?? 'una que no existe'}.`);
  const otro = operandoRm(rm, ancho, prefijos);
  if (operacion === undefined) return null;
  return instruccion(operacion, ancho, operacion === 'test' ? [otro, inmediato(contexto, ancho)] : [otro]);
}

function grupo5(contexto: Contexto, ancho: Ancho): Hallada {
  const { lector, prefijos } = contexto;
  const nombres = ['inc', 'dec', 'call', undefined, 'jmp', undefined, 'push', undefined] as const;
  const operacion = nombres[trozo(lector.mirar(), 5, 3)];
  const { rm } = leerModrm(lector, prefijos, `Elige ${operacion ?? 'una que este decodificador no lee'}.`);
  if (operacion === undefined || (ancho === 1 && operacion !== 'inc' && operacion !== 'dec')) return null;
  if (operacion === 'inc' || operacion === 'dec')
    return instruccion(operacion, ancho, [operandoRm(rm, ancho, prefijos)]);
  return prefijos.corto ? null : instruccion(operacion, 8, [operandoRm(rm, 8, prefijos)]);
}

function desplazar(contexto: Contexto, ancho: Ancho, cuantos: 'inmediato' | 'uno' | 'cl'): Hallada {
  const { lector, prefijos } = contexto;
  const operacion = DESPLAZAMIENTOS[trozo(lector.mirar(), 5, 3)];
  const { rm } = leerModrm(lector, prefijos, `Elige ${operacion ?? 'una que no existe'}.`);
  const otro = operandoRm(rm, ancho, prefijos);
  const segundo = ((): readonly Operando[] => {
    if (cuantos === 'inmediato') return [cuantosBits(contexto)];
    return cuantos === 'uno' ? [] : [{ tipo: 'registro', numero: 1, ancho: 1, segundoByte: false }];
  })();
  return operacion === undefined ? null : instruccion(operacion, ancho, [otro, ...segundo]);
}

const acumulador = (ancho: Ancho): EnRegistro => ({ tipo: 'registro', numero: 0, ancho, segundoByte: false });

/** Los códigos de operación de un byte. */
function leerCorta(contexto: Contexto): Hallada {
  const { lector, prefijos, normal } = contexto;
  const codigo = lector.mirar();
  const ancho = trozo(codigo, 0, 0) === 1 ? normal : 1;

  if (codigo < 0x40 && trozo(codigo, 2, 0) < 6) {
    const operacion = ARITMETICAS[trozo(codigo, 5, 3)] ?? 'add';
    const forma = trozo(codigo, 2, 1);
    lector.byte(
      'codigo',
      CODIGO,
      `Es ${operacion}, ${de(['con el registro de origen', 'con el registro de destino', 'con el acumulador y un inmediato'], forma)}.`,
    );
    if (forma === 2) return instruccion(operacion, ancho, [acumulador(ancho), inmediato(contexto, ancho)]);
    return conModrm(contexto, operacion, ancho, forma === 1);
  }
  if (codigo >= 0x50 && codigo < 0x60) {
    const operacion = codigo < 0x58 ? 'push' : 'pop';
    const numero = codigoConRegistro(contexto, operacion);
    return prefijos.corto ? null : instruccion(operacion, 8, [enRegistro(numero, 8, prefijos)]);
  }
  if (trozo(codigo, 7, 4) === 7) {
    const condicion = codigoConCondicion(contexto, 'un salto condicional corto');
    const destino = salto(contexto, 1);
    return destino === null ? null : instruccion('j', 8, [destino], { condicion });
  }
  if (codigo >= 0xb0 && codigo < 0xc0) {
    const suyo = codigo < 0xb8 ? 1 : normal;
    const numero = codigoConRegistro(contexto, 'mov con un inmediato');
    const valor = suyo === 8 ? lector.numero('inmediato', 'Inmediato', 8) : null;
    return instruccion(valor === null ? 'mov' : 'movabs', suyo, [
      enRegistro(numero, suyo, prefijos),
      valor === null ? inmediato(contexto, suyo) : { tipo: 'inmediato', valor },
    ]);
  }

  const sola = (operacion: SinOperandos | 'leave' | 'ret', que: string): InstruccionX86 => {
    lector.byte('codigo', CODIGO, que);
    return instruccion(operacion, 8);
  };
  switch (codigo) {
    case 0x63:
      lector.byte('codigo', CODIGO, 'Es movslq: copia 32 bits y extiende el signo hasta 64.');
      if (!prefijos.grande) return null;
      return conAnchos(contexto, 'movs', 8, 4);
    case 0x68:
    case 0x6a: {
      lector.byte('codigo', CODIGO, 'Es push con un inmediato.');
      const valor = inmediato(contexto, codigo === 0x68 ? 8 : 1);
      return prefijos.corto ? null : instruccion('push', 8, [valor]);
    }
    case 0x69:
    case 0x6b: {
      lector.byte('codigo', CODIGO, 'Es imul con tres operandos.');
      const { operandos, ...resto } = conModrm(contexto, 'imul', normal, true);
      return { ...resto, operandos: [...operandos, inmediato(contexto, codigo === 0x69 ? normal : 1)] };
    }
    case 0x80:
    case 0x81:
    case 0x83: {
      lector.byte(
        'codigo',
        CODIGO,
        codigo === 0x83 ? 'Una cuenta con un inmediato de un byte.' : 'Una cuenta con un inmediato.',
      );
      const operacion = ARITMETICAS[trozo(lector.mirar(), 5, 3)] ?? 'add';
      const { rm } = leerModrm(lector, prefijos, `Elige ${operacion}.`);
      return instruccion(operacion, ancho, [
        operandoRm(rm, ancho, prefijos),
        inmediato(contexto, codigo === 0x83 ? 1 : ancho),
      ]);
    }
    case 0x84:
    case 0x85:
      lector.byte('codigo', CODIGO, 'Es test.');
      return conModrm(contexto, 'test', ancho, false);
    case 0x86:
    case 0x87:
      lector.byte('codigo', CODIGO, 'Es xchg.');
      // Entre dos registros el orden da igual, y se escribe al revés.
      return conModrm(contexto, 'xchg', ancho, trozo(lector.mirar(), 7, 6) === 3);
    case 0x88:
    case 0x89:
      lector.byte('codigo', CODIGO, 'Es mov, de un registro a otro o a la memoria.');
      return conModrm(contexto, 'mov', ancho, false);
    case 0x8a:
    case 0x8b:
      lector.byte('codigo', CODIGO, 'Es mov, hacia un registro.');
      return conModrm(contexto, 'mov', ancho, true);
    case 0x8d: {
      lector.byte('codigo', CODIGO, 'Es lea.');
      const leida = conModrm(contexto, 'lea', normal, true);
      return leida.operandos[1]?.tipo === 'memoria' ? leida : null;
    }
    case 0x90:
      lector.byte('codigo', CODIGO, prefijos.repite ? 'Con el F3 delante es pause.' : 'Es nop.');
      if (prefijos.b === 8 || (prefijos.repite && normal !== 4)) return null;
      return prefijos.repite ? instruccion('pause', 8, [], { repite: false }) : instruccion('nop', normal);
    case 0x98:
      lector.byte('codigo', CODIGO, 'Extiende el signo del acumulador al doble de ancho.');
      return instruccion('extender', normal);
    case 0x99:
      lector.byte('codigo', CODIGO, 'Extiende el signo del acumulador hasta dx.');
      return instruccion('extender-en-dos', normal);
    case 0xa4:
    case 0xa5:
      lector.byte('codigo', CODIGO, 'Es movs: copia de rsi a rdi y avanza los dos.');
      return prefijos.segmento === null
        ? instruccion('copiar-bloque', ancho, [], { repite: prefijos.repite })
        : null;
    case 0xaa:
    case 0xab:
      lector.byte('codigo', CODIGO, 'Es stos: escribe el acumulador en rdi y avanza.');
      return instruccion('llenar-bloque', ancho, [], { repite: prefijos.repite });
    case 0xa8:
    case 0xa9:
      lector.byte('codigo', CODIGO, 'Es test con el acumulador y un inmediato.');
      return instruccion('test', ancho, [acumulador(ancho), inmediato(contexto, ancho)]);
    case 0xc0:
    case 0xc1:
    case 0xd0:
    case 0xd1:
    case 0xd2:
    case 0xd3: {
      const cuantos = codigo < 0xd0 ? 'inmediato' : codigo < 0xd2 ? 'uno' : 'cl';
      lector.byte(
        'codigo',
        CODIGO,
        `Desplaza ${{ inmediato: 'los bits que diga un inmediato', uno: 'un bit', cl: 'los bits que diga cl' }[cuantos]}.`,
      );
      return desplazar(contexto, ancho, cuantos);
    }
    case 0xc2: {
      lector.byte('codigo', CODIGO, 'Es ret, y al volver quita bytes de la pila.');
      const valor = lector.numero('inmediato', 'Cuántos bytes', 2);
      return prefijos.corto || prefijos.repite
        ? null
        : instruccion('ret', 8, [{ tipo: 'inmediato', valor: BigInt.asUintN(16, valor) }]);
    }
    case 0xc3:
      return prefijos.corto ? null : { ...sola('ret', 'Es ret, en un solo byte.'), repite: prefijos.repite };
    case 0xc6:
    case 0xc7: {
      lector.byte('codigo', CODIGO, 'Es mov con un inmediato.');
      const { extra, rm } = leerModrm(lector, prefijos, 'Completa el código de operación.');
      const operandos = [operandoRm(rm, ancho, prefijos), inmediato(contexto, ancho)];
      return extra === 0 ? instruccion('mov', ancho, operandos) : null;
    }
    case 0xc8: {
      lector.byte('codigo', CODIGO, 'Es enter.');
      const bytes = BigInt.asUintN(16, lector.numero('inmediato', 'Cuántos bytes', 2));
      const nivel = BigInt.asIntN(8, lector.numero('nivel', 'Nivel', 1));
      return prefijos.corto
        ? null
        : instruccion('enter', 8, [
            { tipo: 'inmediato', valor: bytes },
            { tipo: 'inmediato', valor: nivel },
          ]);
    }
    case 0xc9:
      return prefijos.corto ? null : sola('leave', 'Es leave.');
    case 0xcc:
      return sola('int3', 'Es int3, el byte que pone un depurador para detener un programa.');
    case 0xcf:
      return { ...sola('iret', 'Es iret, volver de una interrupción.'), ancho: normal };
    case 0xe8:
    case 0xe9:
    case 0xeb: {
      const operacion = codigo === 0xe8 ? 'call' : 'jmp';
      lector.byte(
        'codigo',
        CODIGO,
        codigo === 0xe8 ? 'Es call.' : `Es jmp${codigo === 0xeb ? ', con la distancia en un byte' : ''}.`,
      );
      const destino = salto(contexto, codigo === 0xeb ? 1 : 4);
      return destino === null ? null : instruccion(operacion, 8, [destino]);
    }
    case 0xf4:
      return sola('hlt', 'Es hlt.');
    case 0xf6:
    case 0xf7:
      lector.byte('codigo', CODIGO, 'Una familia de cuentas con un solo operando.');
      return grupo3(contexto, ancho);
    case 0xfc:
      return sola('cld', 'Es cld.');
    case 0xfe:
    case 0xff:
      lector.byte('codigo', CODIGO, 'Una familia de instrucciones con un solo operando.');
      return grupo5(contexto, ancho);
    default:
      lector.byte('codigo', CODIGO, '');
      return null;
  }
}

/** Copiar algo pequeño en un registro mayor: los dos operandos tienen anchos distintos. */
function conAnchos(
  contexto: Contexto,
  operacion: 'movz' | 'movs',
  destino: Ancho,
  origen: Ancho,
): InstruccionX86 {
  const { lector, prefijos } = contexto;
  const { reg, rm } = leerModrm(lector, prefijos, null);
  return instruccion(operacion, destino, [
    enRegistro(reg, destino, prefijos),
    operandoRm(rm, origen, prefijos),
  ]);
}

/** Los códigos de operación que empiezan por 0F. */
function leerLarga(contexto: Contexto): Hallada {
  const { lector, prefijos, normal } = contexto;
  lector.byte('escape', 'Escape', 'El código de operación tiene otro byte más.');
  const codigo = lector.mirar();
  const alto = trozo(codigo, 7, 4);
  if (alto === 4) {
    const condicion = codigoConCondicion(contexto, 'un movimiento condicional');
    return conModrm(contexto, 'cmov', normal, true, { condicion });
  }
  if (alto === 8) {
    const condicion = codigoConCondicion(contexto, 'un salto condicional largo');
    const destino = salto(contexto, 4);
    return destino === null ? null : instruccion('j', 8, [destino], { condicion });
  }
  if (alto === 9) {
    const condicion = codigoConCondicion(contexto, 'set, que guarda la condición en un byte');
    const { rm } = leerModrm(lector, prefijos, 'No se usa.');
    return instruccion('set', 1, [operandoRm(rm, 1, prefijos)], { condicion });
  }
  if (codigo >= 0xc8 && codigo < 0xd0) {
    const numero = codigoConRegistro(contexto, 'bswap');
    return normal === 2 ? null : instruccion('bswap', normal, [enRegistro(numero, normal, prefijos)]);
  }
  const sola = (operacion: SinOperandos): InstruccionX86 => {
    lector.byte('codigo', CODIGO, `Es ${operacion}.`);
    return instruccion(operacion, 8);
  };
  switch (codigo) {
    case 0x05:
      return sola('syscall');
    case 0x0b:
      return sola('ud2');
    case 0x31:
      return sola('rdtsc');
    case 0xa2:
      return sola('cpuid');
    case 0x1e:
      if (!prefijos.repite) break;
      lector.byte('codigo', CODIGO, 'Con el F3 delante y el FA detrás es endbr64.');
      if (lector.mirar() !== 0xfa || prefijos.hayRex || prefijos.corto) break;
      lector.byte('codigo-2', CODIGO, 'Lo que falta del código de operación.');
      return instruccion('endbr64', 8);
    case 0x1f: {
      lector.byte('codigo', CODIGO, 'Un nop con operandos, para que ocupe lo que haga falta.');
      const { extra, rm } = leerModrm(lector, prefijos, 'No se usa.');
      return extra === 0 ? instruccion('nop', normal, [operandoRm(rm, normal, prefijos)]) : null;
    }
    case 0xa3:
    case 0xab:
    case 0xb3:
    case 0xbb: {
      const operacion = DE_BITS[trozo(codigo, 4, 3)] ?? 'bt';
      lector.byte('codigo', CODIGO, `Es ${operacion}.`);
      return conModrm(contexto, operacion, normal, false);
    }
    case 0xba: {
      lector.byte('codigo', CODIGO, 'Una familia que mira o cambia un solo bit.');
      const operacion = DE_BITS[trozo(lector.mirar(), 5, 3) - 4];
      const { rm } = leerModrm(lector, prefijos, `Elige ${operacion ?? 'una que no existe'}.`);
      const operandos = [operandoRm(rm, normal, prefijos), cuantosBits(contexto)];
      return operacion === undefined ? null : instruccion(operacion, normal, operandos);
    }
    case 0xaf:
      lector.byte('codigo', CODIGO, 'Es imul con dos operandos.');
      return conModrm(contexto, 'imul', normal, true);
    case 0xb6:
    case 0xb7:
    case 0xbe:
    case 0xbf: {
      const operacion = codigo < 0xb8 ? 'movz' : 'movs';
      const origen = trozo(codigo, 0, 0) === 0 ? 1 : 2;
      lector.byte(
        'codigo',
        CODIGO,
        `Copia ${origen === 1 ? 'un byte' : 'dos bytes'} y ${operacion === 'movz' ? 'rellena con ceros' : 'extiende el signo'}.`,
      );
      const leida = conAnchos(contexto, operacion, normal, origen);
      return origen === 2 && normal === 2 ? null : leida;
    }
    case 0xb8:
      lector.byte('codigo', CODIGO, 'Con el F3 delante es popcnt.');
      return prefijos.repite ? conModrm(contexto, 'popcnt', normal, true) : null;
    case 0xbc:
    case 0xbd: {
      const operacion =
        codigo === 0xbc ? (prefijos.repite ? 'tzcnt' : 'bsf') : prefijos.repite ? 'lzcnt' : 'bsr';
      lector.byte('codigo', CODIGO, `Es ${operacion}.`);
      return conModrm(contexto, operacion, normal, true);
    }
    default:
      lector.byte('codigo', CODIGO, '');
  }
  return null;
}

/** El F3 delante solo tiene sentido en unas pocas, que lo miran ellas mismas. */
const ADMITEN_F3 = new Set<Operacion>([
  'endbr64',
  'pause',
  'popcnt',
  'tzcnt',
  'lzcnt',
  'copiar-bloque',
  'llenar-bloque',
  'ret',
]);
const ADMITE_SEGMENTO = ({ operacion, operandos }: InstruccionX86): boolean =>
  operacion !== 'lea' && operandos.some(({ tipo }) => tipo === 'memoria');

export function leerX86(bytes: readonly number[], direccion: bigint): LeidaX86 {
  const lector = new Lector(bytes);
  const prefijos = leerPrefijos(lector);
  const normal = prefijos.grande ? 8 : prefijos.corto ? 2 : 4;
  const contexto = { lector, prefijos, direccion, normal } as const;
  const leida = lector.mirar() === 0x0f ? leerLarga(contexto) : leerCorta(contexto);
  const { campos, lugar: largo } = lector;
  const sobraPrefijo =
    leida !== null &&
    ((prefijos.repite && !ADMITEN_F3.has(leida.operacion)) ||
      (prefijos.segmento !== null && !ADMITE_SEGMENTO(leida)));
  return { largo, campos, instruccion: sobraPrefijo ? null : leida };
}
