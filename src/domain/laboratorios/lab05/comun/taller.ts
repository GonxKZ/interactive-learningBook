/**
 * El taller: vuelve a leer el programa del lector con algo más escrito al final.
 *
 * Es la manera más honrada de poner un tipo en su hueco. Para saber si `a + b` compila cuando `T` es `S`, se
 * escribe `using T = S;` detrás de lo que ya había, se declaran `a` y `b`, y lo juzga el mismo analizador que
 * juzga todo lo demás. Aquí no hay ninguna regla de C++: solo el texto que se añade y cómo se lee lo que sale.
 */
import { analizar } from './analizador.ts';
import type { Analisis } from './analizador.ts';
import type { IdNodo, Parametro, ParametroDePlantilla } from './arbol.ts';
import { decltypeDe, juzgar } from './categorias.ts';
import type { Clase } from './clases.ts';
import { noSeLee } from './consejos.ts';
import { accesoAlTipo, claseQueLoUsa, entornoDe } from './entorno.ts';
import type { Entorno } from './entorno.ts';
import type { FalloDeExpresion, Juicio } from './categorias.ts';
import { desglosar, elementoDe, huecosDe, rellenar, transformar } from './huecos.ts';
import type { Biblioteca, Hueco, LeerArgumento, Valor, Valores } from './huecos.ts';
import { entender } from './significado.ts';
import type { Declarado, Significado } from './significado.ts';
import { escribirTipo, identidadDe } from './tipos.ts';
import type { Construido, Tipo } from './tipos.ts';

/** Nombres que el lector no escribiría: `ñ` es una letra tan buena como otra para C++. */
const TIPO = 'añadido_tipo';
const MEDIDA = 'añadida_medida';
const PEDIDO = 'añadido_pedido';
/** Delante de los parámetros de un `requires` mientras se mira si lo que pide compila. */
const PROPIO = 'añadido_nombre_';

export interface Tasacion {
  readonly juicio: Juicio | null;
  readonly fallo: Pick<FalloDeExpresion, 'clase' | 'mensaje' | 'regla'> | null;
}

export interface Pedido {
  readonly nombre: string | null;
  readonly tipo: Tipo;
}

/** Lo que hay entre `<` y `>`: un valor, algo que con estos tipos no existe, o algo que aquí no se conoce. */
export type Encontrado =
  | { readonly clase: 'valor'; readonly valor: Valor }
  | { readonly clase: 'no-existe' }
  | { readonly clase: 'limite' };

/** «int», «std::size_t». De `int *P` no hay nada que decir: es un puntero, y aquí solo hay números. */
const tipoEscrito = ({ especificadores, declarador }: Parametro, texto: string): string | null => {
  const [primero, ultimo] = [especificadores[0], especificadores.at(-1)];
  const conSigno = texto.slice(declarador.desde, declarador.hasta).replaceAll('...', '');
  return primero === undefined || ultimo === undefined || /[^\p{L}\p{N}_\s]/u.test(conSigno)
    ? null
    : texto.slice(primero.desde, ultimo.hasta).replace(/\s+/gu, ' ');
};

export const huecoDe = (
  { nombre, forma, paquete, parametro, porDefecto }: ParametroDePlantilla,
  texto: string,
  deClase: boolean,
): Hueco => {
  const omision = porDefecto ?? parametro?.porDefecto ?? null;
  return {
    nombre: nombre ?? '',
    forma,
    tipo: parametro === null ? null : tipoEscrito(parametro, texto),
    paquete,
    deClase,
    porDefecto: omision === null ? null : texto.slice(omision.desde, omision.hasta),
  };
};

const huecosDeEstos = (valores: Valores): readonly Hueco[] =>
  [...valores].map(([nombre, { clase }]) => ({
    nombre,
    forma: clase === 'numero' ? 'valor' : 'tipo',
    tipo: clase === 'numero' ? 'int' : null,
    paquete: clase === 'lista',
    deClase: false,
    porDefecto: null,
  }));

/** Lo que queda sin saber en un tipo: un `typename C::tipo` o un `decltype(x)`. `null` si se sabe todo. */
export const loQueNoSeSabe = (tipo: Tipo): string | null =>
  sinResolver(tipo) ? elOscuro(escribirTipo(tipo)) : null;

/** Cada `clase::miembro` escrito en un nombre: de `Caja<Fu::Ce::tipo>`, `Fu::Ce` y `Fu::Ce::tipo`. Sin los `typename`. */
const nombresConClase = (nombre: string): readonly (readonly [string, string])[] =>
  [...nombre.matchAll(/(typename\s+)?\w+(?:(?:<[^<>]*>)?::\w+)+/gu)].flatMap(([escrito, dependiente]) => {
    if (dependiente !== undefined) return [];
    const partes = escrito.replaceAll(/<[^<>]*>/gu, '').split('::');
    return partes.slice(1).map((miembro, cual) => [partes.slice(0, cual + 1).join('::'), miembro] as const);
  });

/** Un tipo que está, pero del que aquí no se sabe si se puede nombrar. */
const sinSaberCual = (escrito: string): Tipo => ({
  clase: 'nombrado',
  nombre: `typename ${escrito}`,
  clave: null,
  completo: true,
  cv: [],
});

/** De `Caja<typename S::tipo> *`, solo `typename S::tipo`. */
function elOscuro(texto: string): string {
  const [empieza] = /\b(?:typename |decltype\()/u.exec(texto) ?? [];
  if (empieza === undefined) return texto;
  const [abren, cierran] = empieza === 'typename ' ? ['<([', '>)]'] : ['(', ')'];
  const desde = texto.indexOf(empieza);
  let dentro = 0;
  for (let hasta = desde + 'typename '.length - 1; hasta < texto.length; hasta += 1) {
    const letra = texto[hasta] ?? '';
    if (abren.includes(letra)) dentro += 1;
    else if (cierran.includes(letra)) dentro -= 1;
    if (dentro < 0 || (dentro === 0 && hasta > desde + empieza.length && ' ,&*'.includes(letra)))
      return texto.slice(desde, hasta);
    if (dentro === 0 && letra === ')') return texto.slice(desde, hasta + 1);
  }
  return texto.slice(desde);
}

function sinResolver(tipo: Tipo): boolean {
  switch (tipo.clase) {
    case 'nombrado':
      return /\b(?:typename |decltype\()/u.test(tipo.nombre);
    case 'puntero':
    case 'referencia':
    case 'miembro':
      return sinResolver(tipo.a);
    case 'array':
      return sinResolver(tipo.de);
    case 'funcion':
      return (
        tipo.parametros.some((uno) => sinResolver(uno.tipo)) ||
        (tipo.devuelve !== null && sinResolver(tipo.devuelve))
      );
    case 'expresion':
      return true;
    case 'fundamental':
    case 'marcador':
    case 'parametro':
      return false;
  }
}

/** ¿Hay en ese valor algún hueco sin llenar, o algo que aquí no se sabe si existe? */
const estaAbierto = (valor: Valor, huecos: ReadonlySet<string>): boolean =>
  valor.clase === 'tipo'
    ? huecosDe(valor.tipo, huecos).size > 0 || sinResolver(valor.tipo)
    : valor.clase === 'lista' && valor.valores.some((uno) => estaAbierto(uno, huecos));

export class Taller implements Biblioteca {
  readonly analisis: Analisis;
  readonly significado: Significado;
  private readonly lecturas = new Map<string, Valor | null>();
  /** Lo que no se ha podido leer porque nombra algo que aquí no se conoce. */
  private readonly desconocidos = new Set<string>();
  readonly leerArgumento: LeerArgumento;

  constructor(cabecera: string) {
    this.analisis = analizar(cabecera, 'cpp');
    this.significado = entender(this.analisis);
    this.leerArgumento = this.leerCon([]);
  }

  /** Lee un argumento de plantilla en el que pueden salir estos huecos. */
  leerCon(huecos: readonly Hueco[]): LeerArgumento {
    const conNombre = huecos.filter(
      ({ nombre }) => /^[\p{L}_][\p{L}\p{N}_]*$/u.test(nombre) && !nombre.startsWith('auto'),
    );
    const delante =
      conNombre.length === 0
        ? ''
        : `template <${conNombre.map(({ nombre, forma, paquete }) => `${forma === 'tipo' ? 'class' : 'int'}${paquete ? '...' : ''} ${nombre}`).join(', ')}> `;
    return (texto) => {
      const inventado = huecos.find(({ nombre }) => nombre === texto && nombre.startsWith('auto'));
      if (inventado !== undefined)
        return { clase: 'tipo', tipo: { clase: 'parametro', nombre: texto, deClase: false, cv: [] } };
      const clave = `${delante}|${texto}`;
      const guardado = this.lecturas.get(clave);
      if (guardado !== undefined) return guardado;
      const leido = this.leer(texto, delante);
      this.lecturas.set(clave, leido);
      return leido;
    };
  }

  /** Lo mismo, y de un hueco que es un número se da su nombre: `T[N]` con `N` sin llenar sigue siendo `T[N]`. */
  private leerConNumeros(huecos: readonly Hueco[]): LeerArgumento {
    const leer = this.leerCon(huecos);
    const numeros = new Set(huecos.flatMap(({ nombre, forma }) => (forma === 'valor' ? [nombre] : [])));
    return (texto) =>
      numeros.has(texto)
        ? { clase: 'tipo', tipo: { clase: 'parametro', nombre: texto, deClase: false, cv: [] } }
        : leer(texto);
  }

  private leer(texto: string, delante: string): Valor | null {
    if (/^-?\d+$/u.test(texto)) return { clase: 'numero', numero: Number(texto) };
    const { significado } = this.con(`${delante}using ${TIPO} = ${texto};`);
    const error = this.errorNuevo(significado);
    if (error !== null && noSeLee(error)) this.desconocidos.add(texto);
    const ultimo = significado.declarados.at(-1);
    if (ultimo?.nombre === TIPO && error === null && ultimo.lectura.tipo !== null)
      return { clase: 'tipo', tipo: ultimo.lectura.tipo };
    // `2 + 1` no nombra ningún hueco, aunque los haya: es una cuenta y ya se puede hacer.
    const numero = this.numero(new Map(), texto);
    return numero === null ? null : { clase: 'numero', numero };
  }

  private con(anadido: string): { readonly analisis: Analisis; readonly significado: Significado } {
    const analisis = analizar(`${this.analisis.texto}\n${anadido}`, 'cpp');
    return { analisis, significado: entender(analisis) };
  }

  /** El primer error de lo que se ha añadido, si hay alguno. */
  private errorNuevo({ errores }: Significado) {
    return errores.find(({ desde }) => desde >= this.analisis.texto.length) ?? null;
  }

  // ─── Las clases del programa ────────────────────────────────────────────────────────────────

  private entorno: Entorno | null = null;

  /** La clase de un tipo, si está escrita aquí. De `Caja<int>` se da la plantilla, con sus `T` sin llenar. */
  claseDe(tipo: Tipo): Clase | undefined {
    if (tipo.clase !== 'nombrado') return undefined;
    this.entorno ??= entornoDe(this.analisis, this.significado);
    const plantilla = desglosar(tipo.nombre)?.plantilla;
    return this.entorno.clases.get(plantilla ?? identidadDe(tipo));
  }

  /** Lo que hereda una clase se busca en otra, y en esta mesa eso no se hace. */
  readonly hereda = (tipo: Tipo): boolean => (this.claseDe(tipo)?.bases.length ?? 0) > 0;

  // ─── Nombres que son otra cosa ──────────────────────────────────────────────────────────────

  /**
   * El tipo que hay detrás de un nombre con argumentos: un alias de la biblioteca, una plantilla de alias del
   * lector o el alias que una clase guarda dentro. `null` si el nombre ya es el tipo, o si no se sabe.
   */
  readonly resolver = (nombre: string): Construido | null => this.resolverCon(nombre, []);

  /**
   * Un alias del lector se deshace aunque sus argumentos sean todavía huecos: `Lejos<T>` y `const T *` son el
   * mismo tipo ([temp.alias] ¶2). Con lo que hay dentro de una clase no se puede: puede haber otra versión de
   * la clase para algún `T`.
   */
  private resolverCon(nombre: string, huecos: readonly Hueco[]): Construido | null {
    const suyo = nombre.replace(/^typename /u, '');
    const directo = transformar(nombre, this.leerArgumento) ?? elementoDe(suyo, this.leerArgumento);
    if (directo !== null) return { ok: true, tipo: directo };
    const partes = desglosar(suyo);
    const declarados = this.significado.declarados.filter(({ que }) => que === 'alias');
    if (partes?.resto === '') {
      const alias = declarados.find(
        (uno) => uno.ruta === '' && uno.nombre === partes.plantilla && uno.enPlantilla,
      );
      return alias === undefined ? null : this.conSusArgumentos(alias, alias.nodo, partes.argumentos, huecos);
    }
    const [, clase, miembro] = /^(.*)::(\w+)$/su.exec(suyo) ?? [];
    if (clase === undefined || miembro === undefined) return null;
    const plantilla = desglosar(clase)?.plantilla ?? clase;
    const alias = declarados.find((uno) => uno.ruta === `${plantilla}::` && uno.nombre === miembro);
    const dentro = alias?.nodo ?? this.loDeDentro(plantilla, miembro);
    const acceso = dentro === null ? null : accesoAlTipo(dentro, miembro, this.analisis);
    if (acceso === 'duda') return { ok: true, tipo: sinSaberCual(suyo) };
    if (acceso !== null) return { ok: false, prohibicion: acceso };
    if (alias !== undefined) {
      const { padres } = this.analisis;
      // `using otro = Hija;` dentro de `Caja<T>`: es la `Hija` de esa `Caja`, y de esa no se sabe nada.
      const { tipo } = alias.lectura;
      if (plantilla !== clase && tipo !== null && escribirTipo(tipo).includes(`${plantilla}::`)) return null;
      return this.conSusArgumentos(
        alias,
        padres[alias.sentencia] ?? null,
        desglosar(clase)?.argumentos ?? [],
        [],
      );
    }
    return this.claseDeDentro(suyo, plantilla, miembro) ?? this.noEsta(clase, plantilla, miembro);
  }

  /** `Con::Hija`, con `Hija` escrita dentro de `Con`. De la de una plantilla, `Caja<int>::Hija`, no se sabe nada. */
  private claseDeDentro(escrita: string, plantilla: string, miembro: string): Construido | null {
    const leida = this.leerArgumento(escrita);
    if (leida?.clase !== 'tipo' || leida.tipo.clase !== 'nombrado') return null;
    if (leida.tipo.clave !== null) return { ok: true, tipo: leida.tipo };
    if (this.loDeDentro(plantilla, miembro) === null) return null;
    return { ok: true, tipo: { ...leida.tipo, nombre: `typename ${escrita}` } };
  }

  private conSusArgumentos(
    { lectura: { tipo } }: Declarado,
    desde: string | null,
    argumentos: readonly string[],
    huecos: readonly Hueco[],
  ): Construido | null {
    if (tipo === null) return null;
    const { nodos, padres, texto } = this.analisis;
    for (let actual = desde; actual !== null; actual = padres[actual] ?? null) {
      const nodo = nodos[actual];
      if (nodo?.regla !== 'sentencia' || nodo.clase !== 'plantilla') continue;
      const valores = this.repartir(
        nodo.parametros.map((uno) => huecoDe(uno, texto, true)),
        argumentos,
        huecos.length === 0 ? this.leerArgumento : this.leerConNumeros(huecos),
      );
      if (valores === null) return null;
      // Con `using Nada = void`, `Nada<typename T::tipo>` tampoco existe si a `T` le falta ese `tipo`: no se
      // puede deshacer hasta saber qué es `T` ([temp.alias] ¶2).
      const usados = huecosDe(tipo, new Set(valores.keys()));
      const abiertos = new Set(huecos.map((hueco) => hueco.nombre));
      if ([...valores].some(([cual, valor]) => !usados.has(cual) && estaAbierto(valor, abiertos)))
        return null;
      return rellenar(tipo, valores, this);
    }
    return { ok: true, tipo };
  }

  /** Los parámetros de una plantilla de clase escrita aquí. */
  private parametrosDe(plantilla: string): readonly ParametroDePlantilla[] | null {
    for (const sentencia of this.analisis.sentencias) {
      if (sentencia.clase !== 'plantilla' || sentencia.declaracion.clase !== 'declaracion') continue;
      const esSuya = sentencia.declaracion.especificadores.some(
        (uno) => uno.clase === 'nombre' && uno.nombre === plantilla && uno.clave !== null,
      );
      if (esSuya) return sentencia.parametros;
    }
    return null;
  }

  /** De qué tipo es el número que pide una plantilla de clase en ese sitio. */
  readonly tipoDelNumero = (plantilla: string, posicion: number): string | null => {
    if (plantilla === 'std::array') return posicion === 1 ? 'std::size_t' : null;
    const suyos = this.parametrosDe(plantilla);
    const suyo = suyos?.[posicion] ?? suyos?.at(-1);
    return suyo === undefined ? null : huecoDe(suyo, this.analisis.texto, true).tipo;
  };

  /** ¿Puede dejarse sin escribir alguno de sus argumentos? De las de la biblioteca no se sabe. */
  readonly conOmision = (plantilla: string): boolean =>
    this.parametrosDe(plantilla)?.some(
      ({ porDefecto, parametro }) => (porDefecto ?? parametro?.porDefecto ?? null) !== null,
    ) ?? plantilla.startsWith('std::');

  /** Cada argumento escrito, con su hueco. Lo que no se escribe vale lo que diga la plantilla. */
  repartir(
    huecos: readonly Hueco[],
    argumentos: readonly string[],
    leer: LeerArgumento = this.leerArgumento,
  ): Valores | null {
    const valores = new Map<string, Valor>();
    for (const [posicion, hueco] of huecos.entries()) {
      if (hueco.paquete) {
        const leidos = argumentos.slice(posicion).map(leer);
        const buenos = leidos.flatMap((uno) => (uno === null ? [] : [uno]));
        if (buenos.length < leidos.length) return null;
        valores.set(hueco.nombre, { clase: 'lista', valores: buenos });
        continue;
      }
      const escrito = argumentos[posicion];
      const leido = escrito === undefined ? this.porDefecto(hueco, valores) : leer(escrito);
      if (leido === null) return null;
      valores.set(hueco.nombre, leido);
    }
    return valores;
  }

  /** Lo que vale un hueco del que no se dice nada. Puede nombrar a los de antes: `class U = T *`. */
  private porDefecto({ porDefecto }: Hueco, valores: Valores): Valor | null {
    return porDefecto === null ? null : this.valorDe(porDefecto, valores);
  }

  /** Un alias del lector que no se ha podido deshacer, dentro de un tipo. A través de él no se deduce nada. */
  aliasSinDeshacer(tipo: Tipo): string | null {
    const escrito = escribirTipo(tipo);
    const suyos = this.significado.declarados.filter(
      ({ que, ruta, enPlantilla }) => que === 'alias' && ruta === '' && enPlantilla,
    );
    return suyos.find(({ nombre }) => new RegExp(`\\b${nombre}<`, 'u').test(escrito))?.nombre ?? null;
  }

  /** La clase o el `enum` con ese nombre que se define dentro de `Caja`, o `null` si no hay ninguno. */
  private loDeDentro(clase: string, nombre: string): IdNodo | null {
    const { padres, nodos } = this.analisis;
    const laClase = (id: IdNodo): string | null => {
      for (let actual = padres[id] ?? null; actual !== null; actual = padres[actual] ?? null) {
        const suyo = nodos[actual];
        if (suyo?.regla === 'especificador' && suyo.clase === 'nombre' && suyo.miembros !== null)
          return suyo.nombre;
      }
      return null;
    };
    // De `EX::IN`, la de más adentro.
    const suya = clase.split('::').at(-1);
    const suyos = Object.values(nodos).flatMap((nodo) =>
      nodo.regla === 'especificador' &&
      nodo.clase === 'nombre' &&
      nodo.nombre === nombre &&
      (nodo.miembros ?? nodo.enumeradores) !== null &&
      laClase(nodo.id) === suya
        ? [nodo.id]
        : [],
    );
    return suyos[0] ?? null;
  }

  /**
   * El primer tipo que alguien nombra con su clase delante y sin pasar por un hueco, `Pa::tipo`, y que esa clase no
   * enseña. `null` si no hay ninguno. Los que llevan `typename` se miran al poner el tipo en su hueco.
   */
  escondidoSinHueco(): string | null {
    for (const nodo of Object.values(this.analisis.nodos)) {
      if ((nodo.regla !== 'especificador' && nodo.regla !== 'expresion') || nodo.clase !== 'nombre') continue;
      const escondido = nombresConClase(nodo.nombre).find(([clase, miembro]) => {
        const alias = this.significado.declarados.find(
          ({ que, ruta, nombre }) => que === 'alias' && ruta === `${clase}::` && nombre === miembro,
        );
        const suyo = alias?.nodo ?? this.loDeDentro(clase, miembro);
        return (
          suyo !== null &&
          !this.estaEnLaMismaClase(nodo.id, suyo) &&
          accesoAlTipo(suyo, miembro, this.analisis) !== null
        );
      });
      if (escondido !== undefined) return escondido.join('::');
    }
    return null;
  }

  /** Si `uno` está escrito dentro de la clase que contiene a `otro`, aunque sea más adentro. */
  private estaEnLaMismaClase(uno: IdNodo, otro: IdNodo): boolean {
    const suya = claseQueLoUsa(otro, this.analisis);
    for (
      let fuera = claseQueLoUsa(uno, this.analisis);
      fuera !== null;
      fuera = claseQueLoUsa(fuera.id, this.analisis)
    )
      if (fuera.id === suya?.id) return true;
    return false;
  }

  /** De lo que se sabe todo, se puede decir que algo no está. */
  private noEsta(clase: string, plantilla: string, miembro: string): Construido | null {
    const no = (mensaje: string): Construido => ({
      ok: false,
      prohibicion: { mensaje, regla: '[temp.deduct.general] ¶8' },
    });
    const conocida =
      this.significado.completas.has(plantilla) ||
      this.significado.declarados.some(({ ruta }) => ruta === `${plantilla}::`);
    const leida = this.leerArgumento(clase);
    if (leida?.clase === 'tipo' && this.hereda(leida.tipo)) return null;
    if (conocida) return no(`\`${clase}\` no tiene dentro ningún tipo que se llame \`${miembro}\`.`);
    if (leida?.clase !== 'tipo' || (leida.tipo.clase === 'nombrado' && leida.tipo.clave !== 'enum'))
      return null;
    return no(`\`${clase}\` no es una clase, así que no tiene ningún \`${miembro}\` dentro.`);
  }

  /** Los nombres con argumentos, siempre escritos igual y con los alias deshechos. */
  canonico(tipo: Tipo, huecos: readonly Hueco[] = []): Tipo {
    const leerArgumento = this.leerCon(huecos);
    const suyo = rellenar(tipo, new Map(), {
      leerArgumento,
      resolver: (nombre) => this.resolverCon(nombre, huecos),
    });
    return suyo.ok ? suyo.tipo : tipo;
  }

  // ─── Con los valores puestos ────────────────────────────────────────────────────────────────

  /** `using T = int;`, o `null` si alguno de los valores no se puede escribir así. */
  private prologo(valores: Valores): string | null {
    const lineas: string[] = [];
    for (const [nombre, valor] of valores) {
      if (valor.clase === 'lista' || !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(nombre)) return null;
      lineas.push(
        valor.clase === 'tipo'
          ? `using ${nombre} = ${escribirTipo(valor.tipo)};`
          : `constexpr int ${nombre} = ${valor.numero};`,
      );
    }
    return lineas.join('\n');
  }

  /** El tipo o el número que hay escrito, con los huecos rellenos. */
  valorDe(texto: string, valores: Valores): Valor | null {
    const suyo = this.encontrar(texto, valores, []);
    return suyo.clase === 'valor' ? suyo.valor : null;
  }

  /** Lo mismo, y si no hay nada, por qué. Los `nombres` son los que se pueden usar dentro de un `decltype`. */
  encontrar(texto: string, valores: Valores, nombres: readonly Pedido[]): Encontrado {
    const leerArgumento = this.leerCon(huecosDeEstos(valores));
    const leido = leerArgumento(texto);
    if (leido?.clase === 'tipo') {
      const sinSaber: string[] = [];
      const calcular = (escrito: string): Tipo | null => {
        const suyo = this.loQueEs(escrito, valores, nombres);
        if (suyo === null) sinSaber.push(escrito);
        return suyo;
      };
      const relleno = rellenar(leido.tipo, valores, { leerArgumento, resolver: this.resolver, calcular });
      if (sinSaber.length > 0) return { clase: 'limite' };
      if (!relleno.ok) return { clase: 'no-existe' };
      const { tipo } = relleno;
      // De lo que hay dentro de una clase de la biblioteca no se sabe nada.
      return sinResolver(tipo) ? { clase: 'limite' } : { clase: 'valor', valor: { clase: 'tipo', tipo } };
    }
    if (leido !== null) return { clase: 'valor', valor: leido };
    if (this.desconocidos.has(texto)) return { clase: 'limite' };
    const numero = valores.size === 0 ? null : this.numero(valores, texto);
    return numero === null ? { clase: 'no-existe' } : { clase: 'valor', valor: { clase: 'numero', numero } };
  }

  /** `decltype(x)`, con `x` declarada. */
  loQueEs(texto: string, valores: Valores, nombres: readonly Pedido[]): Tipo | null {
    const dentro = /^decltype\((.*)\)$/su.exec(texto)?.[1];
    const juicio = dentro === undefined ? null : this.tasar(valores, nombres, dentro).juicio;
    return juicio === null ? null : decltypeDe(juicio).sinParentesis;
  }

  /** Lo que vale una cuenta con enteros, o `null` si aquí no se sabe calcular. */
  numero(valores: Valores, cuenta: string): number | null {
    const limite = this.medir(valores, [], `(${cuenta}) + 1`);
    return limite === null ? null : limite - 1;
  }

  esCierto(valores: Valores, nombres: readonly Pedido[], condicion: string): boolean | null {
    const limite = this.medir(valores, nombres, `(${condicion}) ? 1 : 2`);
    return limite === null ? null : limite === 1;
  }

  /** El compilador hace la cuenta si está entre los corchetes de un array. Aquí se aprovecha lo mismo. */
  private medir(valores: Valores, nombres: readonly Pedido[], cuenta: string): number | null {
    const suya = this.enEscena(valores, nombres, cuenta);
    if (suya === null) return null;
    const { significado } = this.con(`${suya.antes}\nint ${MEDIDA}[${suya.texto}];`);
    const ultimo = significado.declarados.at(-1);
    const tipo = ultimo?.nombre === MEDIDA ? ultimo.lectura.tipo : null;
    return tipo?.clase === 'array' && typeof tipo.limite === 'number' ? tipo.limite : null;
  }

  /**
   * Lo que hay que escribir delante de una expresión para poder leerla: sus tipos y los nombres que usa. Un
   * parámetro tapa lo que se llame igual fuera, así que se le pone otro nombre y no se confunden.
   */
  private enEscena(
    valores: Valores,
    nombres: readonly Pedido[],
    expresion: string,
  ): { readonly antes: string; readonly texto: string } | null {
    const prologo = this.prologo(valores);
    if (prologo === null) return null;
    const conNombre = nombres.flatMap(({ nombre, tipo }) => (nombre === null ? [] : [{ nombre, tipo }]));
    return {
      antes: [
        prologo,
        ...conNombre.map(({ nombre, tipo }) => `extern ${escribirTipo(tipo, `${PROPIO}${nombre}`)};`),
      ].join('\n'),
      texto: conNombre.reduce((texto, { nombre }) => renombrar(texto, nombre), expresion),
    };
  }

  /** Los parámetros que declara un `requires (T a, T b)`, con `T` ya puesto, o por qué no pueden existir. */
  pedidos(
    valores: Valores,
    nombres: readonly Pedido[],
    parametros: string,
  ): readonly Pedido[] | { readonly fallo: string; readonly regla: string | null } | null {
    if (parametros.trim() === '') return [];
    const suya = this.enEscena(valores, nombres, parametros);
    if (suya === null) return null;
    const { significado } = this.con(`${suya.antes}\nvoid ${PEDIDO}(${suya.texto});`);
    const error = this.errorNuevo(significado);
    if (error !== null && noSeLee(error)) return null;
    if (error !== null) return { fallo: sinPropios(error.mensaje), regla: error.regla };
    const funcion = significado.declarados.at(-1)?.lectura;
    const [capa] = funcion?.capas ?? [];
    if (capa?.clase !== 'funcion' || funcion?.tipo?.clase !== 'funcion') return null;
    const { parametros: tipos } = funcion.tipo;
    const biblioteca = { leerArgumento: this.leerCon(huecosDeEstos(valores)), resolver: this.resolver };
    const suyos: Pedido[] = [];
    for (const [posicion, { nombre }] of capa.parametros.entries()) {
      const escrito = tipos[posicion]?.tipo;
      if (escrito === undefined) return null;
      // `typename T::tipo` hay que buscarlo en `T`, y puede que no esté.
      const relleno = rellenar(escrito, valores, biblioteca);
      if (!relleno.ok) return { fallo: relleno.prohibicion.mensaje, regla: relleno.prohibicion.regla };
      const { tipo } = relleno;
      if (sinResolver(tipo)) return null;
      suyos.push({ nombre: nombre === null ? null : sinPropios(nombre), tipo });
    }
    return suyos;
  }

  /** Qué es una expresión con los valores puestos y unos cuantos nombres declarados delante. */
  tasar(valores: Valores, nombres: readonly Pedido[], expresion: string): Tasacion {
    const suya = this.enEscena(valores, nombres, expresion);
    if (suya === null)
      return {
        juicio: null,
        fallo: {
          clase: 'limite',
          mensaje: 'Esta mesa no comprueba condiciones sobre un paquete.',
          regla: null,
        },
      };
    const { analisis, significado } = this.con(`${suya.antes}\n(${suya.texto});`);
    const error = this.errorNuevo(significado);
    if (error !== null)
      return {
        juicio: null,
        fallo: {
          clase: noSeLee(error) ? 'limite' : 'error',
          mensaje: sinPropios(error.mensaje),
          regla: error.regla,
        },
      };
    const ultima = analisis.sentencias.at(-1);
    if (ultima?.clase !== 'expresion' || ultima.expresion.clase !== 'parentesis')
      return { juicio: null, fallo: { clase: 'error', mensaje: 'Eso no es una expresión.', regla: null } };
    const { dentro } = ultima.expresion;
    const { juicios, fallo } = juzgar(dentro, analisis, significado);
    const juicio = juicios.get(dentro.id);
    if (fallo !== null) return { juicio: null, fallo: { ...fallo, mensaje: sinPropios(fallo.mensaje) } };
    return {
      juicio: juicio === undefined ? null : { ...juicio, porque: sinPropios(juicio.porque) },
      fallo: null,
    };
  }
}

/** Cambia un nombre suelto, y no el de un miembro que se llame igual: en `a.a`, solo el primero. */
const renombrar = (texto: string, nombre: string): string =>
  texto.replace(
    new RegExp(`(?<![\\p{L}\\p{N}_]|\\.|->|::)${nombre}(?![\\p{L}\\p{N}_])`, 'gu'),
    `${PROPIO}${nombre}`,
  );

const sinPropios = (texto: string): string => texto.replaceAll(PROPIO, '');
