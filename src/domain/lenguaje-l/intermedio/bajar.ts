/** Pasa un programa de L del árbol a código de tres direcciones. */
import type { ProgramaComprobado } from '../analisis.ts';
import { funcionesDe } from '../arbol.ts';
import type {
  Bloque as BloqueDelArbol,
  Expresion,
  ExpresionBinaria,
  ExpresionLlamada,
  FuncionConCuerpo,
  Inicializador,
  Sentencia,
  SentenciaLigadura,
  SentenciaPara,
  SentenciaSi,
} from '../ast.ts';
import { sitioDe, type Sitio } from '../fallos.ts';
import { simboloDe } from '../memoria.ts';
import { operacionDe, operacionUnariaDe } from '../operaciones.ts';
import { buscar } from '../tablas.ts';
import {
  comoNativa,
  esPrimitivo,
  estructuraDe,
  lugarDeCampo,
  type TipoDeEstructura,
  type TipoDeL,
} from '../tipos.ts';
import {
  constante,
  enRegistro,
  type Bloque,
  type EstructuraIr,
  type Final,
  type FuncionIr,
  type Instruccion,
  type Operacion,
  type Operando,
  type ProgramaIr,
  type RegistroVirtual,
  type TipoDeRegistro,
} from './ir.ts';

/** El tipo de un registro para los valores de un tipo de L. */
export function tipoDeRegistro(tipo: TipoDeL): TipoDeRegistro {
  if (esPrimitivo(tipo, 'Ent')) return 'i64';
  if (esPrimitivo(tipo, 'Num')) return 'f64';
  return esPrimitivo(tipo, 'Bool') ? 'i1' : 'ptr';
}

interface PorHacer {
  readonly nodo: { readonly id: number; readonly tramo: { readonly inicio: Sitio } };
  readonly sitio?: Sitio;
  readonly datos?: readonly number[];
  /** El registro en el que se deja el resultado. Si no se dice, uno nuevo. */
  readonly destino?: number | undefined;
  readonly segura?: boolean;
}

/** Dónde está una variable: en un registro suyo, o en una celda cuya dirección está en un registro. */
interface VariableIr {
  readonly registro: number;
  readonly enCelda: boolean;
}

interface BloqueAbierto {
  readonly id: number;
  readonly nombre: string;
  readonly instrucciones: Instruccion[];
}

class TraductorDeFuncion {
  private readonly comprobado: ProgramaComprobado;
  private readonly conocidas: ReadonlyMap<number, number>;
  private readonly registros: RegistroVirtual[] = [];
  private readonly acabados: Bloque[] = [];
  private actual: BloqueAbierto | null;
  private instrucciones = 0;
  private bloques = 0;
  private readonly usados = new Map<string, number>();
  private readonly variables = new Map<number, VariableIr>();

  constructor(comprobado: ProgramaComprobado, conocidas: ReadonlyMap<number, number>) {
    this.comprobado = comprobado;
    this.conocidas = conocidas;
    this.actual = this.bloqueNuevo('entrada');
  }

  declaracion({ id, nombre, valor }: SentenciaLigadura): FuncionIr {
    const calculado = this.expresion(valor);
    this.terminar({ clase: 'devuelve', valor: calculado, nodo: id });
    return this.acabar(id, nombre, [], 0);
  }

  funcion(funcion: FuncionConCuerpo, niveles: number): FuncionIr {
    const { id, parametros, cuerpo } = funcion;
    const llegan = parametros.map((parametro) => {
      const { id: simbolo, nombre, capturada } = simboloDe(this.comprobado, parametro.id);
      const tipo = tipoDeRegistro(buscar(this.comprobado.tipos.tiposDeSimbolos, simbolo));
      const registro = this.registro(tipo, this.nuevoNombre(nombre));
      if (!capturada) this.variables.set(simbolo, { registro, enCelda: false });
      return { parametro, registro, capturada };
    });
    for (const { parametro, registro, capturada } of llegan) {
      if (capturada) this.declarar(parametro.id, enRegistro(registro), parametro);
    }
    this.sentencias(cuerpo);
    this.terminar({ clase: 'devuelve', valor: null, nodo: cuerpo.id });
    const { nombre } = buscar(this.comprobado.nombres.funciones, id);
    return this.acabar(
      id,
      nombre,
      llegan.map(({ registro }) => registro),
      niveles,
    );
  }

  private acabar(nodo: number, nombre: string, parametros: readonly number[], niveles: number): FuncionIr {
    const { registros, acabados: bloques } = this;
    return { nodo, nombre, parametros, enPila: {}, registros, bloques, niveles };
  }

  // Bloques y registros

  private nuevoNombre(nombre: string): string {
    const veces = (this.usados.get(nombre) ?? 0) + 1;
    this.usados.set(nombre, veces);
    return veces === 1 ? nombre : `${nombre}#${veces}`;
  }

  private registro(tipo: TipoDeRegistro, nombre = ''): number {
    return this.registros.push({ nombre, tipo, version: 0 }) - 1;
  }

  private bloqueNuevo(nombre: string): BloqueAbierto {
    this.bloques += 1;
    return { id: this.bloques - 1, nombre, instrucciones: [] };
  }

  private construccion(palabra: string): (parte: string) => BloqueAbierto {
    const veces = (this.usados.get(`${palabra}.`) ?? 0) + 1;
    this.usados.set(`${palabra}.`, veces);
    return (parte) => this.bloqueNuevo(`${palabra}.${veces}.${parte}`);
  }

  private terminar(final: Final): void {
    if (this.actual !== null) this.acabados.push({ ...this.actual, final });
    this.actual = null;
  }

  private saltar(a: BloqueAbierto, nodo: number): boolean {
    const llega = this.actual !== null;
    this.terminar({ clase: 'salta', a: a.id, nodo });
    return llega;
  }

  private poner(
    operacion: Operacion,
    destino: number | null,
    operandos: readonly Operando[],
    { nodo, sitio = nodo.tramo.inicio, datos = [], segura = false }: PorHacer,
  ): void {
    this.actual?.instrucciones.push({
      id: this.instrucciones,
      operacion,
      destino,
      operandos,
      datos,
      vienen: [],
      nodo: nodo.id,
      sitio: sitioDe(sitio),
      segura,
    });
    this.instrucciones += 1;
  }

  private calcular(
    operacion: Operacion,
    tipo: TipoDeRegistro,
    operandos: readonly Operando[],
    porHacer: PorHacer,
  ): Operando {
    const destino = porHacer.destino ?? this.registro(tipo);
    this.poner(operacion, destino, operandos, porHacer);
    return enRegistro(destino);
  }

  // Las variables

  /** Una variable nueva. Si la expresión de la que sale ya dejó el valor en su registro, no hay nada que copiar. */
  private declarar(declaracion: number, valor: Operando, nodo: PorHacer['nodo'], reservado?: number): void {
    const { id, nombre, capturada } = simboloDe(this.comprobado, declaracion);
    if (capturada) {
      const celda = this.registro('ptr', `${this.nuevoNombre(nombre)}.celda`);
      this.poner('celda', celda, [valor], { nodo });
      this.variables.set(id, { registro: celda, enCelda: true });
      return;
    }
    const registro = reservado ?? this.registroDe(declaracion);
    this.variables.set(id, { registro, enCelda: false });
    this.copiar(registro, valor, nodo);
  }

  private registroDe(declaracion: number): number {
    const { id, nombre } = simboloDe(this.comprobado, declaracion);
    const tipo = tipoDeRegistro(buscar(this.comprobado.tipos.tiposDeSimbolos, id));
    return this.registro(tipo, this.nuevoNombre(nombre));
  }

  private copiar(registro: number, valor: Operando, nodo: PorHacer['nodo']): void {
    if (valor.clase === 'registro' && valor.registro === registro) return;
    this.poner('copia', registro, [valor], { nodo });
  }

  /** La variable a la que se refiere un nodo, o la ranura de una del nivel superior. */
  private variableDe(nodo: Expresion | Sentencia): VariableIr | { readonly ranura: number } {
    const { usos, simbolos } = this.comprobado.nombres;
    const uso = buscar(usos, nodo.id);
    if (uso.clase === 'sobrecargada') throw new TypeError(`\`${uso.nombre}\` no es un valor.`);
    const { nombre, funcion, ranura } = buscar(simbolos, uso.simbolo);
    if (uso.captura !== null) {
      const celda = this.registro('ptr', `${this.nuevoNombre(nombre)}.celda`);
      this.poner('captura', celda, [], { nodo, datos: [uso.captura] });
      return { registro: celda, enCelda: true };
    }
    return funcion === null ? { ranura } : buscar(this.variables, uso.simbolo);
  }

  // Las sentencias

  private sentencias({ sentencias }: BloqueDelArbol): void {
    for (const sentencia of sentencias) {
      if (this.actual === null) return;
      this.sentencia(sentencia);
    }
  }

  private sentencia(sentencia: Sentencia): void {
    switch (sentencia.clase) {
      case 'ligadura': {
        const { id, valor } = sentencia;
        const { capturada } = simboloDe(this.comprobado, id);
        const registro = capturada ? undefined : this.registroDe(id);
        this.declarar(id, this.expresion(valor, registro), sentencia, registro);
        break;
      }
      case 'asignacion':
        this.asignar(sentencia, sentencia.valor);
        break;
      case 'expresion':
        this.expresion(sentencia.expresion);
        break;
      case 'devuelve': {
        const valor = sentencia.valor === null ? null : this.expresion(sentencia.valor);
        this.terminar({ clase: 'devuelve', valor, nodo: sentencia.id });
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

  private asignar(asignacion: Sentencia, escrito: Expresion): void {
    const { usos } = this.comprobado.nombres;
    const uso = buscar(usos, asignacion.id);
    const suya =
      uso.clase === 'simbolo' && uso.captura === null ? this.variables.get(uso.simbolo) : undefined;
    if (suya?.enCelda === false) {
      this.copiar(suya.registro, this.expresion(escrito, suya.registro), asignacion);
      return;
    }
    const valor = this.expresion(escrito);
    const variable = this.variableDe(asignacion);
    if ('ranura' in variable) throw new TypeError('Una variable del nivel superior no cambia.');
    this.poner('guarda', null, [enRegistro(variable.registro), valor], { nodo: asignacion });
  }

  private si({ id, condicion, entonces, sino }: SentenciaSi): void {
    const parte = this.construccion('si');
    const cierto = parte('cierto');
    const falso = sino === null ? null : parte('falso');
    const fin = parte('fin');
    const decide = this.expresion(condicion);
    this.terminar({ clase: 'si', condicion: decide, cierto: cierto.id, falso: (falso ?? fin).id, nodo: id });
    this.actual = cierto;
    this.sentencias(entonces);
    let sigue = this.saltar(fin, id);
    if (falso !== null && sino !== null) {
      this.actual = falso;
      if (sino.clase === 'si') this.si(sino);
      else this.sentencias(sino);
      sigue = this.saltar(fin, id) || sigue;
    }
    // Si ninguno de los dos lados llega al final, lo que venga detrás no se ejecuta nunca.
    if (sigue || falso === null) this.actual = fin;
  }

  private para(sentencia: SentenciaPara): void {
    const { id, variable, desde, hasta, cuerpo } = sentencia;
    const parte = this.construccion('para');
    const mira = parte('mira');
    const vuelta = parte('vuelta');
    const fin = parte('fin');
    const nodo = sentencia;
    const cuenta = this.registro('i64', this.nuevoNombre(`${variable}.cuenta`));
    this.copiar(cuenta, this.expresion(desde, cuenta), nodo);
    const limite = this.registro('i64', this.nuevoNombre(`${variable}.limite`));
    this.copiar(limite, this.expresion(hasta, limite), nodo);
    this.saltar(mira, id);

    this.actual = mira;
    const toca = this.calcular('MENOR_E', 'i1', [enRegistro(cuenta), enRegistro(limite)], { nodo });
    this.terminar({ clase: 'si', condicion: toca, cierto: vuelta.id, falso: fin.id, nodo: id });

    this.actual = vuelta;
    this.poner('gasta', null, [], { nodo });
    this.declarar(id, enRegistro(cuenta), nodo);
    this.sentencias(cuerpo);
    // Es menor que otro `Ent`, así que esta suma no falla nunca.
    this.poner('SUMA_E', cuenta, [enRegistro(cuenta), constante(1n)], { nodo, segura: true });
    this.saltar(mira, id);
    this.actual = fin;
  }

  // Las expresiones

  private tipoDe({ id }: Expresion): TipoDeL {
    return buscar(this.comprobado.tipos.tipos, id);
  }

  /** El operando con su valor. Con `destino`, una operación deja ahí su resultado; lo demás hay que copiarlo. */
  private expresion(expresion: Expresion, destino?: number): Operando {
    const nodo = expresion;
    switch (expresion.clase) {
      case 'entero':
      case 'real':
      case 'texto':
      case 'bool':
        return constante(expresion.valor);
      case 'identificador':
        return this.identificador(expresion, destino);
      case 'unaria': {
        const { operador, operando, tramoOperador } = expresion;
        const valor = this.expresion(operando);
        const suyo = this.tipoDe(operando);
        return this.calcular(operacionUnariaDe(operador, suyo), tipoDeRegistro(suyo), [valor], {
          nodo,
          sitio: tramoOperador.inicio,
          destino,
        });
      }
      case 'binaria':
        return this.binaria(expresion, destino);
      case 'llamada':
        return this.llamada(expresion, destino);
      case 'campo': {
        const objeto = this.expresion(expresion.objeto);
        const datos = [lugarDeCampo(estructuraDe(this.tipoDe(expresion.objeto)), expresion.campo)];
        return this.calcular('campo', tipoDeRegistro(this.tipoDe(expresion)), [objeto], {
          nodo,
          datos,
          destino,
        });
      }
      case 'literal-estructura': {
        const tipo = estructuraDe(this.tipoDe(expresion));
        const valores = this.campos(tipo, expresion.campos);
        const enOrden = tipo.campos.map((_, lugar) => buscar(valores, lugar));
        return this.calcular('estructura', 'ptr', enOrden, { nodo, datos: [tipo.numero], destino });
      }
      case 'con': {
        const base = this.expresion(expresion.base);
        const valores = this.campos(estructuraDe(this.tipoDe(expresion)), expresion.campos);
        const datos = Array.from(valores.keys());
        return this.calcular('con', 'ptr', [base, ...valores.values()], { nodo, datos, destino });
      }
      case 'funcion-anonima': {
        const { capturas } = buscar(this.comprobado.nombres.funciones, expresion.id);
        const celdas = capturas.map(({ simbolo, nombre, esLocal, indice }) => {
          if (esLocal) return enRegistro(buscar(this.variables, simbolo).registro);
          const celda = this.registro('ptr', `${this.nuevoNombre(nombre)}.celda`);
          this.poner('captura', celda, [], { nodo, datos: [indice] });
          return enRegistro(celda);
        });
        return this.calcular('clausura', 'ptr', celdas, { nodo, datos: [expresion.id], destino });
      }
    }
  }

  /** Los valores se calculan en el orden en que están escritos, que puede no ser el de los campos. */
  private campos(tipo: TipoDeEstructura, campos: readonly Inicializador[]): ReadonlyMap<number, Operando> {
    return new Map(
      campos.map(({ nombre, valor }) => [lugarDeCampo(tipo, nombre), this.expresion(valor)] as const),
    );
  }

  private identificador(
    expresion: Extract<Expresion, { readonly clase: 'identificador' }>,
    destino: number | undefined,
  ): Operando {
    const { usos, simbolos } = this.comprobado.nombres;
    const uso = buscar(usos, expresion.id);
    if (uso.clase === 'simbolo') {
      const { origen, nombre } = buscar(simbolos, uso.simbolo);
      const nativa = origen === 'nativa' ? comoNativa(nombre) : null;
      if (nativa !== null) return constante({ clase: 'nativa', nombre: nativa });
      const conocida = this.conocidas.get(uso.simbolo);
      if (conocida !== undefined)
        return constante({ clase: 'clausura', funcion: conocida, nombre, celdas: [] });
    }
    const variable = this.variableDe(expresion);
    const tipo = tipoDeRegistro(this.tipoDe(expresion));
    const nodo = expresion;
    if ('ranura' in variable) {
      return this.calcular('global', tipo, [], { nodo, datos: [variable.ranura], destino });
    }
    return variable.enCelda
      ? this.calcular('lee', tipo, [enRegistro(variable.registro)], { nodo, destino })
      : enRegistro(variable.registro);
  }

  private binaria(expresion: ExpresionBinaria, destino: number | undefined): Operando {
    const { id, operador, izquierdo, derecho, tramoOperador } = expresion;
    const nodo = expresion;
    if (operador === 'y' || operador === 'o') {
      const parte = this.construccion(operador);
      const derecha = parte('derecha');
      const fin = parte('fin');
      // La derecha puede leer la variable en la que se va a dejar el resultado, así que va a un registro nuevo.
      const decide = this.registro('i1');
      this.copiar(decide, this.expresion(izquierdo, decide), nodo);
      const [cierto, falso] = operador === 'y' ? [derecha, fin] : [fin, derecha];
      this.terminar({
        clase: 'si',
        condicion: enRegistro(decide),
        cierto: cierto.id,
        falso: falso.id,
        nodo: id,
      });
      this.actual = derecha;
      this.copiar(decide, this.expresion(derecho, decide), nodo);
      this.saltar(fin, id);
      this.actual = fin;
      return enRegistro(decide);
    }
    const a = this.expresion(izquierdo);
    const b = this.expresion(derecho);
    const sitio = tramoOperador.inicio;
    const { operacion, niega } = operacionDe(operador, this.tipoDe(izquierdo));
    const tipo = tipoDeRegistro(this.tipoDe(expresion));
    if (!niega) return this.calcular(operacion, tipo, [a, b], { nodo, sitio, destino });
    const iguales = this.calcular(operacion, tipo, [a, b], { nodo, sitio });
    return this.calcular('NO', tipo, [iguales], { nodo, sitio, destino });
  }

  private llamada(expresion: ExpresionLlamada, destino: number | undefined): Operando {
    const { id, funcion, argumentos, sitio } = expresion;
    const nodo = expresion;
    const tipo = this.tipoDe(expresion);
    const { nativas } = this.comprobado.tipos;
    const nativa = nativas.get(id);
    const { usos } = this.comprobado.nombres;
    const uso = funcion.clase === 'identificador' ? buscar(usos, funcion.id) : undefined;
    const conocida = uso?.clase === 'simbolo' ? this.conocidas.get(uso.simbolo) : undefined;
    const valor = nativa === undefined && conocida === undefined ? [this.expresion(funcion)] : [];
    const operandos = [...valor, ...argumentos.map((argumento) => this.expresion(argumento))];
    // `texto` de un texto es él mismo.
    if (nativa === 'texto_t') return operandos[0] ?? constante(null);
    const operacion = nativa ?? (conocida === undefined ? 'llama_valor' : 'llama');
    const datos = conocida === undefined ? [] : [conocida];
    if (!esPrimitivo(tipo, 'Nada')) {
      return this.calcular(operacion, tipoDeRegistro(tipo), operandos, { nodo, sitio, datos, destino });
    }
    this.poner(operacion, null, operandos, { nodo, sitio, datos });
    return constante(null);
  }
}

/** Todo el programa: cada función, y lo que calcula el valor de cada `sea` del nivel superior. */
export function bajar(comprobado: ProgramaComprobado): ProgramaIr {
  const { programa, tipos } = comprobado;
  const conocidas = new Map(
    programa.declaraciones
      .filter(({ clase }) => clase === 'funcion' || clase === 'regla')
      .map(({ id }) => [simboloDe(comprobado, id).id, id]),
  );
  const traductor = (): TraductorDeFuncion => new TraductorDeFuncion(comprobado, conocidas);
  const funciones = new Map<number, FuncionIr>();
  for (const declaracion of programa.declaraciones) {
    if (declaracion.clase !== 'ligadura') continue;
    funciones.set(declaracion.id, traductor().declaracion(declaracion));
  }
  for (const [id, { nodo, niveles }] of funcionesDe(programa)) {
    funciones.set(id, traductor().funcion(nodo, niveles));
  }
  const estructuras = Array.from(tipos.estructuras.values(), ({ numero, nombre, campos }): EstructuraIr => ({
    numero,
    nombre,
    campos: campos.map((campo) => ({ nombre: campo.nombre, tipo: tipoDeRegistro(campo.tipo) })),
  }));
  return { funciones, estructuras };
}
