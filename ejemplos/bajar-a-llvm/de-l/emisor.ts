import type { Binaria, Bloque, Expresion, Funcion } from './arbol.ts';
import type { Inicial, Llamada, Para, Programa, Si } from './arbol.ts';
import type { Sentencia, Sitio, Tipo } from './arbol.ts';
import { FALLOS } from './fallo.ts';
import type { ClaseDeFallo } from './fallo.ts';

/** `ir` es un registro, `%3`, o una constante, `42`. */
type Valor = { ir: string; tipo: Tipo };
type Variable = Valor & {
  nombre: string;
  capturada: boolean;
  /** La línea en la que se declara. */
  linea: number;
};

// region: tipos
function enIR(tipo: Tipo): string {
  if (typeof tipo === 'object') return '{ ptr, ptr }'; // código y entorno
  if (tipo === 'Ent') return 'i64';
  if (tipo === 'Num') return 'double';
  if (tipo === 'Bool') return 'i1';
  if (tipo === 'Nada') return 'void';
  return 'ptr'; // un texto o una estructura
}
// endregion

const conTipo = ({ ir, tipo }: Valor): string => `${enIR(tipo)} ${ir}`;

const ENTERAS: Record<string, string> = {
  '==': 'icmp eq',
  '!=': 'icmp ne',
  '<': 'icmp slt',
  '<=': 'icmp sle',
  '>': 'icmp sgt',
  '>=': 'icmp sge',
};
const REALES: Record<string, string> = {
  '+': 'fadd',
  '-': 'fsub',
  '*': 'fmul',
  '/': 'fdiv',
  '%': 'frem',
  '==': 'fcmp oeq',
  '!=': 'fcmp une',
  '<': 'fcmp olt',
  '<=': 'fcmp ole',
  '>': 'fcmp ogt',
  '>=': 'fcmp oge',
};
const QUE_DESBORDAN: Record<string, string> = {
  '+': 'sadd',
  '-': 'ssub',
  '*': 'smul',
};

/** Lo que comparten todas las funciones de un programa. */
class Modulo {
  programa: Programa;
  /** Va delante de cada nombre, para poder juntar varios programas. */
  delante: string;
  globales = new Map<string, Valor>();
  escrito: string[] = [];
  cuantos = 0;

  constructor(programa: Programa, delante: string) {
    this.programa = programa;
    this.delante = delante;
    this.globales.set('RADIO', { ir: '@l_radio', tipo: 'Num' });
    this.globales.set('LADO', { ir: '@l_lado', tipo: 'Num' });
  }

  nombre(clase: string, cual = String((this.cuantos += 1))): string {
    const entero = `${this.delante}${clase}.${cual}`;
    return /^[\w.]+$/.test(entero) ? entero : `"${entero}"`;
  }

  texto(valor: string): string {
    const bytes = [...Buffer.from(valor)];
    const letras = bytes.map((b) =>
      b < 32 || b > 126 || b === 34 || b === 92
        ? `\\${b.toString(16).toUpperCase().padStart(2, '0')}`
        : String.fromCharCode(b),
    );
    const suyo = `@${this.nombre('t')}`;
    const lista = `[${bytes.length} x i8]`;
    const dentro = `i64 ${bytes.length}, ${lista} c"${letras.join('')}"`;
    this.escrito.push(
      `${suyo} = private constant { i64, ${lista} } { ${dentro} }`,
    );
    return suyo;
  }
}

/** Escribe una función. La que la rodea está en `fuera`. */
class Emisor {
  modulo: Modulo;
  fuera: Emisor | null;
  lineas: string[] = [];
  fallos: string[] = [];
  /** Las que se ven ahora mismo. */
  variables: Variable[] = [];
  todas: Variable[] = [];
  capturas: string[] = [];
  registros = 0;
  marcas = 0;
  /** El bloque básico que se está escribiendo. */
  aqui = 'l.entrada';
  cerrado = false;

  constructor(modulo: Modulo, fuera: Emisor | null) {
    this.modulo = modulo;
    this.fuera = fuera;
  }

  // region: emite
  /** Añade una instrucción que no da ningún resultado. */
  emite(instruccion: string): void {
    this.lineas.push(`  ${instruccion}`);
  }

  /** Añade una que sí lo da, en un registro nuevo, y dice cuál. */
  calcula(instruccion: string): string {
    this.registros += 1;
    this.emite(`%${this.registros} = ${instruccion}`);
    return `%${this.registros}`;
  }
  // endregion

  // region: bloques
  empieza(bloque: string): void {
    this.lineas.push(`${bloque}:`);
    this.aqui = bloque;
    this.cerrado = false;
  }
  salta(bloque: string): void {
    if (!this.cerrado) this.emite(`br label %${bloque}`);
    this.cerrado = true;
  }
  bifurca(condicion: string, si: string, no: string): void {
    this.emite(`br i1 ${condicion}, label %${si}, label %${no}`);
    this.cerrado = true;
  }
  // endregion

  // region: falla
  /** Si se cumple la condición, el programa acaba ahí. */
  fallaSi(condicion: string, clase: ClaseDeFallo, sitio: Sitio): void {
    const n = (this.marcas += 1);
    this.bifurca(condicion, `falla.${n}`, `sigue.${n}`);
    this.fallos.push(
      `falla.${n}:`,
      `  call void @l_error(i32 ${FALLOS.indexOf(clase)}, ${enSitio(sitio)})`,
      '  unreachable',
    );
    this.empieza(`sigue.${n}`);
  }
  // endregion

  // region: expresion
  /** Escribe el código de `e` y dice dónde queda su valor. */
  expresion(e: Expresion): Valor {
    switch (e.clase) {
      case 'literal':
        return this.literal(e.valor);
      case 'nombre':
        return this.lee(this.direccion(e.nombre));
      case 'unaria':
        return this.unaria(e.signo, this.expresion(e.a), e.sitio);
      case 'binaria':
        return this.binaria(e);
      case 'llamada':
        return this.llamada(e);
      case 'funcion':
        return this.funcion(e);
      case 'campo':
        return this.lee(this.campo(this.expresion(e.de), e.campo));
      case 'estructura':
        return this.fija(this.nueva(e.nombre), e.campos);
      case 'con': {
        const original = this.expresion(e.de);
        const copia = this.nueva(original.tipo);
        const forma = this.forma(original.tipo);
        const todo = this.calcula(`load ${forma}, ptr ${original.ir}`);
        this.emite(`store ${forma} ${todo}, ptr ${copia.ir}`);
        return this.fija(copia, e.campos);
      }
    }
  }
  // endregion

  /** Lo que hay en una dirección. Una función de fuera ya es su valor. */
  lee({ ir, tipo }: Valor): Valor {
    if (ir.startsWith('{')) return { ir, tipo };
    return { ir: this.calcula(`load ${enIR(tipo)}, ptr ${ir}`), tipo };
  }

  literal(valor: bigint | number | boolean | string): Valor {
    if (typeof valor === 'bigint') return { ir: `${valor}`, tipo: 'Ent' };
    if (typeof valor === 'boolean')
      return { ir: `${valor}`, tipo: 'Bool' };
    if (typeof valor === 'number') return { ir: real(valor), tipo: 'Num' };
    return { ir: this.modulo.texto(valor), tipo: 'Texto' };
  }

  unaria(signo: string, a: Valor, sitio: Sitio): Valor {
    if (signo === 'no')
      return { ir: this.calcula(`xor i1 ${a.ir}, true`), tipo: 'Bool' };
    if (a.tipo === 'Num')
      return { ir: this.calcula(`fneg double ${a.ir}`), tipo: 'Num' };
    return this.siCabe('-', { ir: '0', tipo: 'Ent' }, a, sitio);
  }

  // region: binaria
  binaria({ signo, a, b, sitio }: Binaria): Valor {
    const x = this.expresion(a);
    if (signo === 'y' || signo === 'o')
      return this.siHaceFalta(signo, x, b);
    const y = this.expresion(b);
    if (x.tipo === 'Texto') return this.conTextos(signo, x, y, sitio);
    if (x.tipo === 'Num') {
      const ir = this.calcula(`${REALES[signo]} double ${x.ir}, ${y.ir}`);
      return { ir, tipo: '+-*/%'.includes(signo) ? 'Num' : 'Bool' };
    }
    if ('+-*'.includes(signo)) return this.siCabe(signo, x, y, sitio);
    if ('/%'.includes(signo)) return this.reparte(signo, x, y, sitio);
    const orden = `${ENTERAS[signo]} ${conTipo(x)}, ${y.ir}`;
    return { ir: this.calcula(orden), tipo: 'Bool' };
  }
  // endregion

  // region: si-cabe
  /** Suma, resta o multiplica, y falla si no cabe en 64 bits. */
  siCabe(signo: string, a: Valor, b: Valor, sitio: Sitio): Valor {
    const cual = `@llvm.${QUE_DESBORDAN[signo]}.with.overflow.i64`;
    const par = this.calcula(
      `call { i64, i1 } ${cual}(i64 ${a.ir}, i64 ${b.ir})`,
    );
    const no = this.calcula(`extractvalue { i64, i1 } ${par}, 1`);
    this.fallaSi(no, 'desbordamiento', sitio);
    const ir = this.calcula(`extractvalue { i64, i1 } ${par}, 0`);
    return { ir, tipo: 'Ent' };
  }
  // endregion

  // region: reparte
  reparte(signo: string, a: Valor, b: Valor, sitio: Sitio): Valor {
    const cero = this.calcula(`icmp eq i64 ${b.ir}, 0`);
    this.fallaSi(cero, 'division-por-cero', sitio);
    const uno = this.calcula(`icmp eq i64 ${b.ir}, -1`);
    if (signo === '%') {
      const entre = this.calcula(`select i1 ${uno}, i64 1, i64 ${b.ir}`);
      const ir = this.calcula(`srem i64 ${a.ir}, ${entre}`);
      return { ir, tipo: 'Ent' };
    }
    const menor = this.calcula(`icmp eq i64 ${a.ir}, ${-(2n ** 63n)}`);
    const ambos = this.calcula(`and i1 ${menor}, ${uno}`);
    this.fallaSi(ambos, 'desbordamiento', sitio);
    const ir = this.calcula(`sdiv i64 ${a.ir}, ${b.ir}`);
    return { ir, tipo: 'Ent' };
  }
  // endregion

  // region: si-hace-falta
  siHaceFalta(signo: 'y' | 'o', a: Valor, b: Expresion): Valor {
    const n = (this.marcas += 1);
    const [derecha, fin] = [`derecha.${n}`, `fin.${n}`];
    const antes = this.aqui;
    if (signo === 'y') this.bifurca(a.ir, derecha, fin);
    else this.bifurca(a.ir, fin, derecha);
    this.empieza(derecha);
    const { ir } = this.expresion(b);
    const despues = this.aqui; // `b` puede haber abierto otros bloques
    this.salta(fin);
    this.empieza(fin);
    const ya = signo === 'y' ? 'false' : 'true';
    const caminos = `[ ${ya}, %${antes} ], [ ${ir}, %${despues} ]`;
    return { ir: this.calcula(`phi i1 ${caminos}`), tipo: 'Bool' };
  }
  // endregion

  conTextos(signo: string, a: Valor, b: Valor, sitio: Sitio): Valor {
    const ambos = `ptr ${a.ir}, ptr ${b.ir}, ${enSitio(sitio)}`;
    if (signo === '++')
      return {
        ir: this.calcula(`call ptr @l_une(${ambos})`),
        tipo: 'Texto',
      };
    const ir = this.calcula(`call zeroext i1 @l_iguales(${ambos})`);
    if (signo === '==') return { ir, tipo: 'Bool' };
    return this.unaria('no', { ir, tipo: 'Bool' }, sitio);
  }

  // region: llamada
  llamada({ funcion, argumentos, sitio }: Llamada): Valor {
    if (funcion.clase === 'nombre' && !this.seVe(funcion.nombre))
      return this.nativa(funcion.nombre, argumentos, sitio);
    const quien = this.expresion(funcion);
    const valores = argumentos.map((a) => this.expresion(a));
    this.emite(`call void @l_gasta(${enSitio(sitio)})`);
    const [codigo, entorno] = this.partes(quien.ir);
    const entre = [`ptr ${entorno}`, ...valores.map(conTipo)].join(', ');
    const tipo = typeof quien.tipo === 'object' ? quien.tipo.a : 'Nada';
    const orden = `call ${enIR(tipo)} ${codigo}(${entre})`;
    if (tipo !== 'Nada') return { ir: this.calcula(orden), tipo };
    this.emite(orden);
    return { ir: '', tipo };
  }

  /** El código y el entorno de una función. */
  partes(par: string): [string, string] {
    const conocida = /^\{ ptr (\S+), ptr null \}$/.exec(par)?.[1];
    if (conocida !== undefined) return [conocida, 'null'];
    const codigo = this.calcula(`extractvalue { ptr, ptr } ${par}, 0`);
    const entorno = this.calcula(`extractvalue { ptr, ptr } ${par}, 1`);
    return [codigo, entorno];
  }
  // endregion

  nativa(nombre: string, argumentos: Expresion[], sitio: Sitio): Valor {
    const valores = argumentos.map((a) => this.expresion(a));
    const [a] = valores;
    if (a === undefined) throw new Error(`a ${nombre} le falta algo`);
    const entre = valores.map(conTipo).join(', ');
    const da = (tipo: Tipo, orden: string): Valor => ({
      ir: this.calcula(orden),
      tipo,
    });
    switch (nombre) {
      case 'escribe':
        this.emite(`call void @l_escribe(${entre}, ${enSitio(sitio)})`);
        return { ir: '', tipo: 'Nada' };
      case 'texto': {
        if (a.tipo === 'Texto') return a;
        const cual = a.tipo === 'Ent' ? 'e' : 'n';
        if (a.tipo !== 'Bool')
          return da('Texto', `call ptr @l_texto_${cual}(${entre})`);
        const uno = `ptr @l_cierto, ptr @l_falso`;
        return da('Texto', `select i1 ${a.ir}, ${uno}`);
      }
      case 'raiz':
        return da('Num', `call double @llvm.sqrt.f64(${entre})`);
      case 'suelo':
        return da('Num', `call double @llvm.floor.f64(${entre})`);
      case 'num':
        return da('Num', `sitofp ${entre} to double`);
      case 'ent':
        return da('Ent', `call i64 @l_ent(${entre}, ${enSitio(sitio)})`);
      case 'abs': {
        if (a.tipo === 'Num')
          return da('Num', `call double @llvm.fabs.f64(${entre})`);
        const contrario = this.unaria('-', a, sitio);
        const negativo = this.calcula(`icmp slt i64 ${a.ir}, 0`);
        const ambos = `i64 ${contrario.ir}, i64 ${a.ir}`;
        return da('Ent', `select i1 ${negativo}, ${ambos}`);
      }
      case 'min':
      case 'max':
        if (a.tipo === 'Ent')
          return da('Ent', `call i64 @llvm.s${nombre}.i64(${entre})`);
        return da('Num', `call double @llvm.${nombre}imum.f64(${entre})`);
      default:
        throw new Error(`¿qué es ${nombre}?`);
    }
  }

  // region: estructuras
  /** El nombre que lleva su lista de campos en el módulo. */
  forma(tipo: Tipo): string {
    return `%${this.modulo.nombre('r', String(tipo))}`;
  }

  nueva(tipo: Tipo): Valor {
    const fin = `getelementptr (${this.forma(tipo)}, ptr null, i64 1)`;
    const bytes = `i64 ptrtoint (ptr ${fin} to i64)`;
    return { ir: this.calcula(`call ptr @l_reserva(${bytes})`), tipo };
  }

  /** La dirección de un campo. */
  campo(de: Valor, nombre: string): Valor {
    const campos =
      this.modulo.programa.estructuras.get(String(de.tipo)) ?? [];
    const cual = campos.findIndex((campo) => campo.nombre === nombre);
    const desde = `${this.forma(de.tipo)}, ptr ${de.ir}`;
    const ir = this.calcula(`getelementptr ${desde}, i32 0, i32 ${cual}`);
    return { ir, tipo: campos[cual]?.tipo ?? 'Nada' };
  }

  fija(estructura: Valor, campos: Inicial[]): Valor {
    for (const { campo, valor } of campos) {
      const suyo = this.expresion(valor);
      const { ir } = this.campo(estructura, campo);
      this.emite(`store ${conTipo(suyo)}, ptr ${ir}`);
    }
    return estructura;
  }
  // endregion

  // region: declara
  /** Una variable nueva. Su `ir` es la dirección en la que vive. */
  declara(nombre: string, valor: Valor): Variable {
    const veces = this.todas.filter((v) => v.nombre === nombre).length;
    const suyo = veces === 0 ? nombre : `${nombre}$${veces}`;
    const ir = /^[\w.$]+$/.test(suyo) ? `%${suyo}` : `%"${suyo}"`;
    const linea = this.lineas.length;
    const { tipo } = valor;
    const variable = { nombre, ir, tipo, capturada: false, linea };
    this.variables.push(variable);
    this.todas.push(variable);
    this.lineas.push(''); // un hueco, que se rellena al final
    this.emite(`store ${conTipo(valor)}, ptr ${ir}`);
    return variable;
  }

  /** Al acabar la función ya se sabe cuáles usa alguna de dentro. */
  sitioParaTodas(): string[] {
    const alPrincipio: string[] = [];
    for (const { ir, tipo, capturada, linea } of this.todas) {
      const bytes = typeof tipo === 'object' ? 16 : 8;
      if (capturada)
        this.lineas[linea] = `  ${ir} = call ptr @l_reserva(i64 ${bytes})`;
      else alPrincipio.push(`  ${ir} = alloca ${enIR(tipo)}`);
    }
    return alPrincipio;
  }
  // endregion

  seVe(nombre: string): boolean {
    if (this.variables.some((v) => v.nombre === nombre)) return true;
    return this.fuera?.seVe(nombre) ?? this.modulo.globales.has(nombre);
  }
  tipoDe(nombre: string): Tipo | undefined {
    const suya = this.variables.findLast((v) => v.nombre === nombre);
    return suya?.tipo ?? this.fuera?.tipoDe(nombre);
  }

  // region: direccion
  /** Dónde vive una variable, con su tipo. */
  direccion(nombre: string): Valor {
    const suya = this.variables.findLast((v) => v.nombre === nombre);
    if (suya !== undefined) return suya;
    const tipo = this.fuera?.tipoDe(nombre);
    if (tipo === undefined) return this.global(nombre);
    if (!this.capturas.includes(nombre)) this.capturas.push(nombre);
    const cual = this.capturas.indexOf(nombre);
    const hueco = this.calcula(
      `getelementptr ptr, ptr %l.entorno, i64 ${cual}`,
    );
    return { ir: this.calcula(`load ptr, ptr ${hueco}`), tipo };
  }
  // endregion

  global(nombre: string): Valor {
    const global = this.modulo.globales.get(nombre);
    if (global === undefined) throw new Error(`¿qué es ${nombre}?`);
    return global;
  }

  // region: funcion
  /** Una función que se crea en medio de otra. */
  funcion(f: Funcion): Valor {
    const suyo = `@${this.modulo.nombre('f')}`;
    const dentro = new Emisor(this.modulo, this);
    dentro.escribe(suyo, f);
    const tipo = { de: f.parametros.map((p) => p.tipo), a: f.retorno };
    const { capturas } = dentro;
    const par = `{ ptr ${suyo}, ptr null }`;
    if (capturas.length === 0) return { ir: par, tipo };
    const entorno = this.calcula(
      `call ptr @l_reserva(i64 ${8 * capturas.length})`,
    );
    for (const [i, nombre] of capturas.entries()) {
      const suya = this.variables.findLast((v) => v.nombre === nombre);
      if (suya !== undefined) suya.capturada = true;
      const celda = this.direccion(nombre).ir;
      const hueco = this.calcula(
        `getelementptr ptr, ptr ${entorno}, i64 ${i}`,
      );
      this.emite(`store ptr ${celda}, ptr ${hueco}`);
    }
    const orden = `insertvalue { ptr, ptr } ${par}, ptr ${entorno}, 1`;
    return { ir: this.calcula(orden), tipo };
  }
  // endregion

  /** Escribe la función entera en el módulo. */
  escribe(nombre: string, { parametros, retorno, cuerpo }: Funcion): void {
    const llegan = parametros.map(({ tipo }, i) => ({
      ir: `%llega.${i}`,
      tipo,
    }));
    for (const [i, valor] of llegan.entries())
      this.declara(parametros[i]?.nombre ?? '', valor);
    this.bloque(cuerpo);
    if (!this.cerrado) this.emite('ret void');
    const entre = ['ptr %l.entorno', ...llegan.map(conTipo)].join(', ');
    this.modulo.escrito.push(
      '',
      `define ${enIR(retorno)} ${nombre}(${entre}) {`,
      'l.entrada:',
      ...this.sitioParaTodas(),
      ...this.lineas.filter((linea) => linea !== ''),
      ...this.fallos,
      '}',
    );
  }

  bloque({ sentencias }: Bloque): void {
    const habia = this.variables.length;
    for (const s of sentencias) {
      this.sentencia(s);
      if (this.cerrado) break; // detrás de un `devuelve` no llega nadie
    }
    this.variables.length = habia;
  }

  // region: sentencia
  sentencia(s: Sentencia): void {
    switch (s.clase) {
      case 'declara':
        this.declara(s.nombre, this.expresion(s.valor));
        break;
      case 'asigna': {
        const valor = this.expresion(s.valor);
        const { ir } = this.direccion(s.nombre);
        this.emite(`store ${conTipo(valor)}, ptr ${ir}`);
        break;
      }
      case 'expresion':
        this.expresion(s.expresion);
        break;
      case 'devuelve': {
        const valor = s.valor === null ? null : this.expresion(s.valor);
        this.emite(`ret ${valor?.ir ? conTipo(valor) : 'void'}`);
        this.cerrado = true;
        break;
      }
      case 'si':
        this.si(s);
        break;
      case 'para':
        this.para(s);
        break;
    }
  }
  // endregion

  // region: si
  si({ condicion, si, no }: Si): void {
    const n = (this.marcas += 1);
    const [cierto, falso, fin] = [`si.${n}`, `sino.${n}`, `fin.${n}`];
    const { ir } = this.expresion(condicion);
    this.bifurca(ir, cierto, no === null ? fin : falso);
    this.empieza(cierto);
    this.bloque(si);
    const unoAcaba = this.cerrado;
    this.salta(fin);
    if (no !== null) {
      this.empieza(falso);
      this.bloque(no);
      if (unoAcaba && this.cerrado) return;
      this.salta(fin);
    }
    this.empieza(fin);
  }
  // endregion

  // region: para
  para({ nombre, desde, hasta, cuerpo, sitio }: Para): void {
    const n = (this.marcas += 1);
    const primero = this.expresion(desde);
    const limite = this.expresion(hasta);
    const habia = this.variables.length;
    const va = this.declara(`va.${n}`, primero);
    this.salta(`mira.${n}`);
    this.empieza(`mira.${n}`);
    const ahora = this.lee(va);
    const queda = this.calcula(`icmp slt i64 ${ahora.ir}, ${limite.ir}`);
    this.bifurca(queda, `vuelta.${n}`, `fin.${n}`);
    this.empieza(`vuelta.${n}`);
    this.emite(`call void @l_gasta(${enSitio(sitio)})`);
    this.declara(nombre, ahora);
    this.bloque(cuerpo);
    this.salta(`paso.${n}`);
    this.empieza(`paso.${n}`);
    const otra = this.calcula(`add i64 ${this.lee(va).ir}, 1`);
    this.emite(`store i64 ${otra}, ptr ${va.ir}`);
    this.salta(`mira.${n}`);
    this.empieza(`fin.${n}`);
    this.variables.length = habia;
  }
  // endregion
}

const enSitio = ({ linea, columna }: Sitio): string =>
  `i32 ${linea}, i32 ${columna}`;

/** LLVM solo admite con coma los que son exactos en binario. */
function real(x: number): string {
  if (Number.isInteger(x * 1024) && x < 2 ** 40)
    return Number.isInteger(x) ? `${x}.0` : `${x}`;
  const bits = Buffer.alloc(8);
  bits.writeDoubleBE(x);
  return `0x${bits.toString('hex').toUpperCase()}`;
}

/** El módulo de un programa, sin el preludio. */
export function emite(programa: Programa, delante = ''): string {
  const modulo = new Modulo(programa, delante);
  const { globales, escrito } = modulo;
  for (const [nombre, campos] of programa.estructuras) {
    const tipos = campos.map((campo) => enIR(campo.tipo)).join(', ');
    escrito.push(`%${modulo.nombre('r', nombre)} = type { ${tipos} }`);
  }
  const carga = new Emisor(modulo, null);
  for (const { nombre, valor } of programa.declaraciones) {
    if (valor.clase === 'funcion') {
      const suyo = `@${modulo.nombre('f', nombre)}`;
      new Emisor(modulo, null).escribe(suyo, valor);
      const de = valor.parametros.map((p) => p.tipo);
      const tipo = { de, a: valor.retorno };
      globales.set(nombre, { ir: `{ ptr ${suyo}, ptr null }`, tipo });
      continue;
    }
    carga.emite('call void @l_empieza()');
    const suValor = carga.expresion(valor);
    const { tipo } = suValor;
    const ir = `@${modulo.nombre('g', nombre)}`;
    escrito.push(`${ir} = internal global ${enIR(tipo)} zeroinitializer`);
    carga.emite(`store ${conTipo(suValor)}, ptr ${ir}`);
    globales.set(nombre, { ir, tipo });
  }
  const suyo = `@${modulo.nombre('l', 'carga')}`;
  escrito.push('', `define internal void ${suyo}() {`, 'l.entrada:');
  escrito.push(...carga.lineas, '  ret void', ...carga.fallos, '}');
  return escrito.join('\n');
}
