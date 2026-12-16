/**
 * Lo que se sabe de un programa sin ejecutarlo: qué nombres declara, de qué duración y con qué
 * enlace, dónde se ve cada nombre (su franja en el plano) y a qué declaración se refiere cada
 * aparición. Las reglas son las de C23 (N3220) y C++23 (N4950); ficha.ts reúne las citas.
 *
 * Todo esto es fijo: no cambia al ejecutar. Lo que cambia con el tiempo es a qué objeto lleva cada
 * nombre, y eso lo sabe la máquina.
 */
import {
  funciones,
  subexpresiones,
  type Declaracion,
  type Escalar,
  type Expresion,
  type Funcion,
  type Lenguaje,
  type Programa,
  type Sentencia,
  type TipoDeVariable,
} from './programa.ts';
import { escribir, type Posicion, type Texto } from './texto.ts';

export type Duracion = 'automatica' | 'estatica' | 'hilo';
export type Enlace = 'externo' | 'interno' | 'ninguno';
export type Lugar = 'archivo' | 'bloque' | 'parametro';
export type TipoDeDeclaracion = TipoDeVariable | 'almacen' | 'bytes';

/** Trozo de la franja de un nombre en el que otra declaración igual lo oculta. */
export interface Hueco {
  readonly desde: Posicion;
  /** Última línea del hueco: la de la llave que cierra el bloque de la declaración que oculta. */
  readonly hasta: number;
  readonly por: string;
}

/** Ámbito de un nombre: desde justo después de su declarador hasta el final de su bloque o del archivo. */
export interface Franja {
  readonly desde: Posicion;
  readonly hasta: number;
  readonly huecos: readonly Hueco[];
}

export interface DeclaracionAnalizada {
  /** Camino de la declaración: «archivo/0», «main/2», «poner/p0». */
  readonly id: string;
  readonly nombre: string;
  readonly tipo: TipoDeDeclaracion;
  readonly lugar: Lugar;
  readonly funcion: string | null;
  /** Bloque al que pertenece: el de una función se llama como ella. `null` fuera de toda función. */
  readonly bloque: string | null;
  readonly duracion: Duracion;
  readonly enlace: Enlace;
  /** El programa aplica `&` a este nombre en algún sitio. En C cambia qué pasa al leerlo sin valor. */
  readonly direccionTomada: boolean;
  readonly inicializacion: 'sin-inicializador' | 'constante' | 'no-constante';
  readonly ambito: Franja;
  readonly linea: number;
}

export type ReglaIncumplida =
  | 'hilo-sin-static'
  | 'inicializador-no-constante'
  | 'nombre-no-declarado'
  | 'nombre-repetido'
  | 'funcion-no-declarada'
  | 'recursion'
  | 'tipos'
  | 'solo-cpp'
  | 'solo-c'
  | 'falta-return'
  | 'llamada-anidada'
  | 'sin-main';

export interface ErrorDeCompilacion {
  readonly regla: ReglaIncumplida;
  readonly linea: number;
  readonly nombre?: string;
}

export interface Analisis {
  readonly texto: Texto;
  readonly declaraciones: readonly DeclaracionAnalizada[];
  /** A qué declaración se refiere cada aparición de un nombre, por su clave: «main/2#0». */
  readonly resoluciones: Readonly<Record<string, string>>;
  readonly errores: readonly ErrorDeCompilacion[];
}

type TipoDeExpresion = TipoDeDeclaracion | 'nulo' | 'void' | 'error';

interface Simbolo {
  readonly id: string;
  readonly tipo: TipoDeDeclaracion;
  readonly duracion: Duracion;
}

function duracionYEnlace(
  declaracion: Declaracion,
  lugar: Lugar,
  lenguaje: Lenguaje,
): readonly [Duracion, Enlace] {
  const especificador = declaracion.clase === 'bytes' ? 'ninguno' : declaracion.especificador;
  const hilo = especificador.includes('thread_local');
  if (lugar === 'archivo')
    return [hilo ? 'hilo' : 'estatica', especificador.startsWith('static') ? 'interno' : 'externo'];
  if (hilo && (especificador.startsWith('static') || lenguaje === 'cpp')) return ['hilo', 'ninguno'];
  return [especificador === 'static' ? 'estatica' : 'automatica', 'ninguno'];
}

const comparar = (a: Posicion, b: Posicion): number => a.linea - b.linea || a.columna - b.columna;

const esEscalar = (tipo: TipoDeExpresion): tipo is Escalar => tipo === 'int' || tipo === 'unsigned';
const esPuntero = (tipo: TipoDeExpresion): boolean => tipo === 'int*' || tipo === 'char*' || tipo === 'Faro*';

/** ¿Se puede guardar un valor de este tipo en un objeto de aquel? Entre enteros, siempre: se convierte. */
function encaja(destino: TipoDeExpresion, valor: TipoDeExpresion): boolean {
  if (destino === 'error' || valor === 'error') return true;
  if (esEscalar(destino)) return esEscalar(valor);
  return esPuntero(destino) && (valor === destino || valor === 'nulo');
}

class Analizador {
  readonly declaraciones: Omit<DeclaracionAnalizada, 'ambito' | 'direccionTomada'>[] = [];
  readonly resoluciones: Record<string, string> = {};
  readonly errores: ErrorDeCompilacion[] = [];
  readonly direcciones = new Set<string>();
  private readonly ambitos: Map<string, Simbolo>[] = [new Map<string, Simbolo>()];
  private readonly definidas = new Set<string>();
  private readonly programa: Programa;
  private readonly texto: Texto;
  private camino = '';
  private orden = 0;
  private funcionActual: Funcion | null = null;

  constructor(programa: Programa, texto: Texto) {
    this.programa = programa;
    this.texto = texto;
  }

  private linea(): number {
    const funcion = this.camino.split('/')[0] ?? '';
    return this.texto.sentencias[this.camino] ?? this.texto.bloques[funcion]?.apertura ?? 0;
  }

  /** Un error de tipos, salvo que la expresión ya haya fallado por otro motivo. */
  private exigir(tipo: TipoDeExpresion, admitidos: readonly TipoDeExpresion[]): void {
    if (tipo !== 'error' && !admitidos.includes(tipo)) this.fallar('tipos');
  }

  private fallar(regla: ReglaIncumplida, nombre?: string): void {
    const linea = this.linea();
    this.errores.push(nombre === undefined ? { regla, linea } : { regla, linea, nombre });
  }

  private empezar(camino: string): void {
    this.camino = camino;
    this.orden = 0;
  }

  private clave(): string {
    const clave = `${this.camino}#${this.orden}`;
    this.orden += 1;
    return clave;
  }

  private buscar(nombre: string): Simbolo | undefined {
    for (let i = this.ambitos.length - 1; i >= 0; i -= 1) {
      const simbolo = this.ambitos[i]?.get(nombre);
      if (simbolo !== undefined) return simbolo;
    }
    return undefined;
  }

  /** Resuelve una aparición de un nombre y devuelve su tipo. */
  private usar(nombre: string): Simbolo | undefined {
    const clave = this.clave();
    const simbolo = this.buscar(nombre);
    if (simbolo === undefined) {
      this.fallar('nombre-no-declarado', nombre);
      return undefined;
    }
    this.resoluciones[clave] = simbolo.id;
    return simbolo;
  }

  private declarar(
    declaracion:
      Declaracion | { readonly clase: 'parametro'; readonly nombre: string; readonly tipo: TipoDeVariable },
    lugar: Lugar,
    bloque: string | null,
  ): void {
    const id = this.camino;
    const tipo: TipoDeDeclaracion =
      declaracion.clase === 'variable' || declaracion.clase === 'parametro'
        ? declaracion.tipo
        : declaracion.clase;
    const [duracion, enlace] =
      declaracion.clase === 'parametro'
        ? (['automatica', 'ninguno'] as const)
        : duracionYEnlace(declaracion, lugar, this.programa.lenguaje);
    if (declaracion.clase !== 'parametro') this.comprobarLenguaje(declaracion, lugar);
    const ambito = this.ambitos.at(-1);
    if (ambito?.has(declaracion.nombre) === true) this.fallar('nombre-repetido', declaracion.nombre);
    this.resoluciones[this.clave()] = id;
    ambito?.set(declaracion.nombre, { id, tipo, duracion });
    const inicial = declaracion.clase === 'variable' ? declaracion.inicial : null;
    this.declaraciones.push({
      id,
      nombre: declaracion.nombre,
      tipo,
      lugar,
      funcion: this.funcionActual?.nombre ?? null,
      bloque,
      duracion,
      enlace,
      inicializacion:
        inicial === null ? 'sin-inicializador' : this.esConstante(inicial) ? 'constante' : 'no-constante',
      linea: this.linea(),
    });
    if (inicial !== null) {
      this.comprobarInicial(inicial, tipo, duracion, declaracion.nombre);
    }
  }

  private comprobarLenguaje(declaracion: Declaracion, lugar: Lugar): void {
    const c = this.programa.lenguaje === 'c';
    if (c && declaracion.clase === 'almacen') this.fallar('solo-cpp', declaracion.nombre);
    if (c && declaracion.clase === 'variable' && declaracion.tipo === 'Faro*')
      this.fallar('solo-cpp', declaracion.nombre);
    if (!c && declaracion.clase === 'bytes') this.fallar('solo-c', declaracion.nombre);
    if (
      c &&
      lugar === 'bloque' &&
      declaracion.clase !== 'bytes' &&
      declaracion.especificador === 'thread_local'
    ) {
      this.fallar('hilo-sin-static', declaracion.nombre);
    }
  }

  private comprobarInicial(
    inicial: Expresion,
    tipo: TipoDeDeclaracion,
    duracion: Duracion,
    nombre: string,
  ): void {
    const valor = this.tipoArriba(inicial);
    if (!encaja(tipo, valor)) this.fallar('tipos', nombre);
    if (this.programa.lenguaje === 'c' && duracion !== 'automatica' && !this.esConstante(inicial)) {
      this.fallar('inicializador-no-constante', nombre);
    }
  }

  /** Constante en el sentido de las dos normas, dentro de lo que este lenguaje sabe escribir. */
  private esConstante(expresion: Expresion): boolean {
    switch (expresion.clase) {
      case 'literal':
      case 'nulo':
        return true;
      case 'conversion':
        return this.esConstante(expresion.operando);
      case 'binaria':
        return this.esConstante(expresion.izquierda) && this.esConstante(expresion.derecha);
      case 'direccion':
        return this.buscar(expresion.nombre)?.duracion === 'estatica';
      case 'nombre':
      case 'contenido':
      case 'miembro':
      case 'llamada':
      case 'reserva':
      case 'reserva-de-bytes':
      case 'construccion':
        return false;
    }
  }

  /** Tipo de una expresión que ocupa todo un hueco: ahí se admiten llamadas, reservas y construcciones. */
  private tipoArriba(expresion: Expresion): TipoDeExpresion {
    if (expresion.clase === 'llamada') return this.llamada(expresion.funcion, expresion.argumentos);
    if (expresion.clase === 'reserva') {
      if (expresion.inicial !== null) {
        if (this.programa.lenguaje === 'c') this.fallar('solo-cpp');
        this.exigir(this.tipo(expresion.inicial), ['int', 'unsigned']);
      }
      return 'int*';
    }
    if (expresion.clase === 'reserva-de-bytes') {
      if (this.programa.lenguaje === 'cpp') this.fallar('solo-c');
      return 'char*';
    }
    if (expresion.clase === 'construccion') {
      if (this.programa.lenguaje === 'c') this.fallar('solo-cpp');
      const almacen = this.usar(expresion.almacen);
      if (almacen !== undefined && almacen.tipo !== 'almacen') this.fallar('tipos', expresion.almacen);
      this.exigir(this.tipo(expresion.argumento), ['int', 'unsigned']);
      return 'Faro*';
    }
    return this.tipo(expresion);
  }

  private llamada(nombre: string, argumentos: readonly Expresion[]): TipoDeExpresion {
    const llamada = funciones(this.programa).find((candidata) => candidata.nombre === nombre);
    const tipos = argumentos.map((argumento) => this.tipo(argumento));
    if (llamada === undefined || !this.definidas.has(nombre)) {
      this.fallar(llamada === this.funcionActual ? 'recursion' : 'funcion-no-declarada', nombre);
      return 'error';
    }
    const correctos =
      tipos.length === llamada.parametros.length &&
      llamada.parametros.every((parametro, indice) => encaja(parametro.tipo, tipos[indice] ?? 'error'));
    if (!correctos) this.fallar('tipos', nombre);
    return llamada.devuelve;
  }

  /** Tipo de una expresión dentro de otra: aquí ya no caben llamadas ni reservas. */
  private tipo(expresion: Expresion): TipoDeExpresion {
    switch (expresion.clase) {
      case 'literal':
        return expresion.tipo;
      case 'nulo':
        return 'nulo';
      case 'nombre':
        return this.usar(expresion.nombre)?.tipo ?? 'error';
      case 'direccion': {
        const simbolo = this.usar(expresion.nombre);
        if (simbolo === undefined) return 'error';
        this.direcciones.add(simbolo.id);
        if (simbolo.tipo !== 'int') this.fallar('tipos', expresion.nombre);
        return 'int*';
      }
      case 'contenido':
        this.exigir(this.tipo(expresion.puntero), ['int*']);
        return 'int';
      case 'miembro':
        if (this.programa.lenguaje === 'c') this.fallar('solo-cpp');
        this.exigir(this.tipo(expresion.puntero), ['Faro*']);
        return 'int';
      case 'binaria': {
        const izquierda = this.tipo(expresion.izquierda);
        const derecha = this.tipo(expresion.derecha);
        if (!esEscalar(izquierda) || !esEscalar(derecha)) {
          this.exigir(izquierda, ['int', 'unsigned']);
          this.exigir(derecha, ['int', 'unsigned']);
          return 'error';
        }
        return izquierda === 'unsigned' || derecha === 'unsigned' ? 'unsigned' : 'int';
      }
      case 'conversion':
        this.exigir(this.tipo(expresion.operando), ['int', 'unsigned']);
        return expresion.tipo;
      case 'llamada':
      case 'reserva':
      case 'reserva-de-bytes':
      case 'construccion':
        this.fallar('llamada-anidada');
        this.tipoArriba(expresion);
        return 'error';
    }
  }

  private sentencia(sentencia: Sentencia, camino: string): void {
    this.empezar(camino);
    const funcionActual = this.funcionActual;
    switch (sentencia.clase) {
      case 'declaracion':
        this.declarar(sentencia.declaracion, 'bloque', camino.slice(0, camino.lastIndexOf('/')));
        return;
      case 'asignacion': {
        if (sentencia.destino.clase === 'nombre') {
          const destino = this.usar(sentencia.destino.nombre)?.tipo ?? 'error';
          if (!encaja(destino, this.tipoArriba(sentencia.valor)))
            this.fallar('tipos', sentencia.destino.nombre);
          return;
        }
        this.exigir(this.tipo(sentencia.destino.puntero), ['int*']);
        this.exigir(this.tipo(sentencia.valor), ['int', 'unsigned']);
        return;
      }
      case 'impresion':
        this.exigir(this.tipoArriba(sentencia.valor), [sentencia.formato]);
        return;
      case 'expresion':
        this.llamada(sentencia.llamada.funcion, sentencia.llamada.argumentos);
        return;
      case 'retorno': {
        const devuelve = funcionActual?.devuelve ?? 'void';
        const valor = sentencia.valor === null ? 'void' : this.tipoArriba(sentencia.valor);
        if (devuelve === 'void' ? valor !== 'void' : !encaja(devuelve, valor)) this.fallar('tipos');
        return;
      }
      case 'liberacion': {
        const puntero = this.tipo(sentencia.puntero);
        this.exigir(puntero, this.programa.lenguaje === 'c' ? ['int*', 'char*', 'nulo'] : ['int*', 'nulo']);
        return;
      }
      case 'destruccion':
        if (this.programa.lenguaje === 'c') this.fallar('solo-cpp');
        this.exigir(this.tipo(sentencia.puntero), ['Faro*']);
        return;
      case 'bloque':
        this.ambitos.push(new Map());
        sentencia.cuerpo.forEach((interior, indice) => {
          this.sentencia(interior, `${camino}/${indice}`);
        });
        this.ambitos.pop();
        return;
    }
  }

  funcion(funcion: Funcion): void {
    this.funcionActual = funcion;
    this.ambitos.push(new Map());
    funcion.parametros.forEach((parametro, indice) => {
      this.empezar(`${funcion.nombre}/p${indice}`);
      this.declarar(
        { clase: 'parametro', nombre: parametro.nombre, tipo: parametro.tipo },
        'parametro',
        funcion.nombre,
      );
    });
    funcion.cuerpo.forEach((sentencia, indice) => {
      this.sentencia(sentencia, `${funcion.nombre}/${indice}`);
    });
    this.ambitos.pop();
    this.empezar(funcion.nombre);
    const ultima = funcion.cuerpo.at(-1);
    if (funcion.devuelve !== 'void' && funcion.nombre !== 'main' && ultima?.clase !== 'retorno') {
      this.fallar('falta-return', funcion.nombre);
    }
    if (funcion.nombre === 'main' && (funcion.devuelve !== 'int' || funcion.parametros.length > 0)) {
      this.fallar('tipos', 'main');
    }
    this.definidas.add(funcion.nombre);
    this.funcionActual = null;
  }

  archivo(declaracion: Declaracion, indice: number): void {
    this.empezar(`archivo/${indice}`);
    this.declarar(declaracion, 'archivo', null);
  }
}

function regionDe(declaracion: Pick<DeclaracionAnalizada, 'id' | 'bloque'>, texto: Texto): Franja {
  const desde = texto.declaradores[declaracion.id] ?? { linea: 0, columna: 0 };
  const cierre = declaracion.bloque === null ? null : (texto.bloques[declaracion.bloque]?.cierre ?? null);
  return { desde, hasta: cierre ?? texto.ultima, huecos: [] };
}

/** Las regiones de las declaraciones iguales que caen dentro de la propia, sin contar las anidadas en otra. */
function huecos(propia: Franja, otras: readonly (readonly [string, Franja])[]): readonly Hueco[] {
  const dentro = otras.filter(
    ([, otra]) => comparar(otra.desde, propia.desde) > 0 && otra.hasta <= propia.hasta,
  );
  return dentro
    .filter(
      ([, otra]) =>
        !dentro.some(
          ([, mayor]) => mayor !== otra && comparar(mayor.desde, otra.desde) < 0 && otra.hasta <= mayor.hasta,
        ),
    )
    .map(([por, otra]) => ({ desde: otra.desde, hasta: otra.hasta, por }));
}

export function analizar(programa: Programa): Analisis {
  const texto = escribir(programa);
  const analizador = new Analizador(programa, texto);
  programa.elementos.forEach((elemento, indice) => {
    if (elemento.clase === 'funcion') analizador.funcion(elemento.funcion);
    else analizador.archivo(elemento.declaracion, indice);
  });
  if (!funciones(programa).some((candidata) => candidata.nombre === 'main')) {
    analizador.errores.push({ regla: 'sin-main', linea: texto.ultima });
  }
  const regiones = analizador.declaraciones.map(
    (declaracion) => [declaracion, regionDe(declaracion, texto)] as const,
  );
  const declaraciones = regiones.map(([declaracion, region]) => ({
    ...declaracion,
    direccionTomada: analizador.direcciones.has(declaracion.id),
    ambito: {
      ...region,
      huecos: huecos(
        region,
        regiones
          .filter(([otra]) => otra.nombre === declaracion.nombre && otra.id !== declaracion.id)
          .map(([otra, suya]) => [otra.id, suya] as const),
      ),
    },
  }));
  return { texto, declaraciones, resoluciones: analizador.resoluciones, errores: analizador.errores };
}

/** Las apariciones de nombres que hay en una expresión, en el orden en que se leen. */
export function nombresDe(expresion: Expresion): readonly string[] {
  return subexpresiones(expresion).flatMap((parte) => {
    if (parte.clase === 'nombre' || parte.clase === 'direccion') return [parte.nombre];
    if (parte.clase === 'construccion') return [parte.almacen];
    return [];
  });
}
