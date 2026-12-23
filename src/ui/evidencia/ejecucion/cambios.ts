/**
 * Qué ha hecho cada línea: lo que cambia entre dos instantes seguidos y de dónde ha salido.
 *
 * Lo primero es comparar dos fotografías de la memoria. Lo segundo se deduce leyendo la línea: `linea.ts` dice
 * qué puede escribir y en qué orden, `expresiones.ts` calcula e `impresion.ts` casa lo que sale por pantalla.
 * Un origen solo se afirma si da lo que el depurador vio y no hay otra explicación. Una línea con un bucle dentro
 * no se deduce: `recorridos.ts` la ejecuta por todos los caminos y se afirma lo que digan todos.
 */
import type { DatoEnMemoria, InstanteDeEjecucion } from '#dominio/evidencia/evidencia.ts';
import { mismoValor, trocear, valorDeDato } from './expresiones.ts';
import type { Ambito, Fuente, Resultado, Simbolo } from './expresiones.ts';
import { acabaEnSalto, datosImpresos, loQueEspera, puedeEscribir, vaAOtroSitio } from './impresion.ts';
import type { DatoImpreso } from './impresion.ts';
import { cuadra, Linea } from './linea.ts';
import type { Fase } from './linea.ts';
import { destinoDe, estaVacio, esTexto, hiloActivo, indexar } from './memoria.ts';
import type { Contenedor, Memoria } from './memoria.ts';
import { recorrer } from './recorridos.ts';
import type { Arranque, Final, Recorridos } from './recorridos.ts';
import type { Tramo } from './reparto.ts';

export type Origen =
  /** Calculado con estos datos y estos números de la línea. Si es uno solo, es una copia. */
  | { readonly clase: 'fuentes'; readonly fuentes: readonly Fuente[] }
  /** La dirección de algo que ya estaba: `&x`. */
  | { readonly clase: 'direccion'; readonly de: string }
  /** La dirección de un bloque que acaba de nacer. */
  | { readonly clase: 'reserva'; readonly bloque: string }
  /** Lo ha escrito esta línea, y no se sabe más. */
  | { readonly clase: 'linea' };

export interface Escritura {
  readonly id: string;
  /** `null` si no tenía valor. */
  readonly antes: DatoEnMemoria | null;
  readonly despues: DatoEnMemoria;
  /** En un texto, los bytes que han cambiado. En lo demás, vacío. */
  readonly bytes: readonly number[];
  readonly origen: Origen;
}

/** Hasta aquí se cuentan una a una. Un bucle entero en una línea escribe muchas: se dice cuántas y de qué. */
export const CASILLAS_CONTADAS = 3;

/** De un objeto que nace vacío no hay nada que contar: ya se ha dicho que aparece. */
export const lasQueSeCuentan = (escrituras: readonly Escritura[]): readonly Escritura[] =>
  escrituras.filter(({ despues }) => !estaVacio(despues));

/** «Cambian de una vez 8 casillas de `v`», en lugar de decir lo que vale cada una. */
export const seCuentanJuntas = (escrituras: readonly Escritura[]): boolean =>
  lasQueSeCuentan(escrituras).length > CASILLAS_CONTADAS;

export interface Impresion {
  /** Lo nuevo de la salida. */
  readonly texto: string;
  /** Los datos que se han escrito en ella y en qué posición de lo nuevo han quedado. */
  readonly datos: readonly DatoImpreso[];
}

export interface Cambios {
  /** La línea que se ha ejecutado, o `null` si no se sabe cuál. */
  readonly linea: { readonly archivo: string; readonly numero: number } | null;
  readonly escrituras: readonly Escritura[];
  readonly marcosNuevos: readonly string[];
  readonly marcosIdos: readonly string[];
  readonly bloquesNuevos: readonly string[];
  readonly bloquesLiberados: readonly string[];
  /** Lo que se escribe en un bloque que ya estaba libre. No está en ningún dato: el bloque ya no es de nadie. */
  readonly enLibres: readonly {
    readonly bloque: string;
    /** Lo que se escribe, si es un número que se sabe, y de dónde sale. */
    readonly valor: string | null;
    readonly fuentes: readonly Fuente[];
  }[];
  readonly impresion: Impresion | null;
  /** Lo que se ha mandado escribir y todavía no se ve: en un terminal espera al salto de línea. */
  readonly enEspera: string | null;
  /** De dónde sale lo que ha devuelto la función que acaba de volver. */
  readonly devuelto: readonly Fuente[];
}

/** El marco, el bloque o la región en que está lo que señala un puntero. */
function contenedorDe(memoria: Memoria, apuntaA: string | null): string | null {
  const destino = apuntaA === null ? null : destinoDe(memoria, apuntaA);
  if (destino === null) return null;
  return memoria.fichas.get(destino.id)?.contenedor.id ?? destino.id;
}

/** Cómo se guarda un byte de un texto en el que no ha escrito nadie. */
export const SIN_ESCRIBIR = '__';

function bytesDistintos(antes: string | null, despues: string | null): readonly number[] {
  const cuantos = (despues?.length ?? 0) / 2;
  const byteDe = (representacion: string | null, byte: number): string =>
    representacion?.slice(byte * 2, byte * 2 + 2) ?? SIN_ESCRIBIR;
  return Array.from({ length: cuantos }, (_, byte) => byte).filter(
    (byte) => byteDe(antes, byte) !== byteDe(despues, byte),
  );
}

function haCambiado(antes: DatoEnMemoria | undefined, despues: DatoEnMemoria): boolean {
  if (despues.estado === 'sin-inicializar') return false;
  if (antes === undefined || antes.estado === 'sin-inicializar') return true;
  // En Python y en Java no se ve la dirección: solo a qué objeto lleva.
  if (despues.bytes === null && antes.apuntaA !== despues.apuntaA) return true;
  // Una dirección que no cambia puede pasar a señalar otra cosa: el bloque que malloc ha puesto ahí.
  return antes.valor !== despues.valor || antes.representacion !== despues.representacion;
}

/** Lo que se entiende leyendo una línea suelta. En otros lenguajes, el orden y las reglas son otros. */
const DE_C = /\.(?:c|h|cc|cpp|cxx|hh|hpp|hxx|ipp)$/iu;

/** `cola<int>::meter(int)` se llama en el código `meter`. */
const nombreCorto = (funcion: string): string =>
  funcion
    .replace(/\(.*$/u, '')
    .replaceAll(/<[^<>]*>/gu, '')
    .split('::')
    .at(-1) ?? funcion;

/** Un dato que ha cambiado, con lo que valía si se sabe. */
interface Cambiado {
  readonly dato: DatoEnMemoria;
  readonly contenedor: Contenedor;
  readonly conValor: DatoEnMemoria | null;
}

/** Los cambios de una ejecución entera. Cada paso se calcula la primera vez que se pide. */
export class Historia {
  readonly instantes: readonly InstanteDeEjecucion[];
  readonly #lineas: ReadonlyMap<string, readonly string[]>;
  readonly #calculados = new Map<number, Cambios>();
  /** Las funciones que salen en alguna pila. */
  readonly #propias: ReadonlySet<string>;
  readonly #archivos: readonly string[];

  /**
   * `instantes` es la grabación entera: el primero está al principio de su línea. `fuentes` es el texto de cada
   * archivo del ejemplo, por su nombre.
   */
  constructor(instantes: readonly InstanteDeEjecucion[], fuentes: ReadonlyMap<string, string>) {
    this.instantes = instantes;
    this.#lineas = new Map([...fuentes].map(([archivo, texto]) => [archivo, texto.split(/\r?\n/u)]));
    this.#archivos = [
      ...new Set(instantes.flatMap(({ hilos: [{ archivo, linea }] }) => (linea === null ? [] : [archivo]))),
    ];
    this.#propias = new Set(
      instantes.flatMap(({ hilos }) =>
        hilos.flatMap(({ pila }) => pila.map(({ funcion }) => nombreCorto(funcion))),
      ),
    );
  }

  memoria(indice: number): Memoria {
    const instante = this.instantes[indice];
    if (instante === undefined) throw new RangeError(`La ejecución no tiene un instante ${indice}`);
    return indexar(instante);
  }

  /** Los archivos por los que pasa el programa, en el orden en que se llega a ellos. */
  get archivos(): readonly string[] {
    return this.#archivos;
  }

  textoDeLinea(archivo: string, numero: number): string {
    return this.#lineas.get(archivo)?.[numero - 1] ?? '';
  }

  /** Lo que cambia del instante `indice` al siguiente. */
  cambios(indice: number): Cambios {
    let cambios = this.#calculados.get(indice);
    if (cambios === undefined) {
      cambios = this.#calcular(indice);
      this.#calculados.set(indice, cambios);
    }
    return cambios;
  }

  #simbolos(indice: number): readonly Simbolo[] {
    const instante = this.instantes[indice];
    if (instante === undefined) return [];
    const { archivo, linea } = hiloActivo(instante);
    return linea === null || !DE_C.test(archivo) ? [] : trocear(this.textoDeLinea(archivo, linea));
  }

  /** La parada anterior de la misma llamada, o −1 si es la primera. */
  #paradaAnterior(indice: number): number {
    const marco = this.memoria(indice).activo?.id;
    for (let k = indice - 1; marco !== undefined && k >= 0; k--) {
      const memoria = this.memoria(k);
      if (memoria.activo?.id === marco) return k;
      if (!memoria.contenedores.has(marco)) return -1;
    }
    return -1;
  }

  /** Lo que ha dejado en el registro la última función, si la línea no la llama dos veces. */
  #devuelto(indice: number, simbolos: readonly Simbolo[]): NonNullable<Ambito['devuelto']> | null {
    const { devuelto } = this.memoria(indice).instante;
    const valor = devuelto === undefined ? null : valorDeDato(devuelto);
    if (devuelto === undefined || valor === null || indice === 0) return null;
    const ido = this.memoria(indice - 1).contenedores.get(devuelto.marco);
    if (ido?.clase !== 'marco') return null;
    const funcion = nombreCorto(ido.marco.funcion);
    const veces = simbolos.filter(
      ({ clase, texto }, lugar) =>
        clase === 'nombre' && texto === funcion && simbolos[lugar + 1]?.texto === '(',
    ).length;
    return veces === 1 ? { funcion, valor } : null;
  }

  /** La línea que se ejecuta en un paso, con la memoria de antes y la de después. */
  #linea(indice: number): Linea {
    const simbolos = this.#simbolos(indice);
    const memoria = this.memoria(indice);
    const devuelto = this.#devuelto(indice, simbolos);
    const { linea } = hiloActivo(memoria.instante);
    const antes = { memoria, marco: memoria.activo?.id ?? '', linea, devuelto };
    return new Linea({
      simbolos,
      antes,
      despues: { ...antes, memoria: this.memoria(indice + 1) },
      propias: this.#propias,
      fase: this.#fase(indice, simbolos),
      alEmpezar: this.#aMedias(indice) ? this.memoria(Math.max(0, this.#paradaAnterior(indice))) : null,
    });
  }

  /** El paso empieza en mitad de una línea, porque vuelve de una función a la que ha llamado. */
  #aMedias(indice: number): boolean {
    if (indice === 0) return false;
    const marco = this.memoria(indice).activo?.id;
    const previo = this.memoria(indice - 1).activo?.id;
    return marco !== previo && this.#paradaAnterior(indice) >= 0;
  }

  /** Si a un `for` se llega de fuera o de dar una vuelta. Lo dice la última línea por la que se pasó. */
  #fase(indice: number, simbolos: readonly Simbolo[]): Fase {
    const { archivo, linea } = hiloActivo(this.memoria(indice).instante);
    if (linea === null || !simbolos.some(({ clase, texto }) => clase === 'nombre' && texto === 'for')) {
      return 'no-se-sabe';
    }
    const fin = this.#finDelBucle(archivo, linea);
    for (let k = this.#paradaAnterior(indice); k >= 0; k = this.#paradaAnterior(k)) {
      const previa = hiloActivo(this.memoria(k).instante).linea;
      if (previa === linea) continue;
      if (previa === null || fin === null) return 'no-se-sabe';
      return previa > linea && previa <= fin ? 'vuelve' : 'entra';
    }
    return 'no-se-sabe';
  }

  /** La última línea del cuerpo del bucle que se abre en una. */
  #finDelBucle(archivo: string, numero: number): number | null {
    const lineas = this.#lineas.get(archivo) ?? [];
    let abiertos = 0;
    let enCabecera = true;
    let acabado: number | null = null;
    for (let actual = numero; actual <= lineas.length; actual++) {
      const simbolos = trocear(this.textoDeLinea(archivo, actual));
      for (const [lugar, { clase, texto }] of simbolos.entries()) {
        if (actual === numero && lugar < simbolos.findIndex((simbolo) => simbolo.texto === 'for')) continue;
        // Detrás de un `if` sin llaves puede venir su `else`, que también es del bucle.
        if (acabado !== null && texto !== 'else') return acabado;
        acabado = null;
        if (clase !== 'signo') continue;
        if (['(', '[', '{'].includes(texto)) abiertos++;
        if ([')', ']', '}'].includes(texto)) abiertos--;
        if (abiertos < 0) return null;
        if (enCabecera) {
          enCabecera = !(texto === ')' && abiertos === 0);
          continue;
        }
        if (abiertos === 0 && (texto === ';' || texto === '}')) acabado = actual;
      }
    }
    return acabado;
  }

  #calcular(indice: number): Cambios {
    const antes = this.memoria(indice);
    const despues = this.memoria(indice + 1);
    const hilo = hiloActivo(antes.instante);
    const linea = this.#linea(indice);

    const marcosNuevos = this.#soloEn(despues, antes, 'marco');
    const bloquesNuevos = this.#soloEn(despues, antes, 'bloque');
    const recorridos = linea.conBucle ? this.#recorridos(indice, linea) : null;
    const argumentos = linea.conBucle
      ? this.#argumentosDe(recorridos, marcosNuevos, despues)
      : this.#argumentos(linea, marcosNuevos, despues);
    const escrituras = this.#cambiados(indice).map(({ dato, contenedor, conValor }): Escritura => {
      const bytes = esTexto(dato)
        ? bytesDistintos(conValor?.representacion ?? null, dato.representacion)
        : [];
      const apuntado = contenedorDe(despues, dato.apuntaA);
      const calculado = (): Resultado | null => {
        if (contenedor.clase === 'marco' && marcosNuevos.includes(contenedor.id))
          return argumentos.get(dato.id) ?? null;
        if (!linea.conBucle) return this.#origenEn(linea, dato, bytes, conValor === null);
        const suyo = esTexto(dato) && bytes.length === 1 ? `${dato.id}[${bytes[0] ?? 0}]` : dato.id;
        return recorridos?.escrito.get(suyo) ?? null;
      };
      const origen: Origen =
        apuntado !== null && bloquesNuevos.includes(apuntado)
          ? { clase: 'reserva', bloque: apuntado }
          : (this.#aOrigen(calculado()) ?? { clase: 'linea' });
      return { id: dato.id, antes: conValor, despues: dato, bytes, origen };
    });
    return {
      linea: hilo.linea === null ? null : { archivo: hilo.archivo, numero: hilo.linea },
      escrituras,
      marcosNuevos,
      marcosIdos: this.#soloEn(antes, despues, 'marco'),
      bloquesNuevos,
      bloquesLiberados: despues.instante.dinamica
        .filter(({ id, estado }) => {
          const previo = antes.contenedores.get(id);
          return estado === 'liberado' && previo?.clase === 'bloque' && previo.bloque.estado === 'reservado';
        })
        .map(({ id }) => id),
      enLibres: linea.enLibre().flatMap(({ apuntaA, valor }) => {
        const bloque = contenedorDe(antes, apuntaA);
        if (bloque === null) return [];
        const numero = valor?.valor.clase === 'numero' ? String(valor.valor.numero) : null;
        return [{ bloque, valor: numero, fuentes: valor?.fuentes ?? [] }];
      }),
      impresion: this.#impresion(indice, linea, recorridos, marcosNuevos.length === 0),
      enEspera: this.#salidaNueva(indice) === null ? loQueEspera(linea) : null,
      devuelto: this.#fuentesDeLoDevuelto(indice + 1),
    };
  }

  #cambiados(indice: number): readonly Cambiado[] {
    const antes = this.memoria(indice);
    return [...this.memoria(indice + 1).fichas.values()].flatMap(({ dato, contenedor }) => {
      if (dato.partes.length > 0) return [];
      const previo = antes.fichas.get(dato.id)?.dato;
      if (!haCambiado(previo, dato)) return [];
      // Lo global que solo ahora se ve (una cadena literal a la que apunta alguien) ya estaba ahí.
      if (previo === undefined && contenedor.clase === 'region') return [];
      const conValor = previo !== undefined && previo.estado !== 'sin-inicializar' ? previo : null;
      return [{ dato, contenedor, conValor }];
    });
  }

  // — Una línea con un bucle dentro ———————————————————————————————————————————————————————————

  /** Lo que tienen en común todos los caminos que pudo seguir, o `null` si no se sabe. */
  #recorridos(indice: number, { simbolos }: Linea): Recorridos | null {
    const [antes, despues] = [this.memoria(indice), this.memoria(indice + 1)];
    const [arranque, final] = [this.#arranque(indice), this.#final(indice)];
    if (arranque === null || final === null || antes.activo === null) return null;
    const nuevos = new Set(this.#soloEn(despues, antes, 'marco'));
    const texto = this.#salidaNueva(indice);
    return recorrer({
      simbolos,
      antes,
      despues,
      marco: antes.activo.id,
      linea: hiloActivo(antes.instante).linea,
      propias: this.#propias,
      arranque,
      final,
      cambiados: this.#cambiados(indice)
        .filter(({ contenedor }) => !nuevos.has(contenedor.id))
        .map(({ dato }) => dato.id),
      salida: texto === null ? null : { texto, pendiente: this.#quedaPorVer(indice) },
    });
  }

  /** Por dónde pudo empezar el paso, o `null` si no hay manera de saberlo. */
  #arranque(indice: number): Arranque | null {
    const memoria = this.memoria(indice);
    const marco = memoria.activo?.id;
    if (indice === 0) return { clase: 'principio' };
    const previa = this.memoria(indice - 1);
    const [hilo, hiloPrevio] = [hiloActivo(memoria.instante), hiloActivo(previa.instante)];
    if (marco === undefined || hilo.id !== hiloPrevio.id) return null;
    if (previa.activo?.id === marco) {
      const misma = hilo.linea === hiloPrevio.linea && hilo.archivo === hiloPrevio.archivo;
      return { clase: misma ? 'cualquiera' : 'principio' };
    }
    if (!previa.contenedores.has(marco)) return { clase: 'principio' };
    const parada = this.#paradaAnterior(indice);
    // Una función que no devuelve nada acaba con la línea que la llamó: se está ya en la siguiente.
    const desde = parada < 0 ? null : hiloActivo(this.memoria(parada).instante);
    if (desde !== null && (desde.linea !== hilo.linea || desde.archivo !== hilo.archivo)) {
      return { clase: 'principio' };
    }
    const alEntrar = this.memoria(parada + 1);
    if (parada < 0 || alEntrar.activo === null || hiloActivo(alEntrar.instante).id !== hilo.id) return null;
    const { devuelto } = memoria.instante;
    return {
      clase: 'vuelta',
      funcion: nombreCorto(alEntrar.activo.funcion),
      valor: devuelto?.marco === alEntrar.activo.id ? valorDeDato(devuelto) : null,
      alEntrar,
    };
  }

  /** Dónde acaba el paso, o `null` si no hay manera de saberlo. */
  #final(indice: number): Final | null {
    const [antes, despues] = [this.memoria(indice), this.memoria(indice + 1)];
    const [hilo, siguiente] = [hiloActivo(antes.instante), hiloActivo(despues.instante)];
    if (hilo.id !== siguiente.id || siguiente.linea === null || antes.activo === null) return null;
    const [nuevo] = this.#soloEn(despues, antes, 'marco');
    const contenedor = despues.contenedores.get(nuevo ?? '');
    if (contenedor?.clase === 'marco') {
      const { funcion, datos } = contenedor.marco;
      const parametros = datos.filter(({ nombre }) => nombre !== 'this');
      return { clase: 'entra', funcion: nombreCorto(funcion), parametros };
    }
    if (!despues.contenedores.has(antes.activo.id)) return { clase: 'vuelve' };
    if (despues.activo?.id !== antes.activo.id) return null;
    const misma = hilo.linea === siguiente.linea && hilo.archivo === siguiente.archivo;
    return { clase: misma ? 'sigue' : 'sale' };
  }

  #argumentosDe(
    recorridos: Recorridos | null,
    nuevos: readonly string[],
    despues: Memoria,
  ): ReadonlyMap<string, Resultado | null> {
    const contenedor = despues.contenedores.get(nuevos[0] ?? '');
    if (contenedor?.clase !== 'marco') return new Map();
    const parametros = contenedor.marco.datos.filter(({ nombre }) => nombre !== 'this');
    return new Map(parametros.map(({ id }, lugar) => [id, recorridos?.argumentos[lugar] ?? null]));
  }

  // ————————————————————————————————————————————————————————————————————————————————————

  #soloEn(donde: Memoria, ausente: Memoria, clase: 'marco' | 'bloque'): readonly string[] {
    return [...donde.contenedores.values()]
      .filter((contenedor) => contenedor.clase === clase && !ausente.contenedores.has(contenedor.id))
      .map(({ id }) => id);
  }

  #aOrigen(resultado: Resultado | null): Origen | null {
    if (resultado === null) return null;
    const { valor, fuentes, direccion } = resultado;
    if (direccion !== true && fuentes.length > 0) return { clase: 'fuentes', fuentes };
    return valor.clase === 'puntero' && valor.apuntaA !== null
      ? { clase: 'direccion', de: valor.apuntaA }
      : null;
  }

  /** De un texto en el que cambia un solo byte se busca quién ha escrito ese byte. */
  #origenEn(
    linea: Linea,
    dato: DatoEnMemoria,
    bytes: readonly number[],
    sinValor: boolean,
  ): Resultado | null {
    const [byte] = bytes;
    const entero = linea.origenDe(dato.id, dato, sinValor);
    if (entero !== null || !esTexto(dato) || bytes.length !== 1 || byte === undefined) return entero;
    const crudo = Number.parseInt(dato.representacion?.slice(byte * 2, byte * 2 + 2) ?? '', 16);
    const caracter = { ...dato, tipo: 'char', bytes: 1, valor: String(crudo > 127 ? crudo - 256 : crudo) };
    return linea.origenDe(`${dato.id}[${byte}]`, caracter, sinValor);
  }

  /**
   * De dónde sale cada parámetro de la función a la que se acaba de entrar. Si la línea la llama varias veces,
   * se descartan las llamadas que no darían esos valores, y las que quedan tienen que decir lo mismo.
   */
  #argumentos(
    linea: Linea,
    nuevos: readonly string[],
    despues: Memoria,
  ): ReadonlyMap<string, Resultado | null> {
    const contenedor = despues.contenedores.get(nuevos[0] ?? '');
    if (contenedor?.clase !== 'marco') return new Map();
    const { funcion, datos } = contenedor.marco;
    const parametros = datos.filter(({ nombre }) => nombre !== 'this');
    const posibles = linea
      .llamadas()
      .filter((llamada) => llamada.funcion === nombreCorto(funcion))
      .map(({ argumentos }) =>
        argumentos.map((argumento: Tramo, lugar) => {
          const parametro = parametros[lugar];
          const resultado = linea.evaluarAlEntrar(argumento, argumentos)?.resultado ?? null;
          const como =
            parametro === undefined || resultado === null
              ? 'puede'
              : cuadra(despues, resultado.valor, parametro);
          return { id: parametro?.id ?? '', resultado: como === 'si' ? resultado : null, como };
        }),
      )
      .filter((argumentos) => argumentos.every(({ como }) => como !== 'no'));
    const [primera = [], ...otras] = posibles;
    return new Map(
      primera.map(({ id, resultado }, lugar) => {
        const coinciden = otras.every(
          (otra) => JSON.stringify(otra[lugar]?.resultado) === JSON.stringify(resultado),
        );
        return [id, coinciden ? resultado : null];
      }),
    );
  }

  #salidaNueva(indice: number): string | null {
    const previa = this.instantes[indice]?.salida ?? '';
    const salida = this.instantes[indice + 1]?.salida ?? '';
    return salida === previa || !salida.startsWith(previa) ? null : salida.slice(previa.length);
  }

  #impresion(
    indice: number,
    linea: Linea,
    recorridos: Recorridos | null,
    hastaElFinal: boolean,
  ): Impresion | null {
    const texto = this.#salidaNueva(indice);
    if (texto === null) return null;
    if (linea.conBucle) return { texto, datos: vaAOtroSitio(linea) ? [] : (recorridos?.impresos ?? []) };
    const situacion = {
      desdeElPrincipio: !this.#aMedias(indice),
      hastaElFinal,
      pendiente: this.#quedaPorVer(indice),
    };
    return { texto, datos: datosImpresos(linea, texto, situacion) };
  }

  /** En un terminal, lo que se escribe no se ve hasta que hay un salto de línea. */
  #quedaPorVer(indice: number): boolean {
    const visto = (k: number): string => this.instantes[k]?.salida ?? '';
    // Si se ha visto media línea, es que no se guarda nada.
    if (visto(indice) !== '' && !visto(indice).endsWith('\n')) return false;
    for (let k = indice - 1; k >= 0; k--) {
      const linea = this.#linea(k);
      if (!puedeEscribir(linea)) continue;
      return visto(k) === visto(k + 1) || !acabaEnSalto(linea);
    }
    return false;
  }

  /** Lo que se leyó para calcular lo devuelto: se busca hacia atrás el `return` de ese marco. */
  #fuentesDeLoDevuelto(indice: number): readonly Fuente[] {
    const devuelto = this.instantes[indice]?.devuelto;
    const esperado = devuelto === undefined ? null : valorDeDato(devuelto);
    if (devuelto === undefined || esperado === null) return [];
    for (let k = indice - 1; k >= 0; k--) {
      const memoria = this.memoria(k);
      if (!memoria.contenedores.has(devuelto.marco)) return [];
      if (memoria.activo?.id !== devuelto.marco) continue;
      const simbolos = this.#simbolos(k);
      // La llave que cierra la función es la última parada; la de antes es la del `return`.
      if (simbolos.length > 0 && simbolos.every(({ texto }) => texto === '}')) continue;
      const linea = this.#linea(k);
      const retorno = linea.conBucle ? null : linea.retorno();
      const resultado = linea.conBucle
        ? (this.#recorridos(k, linea)?.devuelto ?? null)
        : retorno === null
          ? null
          : (linea.evaluar(retorno)?.resultado ?? null);
      return resultado !== null && mismoValor(memoria, resultado.valor, esperado) ? resultado.fuentes : [];
    }
    return [];
  }
}
