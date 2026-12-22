/**
 * Comprobador de tipos de L: qué tipo tiene cada expresión y si encaja donde está.
 *
 * Va de las hojas hacia arriba aplicando las reglas de `reglas-de-tipo.ts`. Lo que ya se ha señalado como
 * error pasa a tener un tipo que encaja con todo, y así un fallo da un solo mensaje.
 */
import type {
  Bloque,
  Declaracion,
  DeclaracionEstructura,
  DeclaracionFuncion,
  DeclaracionRegla,
  Expresion,
  ExpresionBinaria,
  ExpresionCampo,
  ExpresionCon,
  ExpresionEstructura,
  ExpresionIdentificador,
  ExpresionLlamada,
  ExpresionUnaria,
  FuncionConCuerpo,
  Inicializador,
  NombreConTipo,
  Nodo,
  Programa,
  Sentencia,
  SentenciaAsignacion,
  SentenciaDevuelve,
  SentenciaLigadura,
  SentenciaPara,
  SentenciaSi,
  TipoConNombre,
  TipoFuncion,
  TipoSintactico,
} from './ast.ts';
import {
  campoDesconocido,
  campoRepetido,
  devuelveDeMas,
  devuelveNada,
  devuelveVacio,
  estructuraSinDeclarar,
  faltaDevuelve,
  faltanCampos,
  firmaDePrincipal,
  firmaDeRegla,
  nadaNoEsUnTipoDeDato,
  noCoincide,
  noEsFuncion,
  noSeCompara,
  noTieneCampos,
  numeroDeArgumentos,
  operandoDe,
  operandosDeNumero,
  signoDe,
  sinValor,
  sinVersion,
  sobrecargadaSuelta,
  tipoDentroDeSi,
  tipoDespues,
  tipoRepetido,
  tipoSinDeclarar,
  varConFuncion,
  type Lados,
  type Sitio,
} from './errores-de-tipos.ts';
import { codigo, enumerar, type ErrorDeL } from './errores.ts';
import { buscadorDeParecidos, enL } from './parecidos.ts';
import { trozoDe, ultimoByte, unirTramos, type Tramo } from './posicion.ts';
import type { NombreDeRegla } from './reglas-de-tipo.ts';
import type { NombresResueltos } from './resolutor.ts';
import {
  BOOL,
  CONSTANTES_DEL_ANFITRION,
  ENT,
  ERRONEO,
  NADA,
  NATIVAS,
  NUM,
  PARTICULA,
  TEXTO,
  TIPO_DE_NATIVA,
  TIPOS_PRIMITIVOS,
  VERSIONES,
  comoNativa,
  encaja,
  esComparable,
  esNumerico,
  esPrimitivo,
  escribirTipoDeL,
  estructura,
  guardaFunciones,
  type CampoDeTipo,
  type NativaElegida,
  type Sobrecargada,
  type TipoDeEstructura,
  type TipoDeFuncion,
  type TipoDeL,
} from './tipos.ts';

/** Algo que hay que comprobar para poder aplicar una regla. */
export interface Premisa {
  readonly texto: string;
  /** El nodo del que habla, si habla de uno. */
  readonly nodo: number | null;
  readonly seCumple: boolean;
}

/** Una regla aplicada a un nodo. */
export interface Juicio {
  readonly regla: NombreDeRegla;
  readonly nodo: number;
  readonly tramo: Tramo;
  readonly premisas: readonly Premisa[];
  /** El tipo que sale; `null` si lo que se comprueba no vale nada, como una sentencia. */
  readonly tipo: TipoDeL | null;
}

export const seSostiene = ({ premisas }: Juicio): boolean => premisas.every(({ seCumple }) => seCumple);

export type SucesoDeTipos =
  | { readonly tipo: 'entra'; readonly nodo: number; readonly tramo: Tramo }
  /** Una variable queda apuntada en Γ con su tipo. */
  | { readonly tipo: 'apunta'; readonly simbolo: number; readonly nombre: string; readonly deTipo: TipoDeL }
  | { readonly tipo: 'juicio'; readonly juicio: Juicio }
  | { readonly tipo: 'error'; readonly error: ErrorDeL };

export interface TiposComprobados {
  /** El tipo de cada expresión y de cada tipo escrito, por el nodo. */
  readonly tipos: ReadonlyMap<number, TipoDeL>;
  readonly tiposDeSimbolos: ReadonlyMap<number, TipoDeL>;
  /** Por su nombre, incluida `Particula`. */
  readonly estructuras: ReadonlyMap<string, TipoDeEstructura>;
  /** Qué nativa se ejecuta en cada llamada a una nativa, por el nodo de la llamada. */
  readonly nativas: ReadonlyMap<number, NativaElegida>;
  readonly errores: readonly ErrorDeL[];
}

function salidaDeSi({ entonces, sino }: SentenciaSi, despues: Tramo): Tramo | null {
  if (sino === null) return despues;
  return salidaDe(entonces) ?? (sino.clase === 'si' ? salidaDeSi(sino, despues) : salidaDe(sino));
}

/** La llave por la que se puede salir de un bloque sin haber devuelto nada; `null` si no hay ninguna. */
export function salidaDe(bloque: Bloque): Tramo | null {
  const alFinal = ultimoByte(bloque.tramo);
  let salida = alFinal;
  for (const sentencia of bloque.sentencias) {
    if (sentencia.clase === 'devuelve') return null;
    const porElSi = sentencia.clase === 'si' ? salidaDeSi(sentencia, alFinal) : alFinal;
    if (porElSi === null) return null;
    salida = porElSi;
  }
  return salida;
}

const LARGO_DE_CITA = 32;
const esErroneo = (tipo: TipoDeL): boolean => tipo.clase === 'erroneo';
const decir = (tipo: TipoDeL): string => codigo(escribirTipoDeL(tipo));

const DE_ANOTACION = 'Lo dice el tipo que lleva escrito detrás de los dos puntos.';
const DE_CAMPO = 'Cada campo tiene el tipo con el que se declaró.';
const DE_RANGO = 'Un `para` cuenta de uno en uno, y para eso hacen falta enteros.';

/** La función en la que se está: qué promete devolver y dónde empieza su cuerpo. */
interface FuncionAbierta {
  readonly retorno: TipoDeL;
  readonly cuerpo: Tramo;
  readonly esPrincipal: boolean;
  /** Si ha devuelto algo sin decir en su cabecera que lo haría. */
  devuelveDeMas: boolean;
}

class Comprobador {
  private readonly texto: string;
  private readonly nombres: NombresResueltos;
  private readonly alSuceder: (suceso: SucesoDeTipos) => void;
  private readonly tipos = new Map<number, TipoDeL>();
  private readonly tiposDeSimbolos = new Map<number, TipoDeL>();
  private readonly estructuras = new Map<string, TipoDeEstructura>([[PARTICULA.nombre, PARTICULA]]);
  private readonly nativas = new Map<number, NativaElegida>();
  private readonly errores: ErrorDeL[] = [];
  private readonly abiertas: FuncionAbierta[] = [];
  /** Dónde se declara cada estructura del programa, se haya llegado ya o no. */
  private readonly declaradas: ReadonlyMap<string, Tramo>;
  private declarando = '';
  private readonly parecido = buscadorDeParecidos();

  constructor({ texto, programa, nombres }: PorComprobar, alSuceder: (suceso: SucesoDeTipos) => void) {
    this.texto = texto;
    this.nombres = nombres;
    this.alSuceder = alSuceder;
    this.declaradas = new Map(
      programa.declaraciones
        .filter((declaracion) => declaracion.clase === 'estructura')
        .map(({ nombre, tramoNombre }) => [nombre, tramoNombre] as const)
        .reverse(),
    );
    for (const nombre of CONSTANTES_DEL_ANFITRION) this.apuntar(nombres.iniciales.get(nombre), nombre, NUM);
    for (const nombre of NATIVAS) {
      this.apuntar(nombres.iniciales.get(nombre), nombre, TIPO_DE_NATIVA[nombre]);
    }
  }

  comprobar({ declaraciones }: Programa): TiposComprobados {
    for (const declaracion of declaraciones) this.declaracion(declaracion);
    const { tipos, tiposDeSimbolos, estructuras, nativas, errores } = this;
    return { tipos, tiposDeSimbolos, estructuras, nativas, errores };
  }

  private error(error: ErrorDeL): void {
    this.errores.push(error);
    this.alSuceder({ tipo: 'error', error });
  }

  private apuntar(simbolo: number | undefined, nombre: string, deTipo: TipoDeL): void {
    if (simbolo === undefined) return;
    this.tiposDeSimbolos.set(simbolo, deTipo);
    this.alSuceder({ tipo: 'apunta', simbolo, nombre, deTipo });
  }

  // Los juicios

  private entrar({ id: nodo, tramo }: Nodo): void {
    this.alSuceder({ tipo: 'entra', nodo, tramo });
  }

  /** Aplica una regla a una expresión y apunta el tipo que sale. */
  private juzgar(regla: NombreDeRegla, nodo: Nodo, premisas: readonly Premisa[], tipo: TipoDeL): TipoDeL {
    this.tipos.set(nodo.id, tipo);
    this.asentar(regla, nodo, premisas, tipo);
    return tipo;
  }

  /** Aplica una regla a algo que no vale nada, como una sentencia. */
  private asentar(
    regla: NombreDeRegla,
    { id: nodo, tramo }: Nodo,
    premisas: readonly Premisa[],
    tipo: TipoDeL | null = null,
  ): void {
    this.alSuceder({ tipo: 'juicio', juicio: { regla, nodo, tramo, premisas, tipo } });
  }

  /** Un trozo del programa para citarlo en una frase, en una línea y sin pasarse de largo. */
  private cita({ tramo }: Nodo): string {
    const enLinea = trozoDe(this.texto, tramo).replace(/\s+/gu, ' ');
    const letras = Array.from(enLinea);
    return codigo(
      letras.length > LARGO_DE_CITA ? `${letras.slice(0, LARGO_DE_CITA - 1).join('')}…` : enLinea,
    );
  }

  private premisa(expresion: Expresion, recibido: TipoDeL, vale: boolean, esperado?: TipoDeL): Premisa {
    const pide = vale || esperado === undefined ? '' : `, y aquí va ${decir(esperado)}`;
    const texto = esErroneo(recibido)
      ? `${this.cita(expresion)} ya tiene un error`
      : `${this.cita(expresion)} es ${decir(recibido)}${pide}`;
    return { texto, nodo: expresion.id, seCumple: vale && !esErroneo(recibido) };
  }

  // Los tipos escritos

  private tipo(escrito: TipoSintactico): TipoDeL {
    const tipo =
      escrito.clase === 'tipo-con-nombre' ? this.tipoConNombre(escrito) : this.tipoFuncion(escrito);
    this.tipos.set(escrito.id, tipo);
    return tipo;
  }

  private tipoFuncion({ parametros, retorno }: TipoFuncion): TipoDeL {
    return {
      clase: 'funcion',
      parametros: parametros.map((parametro) => this.tipoDeDato(parametro, 'Un parámetro')),
      retorno: retorno === null ? NADA : this.tipo(retorno),
    };
  }

  /** El tipo de algo que guarda un valor. Todos valen menos `Nada`. */
  private tipoDeDato(escrito: TipoSintactico, que: string): TipoDeL {
    const tipo = this.tipo(escrito);
    if (!esPrimitivo(tipo, 'Nada')) return tipo;
    this.error(nadaNoEsUnTipoDeDato(que, escrito.tramo));
    return ERRONEO;
  }

  private tipoConNombre({ nombre, tramo }: TipoConNombre): TipoDeL {
    const conocido = TIPOS_PRIMITIVOS.get(nombre) ?? this.estructuras.get(nombre);
    if (conocido !== undefined) return conocido;
    const despues = this.declaradas.get(nombre);
    if (nombre === this.declarando) this.error(tipoDentroDeSi(nombre, tramo));
    else if (despues !== undefined) this.error(tipoDespues(nombre, despues, tramo));
    else this.error(tipoSinDeclarar(nombre, this.otroTipo(nombre), tramo));
    return ERRONEO;
  }

  private otroTipo(nombre: string): string | null {
    const traducido = enL(nombre);
    if (traducido !== null && TIPOS_PRIMITIVOS.has(traducido)) return traducido;
    return this.parecido(nombre, [...TIPOS_PRIMITIVOS.keys(), ...this.estructuras.keys()]);
  }

  // Las declaraciones

  private declaracion(declaracion: Declaracion): void {
    switch (declaracion.clase) {
      case 'estructura':
        this.estructura(declaracion);
        return;
      case 'ligadura':
        this.ligadura(declaracion);
        return;
      case 'funcion':
      case 'regla':
        this.funcionConNombre(declaracion);
    }
  }

  private estructura(declaracion: DeclaracionEstructura): void {
    const { nombre, tramoNombre } = declaracion;
    this.entrar(declaracion);
    this.declarando = nombre;
    const campos: CampoDeTipo[] = [];
    const vistos = new Map<string, Tramo>();
    for (const campo of declaracion.campos) {
      const tipo = this.tipoDeDato(campo.tipo, `El campo ${codigo(campo.nombre)}`);
      const primero = vistos.get(campo.nombre);
      if (primero === undefined) campos.push({ nombre: campo.nombre, tipo });
      else this.error(campoRepetido(campo.nombre, primero, campo.tramoNombre));
      vistos.set(campo.nombre, primero ?? campo.tramoNombre);
    }
    this.declarando = '';
    const repetida = TIPOS_PRIMITIVOS.has(nombre) || this.estructuras.has(nombre);
    if (repetida) {
      const primera = this.declaradas.get(nombre);
      const otra = primera === undefined || primera === tramoNombre ? null : primera;
      this.error(tipoRepetido(nombre, otra, tramoNombre));
    } else {
      this.estructuras.set(nombre, estructura(this.estructuras.size, nombre, campos));
    }
    const premisas = [
      ...campos.map(({ nombre: campo, tipo }) => ({
        texto: `${codigo(campo)} es ${decir(tipo)}`,
        nodo: null,
        seCumple: !esErroneo(tipo),
      })),
      { texto: 'ningún campo se repite', nodo: null, seCumple: campos.length === declaracion.campos.length },
      { texto: `no había otro tipo ${codigo(nombre)}`, nodo: null, seCumple: !repetida },
    ];
    this.asentar('registro', declaracion, premisas);
  }

  private funcionConNombre(declaracion: DeclaracionFuncion | DeclaracionRegla): void {
    const { id, nombre, tramoNombre, parametros, retorno } = declaracion;
    const esPrincipal = declaracion.clase === 'funcion' && nombre === 'principal';
    const tipo = this.funcion(declaracion, codigo(nombre), tramoNombre, esPrincipal);
    this.apuntar(this.nombres.declarados.get(id), nombre, tipo);
    if (declaracion.clase === 'regla' && !esDeRegla(tipo)) this.error(firmaDeRegla(nombre, tramoNombre));
    const promete = retorno !== null && !esPrimitivo(this.tipos.get(retorno.id) ?? ERRONEO, 'Nada');
    if (esPrincipal && (parametros.length > 0 || promete)) {
      this.error(firmaDePrincipal(tramoNombre));
    }
  }

  private funcion(
    funcion: FuncionConCuerpo,
    que: string,
    cabecera: Tramo,
    esPrincipal = false,
  ): TipoDeFuncion {
    this.entrar(funcion);
    const parametros = funcion.parametros.map((parametro) => this.parametro(parametro));
    const escrito = funcion.retorno === null ? NADA : this.tipo(funcion.retorno);
    // Si `principal` promete algo, lo que sobra es la promesa: no se le pide además que la cumpla.
    const retorno = esPrincipal && !esPrimitivo(escrito, 'Nada') ? ERRONEO : escrito;
    const abierta: FuncionAbierta = {
      retorno,
      cuerpo: funcion.cuerpo.tramo,
      esPrincipal,
      devuelveDeMas: false,
    };
    this.abiertas.push(abierta);
    this.bloque(funcion.cuerpo);
    this.abiertas.pop();
    // A la que devuelve algo sin haberlo dicho le falta el `->`. Quien la llama no tiene la culpa.
    const tipo: TipoDeFuncion = {
      clase: 'funcion',
      parametros,
      retorno: abierta.devuelveDeMas ? ERRONEO : retorno,
    };
    const devuelve = !esPrimitivo(retorno, 'Nada');
    const salida = devuelve ? salidaDe(funcion.cuerpo) : null;
    if (salida !== null && !esErroneo(retorno)) {
      this.error(faltaDevuelve(que, retorno, { tramo: cabecera, salida }));
    }
    const texto = devuelve ? `todos los caminos devuelven ${decir(retorno)}` : 'no promete devolver nada';
    this.juzgar('funcion', funcion, [{ texto, nodo: funcion.cuerpo.id, seCumple: salida === null }], tipo);
    return tipo;
  }

  private parametro({ id, nombre, tipo: escrito }: NombreConTipo): TipoDeL {
    const tipo = this.tipoDeDato(escrito, `El parámetro ${codigo(nombre)}`);
    this.apuntar(this.nombres.declarados.get(id), nombre, tipo);
    return tipo;
  }

  // Las sentencias

  private bloque({ sentencias }: Bloque): void {
    for (const sentencia of sentencias) this.sentencia(sentencia);
  }

  private sentencia(sentencia: Sentencia): void {
    switch (sentencia.clase) {
      case 'ligadura':
        this.ligadura(sentencia);
        return;
      case 'asignacion':
        this.asignacion(sentencia);
        return;
      case 'si':
        this.si(sentencia);
        return;
      case 'para':
        this.para(sentencia);
        return;
      case 'devuelve':
        this.devuelve(sentencia);
        return;
      case 'expresion':
        this.expresion(sentencia.expresion);
    }
  }

  private ligadura(ligadura: SentenciaLigadura): void {
    const { id, nombre, valor, mutable, tramoPalabra, tipo: escrito } = ligadura;
    this.entrar(ligadura);
    const delValor = this.valor(valor);
    const anotado = escrito === null ? null : this.tipoDeDato(escrito, codigo(nombre));
    const premisas = [
      anotado === null
        ? this.premisa(valor, delValor, true)
        : this.ajustar({ que: codigo(nombre), motivo: DE_ANOTACION }, anotado, valor, delValor),
    ];
    const tipo = anotado ?? delValor;
    if (mutable) {
      const soloDatos = !guardaFunciones(tipo);
      if (!soloDatos) this.error(varConFuncion(nombre, tipo, tramoPalabra));
      premisas.push({ texto: `${decir(tipo)} no guarda funciones`, nodo: null, seCumple: soloDatos });
    }
    this.apuntar(this.nombres.declarados.get(id), nombre, tipo);
    this.asentar(mutable ? 'variable' : 'ligadura', ligadura, premisas);
  }

  private asignacion(asignacion: SentenciaAsignacion): void {
    const { id, nombre, valor } = asignacion;
    this.entrar(asignacion);
    const delValor = this.valor(valor);
    const uso = this.nombres.usos.get(id);
    const esperado = uso?.clase === 'simbolo' ? this.tiposDeSimbolos.get(uso.simbolo) : undefined;
    const cambia = uso?.clase === 'simbolo' && this.nombres.simbolos.get(uso.simbolo)?.mutable === true;
    const sitio = { que: codigo(nombre), motivo: 'Una variable conserva el tipo con el que se declaró.' };
    const deVariable = {
      texto:
        esperado === undefined ? `${codigo(nombre)} no se conoce` : `${codigo(nombre)} es ${decir(esperado)}`,
      nodo: id,
      seCumple: esperado !== undefined,
    };
    // Si no se le puede dar otro valor ya hay un error, y de qué tipo sea el que se le da no importa.
    const premisas = [
      deVariable,
      this.ajustar(sitio, (cambia ? esperado : null) ?? ERRONEO, valor, delValor),
    ];
    this.asentar('asignacion', asignacion, premisas);
  }

  private si(si: SentenciaSi): void {
    this.entrar(si);
    const sitio = {
      que: 'La condición de un `si`',
      motivo: 'L no toma los números por verdades, así que la comparación se escribe.',
    };
    const premisa = this.exigir(sitio, BOOL, si.condicion);
    this.bloque(si.entonces);
    if (si.sino?.clase === 'bloque') this.bloque(si.sino);
    else if (si.sino !== null) this.si(si.sino);
    this.asentar('condicion', si, [premisa]);
  }

  private para(para: SentenciaPara): void {
    const { id, variable, desde, hasta, cuerpo } = para;
    this.entrar(para);
    const premisas = [
      this.exigir({ que: 'El principio de un rango', motivo: DE_RANGO }, ENT, desde),
      this.exigir({ que: 'El final de un rango', motivo: DE_RANGO }, ENT, hasta),
    ];
    this.apuntar(this.nombres.declarados.get(id), variable, ENT);
    this.bloque(cuerpo);
    this.asentar('bucle', para, premisas);
  }

  private devuelve(devuelve: SentenciaDevuelve): void {
    const { valor, tramo } = devuelve;
    this.entrar(devuelve);
    const abierta = this.abiertas.at(-1);
    const { retorno = ERRONEO } = abierta ?? {};
    const noPromete = esPrimitivo(retorno, 'Nada');
    const promesa = {
      texto: noPromete ? 'la función no devuelve nada' : `la función devuelve ${decir(retorno)}`,
      nodo: null,
      seCumple: noPromete === (valor === null),
    };
    if (valor === null) {
      if (!noPromete && !esErroneo(retorno)) this.error(devuelveVacio(retorno, tramo));
      this.asentar('devolucion', devuelve, [promesa]);
      return;
    }
    const recibido = this.expresion(valor);
    if (esPrimitivo(recibido, 'Nada')) {
      this.error(
        noPromete ? devuelveNada(this.queNoDevuelve(valor), tramo, valor.tramo) : this.sinValor(valor),
      );
    } else if (noPromete && !esErroneo(recibido)) {
      // Con una vez basta: lo que falta es el `->`, y está en un solo sitio.
      if (abierta?.devuelveDeMas === false) {
        this.error(devuelveDeMas(recibido, valor.tramo, abierta.esPrincipal ? null : abierta.cuerpo));
        abierta.devuelveDeMas = true;
      }
    } else if (!noPromete) {
      const sitio = { que: 'Lo que devuelve esta función', motivo: 'Lo dice su cabecera, detrás de `->`.' };
      this.ajustar(sitio, retorno, valor, recibido);
    }
    const encajan = !noPromete && encaja(retorno, recibido);
    this.asentar('devolucion', devuelve, [
      promesa,
      this.premisa(valor, recibido, encajan, noPromete ? undefined : retorno),
    ]);
  }

  // Las expresiones

  private queNoDevuelve(expresion: Expresion): string {
    return this.cita(expresion.clase === 'llamada' ? expresion.funcion : expresion);
  }

  private sinValor(expresion: Expresion): ErrorDeL {
    return sinValor(this.queNoDevuelve(expresion), expresion.tramo);
  }

  /** El tipo de una expresión que tiene que valer algo. */
  private valor(expresion: Expresion): TipoDeL {
    const tipo = this.expresion(expresion);
    if (!esPrimitivo(tipo, 'Nada')) return tipo;
    this.error(this.sinValor(expresion));
    return ERRONEO;
  }

  private ajustar(sitio: Sitio, esperado: TipoDeL, expresion: Expresion, recibido: TipoDeL): Premisa {
    const vale = encaja(esperado, recibido);
    if (!vale) this.error(noCoincide(sitio, { esperado, recibido }, expresion));
    return this.premisa(expresion, recibido, vale, esperado);
  }

  private exigir(sitio: Sitio, esperado: TipoDeL, expresion: Expresion): Premisa {
    return this.ajustar(sitio, esperado, expresion, this.valor(expresion));
  }

  private expresion(expresion: Expresion): TipoDeL {
    if (expresion.clase === 'funcion-anonima') {
      const { tramo, cuerpo, retorno } = expresion;
      const cabecera = unirTramos(tramo, retorno?.tramo ?? cuerpo.tramo);
      return this.funcion(expresion, 'Esta función', cabecera);
    }
    this.entrar(expresion);
    switch (expresion.clase) {
      case 'entero':
        return this.juzgar('entero', expresion, [], ENT);
      case 'real':
        return this.juzgar('real', expresion, [], NUM);
      case 'texto':
        return this.juzgar('texto', expresion, [], TEXTO);
      case 'bool':
        return this.juzgar('bool', expresion, [], BOOL);
      case 'identificador':
        return this.identificador(expresion);
      case 'unaria':
        return this.unaria(expresion);
      case 'binaria':
        return this.binaria(expresion);
      case 'llamada':
        return this.llamada(expresion);
      case 'campo':
        return this.campo(expresion);
      case 'literal-estructura':
        return this.estructuraNueva(expresion);
      case 'con':
        return this.copia(expresion);
    }
  }

  private identificador(expresion: ExpresionIdentificador): TipoDeL {
    const { id, nombre, tramo } = expresion;
    const uso = this.nombres.usos.get(id);
    if (uso?.clase === 'sobrecargada') this.error(sobrecargadaSuelta(uso.nombre, tramo));
    const tipo = uso?.clase === 'simbolo' ? (this.tiposDeSimbolos.get(uso.simbolo) ?? ERRONEO) : ERRONEO;
    const texto = esErroneo(tipo)
      ? `${codigo(nombre)} no tiene tipo`
      : `${codigo(nombre)} se declaró ${decir(tipo)}`;
    return this.juzgar('nombre', expresion, [{ texto, nodo: null, seCumple: !esErroneo(tipo) }], tipo);
  }

  private unaria(expresion: ExpresionUnaria): TipoDeL {
    const { operador, operando } = expresion;
    const recibido = this.valor(operando);
    if (operador === 'no') {
      const vale = encaja(BOOL, recibido);
      if (!vale) this.error(operandoDe('no', BOOL, recibido, operando));
      return this.juzgar('negacion', expresion, [this.premisa(operando, recibido, vale, BOOL)], BOOL);
    }
    const vale = esNumerico(recibido);
    if (!vale && !esErroneo(recibido)) this.error(signoDe(recibido, operando.tramo));
    return this.juzgar(
      'signo',
      expresion,
      [this.premisa(operando, recibido, vale)],
      vale ? recibido : ERRONEO,
    );
  }

  private binaria(expresion: ExpresionBinaria): TipoDeL {
    const { operador, tramoOperador, izquierdo, derecho } = expresion;
    const deIzquierdo = this.valor(izquierdo);
    const deDerecho = this.valor(derecho);
    const lados = { operador, tramoOperador, izquierdo, derecho, deIzquierdo, deDerecho };
    switch (operador) {
      case 'y':
      case 'o':
        return this.juzgar('logica', expresion, this.losDosDe(BOOL, lados), BOOL);
      case '++':
        return this.juzgar('union', expresion, this.losDosDe(TEXTO, lados), TEXTO);
      case '==':
      case '!=':
        return this.juzgar('igualdad', expresion, this.losDosIguales(lados, esComparable, noSeCompara), BOOL);
      case '<':
      case '<=':
      case '>':
      case '>=':
        return this.juzgar(
          'orden',
          expresion,
          this.losDosIguales(lados, esNumerico, operandosDeNumero),
          BOOL,
        );
      case '+':
      case '-':
      case '*':
      case '/':
      case '%': {
        const premisas = this.losDosIguales(lados, esNumerico, operandosDeNumero);
        const sale = premisas.every(({ seCumple }) => seCumple) ? deIzquierdo : ERRONEO;
        return this.juzgar('aritmetica', expresion, premisas, sale);
      }
    }
  }

  private losDosDe(esperado: TipoDeL, lados: Lados): readonly Premisa[] {
    const { operador, izquierdo, derecho, deIzquierdo, deDerecho } = lados;
    return [
      { expresion: izquierdo, recibido: deIzquierdo },
      { expresion: derecho, recibido: deDerecho },
    ].map(({ expresion, recibido }) => {
      const vale = encaja(esperado, recibido);
      if (!vale) this.error(operandoDe(operador, esperado, recibido, expresion));
      return this.premisa(expresion, recibido, vale, esperado);
    });
  }

  private losDosIguales(
    lados: Lados,
    admite: (tipo: TipoDeL) => boolean,
    queja: (lados: Lados) => ErrorDeL,
  ): readonly Premisa[] {
    const { izquierdo, derecho, deIzquierdo, deDerecho } = lados;
    const conocidos = !esErroneo(deIzquierdo) && !esErroneo(deDerecho);
    const iguales = encaja(deIzquierdo, deDerecho);
    if (conocidos && !(iguales && admite(deIzquierdo) && admite(deDerecho))) this.error(queja(lados));
    return [
      this.premisa(izquierdo, deIzquierdo, admite(deIzquierdo)),
      this.premisa(derecho, deDerecho, admite(deDerecho)),
      { texto: 'los dos lados son del mismo tipo', nodo: null, seCumple: conocidos && iguales },
    ];
  }

  private llamada(expresion: ExpresionLlamada): TipoDeL {
    const { id, funcion, argumentos, tramo } = expresion;
    const uso = funcion.clase === 'identificador' ? this.nombres.usos.get(funcion.id) : undefined;
    if (uso?.clase === 'sobrecargada') return this.sobrecarga(expresion, uso.nombre);
    const simbolo = uso === undefined ? undefined : this.nombres.simbolos.get(uso.simbolo);
    const nativa = simbolo?.origen === 'nativa' ? comoNativa(simbolo.nombre) : null;
    if (nativa !== null) this.nativas.set(id, nativa);
    const deFuncion = this.valor(funcion);
    const nombre = this.cita(funcion);
    if (deFuncion.clase !== 'funcion') {
      if (!esErroneo(deFuncion)) this.error(noEsFuncion(deFuncion, funcion, this.acabaLaLinea(funcion)));
      const premisas = [
        this.premisa(funcion, deFuncion, false),
        ...argumentos.map((argumento) => this.premisa(argumento, this.valor(argumento), true)),
      ];
      return this.juzgar('llamada', expresion, premisas, ERRONEO);
    }
    const { parametros, retorno } = deFuncion;
    const tantos = parametros.length === argumentos.length;
    const premisas = argumentos.map((argumento, lugar) => {
      const sitio = {
        que: `El argumento ${lugar + 1} de ${nombre}`,
        motivo: 'Cada argumento tiene que ser del tipo de su parámetro.',
      };
      // Si sobran o faltan argumentos no se sabe cuál va con cuál, y basta con decir eso.
      return this.exigir(sitio, tantos ? (parametros[lugar] ?? ERRONEO) : ERRONEO, argumento);
    });
    if (!tantos) {
      const cuantos = { esperados: parametros.length, recibidos: argumentos.length };
      const sugerencia =
        parametros.length === 0
          ? 'Deja los paréntesis vacíos.'
          : `Dale ${enumerar(parametros.map((parametro) => `un ${decir(parametro)}`))}.`;
      this.error(
        numeroDeArgumentos(nombre, cuantos, sugerencia, { inicio: funcion.tramo.fin, fin: tramo.fin }),
      );
    }
    const deLlamada = this.premisa(funcion, deFuncion, true);
    const enNumero = { texto: 'hay un argumento por parámetro', nodo: null, seCumple: tantos };
    return this.juzgar('llamada', expresion, [deLlamada, ...premisas, enNumero], retorno);
  }

  /** Si detrás de una expresión ya no hay nada más en su línea, quitando los comentarios. */
  private acabaLaLinea({ tramo }: Nodo): boolean {
    return /^[^\S\n\r]*(?:#[^\n\r]*)?[\n\r]/u.test(this.texto.slice(tramo.fin.indice));
  }

  private sobrecarga(expresion: ExpresionLlamada, nombre: Sobrecargada): TipoDeL {
    const { id, funcion, argumentos, tramo } = expresion;
    const { argumentos: esperados, versiones } = VERSIONES[nombre];
    const recibidos = argumentos.map((argumento) => ({ expresion: argumento, tipo: this.valor(argumento) }));
    const conocidos = recibidos.every(({ tipo }) => !esErroneo(tipo));
    const enNumero = recibidos.length === esperados;
    const elegida = versiones.find(({ parametro }) => recibidos.every(({ tipo }) => encaja(parametro, tipo)));
    const vale = enNumero && conocidos && elegida !== undefined;
    if (vale) this.nativas.set(id, elegida.nombre);
    if (!enNumero) {
      const forma = codigo(esperados === 1 ? `${nombre}(x)` : `${nombre}(a, b)`);
      const cuantos = { esperados, recibidos: recibidos.length };
      const parentesis = { inicio: funcion.tramo.fin, fin: tramo.fin };
      this.error(numeroDeArgumentos(codigo(nombre), cuantos, `Escribe ${forma}.`, parentesis));
    } else if (conocidos && elegida === undefined) {
      this.error(sinVersion(nombre, recibidos, tramo));
    }
    const premisas = [
      ...recibidos.map(({ expresion: argumento, tipo }) => this.premisa(argumento, tipo, true)),
      {
        texto: vale
          ? `la versión para ${decir(elegida.parametro)} es ${codigo(elegida.nombre)}`
          : `ninguna versión de ${codigo(nombre)} admite eso`,
        nodo: null,
        seCumple: vale,
      },
    ];
    const retorno = nombre === 'texto' ? TEXTO : vale ? elegida.retorno : ERRONEO;
    return this.juzgar('sobrecarga', expresion, premisas, retorno);
  }

  private campo(expresion: ExpresionCampo): TipoDeL {
    const { objeto, campo, tramoCampo } = expresion;
    const deObjeto = this.valor(objeto);
    const esEstructura = deObjeto.clase === 'estructura';
    const encontrado = esEstructura ? deObjeto.campos.find(({ nombre }) => nombre === campo) : undefined;
    if (esEstructura && encontrado === undefined) this.error(this.noTiene(deObjeto, campo, tramoCampo));
    if (!esEstructura && !esErroneo(deObjeto)) this.error(noTieneCampos('El punto', deObjeto, objeto.tramo));
    const tipo = encontrado?.tipo ?? ERRONEO;
    const texto =
      encontrado === undefined
        ? `no hay un campo ${codigo(campo)}`
        : `su campo ${codigo(campo)} es ${decir(tipo)}`;
    const premisas = [
      this.premisa(objeto, deObjeto, esEstructura),
      { texto, nodo: null, seCumple: encontrado !== undefined },
    ];
    return this.juzgar('campo', expresion, premisas, tipo);
  }

  private noTiene(deTipo: TipoDeEstructura, campo: string, tramo: Tramo): ErrorDeL {
    const nombres = deTipo.campos.map(({ nombre }) => nombre);
    return campoDesconocido(deTipo, campo, this.parecido(campo, nombres), tramo);
  }

  /** Los valores que se dan a los campos de una estructura, sea nueva o copiada. */
  private inicializadores(
    deTipo: TipoDeEstructura | null,
    campos: readonly Inicializador[],
  ): readonly Premisa[] {
    const vistos = new Map<string, Tramo>();
    return campos.map(({ nombre, tramoNombre, valor }) => {
      const recibido = this.valor(valor);
      const primero = vistos.get(nombre);
      if (primero !== undefined) this.error(campoRepetido(nombre, primero, tramoNombre));
      vistos.set(nombre, primero ?? tramoNombre);
      const declarado = deTipo?.campos.find((campo) => campo.nombre === nombre);
      if (deTipo === null) return this.premisa(valor, recibido, true);
      if (declarado === undefined) {
        this.error(this.noTiene(deTipo, nombre, tramoNombre));
        return { texto: `no hay un campo ${codigo(nombre)}`, nodo: valor.id, seCumple: false };
      }
      const sitio = { que: `El campo ${codigo(nombre)} de ${codigo(deTipo.nombre)}`, motivo: DE_CAMPO };
      return this.ajustar(sitio, declarado.tipo, valor, recibido);
    });
  }

  private estructuraNueva(expresion: ExpresionEstructura): TipoDeL {
    const { nombre, tramoNombre, campos } = expresion;
    const deTipo = this.estructuras.get(nombre) ?? null;
    if (deTipo === null) this.error(this.estructuraQueNoEsta(nombre, tramoNombre));
    const premisas = this.inicializadores(deTipo, campos);
    const dados = new Set(campos.map((campo) => campo.nombre));
    const faltan = deTipo?.campos.filter((campo) => !dados.has(campo.nombre)) ?? [];
    if (faltan.length > 0) this.error(faltanCampos(nombre, faltan, tramoNombre));
    const completa = {
      texto: 'están todos los campos',
      nodo: null,
      seCumple: deTipo !== null && faltan.length === 0,
    };
    return this.juzgar('estructura', expresion, [...premisas, completa], deTipo ?? ERRONEO);
  }

  private estructuraQueNoEsta(nombre: string, tramo: Tramo): ErrorDeL {
    const despues = this.declaradas.get(nombre);
    if (despues !== undefined) return tipoDespues(nombre, despues, tramo);
    return estructuraSinDeclarar(nombre, this.parecido(nombre, this.estructuras.keys()), tramo);
  }

  private copia(expresion: ExpresionCon): TipoDeL {
    const { base, campos } = expresion;
    const deBase = this.valor(base);
    const deTipo = deBase.clase === 'estructura' ? deBase : null;
    if (deTipo === null && !esErroneo(deBase)) this.error(noTieneCampos('`con`', deBase, base.tramo));
    const premisas = [this.premisa(base, deBase, deTipo !== null), ...this.inicializadores(deTipo, campos)];
    return this.juzgar('copia', expresion, premisas, deTipo ?? ERRONEO);
  }
}

/** Si una función se puede usar como regla. Lo que ya tiene un error no cuenta. */
function esDeRegla({ parametros, retorno }: TipoDeFuncion): boolean {
  const [particula = NADA, tiempo = NADA] = parametros;
  return (
    parametros.length === 2 &&
    encaja(PARTICULA, particula) &&
    encaja(NUM, tiempo) &&
    encaja(PARTICULA, retorno)
  );
}

export interface PorComprobar {
  readonly texto: string;
  readonly programa: Programa;
  readonly nombres: NombresResueltos;
}

export const comprobarTipos = (
  porComprobar: PorComprobar,
  alSuceder: (suceso: SucesoDeTipos) => void = () => undefined,
): TiposComprobados => new Comprobador(porComprobar, alSuceder).comprobar(porComprobar.programa);
