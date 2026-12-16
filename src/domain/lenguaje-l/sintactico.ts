/**
 * Analizador sintáctico de L: descenso recursivo para declaraciones y sentencias, Pratt para
 * expresiones, modo pánico para recuperar errores y motor paso a paso (`ins-descenso-recursivo-de-l`).
 */
import type { Motor, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import type {
  Bloque,
  CampoDeclarado,
  CampoInicializado,
  Declaracion,
  Expresion,
  OperadorBinario,
  Parametro,
  Programa,
  Sentencia,
  SentenciaLigadura,
  SentenciaSi,
  TipoSintactico,
} from './ast.ts';
import { describirFicha, type Ficha, type FichaPlana, type TipoDeFicha, aplanarFicha } from './fichas.ts';
import { tokenizar } from './lexico.ts';
import { TRAMO_CERO, formatearPosicion, unirTramos, type ErrorDeL, type Tramo } from './posicion.ts';

export type Asociatividad = 'izquierda' | 'derecha' | 'ninguna';

export interface ReglaInfija {
  readonly fuerza: number;
  readonly asociatividad: Asociatividad;
}

/** Fuerzas de atracción de Pratt. Modificar esta tabla permite experimentar en `ins-pratt-de-l`. */
export interface TablaPratt {
  readonly infijos: Readonly<Record<OperadorBinario, ReglaInfija>>;
  readonly prefijoNo: number;
  readonly prefijoMenos: number;
  readonly sufijo: number;
}

export const TABLA_PRATT_DE_L: TablaPratt = {
  infijos: {
    o: { fuerza: 10, asociatividad: 'izquierda' },
    y: { fuerza: 20, asociatividad: 'izquierda' },
    '==': { fuerza: 40, asociatividad: 'ninguna' },
    '!=': { fuerza: 40, asociatividad: 'ninguna' },
    '<': { fuerza: 50, asociatividad: 'ninguna' },
    '<=': { fuerza: 50, asociatividad: 'ninguna' },
    '>': { fuerza: 50, asociatividad: 'ninguna' },
    '>=': { fuerza: 50, asociatividad: 'ninguna' },
    '+': { fuerza: 60, asociatividad: 'izquierda' },
    '-': { fuerza: 60, asociatividad: 'izquierda' },
    '++': { fuerza: 60, asociatividad: 'izquierda' },
    '*': { fuerza: 70, asociatividad: 'izquierda' },
    '/': { fuerza: 70, asociatividad: 'izquierda' },
    '%': { fuerza: 70, asociatividad: 'izquierda' },
  },
  prefijoNo: 30,
  prefijoMenos: 80,
  sufijo: 90,
};

export interface OpcionesSintacticas {
  readonly tablaPratt?: TablaPratt;
}

export interface PasoSintactico {
  readonly clase: 'entra' | 'sale' | 'pratt' | 'error';
  readonly regla: string;
  readonly detalle: string;
  readonly indiceFicha: number;
}

export interface ResultadoSintactico {
  readonly programa: Programa;
  readonly fichas: readonly Ficha[];
  readonly errores: readonly ErrorDeL[];
  readonly traza: readonly PasoSintactico[];
}

const MAX_PROFUNDIDAD = 200;

const OPERADORES_BINARIOS_POR_FICHA: ReadonlyMap<TipoDeFicha, OperadorBinario> = new Map([
  ['igual-igual', '=='],
  ['distinto', '!='],
  ['menor', '<'],
  ['menor-igual', '<='],
  ['mayor', '>'],
  ['mayor-igual', '>='],
  ['mas', '+'],
  ['menos', '-'],
  ['mas-mas', '++'],
  ['estrella', '*'],
  ['barra', '/'],
  ['porcentaje', '%'],
]);

function operadorBinarioDe(ficha: Ficha): OperadorBinario | null {
  if (ficha.tipo === 'identificador') {
    if (ficha.lexema === 'o') return 'o';
    if (ficha.lexema === 'y') return 'y';
    return null;
  }
  return OPERADORES_BINARIOS_POR_FICHA.get(ficha.tipo) ?? null;
}

function esIgualdad(op: OperadorBinario): boolean {
  return op === '==' || op === '!=';
}

function esOrden(op: OperadorBinario): boolean {
  return op === '<' || op === '<=' || op === '>' || op === '>=';
}

function grupoNoAsociativoIgual(a: OperadorBinario, b: OperadorBinario): boolean {
  return (esIgualdad(a) && esIgualdad(b)) || (esOrden(a) && esOrden(b));
}

class Analizador {
  private readonly fichas: readonly Ficha[];
  private readonly tabla: TablaPratt;
  private readonly errores: ErrorDeL[] = [];
  private readonly traza: PasoSintactico[] = [];
  private indice = 0;
  private siguienteId = 1;
  private profundidad = 0;

  constructor(fichas: readonly Ficha[], tabla: TablaPratt) {
    this.fichas = fichas;
    this.tabla = tabla;
  }

  private nuevoId(): number {
    const id = this.siguienteId;
    this.siguienteId += 1;
    return id;
  }

  private actual(): Ficha {
    return (
      this.fichas[this.indice] ??
      this.fichas[this.fichas.length - 1] ?? {
        tipo: 'fin',
        lexema: '',
        tramo: TRAMO_CERO,
        regla: 'fin',
      }
    );
  }

  private mirar(adelanto: number): Ficha {
    return this.fichas[this.indice + adelanto] ?? this.actual();
  }

  private avanzar(): Ficha {
    const ficha = this.actual();
    if (ficha.tipo !== 'fin') this.indice += 1;
    return ficha;
  }

  private coincide(tipo: TipoDeFicha): boolean {
    return this.actual().tipo === tipo;
  }

  private consumir(tipo: TipoDeFicha): Ficha | null {
    if (!this.coincide(tipo)) return null;
    return this.avanzar();
  }

  private registrar(clase: PasoSintactico['clase'], regla: string, detalle: string): void {
    this.traza.push({ clase, regla, detalle, indiceFicha: this.indice });
  }

  private error(
    codigo: string,
    mensaje: string,
    motivo: string,
    sugerencia: string,
    tramo: Tramo = this.actual().tramo,
  ): void {
    this.errores.push({ etapa: 'sintactico', codigo, mensaje, motivo, sugerencia, tramo });
    this.registrar('error', codigo, mensaje);
  }

  private esperar(tipo: TipoDeFicha, descripcion: string, sugerencia: string): Ficha | null {
    if (this.coincide(tipo)) return this.avanzar();
    const vista = this.actual();
    this.error(
      'ficha-inesperada',
      `se esperaba ${descripcion}, pero llegó ${describirFicha(vista)}`,
      'la gramática de L exige este elemento en esa posición',
      sugerencia,
      vista.tramo,
    );
    return null;
  }

  private sincronizarNivelSuperior(): void {
    while (!this.coincide('fin')) {
      const t = this.actual().tipo;
      if (t === 'estructura' || t === 'fn' || t === 'regla' || t === 'sea' || t === 'var') return;
      this.avanzar();
    }
  }

  private sincronizarSentencia(): void {
    while (!this.coincide('fin')) {
      const t = this.actual().tipo;
      if (t === 'punto-coma') {
        this.avanzar();
        return;
      }
      if (
        t === 'cierra-llave' ||
        t === 'sea' ||
        t === 'var' ||
        t === 'si' ||
        t === 'para' ||
        t === 'devuelve' ||
        t === 'fn' ||
        t === 'regla' ||
        t === 'estructura'
      ) {
        return;
      }
      this.avanzar();
    }
  }

  analizarPrograma(): {
    readonly programa: Programa;
    readonly errores: readonly ErrorDeL[];
    readonly traza: readonly PasoSintactico[];
  } {
    this.registrar('entra', 'programa', 'inicio del programa');
    const inicio = this.actual().tramo;
    const declaraciones: Declaracion[] = [];

    while (!this.coincide('fin')) {
      const posAntes = this.indice;
      const decl = this.analizarDeclaracion();
      if (decl !== null) declaraciones.push(decl);
      if (this.indice === posAntes) this.avanzar();
    }

    const fin = this.actual().tramo;
    this.registrar('sale', 'programa', `${declaraciones.length} declaración(es)`);
    return {
      programa: { declaraciones, tramo: unirTramos(inicio, fin) },
      errores: this.errores,
      traza: this.traza,
    };
  }

  private analizarDeclaracion(): Declaracion | null {
    const t = this.actual().tipo;
    if (t === 'estructura') return this.analizarEstructura();
    if (t === 'fn') return this.analizarFuncionORegla('funcion');
    if (t === 'regla') return this.analizarFuncionORegla('regla');
    if (t === 'sea') return this.analizarLigadura(false);
    if (t === 'var') {
      const fichaVar = this.actual();
      this.error(
        'var-en-nivel-superior',
        'no se puede declarar `var` en el nivel superior',
        'las variables mutables solo existen dentro de funciones; en el nivel superior todo es inmutable',
        'sustituye `var` por `sea` o mueve la variable dentro de una función',
        fichaVar.tramo,
      );
      return this.analizarLigadura(true);
    }
    this.error(
      'declaracion-inesperada',
      `no puede empezar una declaración por ${describirFicha(this.actual())}`,
      'en el nivel superior de L solo se admiten `estructura`, `fn`, `regla` y `sea`',
      'escribe una declaración válida o mete la sentencia dentro de `fn principal()`',
    );
    this.sincronizarNivelSuperior();
    return null;
  }

  private analizarEstructura(): Declaracion | null {
    this.registrar('entra', 'estructura', 'declaración de estructura');
    const kw = this.avanzar();
    const nombre = this.esperar(
      'identificador',
      'el nombre de la estructura',
      'escribe un identificador tras `estructura`, por ejemplo `estructura Punto { ... }`',
    );
    if (nombre === null) {
      this.sincronizarNivelSuperior();
      return null;
    }
    if (this.esperar('abre-llave', '`{` para abrir los campos', 'añade `{` tras el nombre') === null) {
      this.sincronizarNivelSuperior();
      return null;
    }
    const campos: CampoDeclarado[] = [];
    while (!this.coincide('cierra-llave') && !this.coincide('fin')) {
      const campoNombre = this.esperar(
        'identificador',
        'el nombre del campo',
        'cada campo tiene la forma `nombre: Tipo`',
      );
      if (campoNombre === null) {
        this.avanzar();
        continue;
      }
      if (this.esperar('dos-puntos', '`:` antes del tipo del campo', 'escribe `campo: Tipo`') === null) {
        this.avanzar();
        continue;
      }
      const tipo = this.analizarTipo();
      campos.push({ nombre: campoNombre.lexema, tipo, tramo: unirTramos(campoNombre.tramo, tipo.tramo) });
      if (this.consumir('coma') === null) break;
    }
    const cierre = this.esperar(
      'cierra-llave',
      '`}` para cerrar la estructura',
      'añade `}` al final de los campos',
    );
    const tramo = unirTramos(kw.tramo, cierre?.tramo ?? this.actual().tramo);
    this.registrar('sale', 'estructura', nombre.lexema);
    return { clase: 'estructura', id: this.nuevoId(), nombre: nombre.lexema, campos, tramo };
  }

  private analizarFuncionORegla(clase: 'funcion' | 'regla'): Declaracion | null {
    this.registrar('entra', clase, `declaración de ${clase}`);
    const kw = this.avanzar();
    const nombre = this.esperar(
      'identificador',
      `el nombre de la ${clase}`,
      `escribe un nombre tras \`${clase === 'funcion' ? 'fn' : 'regla'}\``,
    );
    if (nombre === null) {
      this.sincronizarNivelSuperior();
      return null;
    }
    const { parametros, retorno } = this.analizarFirma();
    const cuerpo = this.analizarBloque();
    const tramo = unirTramos(kw.tramo, cuerpo.tramo);
    this.registrar('sale', clase, nombre.lexema);
    return { clase, id: this.nuevoId(), nombre: nombre.lexema, parametros, retorno, cuerpo, tramo };
  }

  private analizarFirma(): {
    readonly parametros: readonly Parametro[];
    readonly retorno: TipoSintactico | null;
  } {
    this.esperar('abre-paren', '`(` para abrir los parámetros', 'añade `()` tras el nombre');
    const parametros: Parametro[] = [];
    while (!this.coincide('cierra-paren') && !this.coincide('fin')) {
      const nombre = this.esperar(
        'identificador',
        'el nombre del parámetro',
        'cada parámetro se escribe `nombre: Tipo`',
      );
      if (nombre === null) {
        this.avanzar();
        continue;
      }
      if (this.esperar('dos-puntos', '`:` antes del tipo del parámetro', 'añade `: Tipo`') === null) {
        this.avanzar();
        continue;
      }
      const tipo = this.analizarTipo();
      parametros.push({ nombre: nombre.lexema, tipo, tramo: unirTramos(nombre.tramo, tipo.tramo) });
      if (this.consumir('coma') === null) break;
    }
    this.esperar('cierra-paren', '`)` para cerrar los parámetros', 'añade `)` tras el último parámetro');
    let retorno: TipoSintactico | null = null;
    if (this.consumir('flecha') !== null) {
      retorno = this.analizarTipo();
    }
    return { parametros, retorno };
  }

  private analizarTipo(): TipoSintactico {
    if (this.profundidad >= MAX_PROFUNDIDAD) {
      this.error(
        'anidamiento-excesivo',
        'el tipo está demasiado anidado',
        `el analizador limita el anidamiento a ${MAX_PROFUNDIDAD} niveles`,
        'simplifica el tipo o divídelo usando estructuras',
      );
      return { clase: 'nombre', nombre: 'Nada', tramo: this.actual().tramo };
    }
    this.profundidad += 1;
    try {
      if (this.coincide('fn')) {
        const kw = this.avanzar();
        this.esperar('abre-paren', '`(` en el tipo función', 'escribe `fn(Tipo1, Tipo2) -> Retorno`');
        const parametros: TipoSintactico[] = [];
        if (!this.coincide('cierra-paren') && !this.coincide('fin')) {
          parametros.push(this.analizarTipo());
          while (this.consumir('coma') !== null) {
            parametros.push(this.analizarTipo());
          }
        }
        const cierre = this.esperar(
          'cierra-paren',
          '`)` en el tipo función',
          'cierra la lista de tipos con `)`',
        );
        let retorno: TipoSintactico | null = null;
        if (this.consumir('flecha') !== null) {
          retorno = this.analizarTipo();
        }
        const fin = retorno?.tramo ?? cierre?.tramo ?? kw.tramo;
        return { clase: 'funcion', parametros, retorno, tramo: unirTramos(kw.tramo, fin) };
      }
      const ident = this.esperar(
        'identificador',
        'un nombre de tipo',
        'usa un tipo como `Ent`, `Num`, `Bool`, `Texto`, una estructura o `fn(...) -> ...`',
      );
      return {
        clase: 'nombre',
        nombre: ident?.lexema ?? 'Nada',
        tramo: ident?.tramo ?? this.actual().tramo,
      };
    } finally {
      this.profundidad -= 1;
    }
  }

  private analizarBloque(): Bloque {
    this.registrar('entra', 'bloque', 'abre bloque');
    const abre = this.esperar(
      'abre-llave',
      '`{` para abrir el bloque',
      this.coincide('igual')
        ? 'en L la comparación se escribe `==`; `=` solo asigna en una sentencia aparte'
        : 'envuelve las sentencias entre `{` y `}`',
    );
    const inicio = abre?.tramo ?? this.actual().tramo;
    const sentencias: Sentencia[] = [];
    if (abre === null) {
      this.sincronizarSentencia();
      this.registrar('sale', 'bloque', 'bloque recuperado');
      return { clase: 'bloque', id: this.nuevoId(), sentencias, tramo: inicio };
    }
    while (!this.coincide('cierra-llave') && !this.coincide('fin')) {
      const posAntes = this.indice;
      const sent = this.analizarSentencia();
      if (sent !== null) sentencias.push(sent);
      if (this.indice === posAntes) this.avanzar();
    }
    const cierre = this.esperar('cierra-llave', '`}` para cerrar el bloque', 'añade `}` al final del bloque');
    const tramo = unirTramos(inicio, cierre?.tramo ?? this.actual().tramo);
    this.registrar('sale', 'bloque', `${sentencias.length} sentencia(s)`);
    return { clase: 'bloque', id: this.nuevoId(), sentencias, tramo };
  }

  private analizarSentencia(): Sentencia | null {
    if (this.profundidad >= MAX_PROFUNDIDAD) {
      this.error(
        'anidamiento-excesivo',
        'hay demasiados bloques anidados',
        `el analizador limita el anidamiento a ${MAX_PROFUNDIDAD} niveles`,
        'extrae parte del código a una función auxiliar',
      );
      this.sincronizarSentencia();
      return null;
    }
    this.profundidad += 1;
    try {
      const t = this.actual().tipo;
      if (t === 'sea') return this.analizarLigadura(false);
      if (t === 'var') return this.analizarLigadura(true);
      if (t === 'si') return this.analizarSi();
      if (t === 'para') return this.analizarPara();
      if (t === 'devuelve') return this.analizarDevuelve();
      if (t === 'identificador' && this.mirar(1).tipo === 'igual') return this.analizarAsignacion();
      if (t === 'fn' && this.mirar(1).tipo === 'identificador') {
        this.error(
          'funcion-con-nombre-en-bloque',
          'dentro de una función las funciones locales se declaran con `sea`',
          'las declaraciones `fn nombre(...)` solo van en el nivel superior',
          `escribe \`sea ${this.mirar(1).lexema} = fn(...) { ... };\``,
        );
        this.sincronizarSentencia();
        return null;
      }
      return this.analizarSentenciaExpresion();
    } finally {
      this.profundidad -= 1;
    }
  }

  private analizarLigadura(mutable: boolean): SentenciaLigadura {
    this.registrar('entra', 'ligadura', mutable ? 'var' : 'sea');
    const kw = this.avanzar();
    const nombre = this.esperar(
      'identificador',
      'el nombre de la variable',
      `escribe \`${mutable ? 'var' : 'sea'} nombre = valor;\``,
    );
    let tipo: TipoSintactico | null = null;
    if (this.consumir('dos-puntos') !== null) {
      tipo = this.analizarTipo();
    }
    this.esperar('igual', '`=` en la declaración', 'inicializa la variable con `= expresion;`');
    const valor = this.analizarExpresion(0, true);
    const pc = this.esperar('punto-coma', '`;` al final de la declaración', 'termina la línea con `;`');
    if (pc === null) this.sincronizarSentencia();
    const tramo = unirTramos(kw.tramo, pc?.tramo ?? valor.tramo);
    this.registrar('sale', 'ligadura', nombre?.lexema ?? '?');
    return {
      clase: 'ligadura',
      id: this.nuevoId(),
      mutable,
      nombre: nombre?.lexema ?? '',
      tramoNombre: nombre?.tramo ?? kw.tramo,
      tipo,
      valor,
      tramo,
    };
  }

  private analizarAsignacion(): Sentencia {
    this.registrar('entra', 'asignacion', this.actual().lexema);
    const nombre = this.avanzar();
    this.avanzar(); // '='
    const valor = this.analizarExpresion(0, true);
    const pc = this.esperar('punto-coma', '`;` tras la asignación', 'termina la asignación con `;`');
    if (pc === null) this.sincronizarSentencia();
    this.registrar('sale', 'asignacion', nombre.lexema);
    return {
      clase: 'asignacion',
      id: this.nuevoId(),
      nombre: nombre.lexema,
      tramoNombre: nombre.tramo,
      valor,
      tramo: unirTramos(nombre.tramo, pc?.tramo ?? valor.tramo),
    };
  }

  private analizarSi(): SentenciaSi {
    this.registrar('entra', 'si', 'condicional');
    const kw = this.avanzar();
    const condicion = this.analizarExpresion(0, false);
    const entonces = this.analizarBloque();
    let sino: SentenciaSi | Bloque | null = null;
    if (this.consumir('sino') !== null) {
      sino = this.coincide('si') ? this.analizarSi() : this.analizarBloque();
    }
    const fin = sino?.tramo ?? entonces.tramo;
    this.registrar('sale', 'si', sino !== null ? 'con sino' : 'sin sino');
    return {
      clase: 'si',
      id: this.nuevoId(),
      condicion,
      entonces,
      sino,
      tramo: unirTramos(kw.tramo, fin),
    };
  }

  private analizarPara(): Sentencia {
    this.registrar('entra', 'para', 'bucle acotado');
    const kw = this.avanzar();
    const variable = this.esperar(
      'identificador',
      'el nombre de la variable del `para`',
      'escribe `para i en 0..10 { ... }`',
    );
    this.esperar('en', '`en` tras la variable del `para`', 'escribe `para i en desde..hasta { ... }`');
    const desde = this.analizarExpresion(0, false);
    this.esperar('punto-punto', '`..` entre los límites del rango', 'separa inicio y fin con `..`');
    const hasta = this.analizarExpresion(0, false);
    const cuerpo = this.analizarBloque();
    this.registrar('sale', 'para', variable?.lexema ?? '?');
    return {
      clase: 'para',
      id: this.nuevoId(),
      variable: variable?.lexema ?? '',
      tramoVariable: variable?.tramo ?? kw.tramo,
      desde,
      hasta,
      cuerpo,
      tramo: unirTramos(kw.tramo, cuerpo.tramo),
    };
  }

  private analizarDevuelve(): Sentencia {
    this.registrar('entra', 'devuelve', 'retorno');
    const kw = this.avanzar();
    let valor: Expresion | null = null;
    if (!this.coincide('punto-coma') && !this.coincide('cierra-llave') && !this.coincide('fin')) {
      valor = this.analizarExpresion(0, true);
    }
    const pc = this.esperar('punto-coma', '`;` tras `devuelve`', 'termina la sentencia con `;`');
    if (pc === null) this.sincronizarSentencia();
    this.registrar('sale', 'devuelve', valor !== null ? 'con valor' : 'sin valor');
    return {
      clase: 'devuelve',
      id: this.nuevoId(),
      valor,
      tramo: unirTramos(kw.tramo, pc?.tramo ?? valor?.tramo ?? kw.tramo),
    };
  }

  private analizarSentenciaExpresion(): Sentencia {
    const expresion = this.analizarExpresion(0, true);
    if (this.coincide('igual')) {
      this.avanzar();
      const valor = this.analizarExpresion(0, true);
      const pc = this.consumir('punto-coma');
      this.error(
        'campo-inmutable',
        'no se puede asignar a una expresión o a un campo',
        'en L las estructuras son inmutables y solo se puede asignar a una variable `var`',
        'crea una copia con `con { campo: nuevo_valor }` y asígnala si hace falta',
        unirTramos(expresion.tramo, pc?.tramo ?? valor.tramo),
      );
      return {
        clase: 'expresion',
        id: this.nuevoId(),
        expresion,
        tramo: unirTramos(expresion.tramo, pc?.tramo ?? valor.tramo),
      };
    }
    const pc = this.esperar(
      'punto-coma',
      '`;` al final de la sentencia',
      'añade `;` al terminar la expresión',
    );
    if (pc === null) this.sincronizarSentencia();
    return {
      clase: 'expresion',
      id: this.nuevoId(),
      expresion,
      tramo: unirTramos(expresion.tramo, pc?.tramo ?? expresion.tramo),
    };
  }

  /** Analizador de expresiones de Pratt con fuerzas de atracción configurables. */
  private analizarExpresion(fuerzaMinima: number, permiteEstructuras: boolean): Expresion {
    if (this.profundidad >= MAX_PROFUNDIDAD) {
      this.error(
        'anidamiento-excesivo',
        'la expresión está demasiado anidada',
        `el analizador limita el anidamiento a ${MAX_PROFUNDIDAD} niveles`,
        'divide la expresión en variables intermedias con `sea`',
      );
      return { clase: 'entero', id: this.nuevoId(), valor: 0n, tramo: this.actual().tramo };
    }
    this.profundidad += 1;
    try {
      let izquierdo = this.analizarPrefijo(permiteEstructuras);

      for (;;) {
        // Sufijos (llamada, campo, `con`) con fuerza `this.tabla.sufijo`.
        if (this.tabla.sufijo >= fuerzaMinima) {
          if (this.coincide('abre-paren')) {
            izquierdo = this.analizarLlamada(izquierdo);
            continue;
          }
          if (this.coincide('punto')) {
            izquierdo = this.analizarCampo(izquierdo);
            continue;
          }
          if (this.coincide('con')) {
            if (!permiteEstructuras) {
              const kw = this.avanzar();
              this.error(
                'estructura-sin-parentesis',
                'aquí la llave abre el bloque; si `… con {…}` es parte de la expresión, ponla entre paréntesis',
                'en la condición de un `si` o en los límites de un `para`, `{` inicia el bloque',
                'escribe `(valor con { ... })` entre paréntesis',
                kw.tramo,
              );
              const { campos, fin } = this.analizarInicializadores();
              izquierdo = {
                clase: 'con',
                id: this.nuevoId(),
                base: izquierdo,
                campos,
                tramo: unirTramos(izquierdo.tramo, fin),
              };
              continue;
            }
            izquierdo = this.analizarCon(izquierdo);
            continue;
          }
        }

        const op = operadorBinarioDe(this.actual());
        if (op === null) break;
        const regla = this.tabla.infijos[op];
        if (regla.fuerza < fuerzaMinima) break;

        const fichaOp = this.avanzar();
        this.registrar('pratt', 'infijo', `${op} (fuerza ${regla.fuerza})`);
        const siguienteMin = regla.asociatividad === 'derecha' ? regla.fuerza : regla.fuerza + 1;
        const derecho = this.analizarExpresion(siguienteMin, permiteEstructuras);
        izquierdo = {
          clase: 'binaria',
          id: this.nuevoId(),
          operador: op,
          tramoOperador: fichaOp.tramo,
          izquierdo,
          derecho,
          tramo: unirTramos(izquierdo.tramo, derecho.tramo),
        };

        if (regla.asociatividad === 'ninguna') {
          let siguienteOp = operadorBinarioDe(this.actual());
          while (siguienteOp !== null && grupoNoAsociativoIgual(op, siguienteOp)) {
            const extra = this.avanzar();
            this.error(
              'comparacion-encadenada',
              `${op} y ${siguienteOp} no se pueden encadenar; usa paréntesis`,
              'los operadores de orden e igualdad no son asociativos en L',
              'separa las comparaciones con `y` o agrupa con paréntesis',
              extra.tramo,
            );
            const derExtra = this.analizarExpresion(regla.fuerza + 1, permiteEstructuras);
            izquierdo = {
              clase: 'binaria',
              id: this.nuevoId(),
              operador: siguienteOp,
              tramoOperador: extra.tramo,
              izquierdo,
              derecho: derExtra,
              tramo: unirTramos(izquierdo.tramo, derExtra.tramo),
            };
            siguienteOp = operadorBinarioDe(this.actual());
          }
        }
      }
      return izquierdo;
    } finally {
      this.profundidad -= 1;
    }
  }

  private analizarPrefijo(permiteEstructuras: boolean): Expresion {
    const ficha = this.actual();
    if (ficha.tipo === 'entero') {
      this.avanzar();
      return { clase: 'entero', id: this.nuevoId(), valor: ficha.valorEntero ?? 0n, tramo: ficha.tramo };
    }
    if (ficha.tipo === 'real') {
      this.avanzar();
      return { clase: 'real', id: this.nuevoId(), valor: ficha.valorReal ?? 0, tramo: ficha.tramo };
    }
    if (ficha.tipo === 'texto') {
      this.avanzar();
      return { clase: 'texto', id: this.nuevoId(), valor: ficha.valorTexto ?? '', tramo: ficha.tramo };
    }
    if (ficha.tipo === 'cierto' || ficha.tipo === 'falso') {
      this.avanzar();
      return { clase: 'bool', id: this.nuevoId(), valor: ficha.tipo === 'cierto', tramo: ficha.tramo };
    }
    if (ficha.tipo === 'menos') {
      this.avanzar();
      this.registrar('pratt', 'prefijo', `- (fuerza ${this.tabla.prefijoMenos})`);
      const operando = this.analizarExpresion(this.tabla.prefijoMenos, permiteEstructuras);
      return {
        clase: 'unaria',
        id: this.nuevoId(),
        operador: '-',
        tramoOperador: ficha.tramo,
        operando,
        tramo: unirTramos(ficha.tramo, operando.tramo),
      };
    }
    if (ficha.tipo === 'no') {
      this.avanzar();
      this.registrar('pratt', 'prefijo', `no (fuerza ${this.tabla.prefijoNo})`);
      const operando = this.analizarExpresion(this.tabla.prefijoNo, permiteEstructuras);
      return {
        clase: 'unaria',
        id: this.nuevoId(),
        operador: 'no',
        tramoOperador: ficha.tramo,
        operando,
        tramo: unirTramos(ficha.tramo, operando.tramo),
      };
    }
    if (ficha.tipo === 'abre-paren') {
      this.avanzar();
      const interna = this.analizarExpresion(0, true);
      const cierre = this.esperar(
        'cierra-paren',
        '`)` para cerrar la expresión',
        'añade el paréntesis de cierre',
      );
      return { ...interna, tramo: unirTramos(ficha.tramo, cierre?.tramo ?? interna.tramo) };
    }
    if (ficha.tipo === 'fn') {
      this.avanzar();
      const { parametros, retorno } = this.analizarFirma();
      const cuerpo = this.analizarBloque();
      return {
        clase: 'funcion-anonima',
        id: this.nuevoId(),
        parametros,
        retorno,
        cuerpo,
        tramo: unirTramos(ficha.tramo, cuerpo.tramo),
      };
    }
    if (ficha.tipo === 'identificador') {
      this.avanzar();
      if (this.coincide('abre-llave')) {
        if (permiteEstructuras) {
          const { campos, fin } = this.analizarInicializadores();
          return {
            clase: 'literal-estructura',
            id: this.nuevoId(),
            nombre: ficha.lexema,
            campos,
            tramo: unirTramos(ficha.tramo, fin),
          };
        }
        // `IDENT { IDENT :` en un `si` o `para` delata un literal de estructura sin paréntesis.
        if (this.mirar(1).tipo === 'identificador' && this.mirar(2).tipo === 'dos-puntos') {
          this.error(
            'estructura-sin-parentesis',
            `aquí la llave abre el bloque; si ${ficha.lexema} {…} es una estructura, ponla entre paréntesis`,
            'fuera de paréntesis, `{` en un `si` o un `para` abre siempre el bloque',
            `escribe \`(${ficha.lexema} { ... })\``,
            this.actual().tramo,
          );
          const { campos, fin } = this.analizarInicializadores();
          return {
            clase: 'literal-estructura',
            id: this.nuevoId(),
            nombre: ficha.lexema,
            campos,
            tramo: unirTramos(ficha.tramo, fin),
          };
        }
      }
      return { clase: 'identificador', id: this.nuevoId(), nombre: ficha.lexema, tramo: ficha.tramo };
    }
    this.error(
      'expresion-esperada',
      `se esperaba una expresión, pero llegó ${describirFicha(ficha)}`,
      'una expresión empieza por un valor, un nombre, `-`, `no`, `(` o `fn`',
      'completa la expresión antes del separador',
      ficha.tramo,
    );
    return { clase: 'entero', id: this.nuevoId(), valor: 0n, tramo: ficha.tramo };
  }

  private analizarLlamada(funcion: Expresion): Expresion {
    this.avanzar(); // '('
    this.registrar('pratt', 'sufijo', 'llamada (...)');
    const argumentos: Expresion[] = [];
    if (!this.coincide('cierra-paren') && !this.coincide('fin')) {
      argumentos.push(this.analizarExpresion(0, true));
      while (this.consumir('coma') !== null) {
        argumentos.push(this.analizarExpresion(0, true));
      }
    }
    const cierre = this.esperar(
      'cierra-paren',
      '`)` para cerrar la llamada',
      'añade `)` tras los argumentos',
    );
    return {
      clase: 'llamada',
      id: this.nuevoId(),
      funcion,
      argumentos,
      tramo: unirTramos(funcion.tramo, cierre?.tramo ?? this.actual().tramo),
    };
  }

  private analizarCampo(objeto: Expresion): Expresion {
    this.avanzar(); // '.'
    const campo = this.esperar(
      'identificador',
      'el nombre del campo tras `.`',
      'escribe el nombre del campo, por ejemplo `p.x`',
    );
    this.registrar('pratt', 'sufijo', `.${campo?.lexema ?? '?'}`);
    return {
      clase: 'campo',
      id: this.nuevoId(),
      objeto,
      campo: campo?.lexema ?? '',
      tramoCampo: campo?.tramo ?? this.actual().tramo,
      tramo: unirTramos(objeto.tramo, campo?.tramo ?? this.actual().tramo),
    };
  }

  private analizarCon(base: Expresion): Expresion {
    this.avanzar(); // 'con'
    this.registrar('pratt', 'sufijo', 'con { ... }');
    const { campos, fin } = this.analizarInicializadores();
    return {
      clase: 'con',
      id: this.nuevoId(),
      base,
      campos,
      tramo: unirTramos(base.tramo, fin),
    };
  }

  private analizarInicializadores(): { readonly campos: readonly CampoInicializado[]; readonly fin: Tramo } {
    this.esperar('abre-llave', '`{` para abrir los campos', 'escribe `{ campo: valor }`');
    const campos: CampoInicializado[] = [];
    while (!this.coincide('cierra-llave') && !this.coincide('fin')) {
      const nombre = this.esperar(
        'identificador',
        'el nombre del campo',
        'cada inicializador tiene la forma `campo: valor`',
      );
      if (nombre === null) {
        this.avanzar();
        continue;
      }
      if (this.esperar('dos-puntos', '`:` tras el nombre del campo', 'escribe `campo: valor`') === null) {
        this.avanzar();
        continue;
      }
      const valor = this.analizarExpresion(0, true);
      campos.push({ nombre: nombre.lexema, valor, tramo: unirTramos(nombre.tramo, valor.tramo) });
      if (this.consumir('coma') === null) break;
    }
    const cierre = this.esperar('cierra-llave', '`}` para cerrar los campos', 'añade `}` al final');
    return { campos, fin: cierre?.tramo ?? this.actual().tramo };
  }
}

export function analizarFichas(
  fichas: readonly Ficha[],
  opciones: OpcionesSintacticas = {},
): ResultadoSintactico {
  const analizador = new Analizador(fichas, opciones.tablaPratt ?? TABLA_PRATT_DE_L);
  const { programa, errores, traza } = analizador.analizarPrograma();
  return { programa, fichas, errores, traza };
}

export function analizarCodigo(fuente: string, opciones: OpcionesSintacticas = {}): ResultadoSintactico {
  const lex = tokenizar(fuente);
  const sint = analizarFichas(lex.fichas, opciones);
  return {
    programa: sint.programa,
    fichas: lex.fichas,
    errores: [...lex.errores, ...sint.errores],
    traza: sint.traza,
  };
}

/* -------------------------------------------------------------------------- */
/* Comparación estructural de AST (ignora tramos e ids de nodo)               */
/* -------------------------------------------------------------------------- */

function tiposIguales(a: TipoSintactico | null, b: TipoSintactico | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.clase !== b.clase) return false;
  if (a.clase === 'nombre' && b.clase === 'nombre') return a.nombre === b.nombre;
  if (a.clase === 'funcion' && b.clase === 'funcion') {
    return (
      a.parametros.length === b.parametros.length &&
      a.parametros.every((p, i) => {
        const q = b.parametros[i];
        return q !== undefined && tiposIguales(p, q);
      }) &&
      tiposIguales(a.retorno, b.retorno)
    );
  }
  return false;
}

function parametrosIguales(a: readonly Parametro[], b: readonly Parametro[]): boolean {
  return (
    a.length === b.length &&
    a.every((p, i) => {
      const q = b[i];
      if (q === undefined) return false;
      return p.nombre === q.nombre && tiposIguales(p.tipo, q.tipo);
    })
  );
}

function camposInitIguales(a: readonly CampoInicializado[], b: readonly CampoInicializado[]): boolean {
  return (
    a.length === b.length &&
    a.every((c, i) => {
      const d = b[i];
      if (d === undefined) return false;
      return c.nombre === d.nombre && expresionesIguales(c.valor, d.valor);
    })
  );
}

function expresionesIguales(a: Expresion, b: Expresion): boolean {
  if (a.clase !== b.clase) return false;
  switch (a.clase) {
    case 'entero':
      return b.clase === 'entero' && a.valor === b.valor;
    case 'real':
      return b.clase === 'real' && Object.is(a.valor, b.valor);
    case 'texto':
      return b.clase === 'texto' && a.valor === b.valor;
    case 'bool':
      return b.clase === 'bool' && a.valor === b.valor;
    case 'identificador':
      return b.clase === 'identificador' && a.nombre === b.nombre;
    case 'unaria':
      return b.clase === 'unaria' && a.operador === b.operador && expresionesIguales(a.operando, b.operando);
    case 'binaria':
      return (
        b.clase === 'binaria' &&
        a.operador === b.operador &&
        expresionesIguales(a.izquierdo, b.izquierdo) &&
        expresionesIguales(a.derecho, b.derecho)
      );
    case 'llamada':
      return (
        b.clase === 'llamada' &&
        expresionesIguales(a.funcion, b.funcion) &&
        a.argumentos.length === b.argumentos.length &&
        a.argumentos.every((arg, i) => {
          const otro = b.argumentos[i];
          return otro !== undefined && expresionesIguales(arg, otro);
        })
      );
    case 'campo':
      return b.clase === 'campo' && a.campo === b.campo && expresionesIguales(a.objeto, b.objeto);
    case 'literal-estructura':
      return (
        b.clase === 'literal-estructura' && a.nombre === b.nombre && camposInitIguales(a.campos, b.campos)
      );
    case 'con':
      return b.clase === 'con' && expresionesIguales(a.base, b.base) && camposInitIguales(a.campos, b.campos);
    case 'funcion-anonima':
      return (
        b.clase === 'funcion-anonima' &&
        parametrosIguales(a.parametros, b.parametros) &&
        tiposIguales(a.retorno, b.retorno) &&
        bloquesIguales(a.cuerpo, b.cuerpo)
      );
  }
}

function sentenciasIguales(a: Sentencia, b: Sentencia): boolean {
  if (a.clase !== b.clase) return false;
  switch (a.clase) {
    case 'ligadura':
      return (
        b.clase === 'ligadura' &&
        a.mutable === b.mutable &&
        a.nombre === b.nombre &&
        tiposIguales(a.tipo, b.tipo) &&
        expresionesIguales(a.valor, b.valor)
      );
    case 'asignacion':
      return b.clase === 'asignacion' && a.nombre === b.nombre && expresionesIguales(a.valor, b.valor);
    case 'si':
      return (
        b.clase === 'si' &&
        expresionesIguales(a.condicion, b.condicion) &&
        bloquesIguales(a.entonces, b.entonces) &&
        sinoIguales(a.sino, b.sino)
      );
    case 'para':
      return (
        b.clase === 'para' &&
        a.variable === b.variable &&
        expresionesIguales(a.desde, b.desde) &&
        expresionesIguales(a.hasta, b.hasta) &&
        bloquesIguales(a.cuerpo, b.cuerpo)
      );
    case 'devuelve':
      return (
        b.clase === 'devuelve' &&
        ((a.valor === null && b.valor === null) ||
          (a.valor !== null && b.valor !== null && expresionesIguales(a.valor, b.valor)))
      );
    case 'expresion':
      return b.clase === 'expresion' && expresionesIguales(a.expresion, b.expresion);
  }
}

function sinoIguales(a: SentenciaSi | Bloque | null, b: SentenciaSi | Bloque | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.clase !== b.clase) return false;
  if (a.clase === 'bloque' && b.clase === 'bloque') return bloquesIguales(a, b);
  if (a.clase === 'si' && b.clase === 'si') return sentenciasIguales(a, b);
  return false;
}

function bloquesIguales(a: Bloque, b: Bloque): boolean {
  return (
    a.sentencias.length === b.sentencias.length &&
    a.sentencias.every((s, i) => {
      const otra = b.sentencias[i];
      return otra !== undefined && sentenciasIguales(s, otra);
    })
  );
}

function declaracionesIguales(a: Declaracion, b: Declaracion): boolean {
  if (a.clase !== b.clase) return false;
  switch (a.clase) {
    case 'estructura':
      return (
        b.clase === 'estructura' &&
        a.nombre === b.nombre &&
        a.campos.length === b.campos.length &&
        a.campos.every((c, i) => {
          const d = b.campos[i];
          if (d === undefined) return false;
          return c.nombre === d.nombre && tiposIguales(c.tipo, d.tipo);
        })
      );
    case 'funcion':
      return (
        b.clase === 'funcion' &&
        a.nombre === b.nombre &&
        parametrosIguales(a.parametros, b.parametros) &&
        tiposIguales(a.retorno, b.retorno) &&
        bloquesIguales(a.cuerpo, b.cuerpo)
      );
    case 'regla':
      return (
        b.clase === 'regla' &&
        a.nombre === b.nombre &&
        parametrosIguales(a.parametros, b.parametros) &&
        tiposIguales(a.retorno, b.retorno) &&
        bloquesIguales(a.cuerpo, b.cuerpo)
      );
    case 'ligadura':
      return b.clase === 'ligadura' && sentenciasIguales(a, b);
  }
}

export function compararAstSinTramos(a: Programa, b: Programa): boolean {
  return (
    a.declaraciones.length === b.declaraciones.length &&
    a.declaraciones.every((d, i) => {
      const otra = b.declaraciones[i];
      return otra !== undefined && declaracionesIguales(d, otra);
    })
  );
}

/* -------------------------------------------------------------------------- */
/* Motor paso a paso (`ins-descenso-recursivo-de-l`)                          */
/* -------------------------------------------------------------------------- */

export interface ConfiguracionSintactica {
  readonly fuente: string;
  readonly tablaPratt?: TablaPratt;
}

export interface EstadoSintactico {
  readonly fichas: readonly FichaPlana[];
  readonly traza: readonly PasoSintactico[];
  readonly paso: number;
  readonly pila: readonly string[];
  readonly indiceFicha: number;
  readonly errores: readonly ErrorDeL[];
  readonly terminado: boolean;
}

export type AccionSintactica = 'avanzar';

export type SucesoSintactico =
  | { readonly tipo: 'paso'; readonly paso: PasoSintactico }
  | { readonly tipo: 'sin-efecto'; readonly motivo: string };

export const motorSintactico: Motor<
  ConfiguracionSintactica,
  EstadoSintactico,
  AccionSintactica,
  SucesoSintactico
> = {
  id: 'ins-descenso-recursivo-de-l',

  iniciar: ({ fuente, tablaPratt }) => {
    const res = analizarCodigo(fuente, tablaPratt !== undefined ? { tablaPratt } : {});
    return {
      fichas: res.fichas.map(aplanarFicha),
      traza: res.traza,
      paso: 0,
      pila: [],
      indiceFicha: 0,
      errores: res.errores,
      terminado: res.traza.length === 0,
    };
  },

  reducir: (estado, _accion) => {
    if (estado.terminado) {
      return {
        estado,
        sucesos: [{ tipo: 'sin-efecto', motivo: 'El analizador sintáctico ya ha terminado.' }],
      };
    }
    const evento = estado.traza[estado.paso];
    if (evento === undefined) {
      return { estado: { ...estado, terminado: true }, sucesos: [] };
    }
    const siguientePila =
      evento.clase === 'entra'
        ? [...estado.pila, evento.regla]
        : evento.clase === 'sale'
          ? estado.pila.slice(0, -1)
          : estado.pila;
    const siguientePaso = estado.paso + 1;
    return {
      estado: {
        ...estado,
        paso: siguientePaso,
        pila: siguientePila,
        indiceFicha: evento.indiceFicha,
        terminado: siguientePaso >= estado.traza.length,
      },
      sucesos: [{ tipo: 'paso', paso: evento }],
    };
  },

  siguiente: (estado) => (estado.terminado ? null : 'avanzar'),

  momento: (estado) => estado.paso,

  narrar: (suceso) => {
    if (suceso.tipo === 'sin-efecto') return { texto: suceso.motivo };
    const { paso } = suceso;
    switch (paso.clase) {
      case 'entra':
        return { texto: `Entra en la regla «${paso.regla}» (${paso.detalle}).` };
      case 'sale':
        return { texto: `Cierra la regla «${paso.regla}» (${paso.detalle}).` };
      case 'pratt':
        return { texto: `Pratt aplica ${paso.regla}: ${paso.detalle}.` };
      case 'error':
        return { texto: `Error de sintaxis (${paso.regla}): ${paso.detalle}.` };
    }
  },

  piezas: (estado) => [
    'ficha-actual',
    ...estado.pila.map((_, i) => `marco-${i}`),
    ...estado.errores.map((_, i) => `error-${i}`),
  ],

  examinar: (estado, id): PiezaViva | null => {
    if (id === 'ficha-actual') {
      const ficha = estado.fichas[estado.indiceFicha];
      return {
        id,
        padre: null,
        nombre: 'Ficha actual',
        valor: ficha !== undefined ? `${ficha.tipo} ${ficha.lexema}`.trim() : 'fin',
        explicacion:
          ficha !== undefined
            ? `Ficha #${estado.indiceFicha} en ${formatearPosicion(ficha.tramo.inicio)}.`
            : 'No quedan fichas pendientes.',
        partes: [],
        relaciones: [],
      };
    }
    if (id.startsWith('marco-')) {
      const idx = Number.parseInt(id.slice('marco-'.length), 10);
      const regla = estado.pila[idx];
      if (regla === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Regla activa ${idx}`,
        valor: regla,
        explicacion: `Llamada en curso de la producción «${regla}».`,
        partes: [],
        relaciones: [],
      };
    }
    if (id.startsWith('error-')) {
      const idx = Number.parseInt(id.slice('error-'.length), 10);
      const err = estado.errores[idx];
      if (err === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Error sintáctico ${idx}`,
        valor: err.codigo,
        explicacion: `${err.mensaje}. ${err.sugerencia}.`,
        partes: [],
        relaciones: [],
      };
    }
    return null;
  },

  invariantes: [
    {
      nombre: 'el paso nunca supera la traza registrada',
      seCumple: (e) => e.paso >= 0 && e.paso <= e.traza.length,
    },
    {
      nombre: 'al terminar la pila de reglas queda vacía',
      seCumple: (e) => !e.terminado || e.pila.length === 0,
    },
  ],
};
