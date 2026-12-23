import type { Nodo } from './arbol.ts';
import type { Aviso, Resolutor, Simbolo } from './nombres.ts';
import {
  BOOL,
  DATOS,
  DE_L,
  encaja,
  ENT,
  ERROR,
  escribe,
  guardaFunciones,
  NADA,
  NUM,
  OPERADORES,
  PARTICULA,
  TEXTO,
  VERSIONES,
  type Tipo,
} from './tipos.ts';

// region: devuelve
/** Si por ahí no se puede salir sin haber devuelto algo. */
export function devuelve({ clase, hijos }: Nodo): boolean {
  if (clase === 'devuelve') return true;
  if (clase === 'bloque') return hijos.some(devuelve);
  if (clase !== 'si') return false;
  const [, entonces, sino] = hijos;
  if (entonces === undefined || sino === undefined) return false;
  return devuelve(entonces) && devuelve(sino);
}
// endregion

export class Comprobador {
  readonly tipos = new Map<Nodo, Tipo>();
  /** Γ, el tipo de cada variable. */
  readonly gamma = new Map<Simbolo, Tipo>();
  readonly versiones = new Map<Nodo, string>();
  readonly avisos: Aviso[] = [];
  private readonly estructuras = new Map([['Particula', PARTICULA]]);
  private readonly nombres: Resolutor;
  private promesa: Tipo = NADA;
  constructor(nombres: Resolutor) {
    this.nombres = nombres;
  }

  // region: avisa
  /** Apunta un error. Lo que ha fallado se queda con el tipo `ERROR`. */
  private avisa({ sitio }: Nodo, mensaje: string): Tipo {
    this.avisos.push({ sitio, mensaje });
    return ERROR;
  }
  // endregion

  // region: expresion
  /** El tipo de una expresión. Lo apunta en el árbol y lo devuelve. */
  expresion(nodo: Nodo): Tipo {
    const tipo = this.regla(nodo);
    this.tipos.set(nodo, tipo);
    return tipo;
  }
  private regla(nodo: Nodo): Tipo {
    switch (nodo.clase) {
      case 'entero':
        return ENT;
      case 'real':
        return NUM;
      case 'texto':
        return TEXTO;
      case 'bool':
        return BOOL;
      case 'nombre':
        return this.nombre(nodo);
      case 'unaria':
        return this.unaria(nodo);
      case 'binaria':
        return this.binaria(nodo);
      case 'llamada':
        return this.llamada(nodo);
      case 'campo':
        return this.campo(nodo);
      case 'estructura':
        return this.nueva(nodo);
      case 'copia':
        return this.copia(nodo);
      default:
        return this.funcion(nodo);
    }
  }
  // endregion

  // region: valor
  /** El tipo de algo que tiene que valer algo. */
  private valor(nodo: Nodo): Tipo {
    const tipo = this.expresion(nodo);
    return tipo === NADA
      ? this.avisa(nodo, 'esto no devuelve nada, y hace falta un valor')
      : tipo;
  }
  /** Lo mismo, y además tiene que ser de un tipo. */
  private exige(nodo: Nodo, pide: Tipo, que: string): void {
    const hay = this.valor(nodo);
    if (!encaja(pide, hay))
      this.avisa(
        nodo,
        `${que} es ${escribe(pide)}, y hay ${escribe(hay)}`,
      );
  }
  // endregion

  // region: nombre
  private nombre(nodo: Nodo): Tipo {
    const simbolo = this.nombres.usos.get(nodo);
    if (simbolo === undefined) return ERROR; // ya se ha avisado
    const suelta = simbolo.clase === 'de L' && VERSIONES.has(nodo.texto);
    if (suelta)
      return this.avisa(nodo, `«${nodo.texto}» solo se puede llamar`);
    const deL = simbolo.clase === 'de L' ? DE_L.get(nodo.texto) : null;
    return deL ?? this.gamma.get(simbolo) ?? ERROR;
  }
  // endregion

  // region: binaria
  private binaria(nodo: Nodo): Tipo {
    const [a = ERROR, b = ERROR] = nodo.hijos.map((h) => this.valor(h));
    const { admite, sale } = OPERADORES.get(nodo.texto) ?? {
      admite: [],
      sale: ERROR,
    };
    const vale = (t: Tipo) => admite.some((uno) => encaja(uno, t));
    const bien = encaja(a, b) && vale(a) && vale(b);
    if (!bien)
      this.avisa(
        nodo,
        `«${nodo.texto}» no puede con ${escribe(a)} y ${escribe(b)}`,
      );
    if (sale !== 'lo mismo') return sale;
    return bien ? a : ERROR;
  }
  // endregion

  private unaria(nodo: Nodo): Tipo {
    const [a = ERROR] = nodo.hijos.map((h) => this.valor(h));
    const admite = nodo.texto === 'no' ? [BOOL] : [ENT, NUM];
    if (admite.some((uno) => encaja(uno, a)))
      return nodo.texto === 'no' ? BOOL : a;
    this.avisa(nodo, `«${nodo.texto}» no puede con ${escribe(a)}`);
    return nodo.texto === 'no' ? BOOL : ERROR;
  }

  // region: llamada
  private llamada(nodo: Nodo): Tipo {
    const [llamado, ...argumentos] = nodo.hijos;
    if (llamado === undefined) return ERROR;
    const simbolo = this.nombres.usos.get(llamado);
    const versiones = VERSIONES.get(llamado.texto);
    if (simbolo?.clase === 'de L' && versiones !== undefined)
      return this.elige(nodo, llamado.texto, versiones, argumentos);
    const fn = this.valor(llamado);
    if (fn.clase !== 'fn') {
      for (const argumento of argumentos) this.valor(argumento);
      if (fn.clase === 'error') return ERROR;
      return this.avisa(llamado, `${escribe(fn)} no es una función`);
    }
    const { parametros, retorno } = fn;
    const cuadran = parametros.length === argumentos.length;
    if (!cuadran)
      this.avisa(
        nodo,
        `argumentos: pide ${parametros.length} y hay ${argumentos.length}`,
      );
    argumentos.forEach((argumento, i) => {
      const pide = (cuadran ? parametros[i] : null) ?? ERROR;
      this.exige(argumento, pide, `el argumento ${i + 1}`);
    });
    return retorno;
  }
  // endregion

  // region: elige
  /** Entre varias versiones, la que pide justo lo que se le da. */
  private elige(
    nodo: Nodo,
    nombre: string,
    versiones: { nombre: string; pide: Tipo[]; da: Tipo }[],
    argumentos: Nodo[],
  ): Tipo {
    const dan = argumentos.map((argumento) => this.valor(argumento));
    if (dan.includes(ERROR)) return nombre === 'texto' ? TEXTO : ERROR;
    const version = versiones.find(
      ({ pide }) =>
        pide.length === dan.length &&
        pide.every((tipo, i) => encaja(tipo, dan[i] ?? NADA)),
    );
    if (version === undefined) {
      const tipos = dan.map(escribe).join(', ');
      return this.avisa(nodo, `no hay un «${nombre}» para (${tipos})`);
    }
    this.versiones.set(nodo, version.nombre);
    return version.da;
  }
  // endregion

  private campo(nodo: Nodo): Tipo {
    const [de = ERROR] = nodo.hijos.map((h) => this.valor(h));
    if (de.clase === 'error') return ERROR;
    const tipo =
      de.clase === 'estructura' ? de.campos.get(nodo.texto) : undefined;
    return (
      tipo ??
      this.avisa(nodo, `${escribe(de)} no tiene un campo «${nodo.texto}»`)
    );
  }

  /** Los `campo: valor` que van entre llaves, en una nueva o una copia. */
  private iniciales(de: Tipo, nodos: Nodo[]): Set<string> {
    const vistos = new Set<string>();
    for (const inicial of nodos) {
      const [valor] = inicial.hijos;
      if (valor === undefined) continue;
      const campo = inicial.texto;
      const pide =
        de.clase === 'estructura' ? de.campos.get(campo) : ERROR;
      if (pide === undefined)
        this.avisa(inicial, `${escribe(de)} no tiene un campo «${campo}»`);
      if (vistos.has(campo))
        this.avisa(inicial, `el campo «${campo}» está repetido`);
      vistos.add(campo);
      this.exige(valor, pide ?? ERROR, `el campo «${campo}»`);
    }
    return vistos;
  }

  private nueva(nodo: Nodo): Tipo {
    const de =
      this.estructuras.get(nodo.texto) ??
      this.avisa(nodo, `no hay una estructura «${nodo.texto}»`);
    const vistos = this.iniciales(de, nodo.hijos);
    if (de.clase !== 'estructura') return ERROR;
    const faltan = [...de.campos.keys()].filter((c) => !vistos.has(c));
    if (faltan.length > 0)
      this.avisa(nodo, `faltan campos: ${faltan.join(', ')}`);
    return de;
  }

  private copia(nodo: Nodo): Tipo {
    const [base, ...iniciales] = nodo.hijos;
    if (base === undefined) return ERROR;
    let de = this.valor(base);
    if (de.clase !== 'estructura' && de.clase !== 'error')
      de = this.avisa(
        nodo,
        `«con» copia estructuras, y hay ${escribe(de)}`,
      );
    this.iniciales(de, iniciales);
    return de;
  }

  // region: funcion
  private funcion(nodo: Nodo): Tipo {
    const parametros: Tipo[] = [];
    let retorno = NADA;
    for (const hijo of nodo.hijos) {
      const [escrito] = hijo.hijos;
      if (escrito === undefined || hijo.clase === 'bloque') continue;
      if (hijo.clase === 'retorno') retorno = this.tipo(escrito);
      if (hijo.clase !== 'parametro') continue;
      const tipo = this.deDato(escrito);
      parametros.push(tipo);
      this.apunta(hijo, tipo);
    }
    const cuerpo = nodo.hijos.at(-1);
    if (cuerpo?.clase === 'bloque') this.cuerpo(nodo, cuerpo, retorno);
    return { clase: 'fn', parametros, retorno };
  }
  private cuerpo(nodo: Nodo, cuerpo: Nodo, retorno: Tipo): void {
    const deFuera = this.promesa;
    this.promesa = retorno;
    this.sentencias(cuerpo);
    this.promesa = deFuera;
    if (retorno !== NADA && !devuelve(cuerpo))
      this.avisa(
        nodo,
        `hay un camino que no devuelve ningún ${escribe(retorno)}`,
      );
  }
  // endregion

  private apunta(nodo: Nodo, tipo: Tipo): void {
    const simbolo = this.nombres.declarados.get(nodo);
    if (simbolo !== undefined) this.gamma.set(simbolo, tipo);
  }

  /** El tipo que está escrito en el programa. */
  private tipo(nodo: Nodo): Tipo {
    if (nodo.texto !== 'fn')
      return (
        DATOS.get(nodo.texto) ??
        this.estructuras.get(nodo.texto) ??
        this.avisa(nodo, `no hay un tipo «${nodo.texto}»`)
      );
    const ultimo = nodo.hijos.at(-1);
    const [retorno] = ultimo?.clase === 'retorno' ? ultimo.hijos : [];
    return {
      clase: 'fn',
      parametros: nodo.hijos
        .filter(({ clase }) => clase !== 'retorno')
        .map((parametro) => this.deDato(parametro)),
      retorno: retorno === undefined ? NADA : this.tipo(retorno),
    };
  }
  private deDato(nodo: Nodo): Tipo {
    const tipo = this.tipo(nodo);
    return tipo === NADA
      ? this.avisa(nodo, 'no se puede guardar un Nada')
      : tipo;
  }

  private sentencias({ hijos }: Nodo): void {
    for (const hijo of hijos) this.sentencia(hijo);
  }

  // region: sentencia
  private sentencia(nodo: Nodo): void {
    const [primero, segundo, tercero] = nodo.hijos;
    switch (nodo.clase) {
      case 'sea':
      case 'var':
        return this.ligadura(nodo);
      case 'asigna': {
        const simbolo = this.nombres.usos.get(nodo);
        const hay = simbolo?.clase === 'var' && this.gamma.get(simbolo);
        if (primero) this.exige(primero, hay || ERROR, `«${nodo.texto}»`);
        return;
      }
      case 'si':
        if (primero) this.exige(primero, BOOL, 'la condición');
        if (segundo) this.sentencias(segundo);
        if (tercero?.clase === 'si') this.sentencia(tercero);
        else if (tercero) this.sentencias(tercero);
        return;
      case 'para':
        if (primero) this.exige(primero, ENT, 'el principio');
        if (segundo) this.exige(segundo, ENT, 'el final');
        this.apunta(nodo, ENT);
        if (tercero) this.sentencias(tercero);
        return;
      case 'devuelve':
        return this.sale(nodo, primero);
      default:
        this.expresion(nodo);
    }
  }
  // endregion

  // region: ligadura
  private ligadura(nodo: Nodo): void {
    const valor = nodo.hijos.at(-1);
    const [escrito] = nodo.hijos.length === 2 ? nodo.hijos : [];
    if (valor === undefined) return;
    const pide = escrito && this.deDato(escrito);
    if (pide) this.exige(valor, pide, `«${nodo.texto}»`);
    const tipo = pide ?? this.valor(valor);
    if (nodo.clase === 'var' && guardaFunciones(tipo))
      this.avisa(nodo, `una «var» no puede guardar ${escribe(tipo)}`);
    this.apunta(nodo, tipo);
  }
  // endregion

  // region: sale
  private sale(nodo: Nodo, valor: Nodo | undefined): void {
    if (valor !== undefined) {
      if (this.promesa !== NADA)
        this.exige(valor, this.promesa, 'lo que se devuelve');
      else if (this.valor(valor) !== ERROR)
        this.avisa(nodo, 'esta función no dice que devuelva nada');
    } else if (this.promesa !== NADA)
      this.avisa(
        nodo,
        `falta el ${escribe(this.promesa)} que se devuelve`,
      );
  }
  // endregion

  programa(declaraciones: Nodo[]): void {
    for (const nodo of declaraciones) {
      if (nodo.clase === 'estructura') this.estructura(nodo);
      else if (nodo.clase === 'sea') this.ligadura(nodo);
      else {
        const tipo = this.funcion(nodo);
        this.tipos.set(nodo, tipo);
        this.apunta(nodo, tipo);
        this.firma(nodo, tipo);
      }
    }
  }

  /** `principal` y las reglas las llama el anfitrión, con lo que él da. */
  private firma({ clase, texto, ...nodo }: Nodo, tipo: Tipo): void {
    const donde = { clase, texto, ...nodo };
    const pide: Tipo = { clase: 'fn', parametros: [], retorno: NADA };
    const dosDeRegla = {
      parametros: [PARTICULA, NUM],
      retorno: PARTICULA,
    };
    if (clase === 'fn' && texto === 'principal' && !encaja(pide, tipo))
      this.avisa(donde, '«principal» no recibe ni devuelve nada');
    if (clase === 'regla' && !encaja({ clase: 'fn', ...dosDeRegla }, tipo))
      this.avisa(donde, 'una regla es fn(Particula, Num) -> Particula');
  }

  private estructura(nodo: Nodo): void {
    const { texto: nombre, hijos } = nodo;
    const campos = new Map<string, Tipo>();
    for (const campo of hijos) {
      const [escrito] = campo.hijos;
      if (campos.has(campo.texto))
        this.avisa(campo, `el campo «${campo.texto}» está repetido`);
      if (escrito) campos.set(campo.texto, this.deDato(escrito));
    }
    if (DATOS.has(nombre) || this.estructuras.has(nombre))
      this.avisa(nodo, `ya hay un tipo «${nombre}»`);
    else
      this.estructuras.set(nombre, {
        clase: 'estructura',
        nombre,
        campos,
      });
  }
}
