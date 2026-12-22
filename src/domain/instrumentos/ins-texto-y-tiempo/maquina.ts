/**
 * La máquina que ejecuta el lenguaje pequeño, un paso cada vez. Cada paso es una columna del plano:
 * una línea del texto en un instante. La máquina lleva la cuenta de todos los objetos que han
 * existido, de cuándo empezó y acabó su almacenamiento (el contorno de la barra) y su vida (el
 * relleno), y de cada valor que han tenido. Con eso se dibuja el plano entero.
 *
 * Las reglas son las de C23 y C++23. Donde las dos normas discrepan, la máquina sigue la del
 * programa: la vida de una variable automática empieza al entrar en su bloque en C (6.2.4 párr. 6) y
 * al ejecutarse su declaración en C++ ([basic.life] párr. 1, [stmt.dcl] párr. 2). Cuando el programa
 * hace algo que la norma deja indefinido, la máquina lo dice y se para: a partir de ahí no hay nada
 * que dibujar con verdad.
 *
 * Convenio del tiempo: `desde` es el paso en que algo empieza y `hasta`, el paso en que acaba. Una
 * variable que muere en el `return` de su función tiene `hasta` igual al paso del `return`: estaba
 * cuando el paso empezó y ya no está cuando termina.
 */
import { analizar, type Analisis, type DeclaracionAnalizada, type ErrorDeCompilacion } from './analisis.ts';
import {
  buscarFuncion,
  sentenciaEn,
  type Escalar,
  type Expresion,
  type Lenguaje,
  type Operador,
  type Programa,
  type Sentencia,
} from './programa.ts';

export type Valor =
  | { readonly clase: 'entero'; readonly tipo: Escalar; readonly n: number }
  /** Un puntero lleva a un objeto, por su número, o a ninguno si es nulo. */
  | { readonly clase: 'puntero'; readonly a: number | null };

export interface Cambio {
  readonly paso: number;
  /** `null`: el objeto no tiene valor (su representación es indeterminada). */
  readonly valor: Valor | null;
  /** El puntero no ha cambiado de valor: es el objeto al que lleva el que ha cambiado ([basic.life] párr. 8). */
  readonly reemplazo?: true;
}

export interface Intervalo {
  readonly desde: number;
  readonly hasta: number | null;
}

export type DuracionDeObjeto = 'automatica' | 'estatica' | 'hilo' | 'dinamica';
export type TipoDeObjeto = Escalar | 'int*' | 'char*' | 'Faro*' | 'Faro' | 'almacen' | 'bytes';

export interface Objeto {
  readonly id: number;
  readonly tipo: TipoDeObjeto;
  readonly duracion: DuracionDeObjeto;
  /** Declaración que lo nombra, si tiene nombre. */
  readonly declaracion: string | null;
  /** Llamada a la que pertenece, si es automático. */
  readonly llamada: number | null;
  /** Sentencia que lo creó, si no lo creó una declaración. */
  readonly creadoEn: string | null;
  /** Almacén en el que está construido, si es un faro. */
  readonly dentroDe: number | null;
  readonly bytes: number;
  /** El almacenamiento: el contorno de la barra. */
  readonly sitio: Intervalo;
  /** La vida: el relleno. `null` si no ha llegado a empezar. */
  readonly vida: Intervalo | null;
  readonly valores: readonly Cambio[];
  /** Paso desde el que ningún puntero ni nombre lleva a este bloque del montón. */
  readonly inalcanzableDesde: number | null;
}

export interface Llamada {
  readonly id: number;
  /** Nombre de la función; el constructor y el destructor de los faros son «Faro::Faro» y «Faro::~Faro». */
  readonly funcion: string;
  readonly desde: number;
  readonly hasta: number | null;
  /** Línea desde la que se llamó; `null` para `main`. */
  readonly lineaDeLlamada: number | null;
  /** El faro que construye o destruye, si es una de esas dos. */
  readonly objeto: number | null;
}

export type ClaseDeColumna = 'inicio' | 'entrada' | 'sentencia' | 'salida' | 'vuelta' | 'cierre' | 'fin';

export interface Columna {
  readonly paso: number;
  readonly linea: number | null;
  readonly llamada: number | null;
  readonly clase: ClaseDeColumna;
  readonly sentencia: string | null;
}

export type MotivoIndefinido =
  | 'lectura-sin-valor'
  | 'lectura-fuera-de-vida'
  | 'puntero-colgante'
  | 'indireccion-invalida'
  | 'indireccion-nula'
  | 'liberacion-doble'
  | 'liberacion-ajena'
  | 'desbordamiento'
  | 'division-por-cero'
  | 'cociente-irrepresentable'
  | 'miembro-fuera-de-vida'
  | 'destruccion-fuera-de-vida';

export type Nota =
  'puntero-invalido-copiado' | 'conversion-de-la-implementacion' | 'lectura-durante-su-inicializacion';

export interface Anotacion {
  readonly paso: number;
  readonly nota: Nota;
  readonly objeto: number | null;
}

export type Final =
  | { readonly clase: 'terminado'; readonly paso: number; readonly fugas: readonly number[] }
  | {
      readonly clase: 'indefinido';
      readonly paso: number;
      readonly motivo: MotivoIndefinido;
      readonly objeto: number | null;
      readonly sentencia: string;
    }
  | {
      readonly clase: 'indeterminado';
      readonly paso: number;
      readonly objeto: number;
      readonly sentencia: string;
    }
  | { readonly clase: 'no-compila'; readonly errores: readonly ErrorDeCompilacion[] };

export type SucesoDeMaquina =
  | {
      readonly clase: 'entra';
      readonly llamada: number;
      readonly funcion: string;
      readonly nacen: readonly number[];
    }
  | { readonly clase: 'entra-en-bloque'; readonly nacen: readonly number[] }
  | { readonly clase: 'llama'; readonly funcion: string; readonly argumentos: readonly Valor[] }
  | { readonly clase: 'vuelve'; readonly funcion: string; readonly valor: Valor | null }
  | { readonly clase: 'recibe'; readonly valor: Valor | null }
  | { readonly clase: 'empieza-vida'; readonly objeto: number }
  | { readonly clase: 'cambia'; readonly objeto: number; readonly valor: Valor | null }
  | { readonly clase: 'imprime'; readonly texto: string }
  | { readonly clase: 'mueren'; readonly objetos: readonly number[] }
  | { readonly clase: 'reserva'; readonly objeto: number }
  | { readonly clase: 'libera'; readonly objeto: number | null }
  | {
      readonly clase: 'construye';
      readonly objeto: number;
      readonly almacen: number;
      readonly sustituye: number | null;
    }
  | { readonly clase: 'acaba-construccion'; readonly objeto: number }
  | { readonly clase: 'destruye'; readonly objeto: number }
  | { readonly clase: 'acaba-destruccion'; readonly objeto: number }
  | { readonly clase: 'reapunta'; readonly punteros: readonly number[]; readonly a: number }
  | { readonly clase: 'anota'; readonly nota: Nota; readonly objeto: number | null }
  | { readonly clase: 'inalcanzable'; readonly objetos: readonly number[] }
  | { readonly clase: 'nada' }
  | { readonly clase: 'para'; readonly final: Final }
  | { readonly clase: 'termina'; readonly fugas: readonly number[]; readonly mueren: readonly number[] };

interface BloqueActivo {
  readonly camino: string;
  readonly siguiente: number;
  readonly objetos: readonly number[];
}

interface Guion {
  readonly clase: 'constructor' | 'destructor';
  /** El faro que se construye o se destruye; el constructor lo crea en su primera etapa. */
  readonly faro: number;
  readonly almacen: number;
  readonly sentencia: string;
  readonly etapa: number;
}

interface Marco {
  readonly llamada: number;
  readonly funcion: string;
  readonly bloques: readonly BloqueActivo[];
  readonly locales: Readonly<Record<string, number>>;
  /** `entrada`: aún no ha entrado; `esperando`: hay una llamada en curso; `vuelta`: acaba de volver. */
  readonly fase: 'entrada' | 'normal' | 'esperando' | 'vuelta';
  readonly argumentos: readonly Valor[];
  readonly lineaDeLlamada: number | null;
  readonly guion: Guion | null;
}

export interface Maquina {
  readonly programa: Programa;
  readonly analisis: Analisis;
  /** A qué declaración lleva cada nombre dentro de cada sentencia. */
  readonly nombres: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly paso: number;
  readonly objetos: readonly Objeto[];
  readonly estaticos: Readonly<Record<string, number>>;
  readonly marcos: readonly Marco[];
  readonly llamadas: readonly Llamada[];
  readonly columnas: readonly Columna[];
  readonly salida: readonly string[];
  readonly notas: readonly Anotacion[];
  /** Valor que vuelve de una llamada y aún no ha llegado a su destino. */
  readonly transito: Valor | null;
  readonly final: Final | null;
}

export interface Paso {
  readonly maquina: Maquina;
  readonly sucesos: readonly SucesoDeMaquina[];
}

type Fallo =
  | { readonly clase: 'indefinido'; readonly motivo: MotivoIndefinido; readonly objeto: number | null }
  | { readonly clase: 'indeterminado'; readonly objeto: number };

/** La ejecución se detiene: lo que viene después no lo define la norma, o no se puede saber. */
class Parada extends Error {
  readonly fallo: Fallo;
  constructor(fallo: Fallo) {
    super(fallo.clase);
    this.fallo = fallo;
  }
}

const DOS_A_LA_32 = 2 ** 32;
const MAXIMO_INT = 2 ** 31 - 1;
const MINIMO_INT = -(2 ** 31);

const indefinido = (motivo: MotivoIndefinido, objeto: number | null = null): Parada =>
  new Parada({ clase: 'indefinido', motivo, objeto });

const tamanoDe = (tipo: TipoDeObjeto): number => (tipo.endsWith('*') ? 8 : 4);

export const valorActual = (objeto: Objeto): Valor | null => objeto.valores.at(-1)?.valor ?? null;

/** Un bloque del montón: reservado con `malloc` o `new`, no un faro construido en un almacén. */
export const esDelMonton = (objeto: Objeto): boolean =>
  objeto.duracion === 'dinamica' && objeto.dentroDe === null;

const vivo = (objeto: Objeto): boolean => objeto.vida?.hasta === null;

function aSinSigno(n: number): number {
  return ((n % DOS_A_LA_32) + DOS_A_LA_32) % DOS_A_LA_32;
}

class Borrador {
  readonly objetos: Objeto[];
  readonly marcos: Marco[];
  readonly llamadas: Llamada[];
  readonly columnas: Columna[];
  readonly salida: string[];
  readonly notas: Anotacion[];
  readonly estaticos: Record<string, number>;
  readonly sucesos: SucesoDeMaquina[] = [];
  transito: Valor | null;
  final: Final | null;
  readonly paso: number;
  readonly lenguaje: Lenguaje;
  readonly maquina: Maquina;

  constructor(maquina: Maquina, paso: number) {
    this.maquina = maquina;
    this.paso = paso;
    this.lenguaje = maquina.programa.lenguaje;
    this.objetos = [...maquina.objetos];
    this.marcos = [...maquina.marcos];
    this.llamadas = [...maquina.llamadas];
    this.columnas = [...maquina.columnas];
    this.salida = [...maquina.salida];
    this.notas = [...maquina.notas];
    this.estaticos = { ...maquina.estaticos };
    this.transito = maquina.transito;
    this.final = maquina.final;
  }

  // Objetos

  objeto(id: number): Objeto {
    const objeto = this.objetos[id - 1];
    if (objeto === undefined) throw new RangeError(`No hay objeto ${id}.`);
    return objeto;
  }

  cambiarObjeto(id: number, cambio: (objeto: Objeto) => Objeto): void {
    this.objetos[id - 1] = cambio(this.objeto(id));
  }

  crear(objeto: Omit<Objeto, 'id' | 'inalcanzableDesde'>): number {
    const id = this.objetos.length + 1;
    this.objetos.push({ ...objeto, id, inalcanzableDesde: null });
    return id;
  }

  poner(id: number, valor: Valor | null, reemplazo = false): void {
    this.cambiarObjeto(id, (objeto) => ({
      ...objeto,
      valores: [
        ...objeto.valores,
        reemplazo ? { paso: this.paso, valor, reemplazo: true } : { paso: this.paso, valor },
      ],
    }));
    if (!reemplazo) this.sucesos.push({ clase: 'cambia', objeto: id, valor });
  }

  empezarVida(id: number): void {
    this.cambiarObjeto(id, (objeto) => ({ ...objeto, vida: { desde: this.paso, hasta: null } }));
    this.sucesos.push({ clase: 'empieza-vida', objeto: id });
  }

  acabarVida(id: number): void {
    this.cambiarObjeto(id, (objeto) => {
      const vida = objeto.vida;
      return vida?.hasta === null ? { ...objeto, vida: { desde: vida.desde, hasta: this.paso } } : objeto;
    });
  }

  /** Se acaba el almacenamiento, y con él la vida y lo que hubiera construido dentro. */
  liberarSitio(id: number): readonly number[] {
    this.acabarVida(id);
    this.cambiarObjeto(id, (objeto) => ({ ...objeto, sitio: { ...objeto.sitio, hasta: this.paso } }));
    const dentro = this.objetos.filter((objeto) => objeto.dentroDe === id && objeto.sitio.hasta === null);
    return [id, ...dentro.flatMap((objeto) => this.liberarSitio(objeto.id))];
  }

  anotar(nota: Nota, objeto: number | null): void {
    this.notas.push({ paso: this.paso, nota, objeto });
    this.sucesos.push({ clase: 'anota', nota, objeto });
  }

  // Marcos

  marco(): Marco {
    const marco = this.marcos.at(-1);
    if (marco === undefined) throw new RangeError('No hay ninguna llamada en curso.');
    return marco;
  }

  cambiarMarco(cambio: (marco: Marco) => Marco): void {
    this.marcos[this.marcos.length - 1] = cambio(this.marco());
  }

  avanzar(): void {
    this.cambiarMarco((marco) => {
      const bloques = [...marco.bloques];
      const ultimo = bloques.pop();
      return ultimo === undefined
        ? marco
        : { ...marco, fase: 'normal', bloques: [...bloques, { ...ultimo, siguiente: ultimo.siguiente + 1 }] };
    });
  }

  columna(
    clase: ClaseDeColumna,
    linea: number | null,
    sentencia: string | null,
    llamada?: number | null,
  ): void {
    this.columnas.push({
      paso: this.paso,
      linea,
      llamada: llamada === undefined ? (this.marcos.at(-1)?.llamada ?? null) : llamada,
      clase,
      sentencia,
    });
  }

  declaracion(id: string): DeclaracionAnalizada {
    const declaracion = this.maquina.analisis.declaraciones.find((candidata) => candidata.id === id);
    if (declaracion === undefined) throw new RangeError(`No hay declaración ${id}.`);
    return declaracion;
  }

  /** El objeto al que lleva ahora un nombre escrito en una sentencia. */
  designar(nombre: string, sentencia: string): Objeto {
    const id = this.maquina.nombres[sentencia]?.[nombre] ?? '';
    const declaracion = this.declaracion(id);
    const objeto =
      declaracion.duracion === 'automatica'
        ? this.marco().locales[declaracion.id]
        : this.estaticos[declaracion.id];
    if (objeto === undefined)
      throw new RangeError(`El nombre ${nombre} no lleva a ningún objeto en ${sentencia}.`);
    return this.objeto(objeto);
  }

  // Lecturas

  leer(objeto: Objeto): Valor {
    // Solo pasa en C++, y solo dentro del propio inicializador: lo demás que ha muerto no se alcanza ni se sigue.
    if (!vivo(objeto)) {
      if (objeto.duracion === 'automatica') throw indefinido('lectura-fuera-de-vida', objeto.id);
      this.anotar('lectura-durante-su-inicializacion', objeto.id);
    }
    const valor = valorActual(objeto);
    if (valor !== null) return valor;
    if (this.lenguaje === 'cpp') throw indefinido('lectura-sin-valor', objeto.id);
    // C23 §6.3.2.1 p2: es indefinido si la automática pudo declararse register (nunca se toma su
    // dirección) y no tiene inicializador ni asignación previa. Si no, se lee la representación con la
    // que empieza, que según §6.2.4 p6 es indeterminada: en un int sin bits de relleno, un valor que no se sabe.
    const declaracion = objeto.declaracion === null ? null : this.declaracion(objeto.declaracion);
    const registro =
      declaracion?.direccionTomada === false && declaracion.inicializacion === 'sin-inicializador';
    throw registro
      ? indefinido('lectura-sin-valor', objeto.id)
      : new Parada({ clase: 'indeterminado', objeto: objeto.id });
  }

  /** El valor de un puntero se usa para algo que no es seguirlo: copiarlo, pasarlo, devolverlo. */
  usar(valor: Valor): Valor {
    if (valor.clase !== 'puntero' || valor.a === null || this.objeto(valor.a).sitio.hasta === null)
      return valor;
    if (this.lenguaje === 'c') throw indefinido('puntero-colgante', valor.a);
    this.anotar('puntero-invalido-copiado', valor.a);
    return valor;
  }

  /** El objeto al que lleva un puntero que se va a seguir. */
  seguir(valor: Valor): Objeto {
    if (valor.clase !== 'puntero') throw new TypeError('Solo se sigue un puntero.');
    if (valor.a === null) throw indefinido('indireccion-nula');
    const objeto = this.objeto(valor.a);
    if (objeto.sitio.hasta !== null) throw indefinido('indireccion-invalida', objeto.id);
    return objeto;
  }

  evaluar(expresion: Expresion, sentencia: string): Valor {
    switch (expresion.clase) {
      case 'literal':
        return { clase: 'entero', tipo: expresion.tipo, n: expresion.valor };
      case 'nulo':
        return { clase: 'puntero', a: null };
      case 'nombre':
        return this.leer(this.designar(expresion.nombre, sentencia));
      case 'direccion':
        return { clase: 'puntero', a: this.designar(expresion.nombre, sentencia).id };
      case 'contenido':
        return this.leer(this.seguir(this.evaluar(expresion.puntero, sentencia)));
      case 'miembro': {
        const faro = this.seguir(this.evaluar(expresion.puntero, sentencia));
        if (!vivo(faro)) throw indefinido('miembro-fuera-de-vida', faro.id);
        return this.leer(faro);
      }
      case 'binaria':
        return this.operar(
          expresion.operador,
          this.evaluar(expresion.izquierda, sentencia),
          this.evaluar(expresion.derecha, sentencia),
        );
      case 'conversion':
        return this.convertir(this.evaluar(expresion.operando, sentencia), expresion.tipo);
      case 'reserva':
        return this.reservar(expresion.inicial, sentencia);
      case 'reserva-de-bytes':
        return this.reservarBytes(expresion.cuantos, sentencia);
      case 'llamada':
      case 'construccion':
        throw new TypeError(`Una ${expresion.clase} no se evalúa dentro de otra expresión.`);
    }
  }

  operar(operador: Operador, izquierda: Valor, derecha: Valor): Valor {
    if (izquierda.clase !== 'entero' || derecha.clase !== 'entero')
      throw new TypeError('Solo se opera con enteros.');
    if (izquierda.tipo === 'unsigned' || derecha.tipo === 'unsigned') {
      const a = aSinSigno(izquierda.n);
      const b = aSinSigno(derecha.n);
      if ((operador === '/' || operador === '%') && b === 0) throw indefinido('division-por-cero');
      const resultados: Record<Operador, () => number> = {
        '+': () => a + b,
        '-': () => a - b,
        '*': () => Math.imul(a, b),
        '/': () => Math.floor(a / b),
        '%': () => a % b,
      };
      return { clase: 'entero', tipo: 'unsigned', n: aSinSigno(resultados[operador]()) };
    }
    const a = izquierda.n;
    const b = derecha.n;
    if (operador === '/' || operador === '%') {
      if (b === 0) throw indefinido('division-por-cero');
      if (a === MINIMO_INT && b === -1) throw indefinido('cociente-irrepresentable');
      return { clase: 'entero', tipo: 'int', n: operador === '/' ? Math.trunc(a / b) : a % b };
    }
    const exacto = operador === '*' ? Number(BigInt(a) * BigInt(b)) : operador === '+' ? a + b : a - b;
    if (exacto > MAXIMO_INT || exacto < MINIMO_INT) throw indefinido('desbordamiento');
    return { clase: 'entero', tipo: 'int', n: exacto };
  }

  /** Conversión como por asignación entre los dos enteros. Los punteros pasan tal cual. */
  convertir(valor: Valor, tipo: Escalar | 'otro'): Valor {
    if (valor.clase !== 'entero' || tipo === 'otro') return valor;
    if (tipo === 'unsigned') return { clase: 'entero', tipo, n: aSinSigno(valor.n) };
    if (valor.n <= MAXIMO_INT) return { clase: 'entero', tipo, n: valor.n };
    if (this.lenguaje === 'c') this.anotar('conversion-de-la-implementacion', null);
    return { clase: 'entero', tipo, n: valor.n - DOS_A_LA_32 };
  }

  convertirA(valor: Valor, tipo: TipoDeObjeto): Valor {
    return this.convertir(valor, tipo === 'int' || tipo === 'unsigned' ? tipo : 'otro');
  }

  reservar(inicial: Expresion | null, sentencia: string): Valor {
    const valor = inicial === null ? null : this.convertir(this.evaluar(inicial, sentencia), 'int');
    const id = this.crear({
      tipo: 'int',
      duracion: 'dinamica',
      declaracion: null,
      llamada: null,
      creadoEn: sentencia,
      dentroDe: null,
      bytes: 4,
      sitio: { desde: this.paso, hasta: null },
      vida: { desde: this.paso, hasta: null },
      valores: [{ paso: this.paso, valor }],
    });
    this.sucesos.push({ clase: 'reserva', objeto: id });
    return { clase: 'puntero', a: id };
  }

  reservarBytes(cuantos: number, sentencia: string): Valor {
    const id = this.crear({
      tipo: 'bytes',
      duracion: 'dinamica',
      declaracion: null,
      llamada: null,
      creadoEn: sentencia,
      dentroDe: null,
      bytes: cuantos,
      sitio: { desde: this.paso, hasta: null },
      vida: { desde: this.paso, hasta: null },
      valores: [{ paso: this.paso, valor: null }],
    });
    this.sucesos.push({ clase: 'reserva', objeto: id });
    return { clase: 'puntero', a: id };
  }

  // Objetos con nombre

  /** Crea los objetos automáticos de un bloque al entrar en él, salvo los que ya estuvieran. */
  crearAutomaticos(
    camino: string,
    llamada: number,
    {
      yaEstan = {},
      desde = this.paso,
    }: { readonly yaEstan?: Marco['locales']; readonly desde?: number } = {},
  ): Record<string, number> {
    const creados: Record<string, number> = {};
    for (const declaracion of this.maquina.analisis.declaraciones) {
      if (
        declaracion.bloque !== camino ||
        declaracion.lugar !== 'bloque' ||
        declaracion.duracion !== 'automatica' ||
        declaracion.id in yaEstan
      )
        continue;
      creados[declaracion.id] = this.crearConNombre(declaracion, llamada, {
        conVida: this.lenguaje === 'c',
        desde,
      });
    }
    return creados;
  }

  /**
   * El programa ha crecido por dentro de una función que ya se está ejecutando. Lo que se acaba de declarar tiene
   * sitio desde que se entró en ella, como si siempre hubiera estado escrito.
   */
  completarFuncion(): void {
    const marco = this.marcos.at(-1);
    const [bloque, ...dentro] = marco?.bloques ?? [];
    const llamada = this.llamadas.find(({ id }) => id === marco?.llamada);
    if (marco === undefined || bloque === undefined || llamada === undefined) return;
    const creados = this.crearAutomaticos(bloque.camino, llamada.id, {
      yaEstan: marco.locales,
      desde: llamada.desde,
    });
    const objetos = [...bloque.objetos, ...Object.values(creados)];
    this.cambiarMarco((actual) => ({
      ...actual,
      locales: { ...actual.locales, ...creados },
      bloques: [{ ...bloque, objetos }, ...dentro],
    }));
  }

  crearConNombre(
    declaracion: DeclaracionAnalizada,
    llamada: number | null,
    {
      conVida,
      valor = null,
      desde = this.paso,
    }: { readonly conVida: boolean; readonly valor?: Valor | null; readonly desde?: number },
  ): number {
    const sentencia = sentenciaEn(this.maquina.programa, declaracion.id);
    const cuantos =
      sentencia?.clase === 'declaracion' && sentencia.declaracion.clase === 'bytes'
        ? sentencia.declaracion.cuantos
        : null;
    const tipo: TipoDeObjeto = declaracion.tipo;
    return this.crear({
      tipo,
      duracion: declaracion.duracion,
      declaracion: declaracion.id,
      llamada,
      creadoEn: null,
      dentroDe: null,
      bytes: cuantos ?? tamanoDe(tipo),
      sitio: { desde, hasta: null },
      vida: conVida ? { desde, hasta: null } : null,
      valores: [{ paso: desde, valor }],
    });
  }

  /** Sale de los bloques de la llamada en curso hasta dejar `quedan`; mueren sus objetos, del último al primero. */
  salirDeBloques(quedan: number): void {
    const marco = this.marco();
    const salen = marco.bloques.slice(quedan);
    const mueren = salen
      .flatMap((bloque) => bloque.objetos)
      .reverse()
      .flatMap((id) => this.liberarSitio(id));
    const locales = { ...marco.locales };
    for (const id of salen.flatMap((bloque) => bloque.objetos)) {
      const declaracion = this.objeto(id).declaracion;
      if (declaracion !== null) Reflect.deleteProperty(locales, declaracion);
    }
    this.cambiarMarco((actual) => ({ ...actual, bloques: actual.bloques.slice(0, quedan), locales }));
    if (mueren.length > 0) this.sucesos.push({ clase: 'mueren', objetos: mueren });
  }

  /** Termina la llamada en curso y entrega el valor a quien llamó. */
  volver(valor: Valor | null): void {
    const marco = this.marco();
    this.salirDeBloques(0);
    this.marcos.pop();
    const indice = this.llamadas.findIndex((llamada) => llamada.id === marco.llamada);
    const llamada = this.llamadas[indice];
    if (llamada !== undefined) this.llamadas[indice] = { ...llamada, hasta: this.paso };
    this.sucesos.push({ clase: 'vuelve', funcion: marco.funcion, valor });
    this.transito = valor;
    if (this.marcos.length > 0) this.cambiarMarco((quien) => ({ ...quien, fase: 'vuelta' }));
  }

  /** Empieza una llamada: la columna de salida está en la línea de quien llama. */
  llamar(
    funcion: string,
    argumentos: readonly Valor[],
    linea: number | null,
    guion: Guion | null = null,
  ): void {
    this.cambiarMarco((marco) => ({ ...marco, fase: 'esperando' }));
    this.marcos.push({
      llamada: 0,
      funcion,
      bloques: [],
      locales: {},
      fase: 'entrada',
      argumentos,
      lineaDeLlamada: linea,
      guion,
    });
    this.sucesos.push({ clase: 'llama', funcion, argumentos });
  }

  liberar(valor: Valor): void {
    if (valor.clase !== 'puntero') throw new TypeError('Solo se libera un puntero.');
    if (valor.a === null) {
      this.sucesos.push({ clase: 'libera', objeto: null });
      return;
    }
    const objeto = this.objeto(valor.a);
    if (!esDelMonton(objeto)) throw indefinido('liberacion-ajena', objeto.id);
    if (objeto.sitio.hasta !== null) throw indefinido('liberacion-doble', objeto.id);
    this.liberarSitio(objeto.id);
    this.sucesos.push({ clase: 'libera', objeto: objeto.id });
  }

  /** Busca qué bloques del montón han dejado de estar al alcance de algún puntero en este paso. */
  vigilarAlcance(): void {
    const alcanzados = new Set<number>();
    for (const objeto of this.objetos) {
      const valor = objeto.sitio.hasta === null ? valorActual(objeto) : null;
      if (valor?.clase === 'puntero' && valor.a !== null) alcanzados.add(valor.a);
    }
    if (this.transito?.clase === 'puntero' && this.transito.a !== null) alcanzados.add(this.transito.a);
    const perdidos = this.objetos.filter(
      (objeto) =>
        esDelMonton(objeto) &&
        objeto.sitio.hasta === null &&
        objeto.inalcanzableDesde === null &&
        !alcanzados.has(objeto.id),
    );
    for (const objeto of perdidos)
      this.cambiarObjeto(objeto.id, (actual) => ({ ...actual, inalcanzableDesde: this.paso }));
    if (perdidos.length > 0)
      this.sucesos.push({ clase: 'inalcanzable', objetos: perdidos.map((objeto) => objeto.id) });
  }

  cerrar(): Paso {
    return {
      maquina: {
        ...this.maquina,
        paso: this.paso,
        objetos: this.objetos,
        estaticos: this.estaticos,
        marcos: this.marcos,
        llamadas: this.llamadas,
        columnas: this.columnas,
        salida: this.salida,
        notas: this.notas,
        transito: this.transito,
        final: this.final,
      },
      sucesos: this.sucesos,
    };
  }
}

// Construcción de la máquina

function nombresPorSentencia(analisis: Analisis): Record<string, Record<string, string>> {
  const nombres: Record<string, Record<string, string>> = {};
  for (const ocurrencia of analisis.texto.ocurrencias) {
    const declaracion = analisis.resoluciones[ocurrencia.clave];
    if (declaracion === undefined) continue;
    nombres[ocurrencia.sentencia] = { ...nombres[ocurrencia.sentencia], [ocurrencia.nombre]: declaracion };
  }
  return nombres;
}

function inicialDe(programa: Programa, declaracion: DeclaracionAnalizada): Expresion | null {
  const sentencia =
    declaracion.lugar === 'archivo'
      ? programa.elementos[Number(declaracion.id.split('/')[1])]
      : sentenciaEn(programa, declaracion.id);
  return sentencia?.clase === 'declaracion' && sentencia.declaracion.clase === 'variable'
    ? sentencia.declaracion.inicial
    : null;
}

const cero = (tipo: TipoDeObjeto): Valor | null =>
  tipo === 'int' || tipo === 'unsigned'
    ? { clase: 'entero', tipo, n: 0 }
    : tipo.endsWith('*')
      ? { clase: 'puntero', a: null }
      : null;

/** Prepara el programa: análisis, objetos estáticos y de hilo, y la llamada a `main` a punto de entrar. */
export function arrancar(programa: Programa): Maquina {
  const analisis = analizar(programa);
  const base: Maquina = {
    programa,
    analisis,
    nombres: nombresPorSentencia(analisis),
    paso: 0,
    objetos: [],
    estaticos: {},
    marcos: [],
    llamadas: [],
    columnas: [],
    salida: [],
    notas: [],
    transito: null,
    final: null,
  };
  if (analisis.errores.length > 0)
    return { ...base, final: { clase: 'no-compila', errores: analisis.errores } };
  const borrador = new Borrador(base, 0);
  borrador.columna('inicio', null, null, null);
  const permanentes = analisis.declaraciones.filter((declaracion) => declaracion.duracion !== 'automatica');
  const dinamicas: DeclaracionAnalizada[] = [];
  try {
    for (const declaracion of permanentes) {
      const inicial = inicialDe(programa, declaracion);
      const constante = inicial === null || declaracion.inicializacion === 'constante';
      const valor =
        inicial !== null && constante ? borrador.evaluar(inicial, declaracion.id) : cero(declaracion.tipo);
      const id = borrador.crearConNombre(declaracion, null, {
        conVida: constante,
        valor: valor === null ? null : borrador.convertirA(valor, declaracion.tipo),
      });
      borrador.estaticos[declaracion.id] = id;
      if (!constante && declaracion.lugar === 'archivo') dinamicas.push(declaracion);
    }
    for (const declaracion of dinamicas) inicializarDinamica(borrador, declaracion);
  } catch (error) {
    detener(borrador, error, 'archivo');
  }
  borrador.sucesos.length = 0;
  borrador.marcos.push({
    llamada: 0,
    funcion: 'main',
    bloques: [],
    locales: {},
    fase: 'entrada',
    argumentos: [],
    lineaDeLlamada: null,
    guion: null,
  });
  return borrador.cerrar().maquina;
}

/** La misma ejecución con el programa más largo: quien lee ha escrito algo detrás de lo que había. */
export function ampliar(maquina: Maquina, programa: Programa): Maquina {
  const analisis = analizar(programa);
  const nombres = nombresPorSentencia(analisis);
  const borrador = new Borrador({ ...maquina, programa, analisis, nombres }, maquina.paso);
  borrador.completarFuncion();
  return borrador.cerrar().maquina;
}

/** Inicialización dinámica de C++: la de una estática cuyo inicializador no es constante. */
function inicializarDinamica(borrador: Borrador, declaracion: DeclaracionAnalizada): void {
  const inicial = inicialDe(borrador.maquina.programa, declaracion);
  const id = borrador.estaticos[declaracion.id];
  if (inicial === null || id === undefined) return;
  const valor = borrador.usar(borrador.evaluar(inicial, declaracion.id));
  borrador.poner(id, borrador.convertirA(valor, declaracion.tipo));
  borrador.empezarVida(id);
}

function detener(borrador: Borrador, error: unknown, sentencia: string): void {
  if (!(error instanceof Parada)) throw error;
  const final: Final =
    error.fallo.clase === 'indefinido'
      ? {
          clase: 'indefinido',
          paso: borrador.paso,
          motivo: error.fallo.motivo,
          objeto: error.fallo.objeto,
          sentencia,
        }
      : { clase: 'indeterminado', paso: borrador.paso, objeto: error.fallo.objeto, sentencia };
  borrador.final = final;
  borrador.sucesos.push({ clase: 'para', final });
}

// Un paso

function cuerpoDe(
  programa: Programa,
  camino: string,
): { readonly cuerpo: readonly Sentencia[]; readonly abierto: boolean } {
  const funcion = buscarFuncion(programa, camino);
  if (funcion !== undefined) return { cuerpo: funcion.cuerpo, abierto: funcion.abierta };
  const bloque = sentenciaEn(programa, camino);
  return bloque?.clase === 'bloque'
    ? { cuerpo: bloque.cuerpo, abierto: bloque.abierto }
    : { cuerpo: [], abierto: false };
}

/** Da un paso, si se puede. `null` si el programa ha acabado o espera a que se escriba más. */
export function dar(maquina: Maquina): Paso | null {
  if (maquina.final !== null) return null;
  const borrador = new Borrador(maquina, maquina.paso + 1);
  const marco = borrador.marcos.at(-1);
  let sentencia = 'archivo';
  try {
    if (marco === undefined) {
      terminar(borrador);
    } else if (marco.fase === 'entrada') {
      entrar(borrador, marco);
    } else if (marco.guion !== null) {
      seguirGuion(borrador, marco.guion);
    } else {
      const bloque = marco.bloques.at(-1);
      if (bloque === undefined) return null;
      const { cuerpo, abierto } = cuerpoDe(maquina.programa, bloque.camino);
      const actual = cuerpo[bloque.siguiente];
      if (actual === undefined) {
        if (abierto) return null;
        cerrarBloque(borrador, bloque.camino);
      } else {
        sentencia = `${bloque.camino}/${bloque.siguiente}`;
        if (marco.fase === 'vuelta') completar(borrador, actual, sentencia);
        else ejecutar(borrador, actual, sentencia);
      }
    }
  } catch (error) {
    detener(borrador, error, sentencia);
  }
  borrador.vigilarAlcance();
  return borrador.cerrar();
}

function entrar(borrador: Borrador, marco: Marco): void {
  const id = borrador.llamadas.length + 1;
  const texto = borrador.maquina.analisis.texto;
  const registro = {
    id,
    funcion: marco.funcion,
    desde: borrador.paso,
    hasta: null,
    lineaDeLlamada: marco.lineaDeLlamada,
  };
  if (marco.guion !== null) {
    borrador.cambiarMarco((actual) => ({ ...actual, llamada: id, fase: 'normal' }));
    borrador.llamadas.push({ ...registro, objeto: null });
    seguirGuion(borrador, marco.guion);
    const faro = borrador.marco().guion?.faro ?? null;
    borrador.llamadas[id - 1] = { ...registro, objeto: faro };
    return;
  }
  borrador.llamadas.push({ ...registro, objeto: null });
  const funcion = buscarFuncion(borrador.maquina.programa, marco.funcion);
  const parametros: Record<string, number> = {};
  funcion?.parametros.forEach((parametro, indice) => {
    const declaracion = borrador.declaracion(`${marco.funcion}/p${indice}`);
    const valor = marco.argumentos[indice] ?? null;
    parametros[declaracion.id] = borrador.crearConNombre(declaracion, id, {
      conVida: true,
      valor: valor === null ? null : borrador.convertirA(valor, parametro.tipo),
    });
  });
  const automaticos = borrador.crearAutomaticos(marco.funcion, id);
  const nacen = [...Object.values(parametros), ...Object.values(automaticos)];
  borrador.cambiarMarco((actual) => ({
    ...actual,
    llamada: id,
    fase: 'normal',
    locales: { ...parametros, ...automaticos },
    bloques: [{ camino: marco.funcion, siguiente: 0, objetos: nacen }],
  }));
  borrador.columna('entrada', texto.bloques[marco.funcion]?.apertura ?? null, null, id);
  borrador.sucesos.push({ clase: 'entra', llamada: id, funcion: marco.funcion, nacen });
}

function seguirGuion(borrador: Borrador, guion: Guion): void {
  const faro = borrador.maquina.analisis.texto.faro;
  const lineas =
    guion.clase === 'constructor'
      ? [faro?.constructor, faro?.enciende, faro?.finConstructor]
      : [faro?.destructor, faro?.apaga, faro?.finDestructor];
  const clases: readonly ClaseDeColumna[] = ['entrada', 'sentencia', 'cierre'];
  borrador.columna(clases[guion.etapa] ?? 'cierre', lineas[guion.etapa] ?? null, null);
  if (guion.etapa === 0) {
    if (guion.clase === 'constructor') {
      const numero = borrador.marco().argumentos[0] ?? { clase: 'entero', tipo: 'int', n: 0 };
      const faroNuevo = colocarFaro(borrador, borrador.objeto(guion.almacen), numero, guion.sentencia);
      borrador.cambiarMarco((marco) => ({ ...marco, guion: { ...guion, faro: faroNuevo, etapa: 1 } }));
      return;
    }
    borrador.acabarVida(guion.faro);
    borrador.sucesos.push({ clase: 'destruye', objeto: guion.faro });
  } else if (guion.etapa === 1) {
    // El miembro `numero` vive aunque el faro aún no haya acabado de construirse o ya haya empezado a destruirse.
    const numero = valorActual(borrador.objeto(guion.faro));
    const texto = `${guion.clase === 'constructor' ? 'se enciende el' : 'se apaga el'} ${numero?.clase === 'entero' ? numero.n : ''}`;
    borrador.salida.push(texto);
    borrador.sucesos.push({ clase: 'imprime', texto });
  } else {
    if (guion.clase === 'constructor') {
      borrador.empezarVida(guion.faro);
      borrador.sucesos.push({ clase: 'acaba-construccion', objeto: guion.faro });
    } else {
      borrador.sucesos.push({ clase: 'acaba-destruccion', objeto: guion.faro });
    }
    borrador.volver(guion.clase === 'constructor' ? { clase: 'puntero', a: guion.faro } : null);
    return;
  }
  borrador.cambiarMarco((marco) => ({ ...marco, guion: { ...guion, etapa: guion.etapa + 1 } }));
}

/** Coloca un faro nuevo en el almacén: el que hubiera allí acaba, y los punteros al viejo llevan al nuevo. */
function colocarFaro(borrador: Borrador, almacen: Objeto, numero: Valor, sentencia: string): number {
  const anteriores = borrador.objetos.filter(
    (objeto) => objeto.dentroDe === almacen.id && objeto.sitio.hasta === null,
  );
  for (const anterior of anteriores) borrador.liberarSitio(anterior.id);
  const viejos = new Set(
    borrador.objetos.filter((objeto) => objeto.dentroDe === almacen.id).map((objeto) => objeto.id),
  );
  const id = borrador.crear({
    tipo: 'Faro',
    duracion: 'dinamica',
    declaracion: null,
    llamada: null,
    creadoEn: sentencia,
    dentroDe: almacen.id,
    bytes: 4,
    sitio: { desde: borrador.paso, hasta: null },
    vida: null,
    valores: [{ paso: borrador.paso, valor: borrador.convertir(numero, 'int') }],
  });
  const punteros = borrador.objetos.filter((objeto) => {
    const valor = objeto.sitio.hasta === null ? valorActual(objeto) : null;
    return valor?.clase === 'puntero' && valor.a !== null && viejos.has(valor.a);
  });
  for (const puntero of punteros) borrador.poner(puntero.id, { clase: 'puntero', a: id }, true);
  borrador.sucesos.push({
    clase: 'construye',
    objeto: id,
    almacen: almacen.id,
    sustituye: anteriores[0]?.id ?? null,
  });
  if (punteros.length > 0)
    borrador.sucesos.push({ clase: 'reapunta', punteros: punteros.map((p) => p.id), a: id });
  return id;
}

/** La parte de una sentencia que llama a algo: una función, un constructor o un destructor. */
function llamadaDe(
  sentencia: Sentencia,
): Extract<Expresion, { readonly clase: 'llamada' | 'construccion' }> | null {
  const valor =
    sentencia.clase === 'declaracion'
      ? sentencia.declaracion.clase === 'variable'
        ? sentencia.declaracion.inicial
        : null
      : sentencia.clase === 'asignacion' || sentencia.clase === 'impresion' || sentencia.clase === 'retorno'
        ? sentencia.valor
        : sentencia.clase === 'expresion'
          ? sentencia.llamada
          : null;
  return valor?.clase === 'llamada' || valor?.clase === 'construccion' ? valor : null;
}

function ejecutar(borrador: Borrador, sentencia: Sentencia, camino: string): void {
  const texto = borrador.maquina.analisis.texto;
  const linea = texto.sentencias[camino] ?? null;
  if (sentencia.clase === 'bloque') {
    borrador.columna('sentencia', linea, camino);
    borrador.avanzar();
    const marco = borrador.marco();
    const creados = borrador.crearAutomaticos(camino, marco.llamada);
    const nacen = Object.values(creados);
    borrador.cambiarMarco((actual) => ({
      ...actual,
      locales: { ...actual.locales, ...creados },
      bloques: [...actual.bloques, { camino, siguiente: 0, objetos: nacen }],
    }));
    borrador.sucesos.push({ clase: 'entra-en-bloque', nacen });
    return;
  }
  const llamada = llamadaDe(sentencia);
  if (llamada !== null) {
    borrador.columna('salida', linea, camino);
    if (llamada.clase === 'llamada') {
      const argumentos = llamada.argumentos.map((argumento) =>
        borrador.usar(borrador.evaluar(argumento, camino)),
      );
      borrador.llamar(llamada.funcion, argumentos, linea);
      return;
    }
    const numero = borrador.convertir(borrador.evaluar(llamada.argumento, camino), 'int');
    const almacen = borrador.designar(llamada.almacen, camino);
    borrador.llamar('Faro::Faro', [numero], linea, {
      clase: 'constructor',
      faro: 0,
      almacen: almacen.id,
      sentencia: camino,
      etapa: 0,
    });
    return;
  }
  if (sentencia.clase === 'destruccion') {
    borrador.columna('salida', linea, camino);
    const faro = borrador.seguir(borrador.evaluar(sentencia.puntero, camino));
    if (!vivo(faro)) throw indefinido('destruccion-fuera-de-vida', faro.id);
    borrador.llamar('Faro::~Faro', [], linea, {
      clase: 'destructor',
      faro: faro.id,
      almacen: faro.dentroDe ?? 0,
      sentencia: camino,
      etapa: 0,
    });
    return;
  }
  borrador.columna('sentencia', linea, camino);
  switch (sentencia.clase) {
    case 'declaracion':
      declarar(borrador, sentencia, camino, null);
      break;
    case 'asignacion':
      asignar(borrador, sentencia, camino, null);
      break;
    case 'impresion':
      imprimir(borrador, borrador.evaluar(sentencia.valor, camino));
      break;
    case 'retorno':
      borrador.volver(
        sentencia.valor === null ? null : retornar(borrador, borrador.evaluar(sentencia.valor, camino)),
      );
      return;
    case 'liberacion':
      borrador.liberar(borrador.evaluar(sentencia.puntero, camino));
      break;
    case 'expresion':
      break;
  }
  borrador.avanzar();
}

function retornar(borrador: Borrador, valor: Valor): Valor {
  const devuelve = buscarFuncion(borrador.maquina.programa, borrador.marco().funcion)?.devuelve ?? 'void';
  return borrador.usar(
    devuelve === 'int' || devuelve === 'unsigned' ? borrador.convertir(valor, devuelve) : valor,
  );
}

/** Lo que queda de una sentencia cuando vuelve la llamada que había hecho. */
function completar(borrador: Borrador, sentencia: Sentencia, camino: string): void {
  const texto = borrador.maquina.analisis.texto;
  borrador.columna('vuelta', texto.sentencias[camino] ?? null, camino);
  const recibido = borrador.transito;
  borrador.transito = null;
  borrador.sucesos.push({ clase: 'recibe', valor: recibido });
  switch (sentencia.clase) {
    case 'declaracion':
      declarar(borrador, sentencia, camino, recibido);
      break;
    case 'asignacion':
      asignar(borrador, sentencia, camino, recibido);
      break;
    case 'impresion':
      imprimir(borrador, valorDe(borrador, sentencia.valor, camino, recibido));
      break;
    case 'retorno':
      borrador.volver(recibido === null ? null : retornar(borrador, recibido));
      return;
    case 'expresion':
    case 'destruccion':
    case 'bloque':
    case 'liberacion':
      break;
  }
  borrador.avanzar();
}

function imprimir(borrador: Borrador, valor: Valor): void {
  const texto = valor.clase === 'entero' ? String(valor.n) : '';
  borrador.salida.push(texto);
  borrador.sucesos.push({ clase: 'imprime', texto });
}

/** El valor de un inicializador o de una asignación: el que llega de una llamada o el que se calcula aquí. */
function valorDe(borrador: Borrador, expresion: Expresion, camino: string, recibido: Valor | null): Valor {
  if (expresion.clase === 'llamada' || expresion.clase === 'construccion') {
    if (recibido === null) throw new TypeError('Falta el valor de la llamada.');
    return borrador.usar(recibido);
  }
  return borrador.usar(borrador.evaluar(expresion, camino));
}

function declarar(
  borrador: Borrador,
  sentencia: Extract<Sentencia, { clase: 'declaracion' }>,
  camino: string,
  recibido: Valor | null,
): void {
  const declaracion = borrador.declaracion(camino);
  const inicial = sentencia.declaracion.clase === 'variable' ? sentencia.declaracion.inicial : null;
  if (declaracion.duracion !== 'automatica') {
    const id = borrador.estaticos[declaracion.id];
    const objeto = id === undefined ? null : borrador.objeto(id);
    if (objeto?.vida !== null || inicial === null) {
      borrador.sucesos.push({ clase: 'nada' });
      return;
    }
    borrador.poner(objeto.id, borrador.convertirA(valorDe(borrador, inicial, camino, recibido), objeto.tipo));
    borrador.empezarVida(objeto.id);
    return;
  }
  const objeto = borrador.designar(sentencia.declaracion.nombre, camino);
  if (inicial !== null) {
    borrador.poner(objeto.id, borrador.convertirA(valorDe(borrador, inicial, camino, recibido), objeto.tipo));
  }
  if (borrador.lenguaje === 'cpp') borrador.empezarVida(objeto.id);
}

function asignar(
  borrador: Borrador,
  sentencia: Extract<Sentencia, { clase: 'asignacion' }>,
  camino: string,
  recibido: Valor | null,
): void {
  const valor = valorDe(borrador, sentencia.valor, camino, recibido);
  const destino =
    sentencia.destino.clase === 'nombre'
      ? borrador.designar(sentencia.destino.nombre, camino)
      : borrador.seguir(borrador.evaluar(sentencia.destino.puntero, camino));
  borrador.poner(destino.id, borrador.convertirA(valor, destino.tipo));
}

function cerrarBloque(borrador: Borrador, camino: string): void {
  const texto = borrador.maquina.analisis.texto;
  borrador.columna('cierre', texto.bloques[camino]?.cierre ?? null, camino);
  const marco = borrador.marco();
  if (camino === marco.funcion) {
    borrador.volver(null);
    return;
  }
  borrador.salirDeBloques(marco.bloques.length - 1);
}

function terminar(borrador: Borrador): void {
  borrador.columna('fin', null, null, null);
  // Lo que se pierde ya no se puede liberar: nadie sabe dónde está.
  const fugas = borrador.objetos
    .filter((objeto) => objeto.inalcanzableDesde !== null)
    .map((objeto) => objeto.id);
  const quedan = borrador.objetos.filter((objeto) => objeto.sitio.hasta === null && objeto.dentroDe === null);
  const mueren = quedan.flatMap((objeto) => borrador.liberarSitio(objeto.id));
  const final: Final = { clase: 'terminado', paso: borrador.paso, fugas };
  borrador.final = final;
  borrador.sucesos.push({ clase: 'termina', fugas, mueren });
}

/** El objeto al que lleva ahora una declaración: el de la llamada en curso más reciente, o el estático. */
export function objetoDe(maquina: Maquina, declaracion: string): Objeto | undefined {
  const estatico = maquina.estaticos[declaracion];
  if (estatico !== undefined) return maquina.objetos[estatico - 1];
  const id = maquina.marcos.findLast(({ locales }) => declaracion in locales)?.locales[declaracion];
  return id === undefined ? undefined : maquina.objetos[id - 1];
}

/** Ejecuta el programa entero, o hasta que espere, o hasta el límite de pasos. */
export function correr(programa: Programa, limite = 10_000): Maquina {
  let maquina = arrancar(programa);
  for (let paso = dar(maquina); paso !== null && maquina.paso < limite; paso = dar(maquina))
    maquina = paso.maquina;
  return maquina;
}
