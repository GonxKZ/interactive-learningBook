/**
 * Qué ha hecho cada línea: lo que cambia entre dos instantes seguidos y de dónde ha salido.
 *
 * Lo primero es comparar dos fotografías de la memoria. Lo segundo se deduce leyendo la línea
 * (`expresiones.ts`), y solo se afirma si el cálculo da lo que el depurador vio.
 */
import type { DatoEnMemoria, InstanteDeEjecucion } from '#dominio/evidencia/evidencia.ts';
import { componer, evaluarExpresion, mismoValor, sitioDe, trocear, valorDeDato } from './expresiones.ts';
import type { Ambito, Fuente, Resultado, Simbolo, Valor } from './expresiones.ts';
import { destinoDe, esTexto, hiloActivo, indexar } from './memoria.ts';
import type { Memoria } from './memoria.ts';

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

export interface Impresion {
  /** Lo nuevo de la salida. */
  readonly texto: string;
  /** Los datos que se han escrito en ella y en qué posición de lo nuevo han quedado. */
  readonly datos: readonly { readonly fuente: Fuente; readonly texto: string; readonly lugar: number }[];
}

export interface Cambios {
  /** La línea que se ha ejecutado, o `null` si no se sabe cuál. */
  readonly linea: { readonly archivo: string; readonly numero: number } | null;
  readonly escrituras: readonly Escritura[];
  readonly marcosNuevos: readonly string[];
  readonly marcosIdos: readonly string[];
  readonly bloquesNuevos: readonly string[];
  readonly bloquesLiberados: readonly string[];
  readonly impresion: Impresion | null;
  /** De dónde sale lo que ha devuelto la función que acaba de volver. */
  readonly devuelto: readonly Fuente[];
}

const ASIGNACIONES = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
const ABRE = new Set(['(', '[', '{']);
const CIERRA = new Set([')', ']', '}']);

/** Desde un símbolo hasta donde acaba su expresión: una coma, un punto y coma o un cierre que no es suyo. */
function hastaElFinal(simbolos: readonly Simbolo[], desde: number): number {
  let abiertos = 0;
  for (let lugar = desde; lugar < simbolos.length; lugar++) {
    const { clase, texto } = simbolos[lugar] ?? { clase: 'signo', texto: '' };
    if (clase !== 'signo') continue;
    if (ABRE.has(texto)) abiertos++;
    else if (CIERRA.has(texto) && --abiertos < 0) return lugar;
    else if (abiertos === 0 && (texto === ',' || texto === ';')) return lugar;
  }
  return simbolos.length;
}

/** Desde dónde empieza lo que hay a la izquierda de un símbolo. */
function desdeElPrincipio(simbolos: readonly Simbolo[], hasta: number): number {
  let cerrados = 0;
  for (let lugar = hasta - 1; lugar >= 0; lugar--) {
    const { clase, texto } = simbolos[lugar] ?? { clase: 'signo', texto: '' };
    if (clase !== 'signo') continue;
    if (CIERRA.has(texto)) cerrados++;
    else if (ABRE.has(texto) && --cerrados < 0) return lugar + 1;
    else if (cerrados === 0 && (texto === ',' || texto === ';' || texto === '}')) return lugar + 1;
  }
  return 0;
}

/** Los trozos separados por comas entre un paréntesis o una llave y su pareja. */
function porComas(simbolos: readonly Simbolo[], abierto: number): readonly (readonly Simbolo[])[] {
  const partes: (readonly Simbolo[])[] = [];
  let desde = abierto + 1;
  while (desde < simbolos.length) {
    const hasta = hastaElFinal(simbolos, desde);
    if (hasta > desde) partes.push(simbolos.slice(desde, hasta));
    if (simbolos[hasta]?.texto !== ',') break;
    desde = hasta + 1;
  }
  return partes;
}

/** Una escritura que la línea podría haber hecho. */
interface Candidata {
  readonly id: string;
  /** Lo que habría escrito, calculado con la memoria que se le dé. */
  readonly calcular: (ambito: Ambito) => Resultado | null;
}

/** El último nombre de una declaración: en `struct nodo *nuevo`, `nuevo`; en `int v[6]`, `v`. */
function declarado(simbolos: readonly Simbolo[]): string | null {
  const corchete = simbolos.findIndex(({ texto }) => texto === '[');
  const nombres = (corchete < 0 ? simbolos : simbolos.slice(0, corchete)).filter(
    ({ clase }) => clase === 'nombre',
  );
  return nombres.at(-1)?.texto ?? null;
}

function candidatasDe(simbolos: readonly Simbolo[], previo: Ambito, despues: Memoria): readonly Candidata[] {
  const candidatas: Candidata[] = [];
  const visible = (nombre: string): DatoEnMemoria | undefined => {
    const marco = despues.contenedores.get(previo.marco);
    return marco?.clase === 'marco'
      ? marco.marco.datos.findLast((dato) => dato.nombre === nombre)
      : undefined;
  };
  const objetivo = (desde: number, hasta: number): string | null => {
    const izquierda = simbolos.slice(desde, hasta);
    const sitio = sitioDe(izquierda, previo);
    if (sitio !== null) return sitio;
    const nombre = declarado(izquierda);
    return nombre === null ? null : (visible(nombre)?.id ?? null);
  };
  simbolos.forEach(({ clase, texto }, lugar) => {
    if (clase !== 'signo') return;
    if (texto === '++' || texto === '--') {
      const siguiente = simbolos[lugar + 1];
      const prefijo = siguiente?.clase === 'nombre';
      const id = prefijo
        ? objetivo(lugar + 1, hastaElFinal(simbolos, lugar + 1))
        : objetivo(desdeElPrincipio(simbolos, lugar), lugar);
      if (id === null) return;
      candidatas.push({
        id,
        calcular: (ambito) => {
          const tramo = prefijo
            ? simbolos.slice(lugar + 1, hastaElFinal(simbolos, lugar + 1))
            : simbolos.slice(desdeElPrincipio(simbolos, lugar), lugar);
          const antes = evaluarExpresion(tramo, ambito);
          if (antes === null) return null;
          const uno: Simbolo = { clase: 'numero', texto: '1', desde: 0, hasta: 0 };
          const signo: Simbolo = { clase: 'signo', texto: texto === '++' ? '+' : '-', desde: 0, hasta: 0 };
          const suma = evaluarExpresion([...tramo, signo, uno], ambito);
          // El 1 no está escrito en la línea: la única fuente es la propia variable.
          return suma === null ? null : { valor: suma.valor, fuentes: antes.fuentes };
        },
      });
      return;
    }
    if (!ASIGNACIONES.has(texto)) return;
    const principio = desdeElPrincipio(simbolos, lugar);
    const id = objetivo(principio, lugar);
    if (id === null) return;
    const primero = simbolos[lugar + 1];
    if (primero?.texto === '{') {
      const partes = despues.fichas.get(id)?.dato.partes ?? [];
      porComas(simbolos, lugar + 1).forEach((elemento, indice) => {
        const parte = partes[indice];
        if (parte !== undefined) {
          candidatas.push({ id: parte.id, calcular: (ambito) => evaluarExpresion(elemento, ambito) });
        }
      });
      return;
    }
    const derecha = simbolos.slice(lugar + 1, hastaElFinal(simbolos, lugar + 1));
    candidatas.push({
      id,
      calcular: (ambito) => {
        const resultado = evaluarExpresion(derecha, ambito);
        if (resultado === null || texto === '=') return resultado;
        const antes = evaluarExpresion(simbolos.slice(principio, lugar), ambito);
        const valor = antes === null ? null : componer(texto.slice(0, -1), antes.valor, resultado.valor);
        return antes === null || valor === null
          ? null
          : { valor, fuentes: [...antes.fuentes, ...resultado.fuentes] };
      },
    });
  });
  return candidatas;
}

/** Los argumentos de cada llamada de la línea, con el nombre de la función. */
function llamadasDe(
  simbolos: readonly Simbolo[],
): readonly { readonly funcion: string; readonly argumentos: readonly (readonly Simbolo[])[] }[] {
  return simbolos.flatMap(({ clase, texto }, lugar) =>
    clase === 'nombre' && simbolos[lugar + 1]?.texto === '('
      ? [{ funcion: texto, argumentos: porComas(simbolos, lugar + 1) }]
      : [],
  );
}

function origenDe(memoria: Memoria, resultado: Resultado | null, esperado: Valor | null): Origen | null {
  if (resultado === null || esperado === null || !mismoValor(memoria, resultado.valor, esperado)) return null;
  const { valor, fuentes, direccion } = resultado;
  if (direccion !== true && fuentes.length > 0) return { clase: 'fuentes', fuentes };
  return valor.clase === 'puntero' && valor.apuntaA !== null
    ? { clase: 'direccion', de: valor.apuntaA }
    : null;
}

/** «Salió de sí mismo» no explica nada. */
function esCircular(origen: Origen, id: string): boolean {
  return (
    origen.clase === 'fuentes' &&
    origen.fuentes.every((fuente) => fuente.clase === 'dato' && fuente.id === id && !fuente.camino)
  );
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
  // Una dirección que no cambia puede pasar a señalar otra cosa: el bloque que malloc ha puesto ahí.
  return antes.valor !== despues.valor || antes.representacion !== despues.representacion;
}

/** Lo que hace falta para buscar de dónde sale cada escritura de un paso. */
interface Paso {
  readonly candidatas: readonly Candidata[];
  /** La memoria de antes de la línea y, por si hace falta, la de después. */
  readonly ambitos: readonly Ambito[];
  readonly despues: Memoria;
  readonly bloquesNuevos: readonly string[];
  readonly simbolos: readonly Simbolo[];
}

/** Los cambios de una ejecución entera. Cada paso se calcula la primera vez que se pide. */
export class Historia {
  readonly instantes: readonly InstanteDeEjecucion[];
  readonly #lineas: ReadonlyMap<string, readonly string[]>;
  readonly #calculados = new Map<number, Cambios>();

  /** `fuentes` es el texto de cada archivo del ejemplo, por su nombre. */
  constructor(instantes: readonly InstanteDeEjecucion[], fuentes: ReadonlyMap<string, string>) {
    this.instantes = instantes;
    this.#lineas = new Map([...fuentes].map(([archivo, texto]) => [archivo, texto.split(/\r?\n/u)]));
  }

  memoria(indice: number): Memoria {
    const instante = this.instantes[indice];
    if (instante === undefined) throw new RangeError(`La ejecución no tiene un instante ${indice}`);
    return indexar(instante);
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
    return linea === null ? [] : trocear(this.textoDeLinea(archivo, linea));
  }

  #ambito(indice: number): Ambito {
    const memoria = this.memoria(indice);
    const { devuelto } = memoria.instante;
    const valor = devuelto === undefined ? null : valorDeDato(devuelto);
    const ido =
      devuelto === undefined || indice === 0
        ? undefined
        : this.memoria(indice - 1).contenedores.get(devuelto.marco);
    return {
      memoria,
      marco: memoria.activo?.id ?? '',
      devuelto: valor === null || ido?.clase !== 'marco' ? null : { funcion: ido.marco.funcion, valor },
    };
  }

  #calcular(indice: number): Cambios {
    const antes = this.memoria(indice);
    const despues = this.memoria(indice + 1);
    const hilo = hiloActivo(antes.instante);
    const simbolos = this.#simbolos(indice);
    const ambito = this.#ambito(indice);
    // Una línea hace varias cosas, y lo que calcula al final usa lo que acaba de escribir: en
    // `for (…; i++) f(i)`, el argumento es el `i` ya aumentado.
    const ambitos = [ambito, { ...ambito, memoria: despues }];

    const marcosNuevos = this.#soloEn(despues, antes, 'marco');
    const bloquesNuevos = this.#soloEn(despues, antes, 'bloque');
    const candidatas = [
      ...candidatasDe(simbolos, ambito, despues),
      ...this.#argumentos(simbolos, marcosNuevos, despues),
    ];
    const escrituras: Escritura[] = [];
    for (const { dato, contenedor } of despues.fichas.values()) {
      if (dato.partes.length > 0) continue;
      const previo = antes.fichas.get(dato.id)?.dato;
      if (!haCambiado(previo, dato)) continue;
      // Lo global que solo ahora se ve (una cadena literal a la que apunta alguien) ya estaba ahí.
      if (previo === undefined && contenedor.clase === 'region') continue;
      const conValor = previo !== undefined && previo.estado !== 'sin-inicializar' ? previo : null;
      escrituras.push(
        this.#escritura(dato, conValor, { candidatas, ambitos, despues, bloquesNuevos, simbolos }),
      );
    }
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
      impresion: this.#impresion(antes, despues, simbolos, ambitos),
      devuelto: this.#fuentesDeLoDevuelto(indice + 1),
    };
  }

  #soloEn(donde: Memoria, ausente: Memoria, clase: 'marco' | 'bloque'): readonly string[] {
    return [...donde.contenedores.values()]
      .filter((contenedor) => contenedor.clase === clase && !ausente.contenedores.has(contenedor.id))
      .map(({ id }) => id);
  }

  #argumentos(
    simbolos: readonly Simbolo[],
    nuevos: readonly string[],
    despues: Memoria,
  ): readonly Candidata[] {
    const contenedor = despues.contenedores.get(nuevos[0] ?? '');
    if (contenedor?.clase !== 'marco') return [];
    const { funcion, datos } = contenedor.marco;
    const corto = funcion.split('::').at(-1);
    const llamada = llamadasDe(simbolos).find(({ funcion: nombre }) => nombre === corto);
    const parametros = datos.filter(({ nombre }) => nombre !== 'this');
    return (llamada?.argumentos ?? []).flatMap((argumento, lugar) => {
      const parametro = parametros[lugar];
      return parametro === undefined
        ? []
        : [{ id: parametro.id, calcular: (ambito: Ambito) => evaluarExpresion(argumento, ambito) }];
    });
  }

  #escritura(dato: DatoEnMemoria, antes: DatoEnMemoria | null, paso: Paso): Escritura {
    const comun = { id: dato.id, antes, despues: dato };
    if (esTexto(dato)) {
      const bytes = bytesDistintos(antes?.representacion ?? null, dato.representacion);
      return { ...comun, bytes, origen: this.#origenDeTexto(dato, bytes, paso) };
    }
    const bloque = contenedorDe(paso.despues, dato.apuntaA);
    if (bloque !== null && paso.bloquesNuevos.includes(bloque)) {
      return { ...comun, bytes: [], origen: { clase: 'reserva', bloque } };
    }
    return { ...comun, bytes: [], origen: this.#buscarOrigen(dato.id, valorDeDato(dato), paso) };
  }

  #buscarOrigen(id: string, esperado: Valor | null, { candidatas, ambitos, despues }: Paso): Origen {
    for (const ambito of ambitos) {
      for (const candidata of candidatas) {
        if (candidata.id !== id) continue;
        const origen = origenDe(despues, candidata.calcular(ambito), esperado);
        const vale = origen !== null && (ambito === ambitos[0] || !esCircular(origen, id));
        if (vale) return origen;
      }
    }
    return { clase: 'linea' };
  }

  #origenDeTexto(dato: DatoEnMemoria, bytes: readonly number[], paso: Paso): Origen {
    const [byte] = bytes;
    if (bytes.length === 1 && byte !== undefined) {
      const crudo = Number.parseInt(dato.representacion?.slice(byte * 2, byte * 2 + 2) ?? '', 16);
      const esperado: Valor = { clase: 'numero', numero: crudo > 127 ? crudo - 256 : crudo };
      return this.#buscarOrigen(`${dato.id}[${byte}]`, esperado, paso);
    }
    const literal = paso.simbolos.find(({ clase, texto }) => clase === 'texto' && texto === dato.valor);
    if (literal === undefined) return { clase: 'linea' };
    const { texto, desde, hasta } = literal;
    return { clase: 'fuentes', fuentes: [{ clase: 'literal', texto, desde, hasta }] };
  }

  #impresion(
    antes: Memoria,
    despues: Memoria,
    simbolos: readonly Simbolo[],
    ambitos: readonly Ambito[],
  ): Impresion | null {
    const previa = antes.instante.salida;
    const { salida } = despues.instante;
    if (salida === previa || !salida.startsWith(previa)) return null;
    const texto = salida.slice(previa.length);
    const datos: { fuente: Fuente; texto: string; lugar: number }[] = [];
    let desde = 0;
    for (const argumento of llamadasDe(simbolos).flatMap(({ argumentos }) => argumentos)) {
      for (const ambito of ambitos) {
        const resultado = evaluarExpresion(argumento, ambito);
        const fuente = resultado?.fuentes.at(-1);
        const escrito = resultado === null ? null : this.#comoSeEscribe(ambito.memoria, resultado.valor);
        if (escrito === null || escrito === '' || fuente === undefined || fuente.clase === 'literal')
          continue;
        const lugar = texto.indexOf(escrito, desde);
        if (lugar < 0) continue;
        datos.push({ fuente, texto: escrito, lugar });
        desde = lugar + escrito.length;
        break;
      }
    }
    return { texto, datos };
  }

  /** Un número, tal cual; un puntero a un texto, ese texto. */
  #comoSeEscribe(memoria: Memoria, valor: Valor): string | null {
    if (valor.clase === 'numero') return String(valor.numero);
    const destino = valor.apuntaA === null ? null : destinoDe(memoria, valor.apuntaA);
    const dato = destino === null ? undefined : memoria.fichas.get(destino.id)?.dato;
    return dato !== undefined && esTexto(dato) ? dato.valor.slice(1 + (destino?.byte ?? 0), -1) : null;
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
      const vuelta = simbolos.findIndex(({ texto }) => texto === 'return');
      if (vuelta < 0) continue;
      const resultado = evaluarExpresion(
        simbolos.slice(vuelta + 1, hastaElFinal(simbolos, vuelta + 1)),
        this.#ambito(k),
      );
      return resultado !== null && mismoValor(memoria, resultado.valor, esperado) ? resultado.fuentes : [];
    }
    return [];
  }
}
