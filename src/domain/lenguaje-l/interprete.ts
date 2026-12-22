/**
 * Intérprete de árbol de L: recorre el árbol y hace lo que dice cada nodo. Es la manera más corta de ejecutar
 * L y la que mejor se lee, así que las demás se comparan con ella.
 *
 * Se llama a sí mismo en cada nivel del árbol. No agota la pila de JavaScript porque L limita cuántos niveles
 * puede haber abiertos a la vez.
 */
import type { ProgramaComprobado } from './analisis.ts';
import {
  CONDICIONES,
  abrirLlamada,
  cargar,
  cuentaNueva,
  gastar,
  type Condiciones,
  type DeclaracionConValor,
  type Devuelto,
  type Implementacion,
  type Limites,
  type Resultado,
} from './anfitrion.ts';
import { funcionesDe, type FuncionDelArbol } from './arbol.ts';
import type {
  Bloque,
  DeclaracionFuncion,
  DeclaracionRegla,
  Expresion,
  ExpresionBinaria,
  ExpresionLlamada,
  Inicializador,
  Sentencia,
  SentenciaPara,
} from './ast.ts';
import { Fallo, sitioDe } from './fallos.ts';
import {
  clausura,
  estrenar,
  globalesIniciales,
  lugarDe,
  marcoNuevo,
  simboloDe,
  type Marco,
  type Memoria,
} from './memoria.ts';
import {
  LLAMAR_A_NATIVA,
  OPERACIONES,
  OPERACIONES_DE_UNO,
  comoBool,
  comoEnt,
  comoEstructura,
  comoFuncion,
  gastoDe,
  operacionDe,
  operacionUnariaDe,
  type Exterior,
} from './operaciones.ts';
import { PRINCIPIO, type Posicion } from './posicion.ts';
import { buscar, en } from './tablas.ts';
import {
  estructuraDe,
  lugarDeCampo,
  type NativaElegida,
  type TipoDeEstructura,
  type TipoDeL,
} from './tipos.ts';
import type { Valor, ValorClausura } from './valores.ts';

class Interprete {
  private readonly comprobado: ProgramaComprobado;
  private readonly limites: Limites;
  private readonly funciones: ReadonlyMap<number, FuncionDelArbol>;
  private memoria: Memoria;
  /** Cómo estaban las celdas al terminar de cargar el programa. */
  private celdasAlCargar: readonly Valor[] = [];
  private cuenta = cuentaNueva();
  /** Dónde está la última operación que podía fallar. */
  private sitio: Posicion = PRINCIPIO;
  private readonly exterior: Exterior = {
    escribir: (linea) => {
      this.cuenta.salida.push(linea);
    },
    gastar: (unidades) => {
      gastar(this.cuenta, this.limites, unidades);
    },
  };

  constructor(comprobado: ProgramaComprobado, { caja, limites }: Condiciones) {
    this.comprobado = comprobado;
    this.limites = limites;
    this.funciones = funcionesDe(comprobado.programa);
    this.memoria = { globales: globalesIniciales(caja), celdas: [] };
  }

  declarar(declaracion: DeclaracionConValor): Resultado {
    const { valor, ...resultado } = this.intentar(() =>
      declaracion.clase === 'ligadura'
        ? this.evaluar(declaracion.valor, marcoNuevo())
        : clausura(this.comprobado, marcoNuevo(), declaracion),
    );
    this.memoria.globales[simboloDe(this.comprobado, declaracion.id).ranura] = valor;
    this.celdasAlCargar = this.memoria.celdas;
    return resultado;
  }

  llamar(funcion: DeclaracionFuncion | DeclaracionRegla, argumentos: readonly Valor[]): Devuelto {
    return this.intentar(() =>
      this.entrar(clausura(this.comprobado, marcoNuevo(), funcion), argumentos, funcion.tramoNombre.inicio),
    );
  }

  /** Empieza con el presupuesto entero y la salida vacía, y cuenta lo que ha pasado. */
  private intentar(hacer: () => Valor): Devuelto {
    this.memoria = { ...this.memoria, celdas: [...this.celdasAlCargar] };
    this.cuenta = cuentaNueva();
    const { cuenta } = this;
    try {
      const valor = hacer();
      return { valor, fallo: null, salida: cuenta.salida, gastado: cuenta.gastado };
    } catch (error) {
      if (!(error instanceof Fallo)) throw error;
      const fallo = { clase: error.clase, sitio: sitioDe(this.sitio) };
      return { valor: null, fallo, salida: cuenta.salida, gastado: cuenta.gastado };
    }
  }

  private entrar({ funcion, celdas }: ValorClausura, argumentos: readonly Valor[], sitio: Posicion): Valor {
    const { nodo, niveles } = buscar(this.funciones, funcion);
    this.sitio = sitio;
    abrirLlamada(this.cuenta, this.limites, niveles);
    const marco = marcoNuevo(celdas);
    nodo.parametros.forEach(({ id }, lugar) => {
      this.estrenar(id, en(argumentos, lugar), marco);
    });
    const devuelto = this.bloque(nodo.cuerpo, marco);
    this.cuenta.niveles -= niveles;
    return devuelto ?? null;
  }

  private estrenar(declaracion: number, valor: Valor, marco: Marco): void {
    estrenar(this.memoria, marco, simboloDe(this.comprobado, declaracion), valor);
  }

  // Las sentencias

  /** Lo que devuelve la función, o `undefined` si el bloque termina sin pasar por ningún `devuelve`. */
  private bloque({ sentencias }: Bloque, marco: Marco): Valor | undefined {
    for (const sentencia of sentencias) {
      const devuelto = this.sentencia(sentencia, marco);
      if (devuelto !== undefined) return devuelto;
    }
    return undefined;
  }

  private sentencia(sentencia: Sentencia, marco: Marco): Valor | undefined {
    switch (sentencia.clase) {
      case 'ligadura':
        this.estrenar(sentencia.id, this.evaluar(sentencia.valor, marco), marco);
        return undefined;
      case 'asignacion': {
        const valor = this.evaluar(sentencia.valor, marco);
        const [lista, lugar] = lugarDe(this.comprobado, this.memoria, marco, sentencia.id);
        lista[lugar] = valor;
        return undefined;
      }
      case 'expresion':
        this.evaluar(sentencia.expresion, marco);
        return undefined;
      case 'devuelve':
        return sentencia.valor === null ? null : this.evaluar(sentencia.valor, marco);
      case 'si':
        if (comoBool(this.evaluar(sentencia.condicion, marco))) return this.bloque(sentencia.entonces, marco);
        if (sentencia.sino === null) return undefined;
        return sentencia.sino.clase === 'si'
          ? this.sentencia(sentencia.sino, marco)
          : this.bloque(sentencia.sino, marco);
      case 'para':
        return this.para(sentencia, marco);
    }
  }

  private para({ id, desde, hasta, cuerpo, tramo }: SentenciaPara, marco: Marco): Valor | undefined {
    const primera = comoEnt(this.evaluar(desde, marco));
    const limite = comoEnt(this.evaluar(hasta, marco));
    for (let vuelta = primera; vuelta < limite; vuelta += 1n) {
      this.sitio = tramo.inicio;
      gastar(this.cuenta, this.limites, 1);
      this.estrenar(id, vuelta, marco);
      const devuelto = this.bloque(cuerpo, marco);
      if (devuelto !== undefined) return devuelto;
    }
    return undefined;
  }

  // Las expresiones

  private evaluar(expresion: Expresion, marco: Marco): Valor {
    switch (expresion.clase) {
      case 'entero':
      case 'real':
      case 'texto':
      case 'bool':
        return expresion.valor;
      case 'identificador': {
        const [lista, lugar] = lugarDe(this.comprobado, this.memoria, marco, expresion.id);
        return en(lista, lugar);
      }
      case 'unaria': {
        const valor = this.evaluar(expresion.operando, marco);
        const tipo = this.tipoDe(expresion.operando);
        this.sitio = expresion.tramoOperador.inicio;
        return OPERACIONES_DE_UNO[operacionUnariaDe(expresion.operador, tipo)](valor);
      }
      case 'binaria':
        return this.binaria(expresion, marco);
      case 'llamada':
        return this.llamada(expresion, marco);
      case 'campo': {
        const { campos } = comoEstructura(this.evaluar(expresion.objeto, marco));
        return en(campos, lugarDeCampo(estructuraDe(this.tipoDe(expresion.objeto)), expresion.campo));
      }
      case 'literal-estructura':
        return this.conCampos(estructuraDe(this.tipoDe(expresion)), [], expresion.campos, marco);
      case 'con': {
        const { campos } = comoEstructura(this.evaluar(expresion.base, marco));
        return this.conCampos(estructuraDe(this.tipoDe(expresion)), campos, expresion.campos, marco);
      }
      case 'funcion-anonima':
        return clausura(this.comprobado, marco, expresion);
    }
  }

  private binaria({ operador, izquierdo, derecho, tramoOperador }: ExpresionBinaria, marco: Marco): Valor {
    const a = this.evaluar(izquierdo, marco);
    // `y` no mira la derecha si la izquierda es falsa, y `o` tampoco si es cierta.
    if (operador === 'y') return comoBool(a) && this.evaluar(derecho, marco);
    if (operador === 'o') return comoBool(a) || this.evaluar(derecho, marco);
    const b = this.evaluar(derecho, marco);
    const { operacion, niega } = operacionDe(operador, this.tipoDe(izquierdo));
    this.sitio = tramoOperador.inicio;
    gastar(this.cuenta, this.limites, gastoDe(operacion, a, b));
    const resultado = OPERACIONES[operacion](a, b);
    return niega ? !comoBool(resultado) : resultado;
  }

  private llamada({ id, funcion, argumentos, sitio }: ExpresionLlamada, marco: Marco): Valor {
    const quien = this.comprobado.tipos.nativas.get(id) ?? comoFuncion(this.evaluar(funcion, marco));
    // Con un bucle y no con `map`, que en una llamada dentro de otra gastaría el doble de pila.
    const valores: Valor[] = [];
    for (const argumento of argumentos) valores.push(this.evaluar(argumento, marco));
    if (typeof quien === 'string') return this.nativa(quien, valores, sitio);
    return quien.clase === 'nativa'
      ? this.nativa(quien.nombre, valores, sitio)
      : this.entrar(quien, valores, sitio);
  }

  private nativa(nombre: NativaElegida, argumentos: readonly Valor[], sitio: Posicion): Valor {
    this.sitio = sitio;
    return LLAMAR_A_NATIVA[nombre](argumentos, this.exterior);
  }

  private tipoDe({ id }: Expresion): TipoDeL {
    return buscar(this.comprobado.tipos.tipos, id);
  }

  /** Una estructura nueva: los campos de otra, si se copia, con los que se dan puestos en su sitio. */
  private conCampos(
    tipo: TipoDeEstructura,
    originales: readonly Valor[],
    dados: readonly Inicializador[],
    marco: Marco,
  ): Valor {
    const campos = [...originales];
    for (const { nombre, valor } of dados) campos[lugarDeCampo(tipo, nombre)] = this.evaluar(valor, marco);
    return { clase: 'estructura', numero: tipo.numero, nombre: tipo.nombre, campos };
  }
}

export const interpretar: Implementacion = (comprobado, condiciones = CONDICIONES) => {
  const interprete = new Interprete(comprobado, condiciones);
  return cargar(comprobado, {
    declarar: (declaracion) => interprete.declarar(declaracion),
    llamar: (funcion, argumentos) => interprete.llamar(funcion, argumentos),
  });
};
