/**
 * El taller: vuelve a leer el programa del lector con algo más escrito al final.
 *
 * Es la manera más honrada de poner un tipo en su hueco. Para saber si `a + b` compila cuando `T` es `S`, se
 * escribe `using T = S;` detrás de lo que ya había, se declaran `a` y `b`, y lo juzga el mismo analizador que
 * juzga todo lo demás. Aquí no hay ninguna regla de C++: solo el texto que se añade y cómo se lee lo que sale.
 */
import { analizar } from './analizador.ts';
import type { Analisis } from './analizador.ts';
import type { ParametroDePlantilla } from './arbol.ts';
import { juzgar } from './categorias.ts';
import type { FalloDeExpresion, Juicio } from './categorias.ts';
import { desglosar, rellenar, transformar } from './huecos.ts';
import type { Biblioteca, Hueco, LeerArgumento, Valor, Valores } from './huecos.ts';
import { entender } from './significado.ts';
import type { Declarado, Significado } from './significado.ts';
import { escribirTipo } from './tipos.ts';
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

export const huecoDe = (
  { nombre, forma, paquete, parametro, porDefecto }: ParametroDePlantilla,
  texto: string,
  deClase: boolean,
): Hueco => {
  const omision = porDefecto ?? parametro?.porDefecto ?? null;
  return {
    nombre: nombre ?? '',
    forma,
    paquete,
    deClase,
    porDefecto: omision === null ? null : texto.slice(omision.desde, omision.hasta),
  };
};

export class Taller implements Biblioteca {
  readonly analisis: Analisis;
  readonly significado: Significado;
  private readonly lecturas = new Map<string, Valor | null>();
  readonly leerArgumento: LeerArgumento;

  constructor(cabecera: string) {
    this.analisis = analizar(cabecera, 'cpp');
    this.significado = entender(this.analisis);
    this.leerArgumento = this.leerCon([]);
  }

  /** Lee un argumento de plantilla en el que pueden salir estos huecos. */
  leerCon(huecos: readonly Hueco[]): LeerArgumento {
    const conNombre = huecos.filter(
      ({ nombre }) => /^[\p{L}_][\p{L}\p{N}_]*$/u.test(nombre) && nombre !== 'auto',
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

  private leer(texto: string, delante: string): Valor | null {
    if (/^-?\d+$/u.test(texto)) return { clase: 'numero', numero: Number(texto) };
    const { significado } = this.con(`${delante}using ${TIPO} = ${texto};`);
    const ultimo = significado.declarados.at(-1);
    if (ultimo?.nombre === TIPO && this.sinErroresNuevos(significado) && ultimo.lectura.tipo !== null)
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

  private sinErroresNuevos(significado: Significado): boolean {
    return this.errorNuevo(significado) === null;
  }

  // ─── Nombres que son otra cosa ──────────────────────────────────────────────────────────────

  /**
   * El tipo que hay detrás de un nombre con argumentos: un alias de la biblioteca, una plantilla de alias del
   * lector o el alias que una clase guarda dentro. `null` si el nombre ya es el tipo, o si no se sabe.
   */
  readonly resolver = (nombre: string): Construido | null => this.resolverCon(nombre, this.leerArgumento);

  /**
   * Un alias del lector se deshace aunque sus argumentos sean todavía huecos: `Lejos<T>` y `const T *` son el
   * mismo tipo ([temp.alias] ¶2). Con lo que hay dentro de una clase no se puede: puede haber otra versión de
   * la clase para algún `T`.
   */
  private resolverCon(nombre: string, leer: LeerArgumento): Construido | null {
    const directo = transformar(nombre, this.leerArgumento);
    if (directo !== null) return { ok: true, tipo: directo };
    const suyo = nombre.replace(/^typename /u, '');
    const partes = desglosar(suyo);
    const declarados = this.significado.declarados.filter(({ que }) => que === 'alias');
    if (partes?.resto === '') {
      const alias = declarados.find(
        (uno) => uno.ruta === '' && uno.nombre === partes.plantilla && uno.enPlantilla,
      );
      return alias === undefined ? null : this.conSusArgumentos(alias, alias.nodo, partes.argumentos, leer);
    }
    const [, clase, miembro] = /^(.*)::(\w+)$/su.exec(suyo) ?? [];
    if (clase === undefined || miembro === undefined) return null;
    const plantilla = desglosar(clase)?.plantilla ?? clase;
    const alias = declarados.find((uno) => uno.ruta === `${plantilla}::` && uno.nombre === miembro);
    if (alias !== undefined) {
      const { padres } = this.analisis;
      return this.conSusArgumentos(
        alias,
        padres[alias.sentencia] ?? null,
        desglosar(clase)?.argumentos ?? [],
        this.leerArgumento,
      );
    }
    return this.noEsta(clase, plantilla, miembro);
  }

  private conSusArgumentos(
    { lectura: { tipo } }: Declarado,
    desde: string | null,
    argumentos: readonly string[],
    leer: LeerArgumento,
  ): Construido | null {
    if (tipo === null) return null;
    const { nodos, padres, texto } = this.analisis;
    for (let actual = desde; actual !== null; actual = padres[actual] ?? null) {
      const nodo = nodos[actual];
      if (nodo?.regla !== 'sentencia' || nodo.clase !== 'plantilla') continue;
      const valores = this.repartir(
        nodo.parametros.map((uno) => huecoDe(uno, texto, true)),
        argumentos,
        leer,
      );
      return valores === null ? null : rellenar(tipo, valores, this);
    }
    return { ok: true, tipo };
  }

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

  /** De lo que se sabe todo, se puede decir que algo no está. */
  private noEsta(clase: string, plantilla: string, miembro: string): Construido | null {
    const no = (mensaje: string): Construido => ({
      ok: false,
      prohibicion: { mensaje, regla: '[temp.deduct.general] ¶8' },
    });
    const conocida =
      this.significado.completas.has(plantilla) ||
      this.significado.declarados.some(({ ruta }) => ruta === `${plantilla}::`);
    if (conocida) return no(`\`${clase}\` no tiene dentro ningún tipo que se llame \`${miembro}\`.`);
    const leida = this.leerArgumento(clase);
    if (leida?.clase !== 'tipo' || (leida.tipo.clase === 'nombrado' && leida.tipo.clave !== 'enum'))
      return null;
    return no(`\`${clase}\` no es una clase, así que no tiene ningún \`${miembro}\` dentro.`);
  }

  /** Los nombres con argumentos, siempre escritos igual y con los alias deshechos. */
  canonico(tipo: Tipo, huecos: readonly Hueco[] = []): Tipo {
    const leerArgumento = this.leerCon(huecos);
    const suyo = rellenar(tipo, new Map(), {
      leerArgumento,
      resolver: (nombre) => this.resolverCon(nombre, leerArgumento),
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
    if (valores.size === 0) return this.leerArgumento(texto);
    const huecos = [...valores].map(([nombre, { clase }]): Hueco => ({
      nombre,
      forma: clase === 'numero' ? 'valor' : 'tipo',
      paquete: clase === 'lista',
      deClase: false,
      porDefecto: null,
    }));
    const leido = this.leerCon(huecos)(texto);
    if (leido?.clase === 'tipo') {
      const relleno = rellenar(leido.tipo, valores, {
        leerArgumento: this.leerCon(huecos),
        resolver: this.resolver,
      });
      return relleno.ok ? { clase: 'tipo', tipo: relleno.tipo } : null;
    }
    if (leido !== null) return leido;
    const numero = this.numero(valores, texto);
    return numero === null ? null : { clase: 'numero', numero };
  }

  /** Lo que vale una cuenta con enteros, o `null` si aquí no se sabe calcular. */
  numero(valores: Valores, cuenta: string): number | null {
    const limite = this.medir(valores, `(${cuenta}) + 1`);
    return limite === null ? null : limite - 1;
  }

  esCierto(valores: Valores, condicion: string): boolean | null {
    const limite = this.medir(valores, `(${condicion}) ? 1 : 2`);
    return limite === null ? null : limite === 1;
  }

  /** El compilador hace la cuenta si está entre los corchetes de un array. Aquí se aprovecha lo mismo. */
  private medir(valores: Valores, cuenta: string): number | null {
    const prologo = this.prologo(valores);
    if (prologo === null) return null;
    const { significado } = this.con(`${prologo}\nint ${MEDIDA}[${cuenta}];`);
    const ultimo = significado.declarados.at(-1);
    const tipo = ultimo?.nombre === MEDIDA ? ultimo.lectura.tipo : null;
    return tipo?.clase === 'array' && typeof tipo.limite === 'number' ? tipo.limite : null;
  }

  /** Los parámetros que declara un `requires (T a, T b)`, con `T` ya puesto, o por qué no pueden existir. */
  pedidos(
    valores: Valores,
    parametros: string,
  ): readonly Pedido[] | { readonly fallo: string; readonly regla: string | null } | null {
    if (parametros.trim() === '') return [];
    const prologo = this.prologo(valores);
    if (prologo === null) return null;
    const { significado } = this.con(`${prologo}\nvoid ${PEDIDO}(${parametros});`);
    const error = this.errorNuevo(significado);
    if (error !== null) return { fallo: error.mensaje, regla: error.regla };
    const funcion = significado.declarados.at(-1)?.lectura;
    const [capa] = funcion?.capas ?? [];
    if (capa?.clase !== 'funcion' || funcion?.tipo?.clase !== 'funcion') return null;
    const { parametros: tipos } = funcion.tipo;
    return capa.parametros.flatMap(({ nombre }, posicion) => {
      const suyo = tipos[posicion];
      return suyo === undefined ? [] : [{ nombre, tipo: suyo.tipo }];
    });
  }

  /** Qué es una expresión con los valores puestos y unos cuantos nombres declarados delante. */
  tasar(valores: Valores, nombres: readonly Pedido[], expresion: string): Tasacion {
    const prologo = this.prologo(valores);
    const declaradas = nombres.flatMap(({ nombre, tipo }) =>
      nombre === null ? [] : [`extern ${escribirTipo(tipo, `${PROPIO}${nombre}`)};`],
    );
    // Un parámetro tapa lo que se llame igual fuera. Con otro nombre no se confunden.
    const suya = nombres.reduce(
      (texto, { nombre }) => (nombre === null ? texto : renombrar(texto, nombre)),
      expresion,
    );
    if (prologo === null)
      return {
        juicio: null,
        fallo: {
          clase: 'limite',
          mensaje: 'Esta mesa no comprueba condiciones sobre un paquete.',
          regla: null,
        },
      };
    const { analisis, significado } = this.con([prologo, ...declaradas, `(${suya});`].join('\n'));
    const error = this.errorNuevo(significado);
    if (error !== null)
      return {
        juicio: null,
        fallo: { clase: 'error', mensaje: sinPropios(error.mensaje), regla: error.regla },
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
