/**
 * Programas al azar en el lenguaje del instrumento, para comparar el motor con GCC y Clang.
 *
 * Cada semilla da siempre el mismo programa. Los programas son correctos para el compilador (el
 * análisis no encuentra errores) pero no tienen por qué ser correctos al ejecutarse: leen variables
 * sin valor, siguen punteros a objetos muertos, liberan dos veces y desbordan enteros con la
 * frecuencia justa para que cada clase de accidente aparezca cientos de veces en unos miles.
 */
import { crearAzar, tirarEntero, type Azar } from '#dominio/azar/azar.ts';
import { analizar } from '#dominio/instrumentos/ins-texto-y-tiempo/analisis.ts';
import {
  almacen,
  asignar,
  binaria,
  bloque,
  construir,
  contenido,
  convertir,
  declarar,
  destruir,
  devolver,
  direccion,
  entero,
  evaluar,
  funcion,
  global,
  imprimir,
  liberar,
  llamar,
  miembro,
  nombre,
  nulo,
  programa,
  reservar,
  sinSigno,
  type ElementoDeArchivo,
  type Especificador,
  type Expresion,
  type Funcion,
  type Lenguaje,
  type Operador,
  type Parametro,
  type Programa,
  type Sentencia,
  type TipoDeVariable,
  type TipoDevuelto,
} from '#dominio/instrumentos/ins-texto-y-tiempo/programa.ts';

const NOMBRES = ['a', 'b', 'c', 'x', 'y'] as const;
const PUNTEROS = ['p', 'q', 'r'] as const;
const FAROS = ['f', 'h'] as const;
const FUNCIONES = ['uno', 'dos', 'tres'] as const;

type Duracion = 'automatica' | 'estatica' | 'hilo';

interface Variable {
  readonly nombre: string;
  readonly tipo: TipoDeVariable;
  readonly duracion: Duracion;
}

class Dado {
  private azar: Azar;

  constructor(semilla: number) {
    this.azar = crearAzar(semilla);
  }

  entero(minimo: number, maximo: number): number {
    const tirada = tirarEntero(this.azar, minimo, maximo);
    this.azar = tirada.azar;
    return tirada.valor;
  }

  si(probabilidad: number): boolean {
    return this.entero(0, 999) < probabilidad * 1000;
  }

  uno<T>(opciones: readonly T[]): T {
    const elegida = opciones[this.entero(0, opciones.length - 1)];
    if (elegida === undefined) throw new RangeError('No hay opciones entre las que elegir.');
    return elegida;
  }

  /** Elige con pesos; las opciones de peso cero no salen nunca. */
  pesado<T>(opciones: readonly (readonly [number, () => T])[]): T {
    const validas = opciones.filter(([peso]) => peso > 0);
    const total = validas.reduce((suma, [peso]) => suma + peso, 0);
    let tirada = this.entero(0, Math.max(0, Math.round(total * 100) - 1)) / 100;
    for (const [peso, crear] of validas) {
      if (tirada < peso) return crear();
      tirada -= peso;
    }
    const ultima = validas.at(-1);
    if (ultima === undefined) throw new RangeError('No hay opciones con peso.');
    return ultima[1]();
  }
}

export class Generador {
  readonly dado: Dado;
  readonly lenguaje: Lenguaje;
  private readonly ambitos: Variable[][] = [[]];
  private readonly hechas: Funcion[] = [];
  private conAlmacen = false;
  private profundidad = 0;

  constructor(semilla: number) {
    this.dado = new Dado(semilla);
    this.lenguaje = this.dado.si(0.5) ? 'c' : 'cpp';
  }

  private visibles(): readonly Variable[] {
    const vistas = new Map<string, Variable>();
    for (let i = this.ambitos.length - 1; i >= 0; i -= 1) {
      for (const variable of this.ambitos[i] ?? [])
        if (!vistas.has(variable.nombre)) vistas.set(variable.nombre, variable);
    }
    return [...vistas.values()];
  }

  private deTipo(tipo: TipoDeVariable): readonly Variable[] {
    return this.visibles().filter((variable) => variable.tipo === tipo);
  }

  private libre(candidatos: readonly string[]): string | null {
    const usados = new Set((this.ambitos.at(-1) ?? []).map((variable) => variable.nombre));
    const funciones = new Set(this.hechas.map((hecha) => hecha.nombre));
    const libres = candidatos.filter((candidato) => !usados.has(candidato) && !funciones.has(candidato));
    return libres.length === 0 ? null : this.dado.uno(libres);
  }

  private anotar(variable: Variable): void {
    this.ambitos.at(-1)?.push(variable);
  }

  // Expresiones

  entero(profundidad: number): Expresion {
    const enteros = this.deTipo('int');
    const punteros = this.deTipo('int*');
    const faros = this.deTipo('Faro*');
    return this.dado.pesado<Expresion>([
      [4, () => entero(this.dado.entero(0, 9))],
      [1, () => entero(this.dado.entero(10, 1000))],
      [0.4, () => entero(this.dado.uno([2147483647, 65536, 46341, 100000]))],
      [enteros.length > 0 ? 5 : 0, () => nombre(this.dado.uno(enteros).nombre)],
      [punteros.length > 0 ? 1.5 : 0, () => contenido(nombre(this.dado.uno(punteros).nombre))],
      [faros.length > 0 ? 1.5 : 0, () => miembro(nombre(this.dado.uno(faros).nombre))],
      [profundidad > 0 ? 4 : 0, () => this.binaria(() => this.entero(profundidad - 1))],
      [profundidad > 0 ? 0.5 : 0, () => convertir('int', this.sinSigno(profundidad - 1))],
    ]);
  }

  sinSigno(profundidad: number): Expresion {
    const propios = this.deTipo('unsigned');
    return this.dado.pesado<Expresion>([
      [3, () => sinSigno(this.dado.entero(0, 20))],
      [0.6, () => sinSigno(this.dado.uno([4294967295, 2147483648, 65536, 1103515245]))],
      [propios.length > 0 ? 4 : 0, () => nombre(this.dado.uno(propios).nombre)],
      [profundidad > 0 ? 1 : 0, () => convertir('unsigned', this.entero(profundidad - 1))],
      [
        profundidad > 0 ? 3 : 0,
        () =>
          this.binaria(
            () => this.sinSigno(profundidad - 1),
            () => (this.dado.si(0.5) ? this.sinSigno(profundidad - 1) : this.entero(profundidad - 1)),
          ),
      ],
    ]);
  }

  /** Una operación cuyo resultado es del tipo que da `operando`; si sale entero, se mezcla con sin signo. */
  private binaria(operando: () => Expresion, otro: () => Expresion = operando): Expresion {
    const operador = this.dado.pesado<Operador>([
      [3, () => '+'],
      [3, () => '-'],
      [2, () => '*'],
      [1, () => '/'],
      [1, () => '%'],
    ]);
    const izquierda = operando();
    const derecha =
      (operador === '/' || operador === '%') && this.dado.si(0.7) ? entero(this.dado.entero(1, 9)) : otro();
    return binaria(operador, izquierda, derecha);
  }

  escalar(tipo: 'int' | 'unsigned', profundidad = 2): Expresion {
    return tipo === 'int' ? this.entero(profundidad) : this.sinSigno(profundidad);
  }

  /** Un valor para un puntero a int: una dirección, otro puntero, nulo o memoria nueva. */
  puntero(enArchivo = false): Expresion {
    const enteros = this.deTipo('int').filter((variable) => !enArchivo || variable.duracion === 'estatica');
    const punteros = enArchivo ? [] : this.deTipo('int*');
    return this.dado.pesado<Expresion>([
      [enteros.length > 0 ? 4 : 0, () => direccion(this.dado.uno(enteros).nombre)],
      [punteros.length > 0 ? 2 : 0, () => nombre(this.dado.uno(punteros).nombre)],
      [0.3, () => nulo()],
      [
        enArchivo ? 0 : 3,
        () => (this.lenguaje === 'c' ? reservar() : reservar(this.dado.si(0.7) ? this.entero(1) : null)),
      ],
    ]);
  }

  private argumentos(parametros: readonly Parametro[]): readonly Expresion[] {
    return parametros.map((parametro) =>
      parametro.tipo === 'int*' ? this.punteroDeArgumento() : this.escalar(parametro.tipo, 1),
    );
  }

  private punteroDeArgumento(): Expresion {
    const enteros = this.deTipo('int');
    const punteros = this.deTipo('int*');
    return this.dado.pesado<Expresion>([
      [enteros.length > 0 ? 4 : 0, () => direccion(this.dado.uno(enteros).nombre)],
      [punteros.length > 0 ? 3 : 0, () => nombre(this.dado.uno(punteros).nombre)],
      [0.2, () => nulo()],
    ]);
  }

  // Sentencias

  private declaracionEscalar(): Sentencia | null {
    const nombreNuevo = this.libre(NOMBRES);
    if (nombreNuevo === null) return null;
    const tipo = this.dado.si(0.75) ? 'int' : 'unsigned';
    const forma = this.dado.pesado<'valor' | 'vacia' | 'estatica' | 'hilo'>([
      [6, () => 'valor'],
      [1.5, () => 'vacia'],
      [1, () => 'estatica'],
      [0.6, () => 'hilo'],
    ]);
    if (forma === 'estatica' || forma === 'hilo') {
      const especificador: Especificador =
        forma === 'estatica'
          ? 'static'
          : this.lenguaje === 'c' || this.dado.si(0.5)
            ? 'static thread_local'
            : 'thread_local';
      const inicial = this.dado.si(0.8)
        ? tipo === 'int'
          ? entero(this.dado.entero(0, 50))
          : sinSigno(this.dado.entero(0, 50))
        : null;
      this.anotar({ nombre: nombreNuevo, tipo, duracion: forma === 'estatica' ? 'estatica' : 'hilo' });
      return declarar(nombreNuevo, tipo, inicial, especificador);
    }
    const inicial = forma === 'valor' ? this.escalar(tipo) : null;
    this.anotar({ nombre: nombreNuevo, tipo, duracion: 'automatica' });
    return declarar(nombreNuevo, tipo, inicial);
  }

  private declaracionPuntero(): Sentencia | null {
    const nombreNuevo = this.libre(PUNTEROS);
    if (nombreNuevo === null) return null;
    const conValor = this.dado.si(0.9);
    const inicial = conValor ? this.puntero() : null;
    this.anotar({ nombre: nombreNuevo, tipo: 'int*', duracion: 'automatica' });
    return declarar(nombreNuevo, 'int*', inicial);
  }

  private llamada(): Sentencia | null {
    if (this.hechas.length === 0) return null;
    const llamada = this.dado.uno(this.hechas);
    const expresion = llamar(llamada.nombre, ...this.argumentos(llamada.parametros));
    const devuelve = llamada.devuelve;
    if (devuelve === 'void' || this.dado.si(0.25)) return evaluar(expresion);
    if (devuelve !== 'int*' && this.dado.si(0.5)) return imprimir(expresion, devuelve);
    const destinos = this.deTipo(devuelve).filter((variable) => variable.duracion === 'automatica');
    if (destinos.length > 0 && this.dado.si(0.4)) return asignar(this.dado.uno(destinos).nombre, expresion);
    const nombreNuevo = this.libre(devuelve === 'int*' ? PUNTEROS : NOMBRES);
    if (nombreNuevo === null) return evaluar(expresion);
    this.anotar({ nombre: nombreNuevo, tipo: devuelve, duracion: 'automatica' });
    return declarar(nombreNuevo, devuelve, expresion);
  }

  private asignacion(): Sentencia | null {
    const escalares = this.visibles().filter(
      (variable) => variable.tipo === 'int' || variable.tipo === 'unsigned',
    );
    const punteros = this.deTipo('int*');
    return this.dado.pesado<Sentencia | null>([
      [
        escalares.length > 0 ? 4 : 0,
        () => {
          const destino = this.dado.uno(escalares);
          return asignar(destino.nombre, this.escalar(destino.tipo === 'int' ? 'int' : 'unsigned'));
        },
      ],
      [
        punteros.length > 0 ? 2 : 0,
        () => asignar(contenido(nombre(this.dado.uno(punteros).nombre)), this.entero(2)),
      ],
      [punteros.length > 0 ? 1.5 : 0, () => asignar(this.dado.uno(punteros).nombre, this.puntero())],
      [escalares.length + punteros.length === 0 ? 1 : 0, () => null],
    ]);
  }

  private impresion(): Sentencia {
    return this.dado.si(0.8) ? imprimir(this.entero(2)) : imprimir(this.sinSigno(2), 'unsigned');
  }

  private liberacion(): Sentencia | null {
    const punteros = this.deTipo('int*');
    if (punteros.length === 0) return this.lenguaje === 'c' && this.dado.si(0.1) ? liberar(nulo()) : null;
    return liberar(nombre(this.dado.uno(punteros).nombre));
  }

  private faro(): Sentencia | null {
    if (!this.conAlmacen) return null;
    const faros = this.deTipo('Faro*');
    return this.dado.pesado<Sentencia | null>([
      [
        3,
        () => {
          const nombreNuevo = this.libre(FAROS);
          if (nombreNuevo === null) return null;
          const inicial = construir('solar', this.entero(1));
          this.anotar({ nombre: nombreNuevo, tipo: 'Faro*', duracion: 'automatica' });
          return declarar(nombreNuevo, 'Faro*', inicial);
        },
      ],
      [faros.length > 0 ? 3 : 0, () => destruir(nombre(this.dado.uno(faros).nombre))],
      [
        faros.length > 0 ? 1 : 0,
        () => asignar(this.dado.uno(faros).nombre, construir('solar', this.entero(1))),
      ],
    ]);
  }

  private anidado(): Sentencia | null {
    if (this.profundidad >= 2) return null;
    this.profundidad += 1;
    this.ambitos.push([]);
    const cuerpo = this.sentencias(this.dado.entero(1, 4));
    this.ambitos.pop();
    this.profundidad -= 1;
    return bloque(cuerpo);
  }

  sentencia(): Sentencia | null {
    return this.dado.pesado<Sentencia | null>([
      [5, () => this.declaracionEscalar()],
      [2.5, () => this.declaracionPuntero()],
      [3, () => this.llamada()],
      [3, () => this.asignacion()],
      [3, () => this.impresion()],
      [1.6, () => this.liberacion()],
      [this.conAlmacen ? 2.5 : 0, () => this.faro()],
      [1.2, () => this.anidado()],
    ]);
  }

  sentencias(cuantas: number): Sentencia[] {
    const hechas: Sentencia[] = [];
    for (let intento = 0; hechas.length < cuantas && intento < cuantas * 4; intento += 1) {
      const nueva = this.sentencia();
      if (nueva !== null) hechas.push(nueva);
    }
    return hechas;
  }

  private retorno(devuelve: TipoDevuelto): Sentencia {
    if (devuelve === 'void') return devolver();
    if (devuelve !== 'int*') {
      const otras = this.hechas.filter((hecha) => hecha.devuelve === devuelve);
      if (otras.length > 0 && this.dado.si(0.15)) {
        const otra = this.dado.uno(otras);
        return devolver(llamar(otra.nombre, ...this.argumentos(otra.parametros)));
      }
      return devolver(this.escalar(devuelve));
    }
    return devolver(this.puntero());
  }

  private ayudante(nombreDeFuncion: string): Funcion {
    const devuelve = this.dado.pesado<TipoDevuelto>([
      [2, () => 'void'],
      [3, () => 'int'],
      [1, () => 'unsigned'],
      [2, () => 'int*'],
    ]);
    const parametros: Parametro[] = [];
    const nombresDeParametros = ['m', 'n', 'k'];
    for (let i = 0, cuantos = this.dado.entero(0, 2); i < cuantos; i += 1) {
      const tipo = this.dado.uno(['int', 'int', 'unsigned', 'int*'] as const);
      parametros.push({ nombre: nombresDeParametros[i] ?? 'k', tipo });
    }
    this.ambitos.push(parametros.map((parametro) => ({ ...parametro, duracion: 'automatica' })));
    const cuerpo = this.sentencias(this.dado.entero(1, 5));
    const ultima = devuelve === 'void' && this.dado.si(0.7) ? [] : [this.retorno(devuelve)];
    this.ambitos.pop();
    return {
      nombre: nombreDeFuncion,
      devuelve,
      parametros,
      cuerpo: [...cuerpo, ...ultima],
      interna: this.dado.si(0.3),
    };
  }

  private globales(): ElementoDeArchivo[] {
    const elementos: ElementoDeArchivo[] = [];
    for (let i = 0, cuantas = this.dado.entero(0, 3); i < cuantas; i += 1) {
      const nombreNuevo = this.libre(['g', 'e', 'w']);
      if (nombreNuevo === null) continue;
      const tipo = this.dado.pesado<TipoDeVariable>([
        [3, () => 'int'],
        [1, () => 'unsigned'],
        [2, () => 'int*'],
      ]);
      const especificador = this.dado.uno<Especificador>([
        'ninguno',
        'ninguno',
        'static',
        'thread_local',
        'static thread_local',
      ]);
      const duracion: Duracion = especificador.includes('thread_local') ? 'hilo' : 'estatica';
      const inicial =
        tipo === 'int*'
          ? this.dado.si(0.8)
            ? this.puntero(true)
            : null
          : this.dado.si(0.7)
            ? tipo === 'int'
              ? entero(this.dado.entero(0, 99))
              : sinSigno(this.dado.entero(0, 99))
            : null;
      elementos.push(global(nombreNuevo, tipo, inicial, especificador));
      this.anotar({ nombre: nombreNuevo, tipo, duracion });
    }
    if (this.lenguaje === 'cpp' && this.dado.si(0.35)) {
      this.conAlmacen = true;
      elementos.push(almacen('solar', 'static'));
    }
    return elementos;
  }

  programa(): Programa {
    const elementos: ElementoDeArchivo[] = this.globales();
    for (let i = 0, cuantas = this.dado.entero(0, 3); i < cuantas; i += 1) {
      const nombreDeFuncion = FUNCIONES[i] ?? 'tres';
      const hecha = this.ayudante(nombreDeFuncion);
      this.hechas.push(hecha);
      elementos.push(
        funcion(hecha.nombre, hecha.devuelve, hecha.parametros, hecha.cuerpo, { interna: hecha.interna }),
      );
    }
    this.ambitos.push([]);
    const cuerpo = this.sentencias(this.dado.entero(2, 9));
    this.ambitos.pop();
    elementos.push(funcion('main', 'int', [], cuerpo));
    return programa(this.lenguaje, elementos);
  }
}

/** El programa de una semilla. Lanza un error si el generador ha escrito algo que no compilaría. */
export function generarPrograma(semilla: number): Programa {
  const generado = new Generador(semilla).programa();
  const errores = analizar(generado).errores;
  if (errores.length > 0) {
    throw new Error(`La semilla ${semilla} da un programa que no compila: ${JSON.stringify(errores)}`);
  }
  return generado;
}
