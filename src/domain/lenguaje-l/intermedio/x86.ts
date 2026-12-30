/**
 * De la representación intermedia a x86-64, en la sintaxis de Intel que entiende `as`.
 *
 * Se siguen las reglas de llamada de System V, así que el resultado se enlaza con el mismo anfitrión en C que
 * el código de LLVM. Tres registros enteros y dos de coma flotante quedan fuera del reparto: los usa cada
 * instrucción mientras trabaja.
 */
import { funcionesDe } from '../arbol.ts';
import type { ProgramaComprobado } from '../analisis.ts';
import { CLASES_DE_FALLO, sitioDe, type ClaseDeFallo, type Sitio } from '../fallos.ts';
import { enUtf8 } from '../ir-llvm.ts';
import { simboloDe } from '../memoria.ts';
import { buscar, en } from '../tablas.ts';
import { CONSTANTES_DEL_ANFITRION, NATIVAS } from '../tipos.ts';
import { vivas } from './analisis-de-flujo.ts';
import { resolverFlujo } from './flujo.ts';
import {
  registrosDe,
  type FuncionIr,
  type Instruccion,
  type Operacion,
  type Operando,
  type ProgramaIr,
} from './ir.ts';
import { repartir, type Permitidos, type Reparto } from './registros.ts';
import { anidar, conmuta, cuentasDe } from './seleccion.ts';
import { PRELUDIO_DE_X86 } from './preludio-x86.ts';
import { enFila, quitarPhis } from './sin-ssa.ts';

// Los registros

/** El nombre de cada registro entero con sus 64 bits, con 32 y con 8. */
const ENTEROS = [
  // Estos los tiene que devolver como estaban quien los use.
  ['rbx', 'ebx', 'bl'],
  ['r12', 'r12d', 'r12b'],
  ['r13', 'r13d', 'r13b'],
  ['r14', 'r14d', 'r14b'],
  ['r15', 'r15d', 'r15b'],
  // Estos se pierden en cada llamada.
  ['rsi', 'esi', 'sil'],
  ['rdi', 'edi', 'dil'],
  ['r8', 'r8d', 'r8b'],
  ['r9', 'r9d', 'r9b'],
  ['r10', 'r10d', 'r10b'],
  ['r11', 'r11d', 'r11b'],
  // Y estos no se reparten.
  ['rax', 'eax', 'al'],
  ['rcx', 'ecx', 'cl'],
  ['rdx', 'edx', 'dl'],
] as const;
const RAX = 11;
const RCX = 12;
const RDX = 13;
/** `xmm0` es el 16. Los dos últimos no se reparten. */
const XMM0 = 16;
const XMM14 = XMM0 + 14;
const XMM15 = XMM0 + 15;
const SE_CONSERVAN = [0, 1, 2, 3, 4];
const DE_PASO = [5, 6, 7, 8, 9, 10];
const REALES = Array.from({ length: 14 }, (_, i) => XMM0 + i);
/** Por dónde llegan los argumentos detrás del entorno, que va en `rdi`. */
const ARGUMENTOS_ENTEROS = [5, RDX, RCX, 7, 8];
const ARGUMENTOS_REALES = Array.from({ length: 8 }, (_, i) => XMM0 + i);

const esReal = (fisico: number): boolean => fisico >= XMM0;
export const nombreDeFisico = (fisico: number, tamano: 0 | 1 | 2 = 0): string =>
  esReal(fisico) ? `xmm${fisico - XMM0}` : en(en(ENTEROS, fisico), tamano);

/** Las operaciones que llaman a otra función: al volver, los registros de paso ya no tienen lo que tenían. */
const LLAMAN = new Set<Operacion>([
  ...(['llama', 'llama_valor', 'escribe', 'UNE', 'IGUAL_T', 'texto_e', 'texto_n', 'MOD_N'] as const),
]);

/** Los registros virtuales que siguen vivos al volver de alguna llamada. */
function cruzanLlamadas(funcion: FuncionIr): ReadonlySet<number> {
  const analisis = vivas(funcion);
  const { despues } = resolverFlujo(funcion, analisis);
  const cruzan = new Set<number>();
  for (const { id, instrucciones, final } of funcion.bloques) {
    let hecho = buscar(despues, id);
    if (analisis.pasarFinal !== undefined) hecho = analisis.pasarFinal(hecho, final);
    for (const instruccion of instrucciones.toReversed()) {
      if (LLAMAN.has(instruccion.operacion))
        for (const vivo of hecho) if (vivo !== instruccion.destino) cruzan.add(vivo);
      hecho = analisis.pasar(hecho, instruccion);
    }
  }
  return cruzan;
}

function permitidosEnX86(): Permitidos {
  const conocidos = new WeakMap<FuncionIr, ReadonlySet<number>>();
  return (registro, funcion) => {
    const cruzan = conocidos.get(funcion) ?? cruzanLlamadas(funcion);
    conocidos.set(funcion, cruzan);
    // Ningún registro de coma flotante sobrevive a una llamada, así que esos valores van a la pila.
    if (funcion.registros[registro]?.tipo === 'f64') return cruzan.has(registro) ? [] : REALES;
    return cruzan.has(registro) ? SE_CONSERVAN : [...DE_PASO, ...SE_CONSERVAN];
  };
}

// Lo que sale

export interface InstruccionX86 {
  readonly texto: string;
  /** Las instrucciones de la representación intermedia que hace, o de las que es un trozo. */
  readonly cubre: readonly number[];
  /** El nodo del programa del que sale. */
  readonly nodo: number;
}
export interface BloqueX86 {
  readonly etiqueta: string;
  /** El bloque de la representación intermedia del que sale; `null` si lo ha puesto el generador. */
  readonly bloque: number | null;
  readonly instrucciones: readonly InstruccionX86[];
}
export interface FuncionX86 {
  readonly nombre: string;
  readonly nodo: number;
  readonly bloques: readonly BloqueX86[];
  readonly reparto: Reparto;
}
export interface ModuloX86 {
  readonly funciones: readonly FuncionX86[];
  /** Las constantes, las variables del nivel superior y las tablas del anfitrión. */
  readonly datos: string;
}

const numeroDeFallo = (clase: ClaseDeFallo): number => CLASES_DE_FALLO.indexOf(clase) + 1;
const enBits = (valor: number): bigint => {
  const vista = new DataView(new ArrayBuffer(8));
  vista.setFloat64(0, valor);
  return vista.getBigUint64(0);
};
const cabeEn32 = (valor: bigint): boolean => BigInt.asIntN(32, valor) === valor;

/** Los nombres van entre comillas, porque en L pueden llevar tildes. */
const citado = (suyo: string): string => `"${suyo}"`;

/** Lo que comparten todas las funciones: las constantes que se van necesitando y los nombres. */
class Datos {
  readonly comprobado: ProgramaComprobado;
  private readonly textos = new Map<string, string>();
  private readonly reales = new Map<bigint, string>();
  private readonly funciones = new Map<number, string>();
  /** El nombre de la variable del nivel superior que hay en cada ranura. */
  private readonly globales = new Map<number, string>();

  constructor(comprobado: ProgramaComprobado) {
    this.comprobado = comprobado;
    for (const { nodo } of funcionesDe(comprobado.programa).values()) {
      const suyo = nodo.clase === 'funcion-anonima' ? `fn.${nodo.id}` : `f.${nodo.nombre}`;
      this.funciones.set(nodo.id, suyo);
    }
    for (const [ranura, cual] of CONSTANTES_DEL_ANFITRION.entries())
      this.globales.set(ranura, cual === 'RADIO' ? 'l_radio' : 'l_lado');
    for (const declaracion of comprobado.programa.declaraciones) {
      if (declaracion.clase !== 'ligadura') continue;
      const { ranura } = simboloDe(comprobado, declaracion.id);
      this.globales.set(ranura, citado(`g.${declaracion.nombre}`));
    }
  }

  texto(texto: string): string {
    const conocido = this.textos.get(texto);
    const suyo = conocido ?? `.Lt${this.textos.size}`;
    this.textos.set(texto, suyo);
    return suyo;
  }
  real(valor: number): string {
    const bits = enBits(valor);
    const conocido = this.reales.get(bits);
    const suyo = conocido ?? `.Ln${this.reales.size}`;
    this.reales.set(bits, suyo);
    return suyo;
  }
  global(ranura: number): string {
    return buscar(this.globales, ranura);
  }
  funcion(nodo: number): string {
    return citado(this.funciones.get(nodo) ?? `g.${nodo}.calcula`);
  }
  /** Una función que no se lleva ninguna variable no necesita memoria nueva: su valor es siempre el mismo. */
  valorDeFuncion(nodo: number): string {
    return citado(`v.${buscar(this.funciones, nodo)}`);
  }

  escribir(programa: ProgramaIr): string {
    const { declaraciones } = this.comprobado.programa;
    const conValor = declaraciones.filter((declaracion) => declaracion.clase !== 'estructura');
    const niveles = (nodo: number): number => buscar(programa.funciones, nodo).niveles;
    const entrada = (id: number, suNombre: string, { linea, columna }: Sitio): string =>
      `  .quad ${this.texto(suNombre)}, ${this.funcion(id)}, ${niveles(id)}\n  .long ${linea}, ${columna}`;
    const entradas = (clase: 'funcion' | 'regla', cual?: string): readonly string[] =>
      conValor
        .filter((una) => una.clase === clase && (cual === undefined || una.nombre === cual))
        .map((una) => entrada(una.id, una.nombre, sitioDe(una.tramoNombre.inicio)));
    const globales = conValor.filter(({ clase }) => clase === 'ligadura');
    const reglas = entradas('regla');
    const tablas = [
      '.section .data.rel.ro, "aw"',
      '.balign 8',
      ...Array.from(
        this.funciones.keys(),
        (nodo) => `${this.valorDeFuncion(nodo)}: .quad ${this.funcion(nodo)}, ${niveles(nodo)}`,
      ),
      ...NATIVAS.map((cual) => `"v.n.${cual}": .quad "n.${cual}", 0`),
      '.globl l_declaraciones, l_principal, l_reglas, l_cuantas_declaraciones, l_cuantas_reglas',
      'l_declaraciones:',
      ...globales.map(({ id }) => `  .quad ${this.funcion(id)}`),
      'l_principal:',
      ...(entradas('funcion', 'principal').length === 0 ? ['  .zero 32'] : entradas('funcion', 'principal')),
      'l_reglas:',
      ...reglas,
      `l_cuantas_declaraciones: .quad ${globales.length}`,
      `l_cuantas_reglas: .quad ${reglas.length}`,
    ];
    const constantes = [
      '.section .rodata',
      '.balign 16',
      '.Lsigno: .quad 0x8000000000000000, 0',
      '.Lsin_signo: .quad 0x7fffffffffffffff, 0',
      ...Array.from(this.reales, ([bits, suyo]) => `${suyo}: .quad 0x${bits.toString(16)}`),
      ...Array.from(this.textos, ([texto, suyo]) => {
        const bytes = Array.from(enUtf8(texto));
        const letras = bytes.length === 0 ? '' : `\n  .byte ${bytes.join(', ')}`;
        return `.balign 8\n${suyo}: .quad ${bytes.length}${letras}`;
      }),
    ];
    const variables = globales.map(
      ({ id }) => `${this.global(simboloDe(this.comprobado, id).ranura)}: .quad 0`,
    );
    return [
      ...tablas,
      ...constantes,
      ...(variables.length === 0 ? [] : ['.data', '.balign 8', ...variables]),
    ].join('\n');
  }
}

// El generador

/** Un sitio del que una instrucción puede leer: un registro, la memoria o un número escrito en ella. */
type Origen =
  | { readonly clase: 'registro'; readonly fisico: number }
  | { readonly clase: 'memoria'; readonly direccion: string; readonly bases: readonly number[] }
  | { readonly clase: 'numero'; readonly valor: bigint };

/** Cómo salta cada comparación y cómo salta la contraria. */
const SALTOS = {
  IGUAL_E: ['e', 'ne'],
  MENOR_E: ['l', 'ge'],
  MENOR_IG_E: ['le', 'g'],
  MAYOR_E: ['g', 'le'],
  MAYOR_IG_E: ['ge', 'l'],
  IGUAL_B: ['e', 'ne'],
  // Con coma flotante se miran otros indicadores. Los de «menor» comparan al revés, para que `nan` dé falso.
  MENOR_N: ['a', 'be'],
  MAYOR_N: ['a', 'be'],
  MENOR_IG_N: ['ae', 'b'],
  MAYOR_IG_N: ['ae', 'b'],
} as const;

const CON_ENTEROS = { SUMA_E: 'add', RESTA_E: 'sub', MUL_E: 'imul' } as const;
const CON_REALES = { SUMA_N: 'addsd', RESTA_N: 'subsd', MUL_N: 'mulsd', DIV_N: 'divsd' } as const;

const CERO: Operando = { clase: 'constante', valor: 0n };
const esComparacion = (operacion: Operacion): operacion is keyof typeof SALTOS =>
  Object.hasOwn(SALTOS, operacion);
const esDeEnteros = (operacion: Operacion): operacion is keyof typeof CON_ENTEROS =>
  Object.hasOwn(CON_ENTEROS, operacion);
const esDeReales = (operacion: Operacion): operacion is keyof typeof CON_REALES =>
  Object.hasOwn(CON_REALES, operacion);

class GeneradorDeFuncion {
  private readonly datos: Datos;
  private readonly programa: ProgramaIr;
  private readonly reparto: Reparto;
  private readonly funcion: FuncionIr;
  private readonly bloques: { etiqueta: string; bloque: number | null; instrucciones: InstruccionX86[] }[] =
    [];
  /** Los sitios donde se para el programa, al final de la función y sin repetir. */
  private readonly paradas = new Map<string, { readonly clase: ClaseDeFallo; readonly sitio: Sitio }>();
  private readonly guardados: readonly number[];
  private readonly prefijo: string;
  private cubre: readonly number[] = [];
  private nodo: number;
  private etiquetas = 0;
  /** El bloque que se está traduciendo. */
  private actual: number | null = null;
  /** Los argumentos que van en la pila en la llamada que más tiene. */
  private salientes = 0;
  /** Si lee alguna variable de las que se lleva. Si no, no hace falta guardar dónde están. */
  private usaEntorno = false;

  constructor(datos: Datos, programa: ProgramaIr, reparto: Reparto, prefijo: string) {
    this.datos = datos;
    this.programa = programa;
    this.reparto = reparto;
    this.funcion = reparto.funcion;
    this.prefijo = prefijo;
    this.nodo = this.funcion.nodo;
    const usados = new Set(reparto.fisicos.values());
    this.guardados = SE_CONSERVAN.filter((fisico) => usados.has(fisico));
  }

  generar(global: string | null): FuncionX86 {
    const { nodo, bloques } = this.funcion;
    for (const [lugar, { id, instrucciones, final }] of bloques.entries()) {
      this.actual = id;
      this.abrir(this.etiquetaDe(id), id);
      if (lugar === 0) this.recibir();
      for (const instruccion of instrucciones) {
        this.nodo = instruccion.nodo;
        this.cubre = [instruccion.id, ...cuentasDe(instruccion.operandos).map((cuenta) => cuenta.id)];
        this.instruccion(instruccion);
      }
      this.nodo = final.nodo;
      this.cubre = final.clase === 'si' ? cuentasDe([final.condicion]).map((cuenta) => cuenta.id) : [];
      const siguiente = bloques[lugar + 1]?.id ?? null;
      if (final.clase === 'salta') this.saltar(final.a, siguiente);
      else if (final.clase === 'si') this.elegir(final.condicion, final.cierto, final.falso, siguiente, true);
      else this.volver(final.valor, global);
    }
    this.cubre = [];
    for (const [etiqueta, { clase, sitio }] of this.paradas) {
      this.abrir(etiqueta, null);
      this.pon(`mov edi, ${numeroDeFallo(clase)}`);
      this.pon(`mov esi, ${sitio.linea}`);
      this.pon(`mov edx, ${sitio.columna}`);
      this.pon('call l_error');
    }
    const [primero, ...resto] = this.bloques;
    const entrada = { etiqueta: this.datos.funcion(nodo), bloque: null, instrucciones: this.entrada() };
    return {
      nombre: this.datos.funcion(nodo),
      nodo,
      reparto: this.reparto,
      bloques: primero === undefined ? [entrada] : [entrada, primero, ...resto],
    };
  }

  // Cómo se escribe

  private abrir(etiqueta: string, bloque: number | null): void {
    this.bloques.push({ etiqueta, bloque, instrucciones: [] });
  }
  private pon(texto: string): void {
    this.bloques.at(-1)?.instrucciones.push({ texto, cubre: this.cubre, nodo: this.nodo });
  }
  private readonly etiquetaDe = (bloque: number): string => `.L${this.prefijo}_${bloque}`;
  private etiquetaNueva(): string {
    this.etiquetas += 1;
    return `.L${this.prefijo}_i${this.etiquetas}`;
  }
  /** Dónde saltar para que el programa se pare con ese fallo. */
  private parada(clase: ClaseDeFallo, sitio: Sitio): string {
    const etiqueta = `.L${this.prefijo}_p${numeroDeFallo(clase)}_${sitio.linea}_${sitio.columna}`;
    this.paradas.set(etiqueta, { clase, sitio });
    return etiqueta;
  }

  // El marco: el entorno, los niveles de una llamada, los registros guardados y los huecos

  private hueco(numero: number): string {
    return `[rbp - ${8 * (numero + this.guardados.length + 3)}]`;
  }
  private entrada(): InstruccionX86[] {
    const palabras = 2 + this.guardados.length + this.reparto.huecos + this.salientes;
    const textos = [
      'push rbp',
      'mov rbp, rsp',
      `sub rsp, ${16 * Math.ceil(palabras / 2)}`,
      ...this.guardados.map((fisico, lugar) => `mov [rbp - ${8 * (lugar + 3)}], ${nombreDeFisico(fisico)}`),
      ...(this.usaEntorno ? ['mov [rbp - 8], rdi'] : []),
    ];
    return textos.map((texto) => ({ texto, cubre: [], nodo: this.funcion.nodo }));
  }
  private volver(valor: Operando | null, global: string | null): void {
    if (valor !== null) {
      const real = this.esReal(valor);
      this.llevar(valor, real ? XMM0 : RAX);
      if (global !== null)
        this.pon(`${real ? 'movsd' : 'mov'} ${global}[rip], ${nombreDeFisico(real ? XMM0 : RAX)}`);
    }
    for (const [lugar, fisico] of this.guardados.entries())
      this.pon(`mov ${nombreDeFisico(fisico)}, [rbp - ${8 * (lugar + 3)}]`);
    this.pon('leave');
    this.pon('ret');
  }

  /** Lleva cada parámetro del registro en el que llega a su sitio. */
  private recibir(): void {
    const { parametros, enPila, registros } = this.funcion;
    const [enteros, reales] = [[...ARGUMENTOS_ENTEROS], [...ARGUMENTOS_REALES]];
    const copias: { destino: number; origen: Operando }[] = [];
    const deLaPila: {
      readonly fisico: number;
      readonly hueco: number | undefined;
      readonly lugar: number;
    }[] = [];
    for (const [lugar, parametro] of parametros.entries()) {
      const real = registros[parametro]?.tipo === 'f64';
      const llega = (real ? reales : enteros).shift();
      const hueco = enPila[lugar];
      const suyo = hueco === undefined ? buscar(this.reparto.fisicos, parametro) : real ? XMM15 : RAX;
      if (llega === undefined) deLaPila.push({ fisico: suyo, hueco, lugar: deLaPila.length });
      else if (hueco !== undefined) this.guardar(llega, this.hueco(hueco));
      else copias.push({ destino: suyo, origen: { clase: 'registro', registro: llega } });
    }
    this.moverAlaVez(copias);
    for (const { fisico, hueco, lugar } of deLaPila) {
      this.cargar(fisico, `[rbp + ${16 + 8 * lugar}]`);
      if (hueco !== undefined) this.guardar(fisico, this.hueco(hueco));
    }
  }

  // Dónde está cada cosa

  private esReal(operando: Operando): boolean {
    if (operando.clase === 'constante') return typeof operando.valor === 'number';
    if (operando.clase === 'registro') return this.funcion.registros[operando.registro]?.tipo === 'f64';
    return operando.clase === 'hueco' && operando.tipo === 'f64';
  }
  private readonly fisico = (registro: number): number => buscar(this.reparto.fisicos, registro);

  private readonly origen = (operando: Operando): Origen => {
    switch (operando.clase) {
      case 'registro':
        return { clase: 'registro', fisico: this.fisico(operando.registro) };
      case 'hueco':
        return { clase: 'memoria', direccion: this.hueco(operando.hueco), bases: [] };
      case 'indefinido':
        return { clase: 'numero', valor: 0n };
      case 'cuenta': {
        const { operacion, datos, operandos } = operando.cuenta;
        const [dato = 0] = datos;
        if (operacion === 'global')
          return { clase: 'memoria', direccion: `${this.datos.global(dato)}[rip]`, bases: [] };
        const [dueno] = registrosDe(operandos);
        const base = this.fisico(dueno ?? -1);
        return { clase: 'memoria', direccion: `[${nombreDeFisico(base)} + ${8 * dato}]`, bases: [base] };
      }
      case 'constante': {
        const { valor } = operando;
        if (typeof valor === 'number')
          return { clase: 'memoria', direccion: `${this.datos.real(valor)}[rip]`, bases: [] };
        return { clase: 'numero', valor: typeof valor === 'bigint' ? valor : BigInt(valor === true) };
      }
    }
  };

  private cargar(fisico: number, direccion: string): void {
    this.pon(`${esReal(fisico) ? 'movsd' : 'mov'} ${nombreDeFisico(fisico)}, ${direccion}`);
  }
  private guardar(fisico: number, direccion: string): void {
    this.pon(`${esReal(fisico) ? 'movsd' : 'mov'} ${direccion}, ${nombreDeFisico(fisico)}`);
  }
  private copiar(destino: number, origen: number): void {
    if (destino === origen) return;
    this.pon(`${esReal(destino) ? 'movapd' : 'mov'} ${nombreDeFisico(destino)}, ${nombreDeFisico(origen)}`);
  }

  /** Deja un valor en un registro, venga de donde venga. */
  private llevar(operando: Operando, destino: number): void {
    if (operando.clase === 'constante') {
      const { valor } = operando;
      if (typeof valor === 'string') {
        this.pon(`lea ${nombreDeFisico(destino)}, ${this.datos.texto(valor)}[rip]`);
        return;
      }
      if (typeof valor === 'object' && valor !== null) {
        if (valor.clase === 'estructura') throw new TypeError('Una estructura no es una constante.');
        const suyo =
          valor.clase === 'nativa' ? citado(`v.n.${valor.nombre}`) : this.datos.valorDeFuncion(valor.funcion);
        this.pon(`lea ${nombreDeFisico(destino)}, ${suyo}[rip]`);
        return;
      }
    }
    const origen = this.origen(operando);
    if (origen.clase === 'registro') this.copiar(destino, origen.fisico);
    else if (origen.clase === 'memoria') this.cargar(destino, origen.direccion);
    else if (origen.valor === 0n)
      this.pon(`xor ${nombreDeFisico(destino, 1)}, ${nombreDeFisico(destino, 1)}`);
    else this.pon(`${cabeEn32(origen.valor) ? 'mov' : 'movabs'} ${nombreDeFisico(destino)}, ${origen.valor}`);
  }

  /** Un operando que puede ir en el segundo lugar de una instrucción. Si no puede, pasa por `auxiliar`. */
  private segundo(
    operando: Operando,
    auxiliar: number,
  ): { readonly texto: string; readonly usa: readonly number[] } {
    const { clase } = operando;
    const esTexto =
      clase === 'constante' && (typeof operando.valor === 'string' || typeof operando.valor === 'object');
    const origen = this.origen(operando);
    if (origen.clase === 'registro' && !esTexto)
      return { texto: nombreDeFisico(origen.fisico), usa: [origen.fisico] };
    if (origen.clase === 'memoria') {
      const tamano = esReal(auxiliar) ? '' : 'qword ptr ';
      return { texto: `${tamano}${origen.direccion}`, usa: origen.bases };
    }
    if (origen.clase === 'numero' && !esTexto && cabeEn32(origen.valor))
      return { texto: String(origen.valor), usa: [] };
    this.llevar(operando, auxiliar);
    return { texto: nombreDeFisico(auxiliar), usa: [auxiliar] };
  }
  /** Un operando que tiene que estar en un registro. */
  private enRegistro(operando: Operando, auxiliar: number): number {
    if (operando.clase === 'registro') return this.fisico(operando.registro);
    this.llevar(operando, auxiliar);
    return auxiliar;
  }

  /** Hace a la vez varias copias entre registros de la máquina, que ya no pueden pisarse. */
  private moverAlaVez(copias: readonly { readonly destino: number; readonly origen: Operando }[]): void {
    const auxiliarDe = (fisico: number): number => (esReal(fisico) ? XMM15 : RAX);
    for (const { destino, origen } of enFila(copias, auxiliarDe))
      if (origen.clase === 'registro') this.copiar(destino, origen.registro);
  }

  // Los saltos

  private saltar(a: number, siguiente: number | null): void {
    if (a !== siguiente) this.pon(`jmp ${this.etiquetaDe(a)}`);
  }

  /** Salta a uno de los dos bloques. Con `seCumple` a falso, la condición se mira al revés. */
  private elegir(
    condicion: Operando,
    cierto: number,
    falso: number,
    siguiente: number | null,
    seCumple: boolean,
  ): void {
    if (condicion.clase === 'cuenta' && condicion.cuenta.operacion === 'NO') {
      const [dentro = condicion] = condicion.cuenta.operandos;
      this.elegir(dentro, cierto, falso, siguiente, !seCumple);
      return;
    }
    const [si, no] = seCumple ? [cierto, falso] : [falso, cierto];
    if (condicion.clase === 'constante') {
      this.saltar(condicion.valor === true ? si : no, siguiente);
      return;
    }
    const cuenta = condicion.clase === 'cuenta' ? condicion.cuenta : null;
    if (cuenta?.operacion === 'IGUAL_N') {
      this.comparar(cuenta);
      // Con `nan` también se enciende el indicador de «iguales», y lo delata el de paridad.
      this.pon(`jne ${this.etiquetaDe(no)}`);
      this.pon(`jp ${this.etiquetaDe(no)}`);
      this.saltar(si, siguiente);
      return;
    }
    let saltos: readonly [string, string] = ['ne', 'e'];
    if (cuenta === null) {
      const fisico = nombreDeFisico(this.enRegistro(condicion, RAX), 1);
      this.pon(`test ${fisico}, ${fisico}`);
    } else saltos = this.comparar(cuenta);
    if (si === siguiente) this.pon(`j${saltos[1]} ${this.etiquetaDe(no)}`);
    else {
      this.pon(`j${saltos[0]} ${this.etiquetaDe(si)}`);
      this.saltar(no, siguiente);
    }
  }

  /** Compara y deja el resultado en los indicadores. Devuelve con qué se salta si se cumple y si no. */
  private comparar({ operacion, operandos }: Instruccion): readonly [string, string] {
    const [a = CERO, b = CERO] = operandos;
    if (operacion === 'IGUAL_N') {
      const uno = this.enRegistro(a, XMM14);
      this.pon(`ucomisd ${nombreDeFisico(uno)}, ${this.segundo(b, XMM15).texto}`);
      return ['e', 'ne'];
    }
    if (!esComparacion(operacion)) throw new TypeError(`\`${operacion}\` no es una comparación.`);
    if (operacion.endsWith('_N')) {
      const alReves = operacion.startsWith('MENOR');
      const uno = this.enRegistro(alReves ? b : a, XMM14);
      this.pon(`comisd ${nombreDeFisico(uno)}, ${this.segundo(alReves ? a : b, XMM15).texto}`);
    } else {
      const uno = this.enRegistro(a, RAX);
      this.pon(`cmp ${nombreDeFisico(uno)}, ${this.segundo(b, RCX).texto}`);
    }
    return SALTOS[operacion];
  }

  // Las instrucciones

  private instruccion(instruccion: Instruccion): void {
    const { operacion, destino, operandos, datos, sitio } = instruccion;
    const [a = CERO, b = CERO] = operandos;
    const [dato = 0] = datos;
    const suyo = destino === null ? RAX : this.fisico(destino);
    const donde = nombreDeFisico(suyo);
    if (esComparacion(operacion) || operacion === 'IGUAL_N' || operacion === 'NO') {
      this.enBool(instruccion, suyo);
      return;
    }
    if (esDeEnteros(operacion)) {
      this.enDos(CON_ENTEROS[operacion], suyo, a, b, conmuta(operacion));
      if (!instruccion.segura) this.pon(`jo ${this.parada('desbordamiento', sitio)}`);
      return;
    }
    if (esDeReales(operacion)) {
      this.enDos(CON_REALES[operacion], suyo, a, b, conmuta(operacion));
      return;
    }
    switch (operacion) {
      case 'copia':
        this.llevar(a, suyo);
        break;
      case 'DIV_E':
      case 'MOD_E':
        this.dividir(operacion === 'DIV_E', suyo, a, b, sitio);
        break;
      case 'NEG_E':
        this.llevar(a, suyo);
        this.pon(`neg ${donde}`);
        this.pon(`jo ${this.parada('desbordamiento', sitio)}`);
        break;
      case 'abs_e':
        this.llevar(a, RAX);
        this.pon('mov rcx, rax');
        this.pon('neg rax');
        this.pon(`jo ${this.parada('desbordamiento', sitio)}`);
        this.pon('cmovs rax, rcx');
        this.copiar(suyo, RAX);
        break;
      case 'min_e':
      case 'max_e':
        this.llevar(a, RAX);
        this.llevar(b, RCX);
        this.pon('cmp rax, rcx');
        this.pon(`${operacion === 'min_e' ? 'cmovg' : 'cmovl'} rax, rcx`);
        this.copiar(suyo, RAX);
        break;
      case 'NEG_N':
      case 'abs_n':
        this.llevar(a, XMM14);
        this.pon(operacion === 'NEG_N' ? 'xorpd xmm14, .Lsigno[rip]' : 'andpd xmm14, .Lsin_signo[rip]');
        this.copiar(suyo, XMM14);
        break;
      case 'min_n':
      case 'max_n':
        this.llevar(a, XMM14);
        this.llevar(b, XMM15);
        this.pon(operacion === 'min_n' ? 'call l_menor_n' : 'call l_mayor_n');
        this.copiar(suyo, XMM14);
        break;
      case 'raiz':
        this.pon(`sqrtsd ${donde}, ${this.segundo(a, XMM14).texto}`);
        break;
      case 'suelo':
        this.pon(`roundsd ${donde}, ${this.segundo(a, XMM14).texto}, 9`);
        break;
      case 'num':
        this.pon(`xorps ${donde}, ${donde}`);
        this.pon(`cvtsi2sd ${donde}, ${nombreDeFisico(this.enRegistro(a, RAX))}`);
        break;
      case 'ent': {
        const falla = this.parada('conversion-invalida', sitio);
        const x = nombreDeFisico(this.enRegistro(a, XMM14));
        this.pon(`comisd ${x}, ${this.datos.real(-(2 ** 63))}[rip]`);
        this.pon(`jb ${falla}`);
        this.pon(`comisd ${x}, ${this.datos.real(2 ** 63)}[rip]`);
        this.pon(`jae ${falla}`);
        this.pon(`cvttsd2si ${donde}, ${x}`);
        break;
      }
      case 'texto_b':
        this.llevar(a, RAX);
        this.pon('lea rcx, l_cierto[rip]');
        this.pon('test eax, eax');
        this.pon('lea rax, l_falso[rip]');
        this.pon('cmovne rax, rcx');
        this.copiar(suyo, RAX);
        break;
      case 'texto_t':
        this.llevar(a, suyo);
        break;
      case 'texto_e':
        this.llamarAlAnfitrion('l_texto_e', [[a, 6]], null, suyo);
        break;
      case 'texto_n':
        this.llamarAlAnfitrion('l_texto_n', [[a, XMM0]], null, suyo);
        break;
      case 'MOD_N':
        this.llamarAlAnfitrion(
          'fmod@PLT',
          [
            [a, XMM0],
            [b, XMM0 + 1],
          ],
          null,
          suyo,
        );
        break;
      case 'UNE':
        this.llamarAlAnfitrion(
          'l_une',
          [
            [a, 6],
            [b, 5],
          ],
          [RDX, RCX, sitio],
          suyo,
        );
        break;
      case 'IGUAL_T':
        this.llamarAlAnfitrion(
          'l_iguales',
          [
            [a, 6],
            [b, 5],
          ],
          [RDX, RCX, sitio],
          null,
        );
        this.pon(`movzx ${nombreDeFisico(suyo, 1)}, al`);
        break;
      case 'escribe':
        this.llamarAlAnfitrion('l_escribe', [[a, 6]], [5, RDX, sitio], null);
        break;
      case 'global':
        this.cargar(suyo, `${this.datos.global(dato)}[rip]`);
        break;
      case 'campo':
        this.cargar(suyo, `[${nombreDeFisico(this.enRegistro(a, RAX))} + ${8 * dato}]`);
        break;
      case 'lee':
        this.cargar(suyo, `[${nombreDeFisico(this.enRegistro(a, RAX))}]`);
        break;
      case 'guarda':
        this.guardarEn(b, `[${nombreDeFisico(this.enRegistro(a, RAX))}]`);
        break;
      case 'captura':
        this.usaEntorno = true;
        this.pon('mov rax, [rbp - 8]');
        this.cargar(suyo, `[rax + ${8 * (dato + 2)}]`);
        break;
      case 'celda':
        this.pide(8);
        this.guardarEn(a, '[rax]');
        this.copiar(suyo, RAX);
        break;
      case 'clausura':
        this.clausura(dato, operandos, suyo);
        break;
      case 'estructura':
        this.pide(8 * operandos.length);
        for (const [lugar, operando] of operandos.entries()) this.guardarEn(operando, `[rax + ${8 * lugar}]`);
        this.copiar(suyo, RAX);
        break;
      case 'con':
        this.con(instruccion, suyo);
        break;
      case 'gasta':
        this.gastar(sitio);
        break;
      case 'abre':
        this.abrirNiveles(dato, sitio);
        break;
      case 'cierra':
        if (dato > 0) this.pon(`add qword ptr l_niveles[rip], ${dato}`);
        break;
      case 'llama':
        this.abrirNiveles(buscar(this.programa.funciones, dato).niveles, sitio);
        this.pasarArgumentos(operandos);
        this.pon('xor edi, edi');
        this.pon(`call ${this.datos.funcion(dato)}`);
        this.pon(`add qword ptr l_niveles[rip], ${buscar(this.programa.funciones, dato).niveles}`);
        if (destino !== null) this.copiar(suyo, esReal(suyo) ? XMM0 : RAX);
        break;
      case 'llama_valor':
        this.llamarAlValor(a, operandos.slice(1), sitio);
        if (destino !== null) this.copiar(suyo, esReal(suyo) ? XMM0 : RAX);
        break;
      case 'de_la_pila':
        this.cargar(suyo, this.hueco(dato));
        break;
      case 'a_la_pila':
        this.guardarEn(a, this.hueco(dato));
        break;
      case 'phi':
        throw new TypeError('Las `phi` se quitan antes de generar código.');
    }
  }

  /** `destino = a op b` con instrucciones que dejan el resultado encima de su primer operando. */
  private enDos(
    mnemonico: string,
    destino: number,
    a: Operando,
    b: Operando,
    sePuedenCambiar: boolean,
  ): void {
    const [paso, auxiliar] = esReal(destino) ? [XMM14, XMM15] : [RAX, RCX];
    const enDestino = (operando: Operando): boolean =>
      operando.clase === 'registro' && this.fisico(operando.registro) === destino;
    if (sePuedenCambiar && enDestino(b) && !enDestino(a)) {
      this.enDos(mnemonico, destino, b, a, false);
      return;
    }
    const segundo = this.segundo(b, auxiliar);
    // Si el segundo está en el destino, llevar allí el primero lo pisaría.
    const donde = segundo.usa.includes(destino) && !enDestino(a) ? paso : destino;
    this.llevar(a, donde);
    this.pon(`${mnemonico} ${nombreDeFisico(donde)}, ${segundo.texto}`);
    // Una copia no toca los indicadores, así que después todavía se puede mirar si no ha cabido.
    this.copiar(destino, donde);
  }

  /** Deja en un registro 1 si la comparación se cumple y 0 si no; con `seCumple` a falso, al revés. */
  private enBool({ operacion, operandos, ...resto }: Instruccion, suyo: number, seCumple = true): void {
    const [a = CERO] = operandos;
    if (operacion === 'NO') {
      if (a.clase === 'cuenta') {
        this.enBool(a.cuenta, suyo, !seCumple);
        return;
      }
      this.llevar(a, RAX);
      if (seCumple) this.pon('xor eax, 1');
      this.copiar(suyo, RAX);
      return;
    }
    const [si, no] = this.comparar({ ...resto, operacion, operandos });
    this.pon(`set${seCumple ? si : no} al`);
    if (operacion === 'IGUAL_N') {
      this.pon(seCumple ? 'setnp cl' : 'setp cl');
      this.pon(seCumple ? 'and al, cl' : 'or al, cl');
    }
    this.pon(`movzx ${nombreDeFisico(suyo, 1)}, al`);
  }

  private dividir(esCociente: boolean, destino: number, a: Operando, b: Operando, sitio: Sitio): void {
    this.llevar(a, RAX);
    this.llevar(b, RCX);
    const conocido = b.clase === 'constante' && b.valor !== 0n && b.valor !== -1n;
    if (!conocido) {
      const [otros, fin] = [this.etiquetaNueva(), this.etiquetaNueva()];
      this.pon('test rcx, rcx');
      this.pon(`je ${this.parada('division-por-cero', sitio)}`);
      // Entre -1 no se puede usar `idiv`: con el menor `Ent` el cociente no cabe y el procesador da un error.
      this.pon('cmp rcx, -1');
      this.pon(`jne ${otros}`);
      if (esCociente) {
        this.pon('neg rax');
        this.pon(`jo ${this.parada('desbordamiento', sitio)}`);
      } else this.pon('xor edx, edx');
      this.pon(`jmp ${fin}`);
      this.abrir(otros, this.actual);
      this.pon('cqo');
      this.pon('idiv rcx');
      this.abrir(fin, this.actual);
    } else {
      this.pon('cqo');
      this.pon('idiv rcx');
    }
    this.copiar(destino, esCociente ? RAX : RDX);
  }

  // La memoria

  /** Guarda un valor en una dirección, que no puede usar `rcx`. */
  private guardarEn(operando: Operando, direccion: string): void {
    const origen = this.origen(operando);
    const esPuntero =
      operando.clase === 'constante' && !['bigint', 'boolean', 'number'].includes(typeof operando.valor);
    if (origen.clase === 'numero' && !esPuntero && cabeEn32(origen.valor)) {
      this.pon(`mov qword ptr ${direccion}, ${origen.valor}`);
      return;
    }
    const real = origen.clase === 'registro' && esReal(origen.fisico);
    this.guardar(this.enRegistro(operando, real ? XMM15 : RCX), direccion);
  }

  /** Memoria nueva: deja su dirección en `rax` y no toca lo que hay en los registros que se reparten. */
  private pide(bytes: number): void {
    this.pon(`mov eax, ${bytes}`);
    this.pon('call l_pide');
  }

  private clausura(nodo: number, celdas: readonly Operando[], destino: number): void {
    if (celdas.length === 0) {
      this.pon(`lea ${nombreDeFisico(destino)}, ${this.datos.valorDeFuncion(nodo)}[rip]`);
      return;
    }
    this.pide(8 * (celdas.length + 2));
    this.pon(`lea rcx, ${this.datos.funcion(nodo)}[rip]`);
    this.pon('mov [rax], rcx');
    this.pon(`mov qword ptr [rax + 8], ${buscar(this.programa.funciones, nodo).niveles}`);
    for (const [lugar, celda] of celdas.entries()) this.guardarEn(celda, `[rax + ${8 * (lugar + 2)}]`);
    this.copiar(destino, RAX);
  }

  private con({ operandos, datos, nodo }: Instruccion, destino: number): void {
    const [original = CERO, ...nuevos] = operandos;
    const tipo = buscar(this.datos.comprobado.tipos.tipos, nodo);
    if (tipo.clase !== 'estructura') throw new TypeError('`con` solo cambia estructuras.');
    this.pide(8 * tipo.campos.length);
    const deDonde = nombreDeFisico(this.enRegistro(original, RDX));
    for (const lugar of tipo.campos.keys()) {
      const nuevo = nuevos[datos.indexOf(lugar)];
      if (nuevo !== undefined) this.guardarEn(nuevo, `[rax + ${8 * lugar}]`);
      else {
        this.cargar(RCX, `[${deDonde} + ${8 * lugar}]`);
        this.guardar(RCX, `[rax + ${8 * lugar}]`);
      }
    }
    this.copiar(destino, RAX);
  }

  // Las llamadas

  private gastar(sitio: Sitio): void {
    this.pon('cmp qword ptr l_presupuesto[rip], 0');
    this.pon(`je ${this.parada('presupuesto-agotado', sitio)}`);
    this.pon('sub qword ptr l_presupuesto[rip], 1');
  }
  private abrirNiveles(niveles: number, sitio: Sitio): void {
    this.gastar(sitio);
    if (niveles === 0) return;
    this.pon(`cmp qword ptr l_niveles[rip], ${niveles}`);
    this.pon(`jb ${this.parada('pila-agotada', sitio)}`);
    this.pon(`sub qword ptr l_niveles[rip], ${niveles}`);
  }

  /** Lleva cada operando al registro que le toca. Primero los que ya están en otro, todos a la vez. */
  private repartirEn(pares: readonly (readonly [Operando, number])[]): void {
    this.moverAlaVez(
      pares.flatMap(([origen, destino]) =>
        origen.clase === 'registro'
          ? [{ destino, origen: { clase: 'registro', registro: this.fisico(origen.registro) } }]
          : [],
      ),
    );
    for (const [origen, destino] of pares) if (origen.clase !== 'registro') this.llevar(origen, destino);
  }

  private pasarArgumentos(operandos: readonly Operando[]): void {
    const [enteros, reales] = [[...ARGUMENTOS_ENTEROS], [...ARGUMENTOS_REALES]];
    const pares: (readonly [Operando, number])[] = [];
    let enLaPila = 0;
    for (const operando of operandos) {
      const destino = (this.esReal(operando) ? reales : enteros).shift();
      if (destino !== undefined) pares.push([operando, destino]);
      else {
        this.guardarEn(operando, `[rsp + ${8 * enLaPila}]`);
        enLaPila += 1;
      }
    }
    this.salientes = Math.max(this.salientes, enLaPila);
    this.repartirEn(pares);
  }

  /** Llama a una función del anfitrión en C. Las que pueden fallar reciben también el sitio del programa. */
  private llamarAlAnfitrion(
    funcion: string,
    pares: readonly (readonly [Operando, number])[],
    donde: readonly [linea: number, columna: number, sitio: Sitio] | null,
    destino: number | null,
  ): void {
    this.repartirEn(pares);
    if (donde !== null) {
      const [linea, columna, sitio] = donde;
      this.pon(`mov ${nombreDeFisico(linea, 1)}, ${sitio.linea}`);
      this.pon(`mov ${nombreDeFisico(columna, 1)}, ${sitio.columna}`);
    }
    this.pon(`call ${funcion}`);
    if (destino !== null) this.copiar(destino, esReal(destino) ? XMM0 : RAX);
  }

  /** Una función que llega como valor es la dirección de su código, sus niveles y sus celdas. */
  private llamarAlValor(funcion: Operando, argumentos: readonly Operando[], sitio: Sitio): void {
    const lista = this.etiquetaNueva();
    this.llevar(funcion, RAX);
    this.pon('mov [rbp - 16], rax');
    // Las nativas ocupan 0 niveles y no gastan. Si fallan, dicen el sitio que hay aquí apuntado.
    this.pon(`mov dword ptr l_linea[rip], ${sitio.linea}`);
    this.pon(`mov dword ptr l_columna[rip], ${sitio.columna}`);
    this.pon('mov rcx, [rax + 8]');
    this.pon('test rcx, rcx');
    this.pon(`je ${lista}`);
    this.gastar(sitio);
    this.pon('cmp l_niveles[rip], rcx');
    this.pon(`jb ${this.parada('pila-agotada', sitio)}`);
    this.pon('sub l_niveles[rip], rcx');
    this.abrir(lista, this.actual);
    this.pasarArgumentos(argumentos);
    this.pon('mov rdi, [rbp - 16]');
    this.pon('call [rdi]');
    this.pon('mov rcx, [rbp - 16]');
    this.pon('mov rcx, [rcx + 8]');
    this.pon('add l_niveles[rip], rcx');
  }
}

/** Traduce un programa que ya no tiene que cambiar. Tiene que estar en forma SSA. */
export function generarX86(comprobado: ProgramaComprobado, programa: ProgramaIr): ModuloX86 {
  const datos = new Datos(comprobado);
  const permitidos = permitidosEnX86();
  const funciones = Array.from(programa.funciones.values(), (funcion) => {
    const reparto = repartir(anidar(quitarPhis(funcion)), { metodo: 'coloreado', registros: permitidos });
    const declaracion = comprobado.programa.declaraciones.find(({ id }) => id === funcion.nodo);
    const global =
      declaracion?.clase === 'ligadura' ? datos.global(simboloDe(comprobado, declaracion.id).ranura) : null;
    return new GeneradorDeFuncion(datos, programa, reparto, String(funcion.nodo)).generar(global);
  });
  return { funciones, datos: datos.escribir(programa) };
}

export const escribirFuncionX86 = ({ bloques }: FuncionX86): string =>
  bloques
    .flatMap(({ etiqueta, instrucciones }) => [
      `${etiqueta}:`,
      ...instrucciones.map(({ texto }) => `  ${texto}`),
    ])
    .join('\n');

/** El archivo entero, listo para `as`. */
export const escribirModuloX86 = ({ funciones, datos }: ModuloX86): string =>
  [
    PRELUDIO_DE_X86,
    ...funciones.map(escribirFuncionX86),
    datos,
    '.section .note.GNU-stack, "", @progbits',
  ].join('\n\n');
