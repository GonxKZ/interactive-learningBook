/**
 * Traduce un programa de L a LLVM IR.
 *
 * Hace lo mismo que el tutorial de Kaleidoscope: da a cada variable un hueco en la pila con `alloca` y escribe
 * cargas y guardas sin pensar en registros. El pase `mem2reg` de LLVM quita después casi todos esos huecos y
 * pone los `phi` donde hacen falta.
 */
import type { ProgramaComprobado } from './analisis.ts';
import type { DeclaracionConValor } from './anfitrion.ts';
import { funcionesDe } from './arbol.ts';
import {
  hijosDe,
  type Bloque,
  type Expresion,
  type ExpresionBinaria,
  type ExpresionCampo,
  type ExpresionFuncion,
  type ExpresionLlamada,
  type ExpresionUnaria,
  type FuncionConCuerpo,
  type Inicializador,
  type Nodo,
  type NombreConTipo,
  type Sentencia,
  type SentenciaLigadura,
  type SentenciaPara,
  type SentenciaSi,
} from './ast.ts';
import type { ClaseDeFallo, Sitio } from './fallos.ts';
import {
  constanteDeTexto,
  constanteReal,
  nombreDeIr,
  type FuncionDeIr,
  type InstruccionDeIr,
  type ModuloDeIr,
} from './ir-llvm.ts';
import { simboloDe } from './memoria.ts';
import { numeroDeFallo } from './preludio-llvm.ts';
import { buscar } from './tablas.ts';
import {
  NADA,
  comoNativa,
  esPrimitivo,
  estructuraDe,
  lugarDeCampo,
  type NativaElegida,
  type TipoDeEstructura,
  type TipoDeL,
} from './tipos.ts';

// Los tipos

const estructuraDeIr = ({ nombre }: TipoDeEstructura): string => nombreDeIr('%', `r.${nombre}`);

/** El tipo de un valor en un registro. */
export function tipoDeIr(tipo: TipoDeL): string {
  if (tipo.clase === 'estructura') return 'ptr';
  if (tipo.clase === 'funcion') return '%l.fn';
  if (tipo.clase === 'erroneo') throw new TypeError('Un programa con errores no se traduce.');
  switch (tipo.nombre) {
    case 'Ent':
      return 'i64';
    case 'Num':
      return 'double';
    case 'Bool':
      return 'i1';
    case 'Texto':
      return 'ptr';
    case 'Nada':
      return 'void';
  }
}

/** El tipo que tiene en memoria. Un `i1` no ocupa un byte entero, así que un `Bool` se guarda como `i8`. */
const enMemoria = (tipo: TipoDeL): string => (esPrimitivo(tipo, 'Bool') ? 'i8' : tipoDeIr(tipo));

const bytesDe = (tipo: TipoDeL): number =>
  esPrimitivo(tipo, 'Bool') ? 1 : tipo.clase === 'funcion' ? 24 : 8;

/** Lo que ocupa una estructura con el relleno que ponen C y LLVM. Todo salvo un `Bool` empieza en un múltiplo de 8. */
export function bytesDeEstructura({ campos }: TipoDeEstructura): number {
  const hasta = (bytes: number, multiplo: number): number => Math.ceil(bytes / multiplo) * multiplo;
  const alineacion = Math.max(1, ...campos.map(({ tipo }) => Math.min(8, bytesDe(tipo))));
  const ocupados = campos.reduce(
    (bytes, { tipo }) => hasta(bytes, Math.min(8, bytesDe(tipo))) + bytesDe(tipo),
    0,
  );
  return hasta(ocupados, alineacion);
}

// Lo que se cuenta mientras se traduce

export type SucesoDeIr =
  /** Empieza una función: su nombre y lo que hay antes de la llave. */
  | { readonly tipo: 'funcion'; readonly nombre: string; readonly cabecera: string; readonly nodo: number }
  | { readonly tipo: 'fin'; readonly nombre: string }
  | { readonly tipo: 'bloque'; readonly etiqueta: string }
  /** `hueco`: va al principio de la función, aunque se escriba ahora. */
  | { readonly tipo: 'instruccion'; readonly instruccion: InstruccionDeIr; readonly hueco: boolean }
  /** Empieza a traducir una sentencia o una expresión con algo dentro. */
  | { readonly tipo: 'entra'; readonly nodo: number }
  /** Ya está traducida. `valor` es el operando con el que la usarán las demás; `null` si no deja ninguno. */
  | { readonly tipo: 'sale'; readonly nodo: number; readonly valor: string | null }
  /** Una expresión que no necesita ninguna instrucción. */
  | { readonly tipo: 'vale'; readonly nodo: number; readonly valor: string };

type Avisar = (suceso: SucesoDeIr) => void;

/** Una función del programa: cómo se llama su código y cuántos niveles ocupa al llamarla. */
interface Codigo {
  readonly nombre: string;
  readonly niveles: number;
}

/** Lo que comparten todas las funciones de un programa. */
interface Taller {
  readonly comprobado: ProgramaComprobado;
  readonly avisar: Avisar;
  /** Por su nodo. */
  readonly funciones: ReadonlyMap<number, Codigo>;
  /** Las del nivel superior, por su símbolo. */
  readonly conocidas: ReadonlyMap<number, Codigo>;
  readonly tipos: Map<string, string>;
  readonly textos: Map<string, string>;
}

const nombreDeTexto = ({ textos }: Taller, texto: string): string => {
  const conocido = textos.get(texto);
  if (conocido !== undefined) return conocido;
  const nuevo = `@t.${textos.size}`;
  textos.set(texto, nuevo);
  return nuevo;
};

// Los operadores

const DE_ORDEN = { '<': 'lt', '<=': 'le', '>': 'gt', '>=': 'ge' } as const;
const CON_AVISO = {
  '+': { palabra: 'suma', intrinseca: 'sadd', hace: 'Suma' },
  '-': { palabra: 'resta', intrinseca: 'ssub', hace: 'Resta' },
  '*': { palabra: 'mul', intrinseca: 'smul', hace: 'Multiplica' },
} as const;
const CON_NUM = {
  '+': { instruccion: 'fadd', hace: 'Suma los dos como manda IEEE 754.' },
  '-': { instruccion: 'fsub', hace: 'Resta los dos como manda IEEE 754.' },
  '*': { instruccion: 'fmul', hace: 'Multiplica los dos como manda IEEE 754.' },
  '/': { instruccion: 'fdiv', hace: 'Divide los dos como manda IEEE 754.' },
  // El que manda IEEE 754 es otro: redondea el cociente al entero más cercano. Este hace lo mismo que `fmod`.
  '%': { instruccion: 'frem', hace: 'Calcula el resto de los dos, con el signo del primero.' },
} as const;
const MENOR_ENT = '-9223372036854775808';

/** El parámetro oculto. Lleva un punto porque los nombres de L no pueden, y así no choca con una variable. */
const ENTORNO = '%l.entorno';

const sitioEnIr = ({ linea, columna }: Sitio): string => `i32 ${linea}, i32 ${columna}`;

interface VariableDeIr {
  /** El hueco de la pila, o la celda de la arena si la usa otra función. */
  readonly donde: string;
  readonly tipo: TipoDeL;
}

class EmisorDeFuncion {
  private readonly taller: Taller;
  private readonly huecos: InstruccionDeIr[] = [];
  private readonly bloques: { etiqueta: string | null; instrucciones: InstruccionDeIr[] }[] = [
    { etiqueta: null, instrucciones: [] },
  ];
  /** Los bloques que paran el programa van al final, para que el resto se lea seguido. */
  private readonly paradas: { readonly etiqueta: string; readonly instrucciones: InstruccionDeIr[] }[] = [];
  /** El bloque en el que se escribe; `null` si el último ya ha acabado y todavía no empieza otro. */
  private actual: InstruccionDeIr[] | null;
  private etiqueta: string | null = null;
  /** El 0 es el primer bloque, que no tiene nombre y LLVM cuenta igual que los registros. */
  private registros = 1;
  private readonly usados = new Map<string, number>();
  private readonly variables = new Map<number, VariableDeIr>();
  private nodo = 0;

  constructor(taller: Taller) {
    this.taller = taller;
    this.actual = this.bloques[0]?.instrucciones ?? null;
  }

  // Lo que se traduce

  /** Una función sin parámetros que calcula el valor de una declaración de fuera y lo guarda. */
  declaracion(ligadura: SentenciaLigadura, global: string): FuncionDeIr {
    const { id, valor } = ligadura;
    const nombre = nombreDeIr('@', `${global}.calcula`);
    const donde = nombreDeIr('@', global);
    return this.funcion(nombre, `define internal void ${nombre}()`, id, () => {
      this.dentroDe(ligadura, () => {
        this.guardar(this.expresion(valor), this.tipoDe(valor), donde, 'Lo guarda en la variable global.');
        return '';
      });
      this.terminar('ret void', 'Vuelve al anfitrión.');
    });
  }

  definicion(funcion: FuncionConCuerpo, tipo: TipoDeL): FuncionDeIr {
    const { id, parametros, cuerpo } = funcion;
    const retorno = tipo.clase === 'funcion' ? tipo.retorno : NADA;
    const nombre = buscar(this.taller.funciones, id).nombre;
    const llegan = parametros.map((parametro) => this.llega(parametro));
    const escritos = [
      `ptr ${ENTORNO}`,
      ...llegan.map(({ valor, tipo: suyo }) => `${tipoDeIr(suyo)} ${valor}`),
    ];
    const cabecera = `define internal ${tipoDeIr(retorno)} ${nombre}(${escritos.join(', ')})`;
    return this.funcion(nombre, cabecera, id, () => {
      for (const { parametro, valor } of llegan) this.declarar(parametro, valor);
      this.sentencias(cuerpo);
      if (this.actual === null) return;
      this.nodo = cuerpo.id;
      this.terminar('ret void', 'La función se acaba sin devolver nada.');
    });
  }

  private llega(parametro: NombreConTipo): {
    readonly parametro: number;
    readonly valor: string;
    readonly tipo: TipoDeL;
  } {
    const { id, nombre } = simboloDe(this.taller.comprobado, parametro.id);
    const tipo = buscar(this.taller.comprobado.tipos.tiposDeSimbolos, id);
    return { parametro: parametro.id, valor: nombreDeIr('%', `${nombre}.arg`), tipo };
  }

  private funcion(nombre: string, cabecera: string, nodo: number, cuerpo: () => void): FuncionDeIr {
    const { avisar } = this.taller;
    avisar({ tipo: 'funcion', nombre, cabecera, nodo });
    this.nodo = nodo;
    cuerpo();
    for (const { etiqueta, instrucciones } of this.paradas) {
      this.bloques.push({ etiqueta, instrucciones });
      avisar({ tipo: 'bloque', etiqueta });
      for (const instruccion of instrucciones) avisar({ tipo: 'instruccion', instruccion, hueco: false });
    }
    avisar({ tipo: 'fin', nombre });
    const [primero, ...resto] = this.bloques;
    const instrucciones = [...this.huecos, ...(primero?.instrucciones ?? [])];
    return { nombre, cabecera, nodo, bloques: [{ etiqueta: null, instrucciones }, ...resto] };
  }

  // Cómo se escribe

  private nuevoNombre(nombre: string): string {
    const veces = (this.usados.get(nombre) ?? 0) + 1;
    this.usados.set(nombre, veces);
    return veces === 1 ? nombre : `${nombre}.${veces}`;
  }

  /** Los nombres de los bloques de una construcción: `si.2.cierto`, `si.2.fin`. */
  private etiquetasDe<Nombre extends string>(
    palabra: string,
    ...nombres: readonly Nombre[]
  ): Readonly<Record<Nombre, string>>;
  private etiquetasDe(palabra: string, ...nombres: readonly string[]): Readonly<Record<string, string>> {
    const veces = (this.usados.get(`${palabra}.`) ?? 0) + 1;
    this.usados.set(`${palabra}.`, veces);
    return Object.fromEntries(nombres.map((nombre) => [nombre, `${palabra}.${veces}.${nombre}`]));
  }

  private poner(texto: string, glosa: string, define: string | null = null): void {
    if (this.actual === null) throw new RangeError(`No hay ningún bloque abierto para \`${texto}\`.`);
    const instruccion = { texto, define, nodo: this.nodo, glosa };
    this.actual.push(instruccion);
    this.taller.avisar({ tipo: 'instruccion', instruccion, hueco: false });
  }

  /** Una instrucción que deja un resultado en un registro nuevo. */
  private registro(texto: string, glosa: string): string {
    const nombre = `%${this.registros}`;
    this.registros += 1;
    this.poner(`${nombre} = ${texto}`, glosa, nombre);
    return nombre;
  }

  /** La última instrucción de un bloque. */
  private terminar(texto: string, glosa: string): void {
    this.poner(texto, glosa);
    this.actual = null;
  }

  private abrir(etiqueta: string): void {
    const instrucciones: InstruccionDeIr[] = [];
    this.bloques.push({ etiqueta, instrucciones });
    this.actual = instrucciones;
    this.etiqueta = etiqueta;
    this.taller.avisar({ tipo: 'bloque', etiqueta });
  }

  /** Sigue en otro bloque y, si no se cumple la condición de seguir, para el programa con un fallo. */
  private comprobar(
    falla: string,
    glosa: string,
    clase: ClaseDeFallo,
    sitio: Sitio,
    { sigue, para }: Readonly<Record<'sigue' | 'para', string>>,
  ): void {
    this.terminar(`br i1 ${falla}, label %${para}, label %${sigue}`, glosa);
    const parada = (texto: string, porque: string): InstruccionDeIr => ({
      texto,
      define: null,
      nodo: this.nodo,
      glosa: porque,
    });
    this.paradas.push({
      etiqueta: para,
      instrucciones: [
        parada(
          `call void @l_error(i32 ${numeroDeFallo(clase)}, ${sitioEnIr(sitio)})`,
          `Avisa al anfitrión de un fallo de \`${clase}\` en la línea ${sitio.linea}, columna ${sitio.columna}.`,
        ),
        parada('unreachable', 'De `l_error` no se vuelve, y aquí se le dice a LLVM.'),
      ],
    });
    this.abrir(sigue);
  }

  // La memoria

  private cargar(tipo: TipoDeL, donde: string, glosa: string): string {
    const valor = this.registro(`load ${enMemoria(tipo)}, ptr ${donde}`, glosa);
    return esPrimitivo(tipo, 'Bool')
      ? this.registro(
          `trunc i8 ${valor} to i1`,
          'Un `Bool` ocupa un byte en memoria y un bit en un registro.',
        )
      : valor;
  }

  private guardar(valor: string, tipo: TipoDeL, donde: string, glosa: string): void {
    const entero = esPrimitivo(tipo, 'Bool')
      ? this.registro(`zext i1 ${valor} to i8`, 'Un `Bool` ocupa un bit en un registro y un byte en memoria.')
      : valor;
    this.poner(`store ${enMemoria(tipo)} ${entero}, ptr ${donde}`, glosa);
  }

  /** Un hueco de la pila. Todos van al principio de la función, que es donde los busca `mem2reg`. */
  private hueco(nombre: string, tipo: string, glosa: string): string {
    const donde = nombreDeIr('%', nombre);
    const instruccion = { texto: `${donde} = alloca ${tipo}`, define: donde, nodo: this.nodo, glosa };
    this.huecos.push(instruccion);
    this.taller.avisar({ tipo: 'instruccion', instruccion, hueco: true });
    return donde;
  }

  private reservar(bytes: number, glosa: string): string {
    return this.registro(`call ptr @l_reserva(i64 ${bytes})`, glosa);
  }

  /** Una variable nueva con su primer valor. */
  private declarar(declaracion: number, valor: string): void {
    const { comprobado } = this.taller;
    const { id, nombre, capturada } = simboloDe(comprobado, declaracion);
    const tipo = buscar(comprobado.tipos.tiposDeSimbolos, id);
    const suyo = this.nuevoNombre(nombre);
    let donde: string;
    if (capturada) {
      donde = nombreDeIr('%', `${suyo}.celda`);
      const glosa = `Otra función usa \`${nombre}\` y puede vivir más que esta. Por eso no va en la pila.`;
      this.poner(`${donde} = call ptr @l_reserva(i64 ${bytesDe(tipo)})`, glosa, donde);
    } else {
      donde = this.hueco(suyo, enMemoria(tipo), `Un hueco en la pila para \`${nombre}\`.`);
    }
    this.variables.set(id, { donde, tipo });
    this.guardar(valor, tipo, donde, `\`${nombre}\` empieza valiendo eso.`);
  }

  /** Dónde está la variable a la que se refiere un nodo. */
  private lugarDe(nodo: number): VariableDeIr & { readonly nombre: string } {
    const { nombres, tipos } = this.taller.comprobado;
    const uso = buscar(nombres.usos, nodo);
    if (uso.clase === 'sobrecargada') throw new TypeError(`\`${uso.nombre}\` no es un valor.`);
    const { nombre, funcion, origen } = buscar(nombres.simbolos, uso.simbolo);
    const tipo = buscar(tipos.tiposDeSimbolos, uso.simbolo);
    if (uso.captura !== null) return { donde: this.celdaDeFuera(uso.captura, nombre), tipo, nombre };
    if (funcion !== null) return { ...buscar(this.variables, uso.simbolo), nombre };
    const delAnfitrion = nombre === 'RADIO' ? '@l_radio' : '@l_lado';
    return { donde: origen === 'anfitrion' ? delAnfitrion : nombreDeIr('@', `g.${nombre}`), tipo, nombre };
  }

  /** La celda de una variable de otra función. El entorno es una lista de punteros a celdas. */
  private celdaDeFuera(lugar: number, nombre: string): string {
    const casilla = this.registro(
      `getelementptr ptr, ptr ${ENTORNO}, i64 ${lugar}`,
      `\`${nombre}\` es de otra función. Su dirección viene en la casilla ${lugar} del entorno.`,
    );
    return this.registro(`load ptr, ptr ${casilla}`, `La dirección de \`${nombre}\`.`);
  }

  // Las sentencias

  /** Lo que se escribe aquí dentro sale de ese nodo. */
  private dentroDe(nodo: Nodo, traducir: () => string): string {
    const { avisar } = this.taller;
    const fuera = this.nodo;
    this.nodo = nodo.id;
    avisar({ tipo: 'entra', nodo: nodo.id });
    const valor = traducir();
    avisar({ tipo: 'sale', nodo: nodo.id, valor: valor === '' ? null : valor });
    this.nodo = fuera;
    return valor;
  }

  /** Lo que va detrás de un `devuelve` no se ejecuta nunca, y un bloque de LLVM no puede seguir tras un `ret`. */
  private sentencias({ sentencias }: Bloque): void {
    for (const sentencia of sentencias) {
      if (this.actual === null) return;
      this.dentroDe(sentencia, () => {
        this.sentencia(sentencia);
        return '';
      });
    }
  }

  private sentencia(sentencia: Sentencia): void {
    switch (sentencia.clase) {
      case 'ligadura':
        this.declarar(sentencia.id, this.expresion(sentencia.valor));
        break;
      case 'asignacion': {
        const valor = this.expresion(sentencia.valor);
        const { donde, tipo, nombre } = this.lugarDe(sentencia.id);
        this.guardar(valor, tipo, donde, `\`${nombre}\` pasa a valer eso.`);
        break;
      }
      case 'expresion':
        this.expresion(sentencia.expresion);
        break;
      case 'devuelve': {
        const { valor } = sentencia;
        if (valor === null) this.terminar('ret void', 'Vuelve a quien ha llamado.');
        else {
          const devuelto = this.expresion(valor);
          this.terminar(
            `ret ${tipoDeIr(this.tipoDe(valor))} ${devuelto}`,
            'Vuelve a quien ha llamado con ese valor.',
          );
        }
        break;
      }
      case 'si':
        this.si(sentencia);
        break;
      case 'para':
        this.para(sentencia);
        break;
    }
  }

  private saltar(etiqueta: string, glosa: string): void {
    if (this.actual !== null) this.terminar(`br label %${etiqueta}`, glosa);
  }

  private si({ condicion, entonces, sino }: SentenciaSi): void {
    const { cierto, falso, fin } = this.etiquetasDe('si', 'cierto', 'falso', 'fin');
    const decide = this.expresion(condicion);
    this.terminar(
      `br i1 ${decide}, label %${cierto}, label %${sino === null ? fin : falso}`,
      'Elige por dónde seguir.',
    );
    this.abrir(cierto);
    this.sentencias(entonces);
    const llegaPorCierto = this.actual !== null;
    this.saltar(fin, 'Las dos ramas se juntan después del `si`.');
    if (sino !== null) {
      this.abrir(falso);
      if (sino.clase === 'bloque') this.sentencias(sino);
      else {
        this.dentroDe(sino, () => {
          this.si(sino);
          return '';
        });
      }
    }
    // Si las dos ramas devuelven, después del `si` no hay nada que ejecutar.
    const sigue = llegaPorCierto || sino === null || this.actual !== null;
    this.saltar(fin, 'Las dos ramas se juntan después del `si`.');
    if (sigue) this.abrir(fin);
  }

  private para(sentencia: SentenciaPara): void {
    const { id, variable, tramo, desde, hasta, cuerpo } = sentencia;
    const { mira, vuelta, paso, fin } = this.etiquetasDe('para', 'mira', 'vuelta', 'paso', 'fin');
    const primero = this.expresion(desde);
    const cuenta = this.hueco(this.nuevoNombre(`${variable}.cuenta`), 'i64', 'Por dónde va el bucle.');
    this.poner(`store i64 ${primero}, ptr ${cuenta}`, 'Empieza por ahí.');
    const tope = this.expresion(hasta);
    const limite = this.hueco(this.nuevoNombre(`${variable}.limite`), 'i64', 'Hasta dónde llega el bucle.');
    this.poner(`store i64 ${tope}, ptr ${limite}`, 'Se calcula una vez, antes de la primera vuelta.');
    this.saltar(mira, 'Antes de cada vuelta, también de la primera, mira si toca.');

    this.abrir(mira);
    const va = this.registro(`load i64, ptr ${cuenta}`, 'Por dónde va el bucle.');
    const llega = this.registro(`load i64, ptr ${limite}`, 'Hasta dónde llega.');
    const toca = this.registro(`icmp slt i64 ${va}, ${llega}`, 'Si todavía queda alguna vuelta.');
    this.terminar(`br i1 ${toca}, label %${vuelta}, label %${fin}`, 'Da otra vuelta o sale del bucle.');

    this.abrir(vuelta);
    this.poner(
      `call void @l_gasta(${sitioEnIr(tramo.inicio)})`,
      'Cada vuelta gasta una unidad de presupuesto.',
    );
    this.declarar(id, va);
    this.sentencias(cuerpo);
    const acabaLaVuelta = this.actual !== null;
    this.saltar(paso, 'Fin de la vuelta.');

    if (acabaLaVuelta) {
      this.abrir(paso);
      const iba = this.registro(`load i64, ptr ${cuenta}`, 'Por dónde iba el bucle.');
      const siguiente = this.registro(
        `add i64 ${iba}, 1`,
        'No hace falta mirar si se pasa: era menor que otro `Ent`, así que uno más cabe.',
      );
      this.poner(`store i64 ${siguiente}, ptr ${cuenta}`, 'La cuenta avanza.');
      this.saltar(mira, 'Vuelve a mirar si toca otra.');
    }
    this.abrir(fin);
  }

  // Las expresiones

  private tipoDe({ id }: Expresion): TipoDeL {
    return buscar(this.taller.comprobado.tipos.tipos, id);
  }

  /** El operando con el que se usa el valor de la expresión: un registro o una constante. Vacío si no da nada. */
  private expresion(expresion: Expresion): string {
    const constante = this.constante(expresion);
    if (constante !== null) {
      this.taller.avisar({ tipo: 'vale', nodo: expresion.id, valor: constante });
      return constante;
    }
    return this.dentroDe(expresion, () => this.calculada(expresion));
  }

  /** Lo que se puede escribir como operando sin calcular nada antes. */
  private constante(expresion: Expresion): string | null {
    switch (expresion.clase) {
      case 'entero':
        return expresion.valor.toString();
      case 'real':
        return constanteReal(expresion.valor);
      case 'bool':
        return expresion.valor ? 'true' : 'false';
      case 'texto':
        return nombreDeTexto(this.taller, expresion.valor);
      case 'identificador': {
        const conocida = this.conocida(expresion);
        if (conocida !== null) return funcionSinEntorno(conocida);
        const nativa = comoNativa(expresion.nombre);
        return nativa !== null && this.esNativa(expresion.id)
          ? funcionSinEntorno({ nombre: `@n.${nativa}`, niveles: 0 })
          : null;
      }
      case 'funcion-anonima': {
        const { capturas } = buscar(this.taller.comprobado.nombres.funciones, expresion.id);
        return capturas.length === 0 ? funcionSinEntorno(buscar(this.taller.funciones, expresion.id)) : null;
      }
      case 'unaria':
      case 'binaria':
      case 'llamada':
      case 'campo':
      case 'literal-estructura':
      case 'con':
        return null;
    }
  }

  private esNativa(nodo: number): boolean {
    const { usos, simbolos } = this.taller.comprobado.nombres;
    const uso = buscar(usos, nodo);
    return uso.clase === 'simbolo' && buscar(simbolos, uso.simbolo).origen === 'nativa';
  }

  /** La función del nivel superior a la que se refiere un nombre, si es una. */
  private conocida(expresion: Expresion): Codigo | null {
    if (expresion.clase !== 'identificador') return null;
    const uso = buscar(this.taller.comprobado.nombres.usos, expresion.id);
    return uso.clase === 'simbolo' ? (this.taller.conocidas.get(uso.simbolo) ?? null) : null;
  }

  private calculada(expresion: Expresion): string {
    switch (expresion.clase) {
      case 'identificador': {
        const { donde, tipo, nombre } = this.lugarDe(expresion.id);
        return this.cargar(tipo, donde, `Lo que vale \`${nombre}\`.`);
      }
      case 'unaria':
        return this.unaria(expresion);
      case 'binaria':
        return this.binaria(expresion);
      case 'llamada':
        return this.llamada(expresion);
      case 'campo':
        return this.campo(expresion);
      case 'literal-estructura': {
        const tipo = estructuraDe(this.tipoDe(expresion));
        const nueva = this.reservar(bytesDeEstructura(tipo), `Sitio para un \`${tipo.nombre}\` nuevo.`);
        this.rellenar(nueva, tipo, expresion.campos);
        return nueva;
      }
      case 'con': {
        const original = this.expresion(expresion.base);
        const tipo = estructuraDe(this.tipoDe(expresion));
        const bytes = bytesDeEstructura(tipo);
        const copia = this.reservar(bytes, 'Sitio para la copia. El original no se toca.');
        this.poner(
          `call void @llvm.memcpy.p0.p0.i64(ptr ${copia}, ptr ${original}, i64 ${bytes}, i1 false)`,
          'Copia todos los campos de una vez.',
        );
        this.rellenar(copia, tipo, expresion.campos);
        return copia;
      }
      case 'funcion-anonima':
        return this.clausura(expresion);
      case 'entero':
      case 'real':
      case 'texto':
      case 'bool':
        throw new TypeError(`Un literal no se calcula: \`${expresion.clase}\`.`);
    }
  }

  private unaria({ operador, operando, tramoOperador }: ExpresionUnaria): string {
    const valor = this.expresion(operando);
    if (operador === 'no')
      return this.registro(`xor i1 ${valor}, true`, 'Cambia `cierto` por `falso` y al revés.');
    if (esPrimitivo(this.tipoDe(operando), 'Num'))
      return this.registro(`fneg double ${valor}`, 'Cambia el signo.');
    return this.conAviso('neg', 'ssub', 'Resta de cero', ['0', valor], tramoOperador.inicio);
  }

  /** Una cuenta con `Ent`: LLVM da el resultado y un bit que dice si se ha salido de los 64 bits. */
  private conAviso(
    palabra: string,
    intrinseca: string,
    hace: string,
    [a, b]: readonly [string, string],
    sitio: Sitio,
  ): string {
    const { cabe, no_cabe } = this.etiquetasDe(palabra, 'cabe', 'no_cabe');
    const par = this.registro(
      `call { i64, i1 } @llvm.${intrinseca}.with.overflow.i64(i64 ${a}, i64 ${b})`,
      `${hace} y dice además si el resultado se sale de los 64 bits.`,
    );
    const seSale = this.registro(`extractvalue { i64, i1 } ${par}, 1`, 'El bit que dice si se ha salido.');
    this.comprobar(seSale, 'Si se ha salido, el programa se para.', 'desbordamiento', sitio, {
      sigue: cabe,
      para: no_cabe,
    });
    return this.registro(`extractvalue { i64, i1 } ${par}, 0`, 'El resultado, que ya se sabe que cabe.');
  }

  private binaria(expresion: ExpresionBinaria): string {
    const { operador, izquierdo, derecho, tramoOperador } = expresion;
    if (operador === 'y' || operador === 'o') return this.logica(operador, izquierdo, derecho);
    const a = this.expresion(izquierdo);
    const b = this.expresion(derecho);
    const sitio = tramoOperador.inicio;
    const tipo = this.tipoDe(izquierdo);
    switch (operador) {
      case '++':
        return this.registro(
          `call ptr @l_une(ptr ${a}, ptr ${b}, ${sitioEnIr(sitio)})`,
          'Hace un texto nuevo con los dos seguidos. Gasta una unidad por cada 64 bytes.',
        );
      case '==':
      case '!=':
        return this.igualdad(operador === '!=', tipo, a, b, sitio);
      case '<':
      case '<=':
      case '>':
      case '>=': {
        const orden = DE_ORDEN[operador];
        return esPrimitivo(tipo, 'Ent')
          ? this.registro(`icmp s${orden} i64 ${a}, ${b}`, 'Compara los dos con su signo.')
          : this.registro(
              `fcmp o${orden} double ${a}, ${b}`,
              'Compara los dos. Con `nan` sale siempre `falso`.',
            );
      }
      case '+':
      case '-':
      case '*':
      case '/':
      case '%': {
        if (esPrimitivo(tipo, 'Num')) {
          const { instruccion, hace } = CON_NUM[operador];
          return this.registro(`${instruccion} double ${a}, ${b}`, hace);
        }
        if (operador === '/' || operador === '%') return this.division(operador, a, b, sitio);
        const { palabra, intrinseca, hace } = CON_AVISO[operador];
        return this.conAviso(palabra, intrinseca, hace, [a, b], sitio);
      }
    }
  }

  private igualdad(niega: boolean, tipo: TipoDeL, a: string, b: string, sitio: Sitio): string {
    if (esPrimitivo(tipo, 'Num')) {
      return niega
        ? this.registro(
            `fcmp une double ${a}, ${b}`,
            'Si son distintos. `nan` es distinto de todo, también de él.',
          )
        : this.registro(`fcmp oeq double ${a}, ${b}`, 'Si son iguales. `nan` no es igual a nada.');
    }
    if (!esPrimitivo(tipo, 'Texto')) {
      const como = niega ? 'ne' : 'eq';
      return this.registro(
        `icmp ${como} ${tipoDeIr(tipo)} ${a}, ${b}`,
        `Si son ${niega ? 'distintos' : 'iguales'}.`,
      );
    }
    const iguales = this.registro(
      `call zeroext i1 @l_iguales(ptr ${a}, ptr ${b}, ${sitioEnIr(sitio)})`,
      'Compara los dos textos byte a byte.',
    );
    return niega ? this.registro(`xor i1 ${iguales}, true`, 'Se preguntaba si son distintos.') : iguales;
  }

  private division(operador: '/' | '%', a: string, b: string, sitio: Sitio): string {
    const palabra = operador === '/' ? 'div' : 'resto';
    const { no_cero, por_cero, cabe, no_cabe } = this.etiquetasDe(
      palabra,
      ...(['no_cero', 'por_cero', 'cabe', 'no_cabe'] as const),
    );
    const esCero = this.registro(`icmp eq i64 ${b}, 0`, 'Mira si el divisor es cero.');
    this.comprobar(esCero, 'Entre cero no se divide.', 'division-por-cero', sitio, {
      sigue: no_cero,
      para: por_cero,
    });
    const esMenosUno = this.registro(`icmp eq i64 ${b}, -1`, 'Mira si el divisor es -1.');
    if (operador === '%') {
      const divisor = this.registro(
        `select i1 ${esMenosUno}, i64 1, i64 ${b}`,
        'Entre -1 el resto es siempre 0, igual que entre 1. Así se evita el otro caso que LLVM no define.',
      );
      return this.registro(`srem i64 ${a}, ${divisor}`, 'El resto, con el signo del dividendo.');
    }
    const esMenor = this.registro(
      `icmp eq i64 ${a}, ${MENOR_ENT}`,
      'Mira si el dividendo es el menor `Ent`.',
    );
    const seSale = this.registro(
      `and i1 ${esMenor}, ${esMenosUno}`,
      'Solo esa división se sale de los 64 bits.',
    );
    this.comprobar(seSale, 'Si es ella, el programa se para.', 'desbordamiento', sitio, {
      sigue: cabe,
      para: no_cabe,
    });
    return this.registro(`sdiv i64 ${a}, ${b}`, 'Divide y quita los decimales.');
  }

  /** `y` y `o` no son operaciones, sino saltos: la derecha solo se calcula si hace falta. */
  private logica(operador: 'y' | 'o', izquierdo: Expresion, derecho: Expresion): string {
    const { derecha, fin } = this.etiquetasDe(operador, 'derecha', 'fin');
    const a = this.expresion(izquierdo);
    const desdeIzquierda = this.etiqueta ?? '0';
    const destinos =
      operador === 'y' ? `label %${derecha}, label %${fin}` : `label %${fin}, label %${derecha}`;
    this.terminar(
      `br i1 ${a}, ${destinos}`,
      `Con la izquierda \`${operador === 'y' ? 'falso' : 'cierto'}\` ya se sabe el resultado y la derecha no se calcula.`,
    );
    this.abrir(derecha);
    const b = this.expresion(derecho);
    const desdeDerecha = this.etiqueta ?? '0';
    this.saltar(fin, 'Ahora decide la derecha.');
    this.abrir(fin);
    const decidido = operador === 'y' ? 'false' : 'true';
    return this.registro(
      `phi i1 [ ${decidido}, %${desdeIzquierda} ], [ ${b}, %${desdeDerecha} ]`,
      'El valor depende del bloque del que se venga.',
    );
  }

  private casilla(tipo: TipoDeEstructura, base: string, nombre: string): VariableDeIr {
    const suyo = estructuraDeIr(tipo);
    this.taller.tipos.set(
      suyo,
      `${suyo} = type { ${tipo.campos.map((campo) => enMemoria(campo.tipo)).join(', ')} }`,
    );
    const lugar = lugarDeCampo(tipo, nombre);
    const donde = this.registro(
      `getelementptr inbounds ${suyo}, ptr ${base}, i32 0, i32 ${lugar}`,
      `Dónde está \`${nombre}\` dentro de \`${tipo.nombre}\`. Es una cuenta con direcciones, y no lee nada.`,
    );
    const campo = tipo.campos[lugar];
    if (campo === undefined) throw new RangeError(`\`${tipo.nombre}\` no tiene \`${nombre}\`.`);
    return { donde, tipo: campo.tipo };
  }

  private campo({ objeto, campo }: ExpresionCampo): string {
    const base = this.expresion(objeto);
    const { donde, tipo } = this.casilla(estructuraDe(this.tipoDe(objeto)), base, campo);
    return this.cargar(tipo, donde, `Lee \`${campo}\`.`);
  }

  private rellenar(base: string, tipo: TipoDeEstructura, campos: readonly Inicializador[]): void {
    for (const { nombre, valor } of campos) {
      const calculado = this.expresion(valor);
      const { donde, tipo: suyo } = this.casilla(tipo, base, nombre);
      this.guardar(calculado, suyo, donde, `Da valor a \`${nombre}\`.`);
    }
  }

  /** Una función que se lleva variables: la dirección de su código y una lista con las de sus celdas. */
  private clausura({ id }: ExpresionFuncion): string {
    const { capturas } = buscar(this.taller.comprobado.nombres.funciones, id);
    const entorno = this.reservar(
      8 * capturas.length,
      'El entorno: una casilla por cada variable que se lleva.',
    );
    for (const [lugar, { simbolo, nombre, esLocal, indice }] of capturas.entries()) {
      const celda = esLocal ? buscar(this.variables, simbolo).donde : this.celdaDeFuera(indice, nombre);
      const casilla = this.registro(
        `getelementptr ptr, ptr ${entorno}, i64 ${lugar}`,
        `La casilla ${lugar} del entorno.`,
      );
      this.poner(`store ptr ${celda}, ptr ${casilla}`, `Apunta dónde está \`${nombre}\`. No copia su valor.`);
    }
    return this.registro(
      `insertvalue %l.fn ${funcionSinEntorno(buscar(this.taller.funciones, id))}, ptr ${entorno}, 1`,
      'Junta el código con su entorno. Eso es la función como valor.',
    );
  }

  // Las llamadas

  private llamada(expresion: ExpresionLlamada): string {
    const { id, funcion, argumentos, sitio } = expresion;
    const nativa = this.taller.comprobado.tipos.nativas.get(id);
    if (nativa !== undefined)
      return this.nativa(
        nativa,
        argumentos.map((uno) => this.expresion(uno)),
        sitio,
      );

    const conocida = this.conocida(funcion);
    const valor = conocida === null ? this.expresion(funcion) : '';
    const pasados = argumentos.map((uno) => `${tipoDeIr(this.tipoDe(uno))} ${this.expresion(uno)}`);
    if (conocida !== null) {
      const { nombre, niveles } = conocida;
      this.poner(
        `call void @l_abre(i64 ${niveles}, ${sitioEnIr(sitio)})`,
        `Gasta una unidad y ocupa ${niveles} niveles de la pila de llamadas.`,
      );
      const devuelto = this.invocar(expresion, nombre, ['ptr null', ...pasados], 'Llama a la función.');
      this.poner(`call void @l_cierra(i64 ${niveles})`, 'Al volver, sus niveles quedan libres.');
      return devuelto;
    }
    const codigo = this.registro(`extractvalue %l.fn ${valor}, 0`, 'La dirección de su código.');
    const entorno = this.registro(`extractvalue %l.fn ${valor}, 1`, 'Las variables que se lleva.');
    const niveles = this.registro(`extractvalue %l.fn ${valor}, 2`, 'Los niveles que ocupa.');
    this.poner(
      `call void @l_abre_valor(i64 ${niveles}, ${sitioEnIr(sitio)})`,
      'Gasta una unidad y ocupa sus niveles, salvo si es una función nativa.',
    );
    const devuelto = this.invocar(
      expresion,
      codigo,
      [`ptr ${entorno}`, ...pasados],
      'Llama a la dirección que hay en el registro.',
    );
    this.poner(`call void @l_cierra(i64 ${niveles})`, 'Al volver, sus niveles quedan libres.');
    return devuelto;
  }

  private invocar(
    expresion: Expresion,
    codigo: string,
    argumentos: readonly string[],
    glosa: string,
  ): string {
    const tipo = this.tipoDe(expresion);
    const texto = `call ${tipoDeIr(tipo)} ${codigo}(${argumentos.join(', ')})`;
    if (!esPrimitivo(tipo, 'Nada')) return this.registro(texto, glosa);
    this.poner(texto, glosa);
    return '';
  }

  private nativa(nativa: NativaElegida, [a = '', b = '']: readonly string[], sitio: Sitio): string {
    switch (nativa) {
      case 'escribe':
        this.poner(
          `call void @l_escribe(ptr ${a}, ${sitioEnIr(sitio)})`,
          'El anfitrión escribe la línea. Gasta una unidad por cada 64 bytes.',
        );
        return '';
      case 'raiz':
        return this.registro(
          `call double @llvm.sqrt.f64(double ${a})`,
          'La raíz cuadrada. Suele ser una instrucción.',
        );
      case 'suelo':
        return this.registro(`call double @llvm.floor.f64(double ${a})`, 'El entero que queda justo debajo.');
      case 'num':
        return this.registro(
          `sitofp i64 ${a} to double`,
          'Pasa a `Num`. Con más de 53 bits puede redondear.',
        );
      case 'ent':
        return this.registro(
          `call i64 @l_ent(double ${a}, ${sitioEnIr(sitio)})`,
          'Pasa a `Ent` si cabe. Si no cabe, el programa se para.',
        );
      case 'texto_e':
        return this.registro(`call ptr @l_texto_e(i64 ${a})`, 'Escribe el número en un texto nuevo.');
      case 'texto_n':
        return this.registro(`call ptr @l_texto_n(double ${a})`, 'Escribe el número con las cifras justas.');
      case 'texto_b':
        return this.registro(`select i1 ${a}, ptr @l_cierto, ptr @l_falso`, 'Elige uno de los dos textos.');
      case 'texto_t':
        return a;
      case 'abs_e': {
        const { cabe, no_cabe } = this.etiquetasDe('abs', 'cabe', 'no_cabe');
        const esMenor = this.registro(`icmp eq i64 ${a}, ${MENOR_ENT}`, 'El menor `Ent` no tiene opuesto.');
        this.comprobar(esMenor, 'Si es ese, el programa se para.', 'desbordamiento', sitio, {
          sigue: cabe,
          para: no_cabe,
        });
        return this.registro(`call i64 @llvm.abs.i64(i64 ${a}, i1 true)`, 'Le quita el signo.');
      }
      case 'abs_n':
        return this.registro(`call double @llvm.fabs.f64(double ${a})`, 'Le quita el signo.');
      case 'min_e':
        return this.registro(`call i64 @llvm.smin.i64(i64 ${a}, i64 ${b})`, 'El menor de los dos.');
      case 'max_e':
        return this.registro(`call i64 @llvm.smax.i64(i64 ${a}, i64 ${b})`, 'El mayor de los dos.');
      case 'min_n':
        return this.registro(
          `call double @llvm.minimum.f64(double ${a}, double ${b})`,
          'El menor de los dos, o `nan` si alguno lo es.',
        );
      case 'max_n':
        return this.registro(
          `call double @llvm.maximum.f64(double ${a}, double ${b})`,
          'El mayor de los dos, o `nan` si alguno lo es.',
        );
    }
  }
}

/** Una función que no se lleva nada es una constante. */
const funcionSinEntorno = ({ nombre, niveles }: Codigo): string =>
  `{ ptr ${nombre}, ptr null, i64 ${niveles} }`;

// El programa entero

function* funcionesSinNombre(nodo: Nodo): Generator<number> {
  if (nodo.clase === 'funcion-anonima') yield nodo.id;
  for (const hijo of hijosDe(nodo)) yield* funcionesSinNombre(hijo.nodo);
}

/** Las funciones sin nombre toman el de la declaración en la que están, con un número. */
function nombrar({ programa }: ProgramaComprobado): ReadonlyMap<number, Codigo> {
  const niveles = funcionesDe(programa);
  const funciones = new Map<number, Codigo>();
  const apuntar = (id: number, nombre: string): void => {
    funciones.set(id, { nombre: nombreDeIr('@', nombre), niveles: buscar(niveles, id).niveles });
  };
  for (const declaracion of programa.declaraciones) {
    if (declaracion.clase === 'estructura') continue;
    const { id, nombre } = declaracion;
    if (declaracion.clase !== 'ligadura') apuntar(id, `f.${nombre}`);
    for (const [lugar, dentro] of Array.from(funcionesSinNombre(declaracion)).entries()) {
      apuntar(dentro, `f.${nombre}.${lugar + 1}`);
    }
  }
  return funciones;
}

const lista = (nombre: string, tipo: string, elementos: readonly string[]): readonly string[] => [
  `@l_${nombre} = constant [${elementos.length} x ${tipo}] [${elementos.map((uno) => `${tipo} ${uno}`).join(', ')}]`,
  `@l_cuantas_${nombre} = constant i64 ${elementos.length}`,
];

/** Todo el programa. `avisar` recibe lo que va haciendo, en orden. */
export function emitirIr(comprobado: ProgramaComprobado, avisar: Avisar = () => undefined): ModuloDeIr {
  const { programa, tipos } = comprobado;
  const funciones = nombrar(comprobado);
  const conValor = programa.declaraciones.filter((declaracion) => declaracion.clase !== 'estructura');
  const conocidas = new Map(
    conValor
      .filter(({ clase }) => clase !== 'ligadura')
      .map(({ id }) => [simboloDe(comprobado, id).id, buscar(funciones, id)]),
  );
  const taller: Taller = { comprobado, avisar, funciones, conocidas, tipos: new Map(), textos: new Map() };

  const globales = conValor.filter((declaracion) => declaracion.clase === 'ligadura');
  const escritas = [
    ...globales.map((declaracion) =>
      new EmisorDeFuncion(taller).declaracion(declaracion, `g.${declaracion.nombre}`),
    ),
    ...Array.from(funcionesDe(programa).values(), ({ nodo }) => {
      const tipo =
        nodo.clase === 'funcion-anonima'
          ? buscar(tipos.tipos, nodo.id)
          : buscar(tipos.tiposDeSimbolos, simboloDe(comprobado, nodo.id).id);
      return new EmisorDeFuncion(taller).definicion(nodo, tipo);
    }),
  ];

  const entrada = (declaracion: DeclaracionConValor): string => {
    const { nombre, niveles } = buscar(funciones, declaracion.id);
    const suyo = nombreDeTexto(taller, declaracion.nombre);
    return `{ ptr ${suyo}, ptr ${nombre}, i64 ${niveles}, ${sitioEnIr(declaracion.tramoNombre.inicio)} }`;
  };
  const principal = conValor.find(({ clase, nombre }) => clase === 'funcion' && nombre === 'principal');
  const entradas = [
    ...lista(
      'declaraciones',
      'ptr',
      globales.map(({ nombre }) => nombreDeIr('@', `g.${nombre}.calcula`)),
    ),
    `@l_principal = constant %l.entrada ${principal === undefined ? 'zeroinitializer' : entrada(principal)}`,
    ...lista('reglas', '%l.entrada', conValor.filter(({ clase }) => clase === 'regla').map(entrada)),
  ];
  return {
    tipos: Array.from(taller.tipos.values()),
    globales: globales.map(({ id, nombre }) => {
      const tipo = buscar(tipos.tiposDeSimbolos, simboloDe(comprobado, id).id);
      return `${nombreDeIr('@', `g.${nombre}`)} = internal global ${enMemoria(tipo)} zeroinitializer`;
    }),
    textos: Array.from(
      taller.textos,
      ([texto, nombre]) => `${nombre} = private unnamed_addr constant ${constanteDeTexto(texto)}`,
    ),
    funciones: escritas,
    entradas,
  };
}
