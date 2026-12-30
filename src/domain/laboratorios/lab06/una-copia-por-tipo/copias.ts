/**
 * El código que sale de `maximo` para cada tipo, tal como lo escriben GCC 15.2 y `rustc` 1.98.1 con las
 * optimizaciones puestas, y lo que hace falta en Java para llamar al único método que hay.
 *
 * Las instrucciones y los tamaños no se han escrito a ojo: `pruebas/lab06/una-copia-por-tipo` los compara
 * con los compiladores.
 */
import type { Tipo } from './tipos.ts';

export interface Copia {
  /** El nombre del tipo en ese lenguaje. */
  readonly tipo: string;
  readonly simbolo: string;
  readonly bytes: number;
  /** Nulo si son demasiadas para leerlas. */
  readonly instrucciones: readonly string[] | null;
}

/** La letra de cada tipo en los nombres decorados de la ABI de Itanium. */
const deCpp = (tipo: string, letra: string, bytes: number, ...cuerpo: readonly string[]): Copia => ({
  tipo,
  simbolo: `_Z6maximoI${letra}ET_S0_S0_`,
  bytes,
  instrucciones: ['endbr64', ...cuerpo, 'ret'],
});

export const COPIAS_DE_CPP: Readonly<Record<Tipo, Copia>> = {
  byte: deCpp('signed char', 'a', 13, 'cmp sil,dil', 'mov eax,edi', 'cmovge eax,esi'),
  short: deCpp('short', 's', 13, 'cmp si,di', 'mov eax,edi', 'cmovge eax,esi'),
  int: deCpp('int', 'i', 12, 'cmp edi,esi', 'mov eax,esi', 'cmovge eax,edi'),
  long: deCpp('long', 'l', 15, 'cmp rdi,rsi', 'mov rax,rsi', 'cmovge rax,rdi'),
  float: deCpp('float', 'f', 12, 'maxss xmm1,xmm0', 'movaps xmm0,xmm1'),
  double: deCpp('double', 'd', 13, 'maxsd xmm1,xmm0', 'movapd xmm0,xmm1'),
  texto: {
    tipo: 'std::string',
    simbolo: '_Z6maximoINSt7__cxx1112basic_stringIcSt11char_traitsIcESaIcEEEET_S6_S6_',
    bytes: 302,
    instrucciones: null,
  },
};

const deRust = (tipo: string, bytes: number, ...cuerpo: readonly string[]): Copia => ({
  tipo,
  simbolo: `maximo::<${tipo}>`,
  bytes,
  instrucciones: [...cuerpo, 'ret'],
});

export const COPIAS_DE_RUST: Readonly<Record<Tipo, Copia>> = {
  byte: deRust('i8', 9, 'mov eax,esi', 'cmp dil,al', 'cmovg eax,edi'),
  short: deRust('i16', 9, 'mov eax,esi', 'cmp di,ax', 'cmovg eax,edi'),
  int: deRust('i32', 8, 'mov eax,esi', 'cmp edi,esi', 'cmovg eax,edi'),
  long: deRust('i64', 11, 'mov rax,rsi', 'cmp rdi,rsi', 'cmovg rax,rdi'),
  float: deRust('f32', 8, 'maxss xmm1,xmm0', 'movaps xmm0,xmm1'),
  double: deRust('f64', 9, 'maxsd xmm1,xmm0', 'movapd xmm0,xmm1'),
  texto: { tipo: 'String', simbolo: 'maximo::<String>', bytes: 161, instrucciones: null },
};

/** Lo que javac pone alrededor de una llamada. */
export interface LlamadaDeJava {
  readonly tipo: string;
  /** La clase que se comprueba al volver, que para los tipos primitivos es la de su caja. */
  readonly clase: string;
  /** Cómo se saca el valor de la caja; nulo si ya era un objeto. */
  readonly sacar: string | null;
}

const conCaja = (tipo: string, clase: string): LlamadaDeJava => ({
  tipo,
  clase,
  sacar: `${clase}.${tipo}Value`,
});

export const LLAMADAS_DE_JAVA: Readonly<Record<Tipo, LlamadaDeJava>> = {
  byte: conCaja('byte', 'Byte'),
  short: conCaja('short', 'Short'),
  int: conCaja('int', 'Integer'),
  long: conCaja('long', 'Long'),
  float: conCaja('float', 'Float'),
  double: conCaja('double', 'Double'),
  texto: { tipo: 'String', clase: 'String', sacar: null },
};

export const DESCRIPTOR_DE_JAVA = '(Ljava/lang/Comparable;Ljava/lang/Comparable;)Ljava/lang/Comparable;';
/** El bytecode de `maximo`, el mismo para todos. */
export const METODO_DE_JAVA = {
  bytes: 16,
  instrucciones: [
    'aload_0',
    'aload_1',
    'invokeinterface Comparable.compareTo:(Ljava/lang/Object;)I',
    'ifge 14',
    'aload_1',
    'goto 15',
    'aload_0',
    'areturn',
  ],
} as const;

const PARAMETROS = 2;

/** Las instrucciones de la llamada, sin las que cargan los argumentos. */
export function bytecodeDeLlamada(tipo: Tipo): readonly string[] {
  const { clase, sacar } = LLAMADAS_DE_JAVA[tipo];
  const guardar =
    sacar === null ? [] : Array.from({ length: PARAMETROS }, () => `invokestatic ${clase}.valueOf`);
  return [
    ...guardar,
    'invokestatic maximo',
    `checkcast ${clase}`,
    ...(sacar === null ? [] : [`invokevirtual ${sacar}`]),
  ];
}

/** Cuántas cajas se crean o se buscan para llamar. */
export const cajasPorLlamada = (tipo: Tipo): number =>
  LLAMADAS_DE_JAVA[tipo].sacar === null ? 0 : PARAMETROS;
