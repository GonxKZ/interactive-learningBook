/**
 * Los huecos de una plantilla y lo que se pone en ellos.
 *
 * Un hueco es un parámetro de plantilla: `T`, `N`, `Ts...`, o el que inventa el compilador por cada `auto`.
 * Se rellena con un tipo, con un número o, si es un paquete, con una lista. Rellenar no es copiar texto:
 * el tipo se vuelve a construir capa a capa, y por eso `T&&` con `T = int&` da `int&`, y `T*` con
 * `T = int&` no da nada.
 */
import { calificar, cvDe, escribirTipo, esVoid, fundamental, sinCv } from './tipos.ts';
import { ajustarParametro, arrayDe, funcionQue, miembroDe, punteroA, referenciaA } from './tipos.ts';
import type { Construido, ParametroDeTipo, Prohibicion, Tipo } from './tipos.ts';

export interface Hueco {
  /** «T». Los que inventa el compilador se llaman «auto», o «auto₁», «auto₂»… si hay varios. */
  readonly nombre: string;
  readonly forma: 'tipo' | 'valor';
  /** De qué tipo es, si es un valor: «int», «std::size_t». */
  readonly tipo: string | null;
  readonly paquete: boolean;
  /** Es de la clase y no del constructor: `T&&` no es entonces una referencia de reenvío. */
  readonly deClase: boolean;
  /** Lo que vale si nadie dice otra cosa, tal como se escribió. */
  readonly porDefecto: string | null;
}

export type Valor =
  | { readonly clase: 'tipo'; readonly tipo: Tipo }
  | { readonly clase: 'numero'; readonly numero: number }
  | { readonly clase: 'lista'; readonly valores: readonly Valor[] };

export type Valores = ReadonlyMap<string, Valor>;

export const deTipo = (tipo: Tipo): Valor => ({ clase: 'tipo', tipo });

export function escribirValor(valor: Valor): string {
  switch (valor.clase) {
    case 'tipo':
      return escribirTipo(valor.tipo);
    case 'numero':
      return String(valor.numero);
    case 'lista':
      return `<${valor.valores.map(escribirValor).join(', ')}>`;
  }
}

export const mismoValor = (uno: Valor, otro: Valor): boolean =>
  uno.clase === otro.clase && escribirValor(uno) === escribirValor(otro);

// ─── Nombres con argumentos ─────────────────────────────────────────────────────────────────────

export interface Desglose {
  /** «std::pair». */
  readonly plantilla: string;
  /** «int» y «T*», tal como se escribieron. */
  readonly argumentos: readonly string[];
  /** Lo que sigue a los ángulos: «::tipo». */
  readonly resto: string;
}

/** Parte `std::pair<int, T*>` en la plantilla y sus argumentos, o `null` si el nombre no lleva ninguno. */
export function desglosar(nombre: string): Desglose | null {
  const abre = nombre.indexOf('<');
  if (abre === -1) return null;
  const argumentos: string[] = [];
  let profundidad = 0;
  let desde = abre + 1;
  for (let posicion = abre + 1; posicion < nombre.length; posicion += 1) {
    const letra = nombre[posicion] ?? '';
    if (profundidad === 0 && (letra === ',' || letra === '>')) {
      const argumento = nombre.slice(desde, posicion).trim();
      if (argumento !== '') argumentos.push(argumento);
      desde = posicion + 1;
      if (letra === '>') return { plantilla: nombre.slice(0, abre), argumentos, resto: nombre.slice(desde) };
    } else if ('<([{'.includes(letra)) profundidad += 1;
    else if ('>)]}'.includes(letra)) profundidad -= 1;
  }
  return null;
}

/** Lee un argumento de plantilla: un tipo o un número. `null` si no es ninguna de las dos cosas. */
export type LeerArgumento = (texto: string) => Valor | null;

const palabras = (texto: string): readonly string[] => texto.match(/[\p{L}_][\p{L}\p{N}_]*/gu) ?? [];

/** ¿Nombra el texto alguno de estos huecos? */
export const nombraAlguno = (texto: string, huecos: ReadonlySet<string>): boolean =>
  palabras(texto).some((palabra) => huecos.has(palabra));

/** Los huecos que aparecen en un tipo, estén o no en un sitio del que se pueda deducir algo. */
export function huecosDe(tipo: Tipo, huecos: ReadonlySet<string>): ReadonlySet<string> {
  const suyos = new Set<string>();
  const delTexto = (texto: string): void => {
    for (const palabra of palabras(texto)) if (huecos.has(palabra)) suyos.add(palabra);
  };
  const mirar = (uno: Tipo): void => {
    switch (uno.clase) {
      case 'fundamental':
        return;
      case 'parametro':
        if (huecos.has(uno.nombre)) suyos.add(uno.nombre);
        return;
      case 'nombrado':
        delTexto(uno.nombre);
        return;
      case 'expresion':
        delTexto(uno.texto);
        return;
      case 'marcador':
        if (uno.concepto !== null) delTexto(uno.concepto);
        return;
      case 'puntero':
      case 'referencia':
        mirar(uno.a);
        return;
      case 'miembro':
        delTexto(uno.de);
        mirar(uno.a);
        return;
      case 'array':
        if (typeof uno.limite === 'string') delTexto(uno.limite);
        mirar(uno.de);
        return;
      case 'funcion':
        for (const parametro of uno.parametros) mirar(parametro.tipo);
        if (uno.devuelve !== null) mirar(uno.devuelve);
        delTexto(uno.noexcept);
    }
  };
  mirar(tipo);
  return suyos;
}

// ─── Poner los valores ──────────────────────────────────────────────────────────────────────────

/** Lo que sabe el resto del laboratorio y aquí hace falta para acabar de escribir un nombre. */
export interface Biblioteca {
  readonly leerArgumento: LeerArgumento;
  /** Qué tipo es `typename Id<int>::tipo` o `std::decay_t<int&>`, con todos los argumentos ya puestos. */
  readonly resolver: (nombre: string) => Construido | null;
  /** Qué tipo es `decltype(x)`, si ya se puede saber. */
  readonly calcular?: (texto: string) => Tipo | null;
}

class Imposible extends Error {
  readonly prohibicion: Prohibicion;
  constructor(prohibicion: Prohibicion) {
    super(prohibicion.mensaje);
    this.name = 'Imposible';
    this.prohibicion = prohibicion;
  }
}

function exigir(construido: Construido): Tipo {
  if (construido.ok) return construido.tipo;
  throw new Imposible(construido.prohibicion);
}

const imposible = (mensaje: string, regla: string): Imposible => new Imposible({ mensaje, regla });

const REGLA = '[temp.deduct.general] ¶11';

/** Rellena los huecos de un tipo. Falla si el resultado no puede existir: un puntero a una referencia. */
export function rellenar(tipo: Tipo, valores: Valores, biblioteca: Biblioteca): Construido {
  try {
    return { ok: true, tipo: new Relleno(valores, biblioteca).tipo(tipo) };
  } catch (error) {
    if (error instanceof Imposible) return { ok: false, prohibicion: error.prohibicion };
    throw error;
  }
}

class Relleno {
  private readonly valores: Valores;
  private readonly biblioteca: Biblioteca;
  constructor(valores: Valores, biblioteca: Biblioteca) {
    this.valores = valores;
    this.biblioteca = biblioteca;
  }

  tipo(tipo: Tipo): Tipo {
    switch (tipo.clase) {
      case 'fundamental':
      case 'marcador':
        return tipo;
      case 'parametro': {
        const valor = this.valores.get(tipo.nombre);
        if (valor === undefined) return tipo;
        if (valor.clase !== 'tipo')
          throw imposible(
            valor.clase === 'lista'
              ? `\`${tipo.nombre}\` es una lista de tipos: para usarla hay que repartirla con \`...\`.`
              : `\`${tipo.nombre}\` es un número, y aquí va un tipo.`,
            REGLA,
          );
        return calificar(valor.tipo, tipo.cv);
      }
      case 'nombrado':
        return calificar(this.nombre(tipo.nombre) ?? sinCv(tipo), tipo.cv);
      case 'expresion': {
        const suyo = this.biblioteca.calcular?.(tipo.texto) ?? null;
        return suyo === null ? tipo : calificar(suyo, tipo.cv);
      }
      case 'puntero':
        return exigir(punteroA(this.tipo(tipo.a), tipo.cv, 'cpp'));
      case 'referencia':
        return exigir(referenciaA(this.tipo(tipo.a), tipo.valor, 'cpp'));
      case 'miembro':
        return exigir(miembroDe(this.clase(tipo.de), this.tipo(tipo.a), tipo.cv, 'cpp'));
      case 'array': {
        const limite = typeof tipo.limite === 'string' ? this.limite(tipo.limite) : tipo.limite;
        return exigir(arrayDe(this.tipo(tipo.de), limite, 'cpp'));
      }
      case 'funcion':
        return exigir(
          funcionQue(
            {
              ...tipo,
              parametros: tipo.parametros.flatMap((uno) => this.parametro(uno)),
              devuelve: tipo.devuelve === null ? null : this.tipo(tipo.devuelve),
            },
            'cpp',
          ),
        );
    }
  }

  private parametro(parametro: ParametroDeTipo): readonly ParametroDeTipo[] {
    if (parametro.paquete) {
      const repartido = this.repartir(parametro);
      if (repartido !== null) return repartido;
    }
    const tipo = this.tipo(parametro.tipo);
    if (esVoid(tipo))
      throw imposible('No hay parámetros de tipo `void`: no habría nada que recibir.', '[dcl.fct] ¶4');
    return [ajustarParametro(calificar(tipo, parametro.cvPropio), parametro.paquete)];
  }

  /** Un parámetro por cada elemento del paquete que nombra, o `null` si aún no se sabe cuántos hay. */
  private repartir(parametro: ParametroDeTipo): readonly ParametroDeTipo[] | null {
    const listas = [...this.valores].filter(
      ([nombre, valor]) => valor.clase === 'lista' && huecosDe(parametro.tipo, new Set([nombre])).has(nombre),
    );
    const largos = new Set(listas.map(([, valor]) => (valor.clase === 'lista' ? valor.valores.length : 0)));
    const [largo] = largos;
    if (largo === undefined) return null;
    if (largos.size > 1)
      throw imposible(
        'Los paquetes que se reparten juntos tienen que ser igual de largos.',
        '[temp.variadic] ¶7',
      );
    return Array.from({ length: largo }, (_, posicion) => {
      const uno = new Map(this.valores);
      for (const [nombre, valor] of listas) {
        const suyo = valor.clase === 'lista' ? valor.valores[posicion] : undefined;
        if (suyo !== undefined) uno.set(nombre, suyo);
      }
      return new Relleno(uno, this.biblioteca).parametro({ ...parametro, paquete: false });
    }).flat();
  }

  private limite(texto: string): number | string {
    const valor = this.valores.get(texto);
    if (valor?.clase === 'numero') return valor.numero;
    if (valor?.clase === 'tipo' && valor.tipo.clase === 'parametro') return valor.tipo.nombre;
    if (!nombraAlguno(texto, new Set(this.valores.keys()))) return texto;
    const calculado = this.biblioteca.leerArgumento(this.enTexto(texto));
    return calculado?.clase === 'numero' ? calculado.numero : texto;
  }

  private clase(nombre: string): string {
    const valor = this.valores.get(nombre);
    if (valor === undefined) return this.enTexto(nombre);
    const tipo = valor.clase === 'tipo' ? valor.tipo : null;
    if (tipo?.clase !== 'nombrado' || tipo.clave === 'enum')
      throw imposible(
        `Un puntero a miembro necesita una clase, y \`${nombre}\` es \`${escribirValor(valor)}\`.`,
        REGLA,
      );
    return tipo.nombre;
  }

  /** `Caja<T>` con su `T` puesto, o `null` si el nombre no lleva ángulos ni sale de una clase. */
  private nombre(nombre: string): Tipo | null {
    const partes = desglosar(nombre);
    if (partes === null && !nombre.startsWith('typename ')) return null;
    const escrito =
      partes === null
        ? this.enTexto(nombre)
        : `${this.enTexto(partes.plantilla)}<${partes.argumentos.flatMap((uno) => this.argumento(uno)).join(', ')}>${partes.resto}`;
    const resuelto = this.biblioteca.resolver(escrito);
    if (resuelto !== null) return exigir(resuelto);
    return { clase: 'nombrado', nombre: escrito, clave: null, completo: true, cv: [] };
  }

  private argumento(texto: string): readonly string[] {
    if (texto.endsWith('...')) {
      const dentro = texto.slice(0, -3).trim();
      const valor = this.valores.get(dentro);
      if (valor?.clase === 'lista') return valor.valores.map(escribirValor);
      return [texto];
    }
    const directo = this.valores.get(texto);
    if (directo !== undefined) return [escribirValor(directo)];
    const leido = this.biblioteca.leerArgumento(texto);
    if (leido?.clase === 'tipo') return [escribirTipo(this.tipo(leido.tipo))];
    if (leido !== null) return [escribirValor(leido)];
    return [this.enTexto(texto)];
  }

  /** Cambia los nombres de los huecos por lo que valen dentro de un texto que aquí no se desmonta. */
  private enTexto(texto: string): string {
    return texto.replace(/([\p{L}_][\p{L}\p{N}_]*)(::)?/gu, (todo, palabra: string, dentro?: string) => {
      const valor = this.valores.get(palabra);
      if (valor === undefined || valor.clase === 'lista') return todo;
      // Lo que hay dentro de `const S` es lo que hay dentro de `S`, y `const S::tipo` sería otra cosa.
      const suyo =
        dentro === undefined || valor.clase !== 'tipo'
          ? valor
          : ({ clase: 'tipo', tipo: sinCv(valor.tipo) } as const);
      return `${escribirValor(suyo)}${dentro ?? ''}`;
    });
  }
}

// ─── Los tipos que se calculan a partir de otro ─────────────────────────────────────────────────

const sinReferencia = (tipo: Tipo): Tipo => (tipo.clase === 'referencia' ? tipo.a : tipo);

/** Los alias de la biblioteca que se resuelven aquí: `std::decay_t<T>` y los demás. */
const TRANSFORMACIONES: Readonly<Record<string, (tipo: Tipo) => Tipo>> = {
  type_identity: (tipo) => tipo,
  remove_reference: sinReferencia,
  remove_cv: sinCv,
  remove_const: (tipo) => quitarCv(tipo, 'const'),
  remove_volatile: (tipo) => quitarCv(tipo, 'volatile'),
  remove_cvref: (tipo) => sinCv(sinReferencia(tipo)),
  add_const: (tipo) => calificar(tipo, ['const']),
  remove_pointer: (tipo) => (tipo.clase === 'puntero' ? tipo.a : tipo),
  remove_extent: (tipo) => (tipo.clase === 'array' ? tipo.de : tipo),
  add_lvalue_reference: (tipo) => conReferencia(tipo, 'lvalue'),
  add_rvalue_reference: (tipo) => conReferencia(tipo, 'rvalue'),
  add_pointer: (tipo) => {
    const suyo = punteroA(sinReferencia(tipo), [], 'cpp');
    return suyo.ok ? suyo.tipo : tipo;
  },
  decay: (tipo) => {
    const directo = sinReferencia(tipo);
    return directo.clase === 'array' || directo.clase === 'funcion'
      ? ajustarParametro(directo).tipo
      : sinCv(directo);
  },
};

const conReferencia = (tipo: Tipo, valor: 'lvalue' | 'rvalue'): Tipo => {
  const suyo = referenciaA(tipo, valor, 'cpp');
  return suyo.ok ? suyo.tipo : tipo;
};

const quitarCv = (tipo: Tipo, cual: 'const' | 'volatile'): Tipo =>
  calificar(
    sinCv(tipo),
    cvDe(tipo).filter((uno) => uno !== cual),
  );

/** `std::decay_t<int&>` y `typename std::decay<int&>::type`, o `null` si el nombre no es de estos. */
export function transformar(nombre: string, leerArgumento: LeerArgumento): Tipo | null {
  const partes = desglosar(nombre.replace(/^typename /u, ''));
  if (partes?.argumentos.length !== 1) return null;
  const [, cual, conT] = /^std::(\w+?)(_t)?$/u.exec(partes.plantilla) ?? [];
  const transformacion = TRANSFORMACIONES[cual ?? ''];
  if (transformacion === undefined || partes.resto !== (conT === undefined ? '::type' : '')) return null;
  const valor = leerArgumento(partes.argumentos[0] ?? '');
  return valor?.clase === 'tipo' ? transformacion(valor.tipo) : null;
}

const CONTENEDORES = /^std::(?:vector|array|set|optional|initializer_list|span)$/u;

/**
 * `std::vector<int>::value_type` y `std::iterator_traits<int *>::value_type`, o `null` si el nombre no es de
 * estos. Del segundo solo se sabe con punteros ([iterator.traits] ¶5): un iterador que es una clase dice lo suyo.
 */
export function elementoDe(nombre: string, leerArgumento: LeerArgumento): Tipo | null {
  if (/^std::string(?:_view)?::value_type$/u.test(nombre)) return fundamental('char');
  const partes = desglosar(nombre);
  if (partes?.resto !== '::value_type') return null;
  const valor = leerArgumento(partes.argumentos[0] ?? '');
  if (valor?.clase !== 'tipo') return null;
  const { tipo } = valor;
  if (partes.plantilla === 'std::iterator_traits')
    return tipo.clase === 'puntero' && puedeSerElemento(sinCv(tipo.a)) ? sinCv(tipo.a) : null;
  if (!CONTENEDORES.test(partes.plantilla)) return null;
  const suyo = partes.plantilla === 'std::span' ? sinCv(tipo) : tipo;
  return puedeSerElemento(suyo) && cvDe(suyo).length === 0 ? suyo : null;
}

/** Lo que se puede guardar en un contenedor. De una referencia, un array o una clase sin definir no se dice nada. */
const puedeSerElemento = (tipo: Tipo): boolean =>
  (tipo.clase === 'fundamental' && !esVoid(tipo)) ||
  tipo.clase === 'puntero' ||
  tipo.clase === 'miembro' ||
  (tipo.clase === 'nombrado' && tipo.completo);

/** ¿Es un nombre que esconde sus argumentos, y del que por tanto no se deduce nada? */
export const escondeSusArgumentos = (nombre: string): boolean =>
  nombre.startsWith('typename ') || /^std::\w+_t$/u.test(desglosar(nombre)?.plantilla ?? '');

export const NUMERO_DE_ELEMENTOS = fundamental('unsigned long');
