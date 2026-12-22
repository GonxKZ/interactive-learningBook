/**
 * Qué puede escribir una línea de C o de C++, y en qué orden hace las cosas.
 *
 * Que un cálculo dé el valor que vio el depurador no basta para decir que salió de ahí: en un bucle circular
 * el `0` del principio vale lo mismo que `(turno + 1) % 3` al dar la vuelta. Por eso se apuntan todas las
 * escrituras que la línea podría hacer, también las que no se entienden, y un origen solo se da por bueno si
 * ninguna otra lo explica. Lo que lee cada expresión se busca en la memoria de antes o en la de después,
 * según lo que se haya escrito para entonces; si no se puede saber, no se dice nada.
 */
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';
import { buscarSitio, componer, esNulo, leerExpresion, mismoValor, valorDeDato } from './expresiones.ts';
import type { Ambito, Lectura, Resultado, Simbolo, Valor } from './expresiones.ts';
import { destinoDe, esTexto, indexar } from './memoria.ts';
import type { Memoria } from './memoria.ts';
import {
  ABRE,
  ASIGNACIONES,
  CIERRA,
  CONDICIONES,
  hastaElFinal,
  pareja,
  porComas,
  repartir,
  RESERVADAS,
} from './reparto.ts';
import type { Reparto, Tramo, Trozo } from './reparto.ts';

/** De la biblioteca de C, las que no escriben en las variables del programa. */
export const INOCENTES = new Set(
  'printf puts putchar fprintf fputs fputc putc fflush malloc calloc free strlen strcmp strncmp abs assert exit'.split(
    ' ',
  ),
);

/** Una escritura que la línea puede haber hecho. */
interface Escribe {
  /** Dónde. Sin saberlo, `fuera` es «en cualquier sitio que no sea una variable de esta función». */
  readonly en: { readonly id: string } | 'fuera' | 'quien-sabe';
  readonly turno: number;
  readonly tramo: Tramo;
  /** Lo que se lee dentro de `tramo` es de antes de escribir. En un `i++`, solo la propia `i`. */
  readonly leeAntes: boolean;
  readonly clausula: Trozo['clausula'];
  /** Sube o baja uno: repetida, no vuelve nunca al valor de partida. */
  readonly cuenta: boolean;
  /** Lo que escribiría, o `null` si no se entiende. En un bucle de una línea puede haber dos posibilidades. */
  readonly calcular: () => readonly (Resultado | Simbolo)[] | null;
}

/** En qué memoria se lee lo del cuerpo de un bucle de una línea: antes de avanzar o después. */
export type Variante = 'antes' | 'despues';

export type Fase = 'entra' | 'vuelve' | 'no-se-sabe';

interface Entorno {
  readonly simbolos: readonly Simbolo[];
  readonly antes: Ambito;
  readonly despues: Ambito;
  /** Funciones del programa que se han grabado: lo que hacen lo hacen en sus propios pasos. */
  readonly propias: ReadonlySet<string>;
  /** Si la línea abre un `for`, si se acaba de llegar a él o se viene de dar una vuelta. */
  readonly fase: Fase;
  /** Se vuelve de una llamada a mitad de la línea: la memoria que había al empezarla. */
  readonly alEmpezar: Memoria | null;
}

export interface Evaluada {
  readonly resultado: Resultado;
  /** La memoria con la que se ha calculado. */
  readonly memoria: Memoria;
}

/** «Sí», «no» o «puede»: un valor que no cabe en su sitio cambia al guardarse. */
export type Cuadra = 'si' | 'no' | 'puede';

function cabe(numero: number, { tipo, bytes }: DatoEnMemoria): boolean {
  if (/\bbool\b/iu.test(tipo)) return numero === 0 || numero === 1;
  if (/\b(?:float|double)\b/u.test(tipo)) return false;
  if (!Number.isSafeInteger(numero)) return false;
  const bits = 8 * (bytes > 0 ? bytes : 4);
  const sinSigno = /\b(?:unsigned|size_t|uint\w*_t)\b/u.test(tipo);
  return sinSigno ? numero >= 0 && numero < 2 ** bits : Math.abs(numero) < 2 ** (bits - 1);
}

export function cuadra(memoria: Memoria, valor: Valor, dato: DatoEnMemoria): Cuadra {
  const esperado = valorDeDato(dato);
  if (esperado === null) return 'puede';
  if (mismoValor(memoria, valor, esperado)) return 'si';
  if (valor.clase === 'numero') {
    if (esperado.clase === 'puntero') return 'no';
    return cabe(valor.numero, dato) ? 'no' : 'puede';
  }
  if (esperado.clase === 'numero') return 'puede';
  if (valor.letra !== null && esperado.letra !== null) return 'no';
  if (esNulo(valor) || esNulo(esperado)) return 'no';
  const conocidos = [valor.apuntaA, esperado.apuntaA].every(
    (id) => id !== null && destinoDe(memoria, id) !== null,
  );
  return conocidos ? 'no' : 'puede';
}

const mismasFuentes = (uno: Resultado, otro: Resultado): boolean =>
  JSON.stringify([uno.fuentes, uno.direccion]) === JSON.stringify([otro.fuentes, otro.direccion]);

export class Linea {
  readonly simbolos: readonly Simbolo[];
  readonly #entorno: Entorno;
  readonly #reparto: Reparto;
  readonly #turnos: readonly number[];
  /** Si el cuerpo del bucle está en la línea y consta que se ha hecho una sola vez, cómo pudo leer. */
  readonly variantes: readonly Variante[];
  readonly #escrituras: readonly Escribe[] = [];

  constructor(entorno: Entorno) {
    this.#entorno = entorno;
    this.simbolos = entorno.simbolos;
    this.#reparto = repartir(entorno.simbolos);
    this.#turnos = this.#ordenar();
    // Dos vueltas: para saber dónde escribe `p->x = 1` hay que saber si antes ha cambiado `p`.
    this.#escrituras = this.#buscarEscrituras();
    this.#escrituras = this.#buscarEscrituras();
    this.variantes = this.#buscarVariantes();
  }

  /** Se hace de principio a fin, sin condiciones ni bucles. */
  get seguida(): boolean {
    return this.#reparto.seguida;
  }

  enBucle({ desde }: Tramo): boolean {
    return this.#trozoDe(desde) >= this.#reparto.bucle;
  }

  /** Los nombres seguidos de un paréntesis, con sus argumentos. */
  llamadas(): readonly {
    readonly funcion: string;
    readonly lugar: number;
    readonly argumentos: readonly Tramo[];
  }[] {
    return this.simbolos.flatMap(({ clase, texto }, lugar) =>
      clase === 'nombre' && this.simbolos[lugar + 1]?.texto === '(' && !RESERVADAS.has(texto)
        ? [{ funcion: texto, lugar, argumentos: porComas(this.simbolos, lugar + 1) }]
        : [],
    );
  }

  esPropia(funcion: string): boolean {
    return this.#entorno.propias.has(funcion);
  }

  /**
   * Lo que vale una expresión de la línea cuando le toca, o `null` si no se sabe. Si no está terminada (sigue
   * en la línea de abajo), no se sabe.
   */
  evaluar(tramo: Tramo, variante?: Variante): Evaluada | null {
    if (tramo.hasta >= this.simbolos.length) return null;
    const simbolos = this.simbolos.slice(tramo.desde, tramo.hasta);
    const { antes, despues } = this.#entorno;
    if (this.enBucle(tramo)) return this.#evaluarEnBucle(simbolos, tramo, variante);
    const primera = leerExpresion(simbolos, antes);
    if (this.#sirve(primera, tramo, 'antes')) {
      return this.#sinTocar(primera) || !this.#llama(tramo) ? evaluada(primera, antes) : null;
    }
    const segunda = leerExpresion(simbolos, despues);
    return this.#sirve(segunda, tramo, 'despues') ? evaluada(segunda, despues) : null;
  }

  #evaluarEnBucle(
    simbolos: readonly Simbolo[],
    tramo: Tramo,
    variante: Variante | undefined,
  ): Evaluada | null {
    const { antes, despues, alEmpezar } = this.#entorno;
    const previa = leerExpresion(simbolos, antes);
    // Lo que usa lo que acaba de devolver una función se hace una vez, nada más volver.
    if (usaDevuelto(previa)) return this.#sinTocar(previa) ? evaluada(previa, antes) : null;
    if (this.variantes.length === 0) return null;
    // Avanzar lee siempre lo que había: `p = p->siguiente`.
    const avanza = this.#reparto.trozos[this.#trozoDe(tramo.desde)]?.clausula === 3;
    if (!avanza && (alEmpezar !== null || variante === undefined || !this.variantes.includes(variante)))
      return null;
    const cual = avanza ? 'antes' : (variante ?? 'antes');
    const lectura = cual === 'antes' ? previa : leerExpresion(simbolos, despues);
    // Entre las dos memorias solo puede haber cambiado lo que mueve la cabecera.
    const clara = [...lectura.leidos.keys()].every(
      (id) =>
        this.#escrituras.every((escribe) => !this.#toca(escribe, id) || escribe.clausula % 2 === 1) &&
        (!this.#cambia(id) || this.#escrituras.some((escribe) => this.#toca(escribe, id))),
    );
    return clara ? evaluada(lectura, cual === 'antes' ? antes : despues) : null;
  }

  /** Lo que vale un argumento al entrar en la función: justo entonces se ha parado el programa. */
  evaluarAlEntrar(tramo: Tramo, argumentos: readonly Tramo[]): Evaluada | null {
    if (tramo.hasta >= this.simbolos.length) return null;
    const conEfectos = argumentos.some(({ desde, hasta }) =>
      this.simbolos
        .slice(desde, hasta)
        .some(
          ({ clase, texto }) =>
            clase === 'signo' && (ASIGNACIONES.has(texto) || texto === '++' || texto === '--'),
        ),
    );
    if (conEfectos) return this.evaluar(tramo);
    const { despues } = this.#entorno;
    const lectura = leerExpresion(this.simbolos.slice(tramo.desde, tramo.hasta), despues);
    return this.#llama(tramo) && !this.#sinTocar(lectura) ? null : evaluada(lectura, despues);
  }

  /** De dónde sale lo que se ha escrito en un dato, si solo hay una explicación. */
  origenDe(id: string, dato: DatoEnMemoria, sinValor: boolean): Resultado | null {
    const { memoria } = this.#entorno.despues;
    const posibles = this.#escrituras.filter((escribe) => this.#toca(escribe, id));
    let hallado: Resultado | null = null;
    for (const escribe of posibles) {
      if (typeof escribe.en === 'string' || escribe.en.id !== id) return null;
      // `for (int i = 0; …; i++)` de una línea: si vale lo del principio, aún no se ha contado ninguna.
      const sinAvanzar = escribe.clausula === 3 && this.variantes.length > 0;
      if (sinValor && posibles.length === 2 && (escribe.cuenta || sinAvanzar)) continue;
      const calculados = escribe.calcular();
      if (calculados === null) return null;
      for (const calculado of calculados) {
        const como =
          'fuentes' in calculado
            ? cuadra(memoria, calculado.valor, dato)
            : calculado.texto === dato.valor
              ? 'si'
              : 'puede';
        if (como === 'puede') return null;
        if (como === 'no') {
          // En un bucle, `i--` parte de lo que otras hayan dejado en `i`, y se ha contado desde lo que había al
          // empezar: no se puede descartar. Con una sola asignación sí: contando desde ella no se vuelve a ella.
          if (escribe.cuenta && posibles.length > 2 && this.enBucle(escribe.tramo)) return null;
          continue;
        }
        const resultado = 'fuentes' in calculado ? calculado : comoResultado(calculado);
        if (hallado !== null && !mismasFuentes(hallado, resultado)) return null;
        hallado = resultado;
      }
    }
    return hallado;
  }

  /** Si nadie ha podido cambiar un dato entre que se leyó y el final de la línea, o al revés. */
  intacto(id: string): boolean {
    return !this.#cambia(id) && !this.#escrituras.some((escribe) => this.#toca(escribe, id));
  }

  /**
   * El `return` por el que se ha salido en esta línea. Si hay varios, el primero cuya condición se cumpla;
   * `null` si alguna no se entiende.
   */
  retorno(): Tramo | null {
    const lugares = this.simbolos.flatMap(({ clase, texto }, lugar) =>
      clase === 'nombre' && texto === 'return' ? [lugar] : [],
    );
    const descartadas = new Set<number>();
    for (const lugar of lugares) {
      const tramo = { desde: lugar + 1, hasta: hastaElFinal(this.simbolos, lugar + 1) };
      if (lugares.length === 1) return tramo;
      const cierre = this.#textoEn(lugar - 1) === '{' ? lugar - 2 : lugar - 1;
      const abre = this.#textoEn(cierre) === ')' ? pareja(this.simbolos, cierre, -1) : -1;
      if (this.#textoEn(abre - 1) === 'if') {
        const condicion = this.evaluar({ desde: abre + 1, hasta: cierre })?.resultado.valor;
        if (condicion === undefined) return null;
        const seCumple = condicion.clase === 'numero' ? condicion.numero !== 0 : !esNulo(condicion);
        if (seCumple) return tramo;
        descartadas.add(abre - 1);
        continue;
      }
      const dudosa = this.simbolos.some(
        ({ clase, texto }, k) =>
          k < lugar && clase === 'nombre' && CONDICIONES.has(texto) && !descartadas.has(k),
      );
      return dudosa ? null : tramo;
    }
    return null;
  }

  #textoEn(lugar: number): string {
    return this.simbolos[lugar]?.texto ?? '';
  }

  // — El orden ————————————————————————————————————————————————————————————————————————

  /** El turno de cada trozo. Al dar la vuelta, un `for` hace su tercera parte antes que la segunda. */
  #ordenar(): readonly number[] {
    const puesto = ({ clausula }: Trozo): number =>
      this.#entorno.fase === 'entra' ? clausula : ([0, 1, 3, 2][clausula] ?? 0);
    const turnos: number[] = [];
    this.#reparto.trozos
      .map((trozo, lugar) => ({ trozo, lugar }))
      .toSorted(
        (a, b) => a.trozo.grupo - b.trozo.grupo || puesto(a.trozo) - puesto(b.trozo) || a.lugar - b.lugar,
      )
      .forEach(({ lugar }, turno) => {
        turnos[lugar] = turno;
      });
    return turnos;
  }

  #trozoDe(lugar: number): number {
    return this.#reparto.trozos.findIndex(({ desde, hasta }) => lugar >= desde && lugar < hasta);
  }

  #turnoDe(lugar: number): number {
    return this.#turnos[this.#trozoDe(lugar)] ?? -1;
  }

  // — Qué memoria ve cada expresión ———————————————————————————————————————————————————————

  /** Si lo que leyó sigue como cuando empezó la línea: la llamada de en medio no lo ha cambiado. */
  #sinTocar({ leidos }: Lectura): boolean {
    const { alEmpezar, antes } = this.#entorno;
    return alEmpezar === null || [...leidos.keys()].every((id) => !distinto(alEmpezar, antes.memoria, id));
  }

  /** Tiene una llamada dentro: parte de lo que lee se leyó antes de hacerla. */
  #llama({ desde, hasta }: Tramo): boolean {
    return this.llamadas().some(({ lugar }) => lugar >= desde && lugar < hasta);
  }

  #sirve({ leidos, desconocidos }: Lectura, tramo: Tramo, cual: 'antes' | 'despues'): boolean {
    if (cual === 'antes' && [...desconocidos].some((nombre) => this.#naceAqui(nombre))) return false;
    const { clausula } = this.#reparto.trozos[this.#trozoDe(tramo.desde)] ?? { clausula: 0 };
    return [...leidos].every(([id, veces]) => {
      const suyas = this.#escrituras.filter(
        // Lo del principio de un `for` y lo de cada vuelta no se hacen en el mismo paso.
        (escribe) =>
          this.#toca(escribe, id) && !(escribe.clausula + clausula === 4 && escribe.clausula !== 2),
      );
      if (suyas.length === 0) return !this.#cambia(id);
      return suyas.every(
        (escribe) => this.#orden(escribe, tramo, veces) === (cual === 'antes' ? 'luego' : 'ya'),
      );
    });
  }

  /** Una escritura, vista desde una expresión: ya se ha hecho, se hará luego o no se puede saber. */
  #orden(
    { turno, tramo, leeAntes, cuenta }: Escribe,
    lee: Tramo,
    veces: number,
  ): 'ya' | 'luego' | 'no-se-sabe' {
    const deLee = this.#turnoDe(lee.desde);
    if (turno !== deLee) return turno < deLee ? 'ya' : 'luego';
    if (cuenta) {
      // `v[i++]`: la `i` que se lee es la de antes, si es la única. En `++i`, solo la lee así el propio `++`.
      const suya = leeAntes
        ? lee.desde <= tramo.desde && tramo.hasta <= lee.hasta + 1
        : lee.desde === tramo.desde + 1 && lee.hasta === tramo.hasta;
      return suya && veces === 1 ? 'luego' : 'no-se-sabe';
    }
    if (!leeAntes) return 'no-se-sabe';
    return tramo.desde <= lee.desde && lee.hasta <= tramo.hasta ? 'luego' : 'no-se-sabe';
  }

  #naceAqui(nombre: string): boolean {
    const { memoria, marco } = this.#entorno.despues;
    const contenedor = memoria.contenedores.get(marco);
    return contenedor?.clase === 'marco' && contenedor.marco.datos.some((dato) => dato.nombre === nombre);
  }

  /** Lo que ya no está (el marco que acaba, el bloque liberado) no ha cambiado: se ha ido. */
  #cambia(id: string): boolean {
    const { antes, despues } = this.#entorno;
    return huella(despues.memoria, id) !== null && distinto(antes.memoria, despues.memoria, id);
  }

  /** El dato, aquello de lo que forma parte y su bloque. */
  #cadena(id: string): readonly string[] {
    const { antes, despues } = this.#entorno;
    for (const { memoria } of [despues, antes]) {
      const destino = destinoDe(memoria, id);
      const ficha = destino === null ? undefined : memoria.fichas.get(destino.id);
      if (destino !== null && ficha === undefined) return [destino.id];
      if (ficha === undefined) continue;
      const padres = ficha.padre === null ? [] : this.#cadena(ficha.padre.id);
      const suyo = ficha.contenedor.clase === 'bloque' ? [ficha.contenedor.id] : [];
      return [...new Set([ficha.dato.id, ...padres, ...suyo])];
    }
    return [id];
  }

  #toca({ en }: Escribe, id: string): boolean {
    if (en === 'quien-sabe') return true;
    const { antes, despues } = this.#entorno;
    if (en === 'fuera') {
      const base = destinoDe(despues.memoria, id)?.id ?? id;
      const ficha = despues.memoria.fichas.get(base) ?? antes.memoria.fichas.get(base);
      return ficha?.contenedor.id !== antes.marco;
    }
    if (en.id === id) return true;
    const [una, otra] = [this.#cadena(en.id), this.#cadena(id)];
    const [deUna = en.id, deOtra = id] = [una[0], otra[0]];
    // Dos caracteres del mismo texto no se tocan.
    if (deUna === deOtra) return en.id === deUna || id === deOtra;
    return una.includes(deOtra) || otra.includes(deUna);
  }

  // — Las escrituras —————————————————————————————————————————————————————————————————————

  #buscarEscrituras(): readonly Escribe[] {
    const { trozos, bucle } = this.#reparto;
    const { fase } = this.#entorno;
    return trozos.flatMap((trozo, lugar) => {
      // De la cabecera de un `for`, al llegar se hace la primera parte; al dar la vuelta, la tercera.
      if (bucle === Infinity && trozo.clausula === (fase === 'entra' ? 3 : fase === 'vuelve' ? 1 : -1))
        return [];
      const turno = this.#turnos[lugar] ?? -1;
      const encontradas: Escribe[] = [...this.#deEntrada(trozo, turno)];
      for (let k = trozo.desde; k < trozo.hasta; k++) {
        const simbolo = this.simbolos[k];
        if (simbolo?.clase === 'nombre') encontradas.push(...this.#deLlamada(k, trozo, turno));
        if (simbolo?.clase !== 'signo') continue;
        if (simbolo.texto === '++' || simbolo.texto === '--')
          encontradas.push(this.#deCuenta(k, trozo, turno));
        else if (ASIGNACIONES.has(simbolo.texto)) encontradas.push(...this.#deAsignacion(k, trozo, turno));
      }
      return encontradas;
    });
  }

  /** Dónde escribe, buscado en la memoria que toque. */
  #sitio(tramo: Tramo): string | null {
    const simbolos = this.simbolos.slice(tramo.desde, tramo.hasta);
    const { antes, despues } = this.#entorno;
    const primero = buscarSitio(simbolos, antes);
    const comoLectura = { ...primero, resultado: null };
    if (this.#sirve(comoLectura, tramo, 'antes')) return primero.id;
    const segundo = buscarSitio(simbolos, despues);
    return this.#sirve({ ...segundo, resultado: null }, tramo, 'despues') ? segundo.id : null;
  }

  #deAsignacion(lugar: number, trozo: Trozo, turno: number): readonly Escribe[] {
    const signo = this.simbolos[lugar]?.texto ?? '';
    const izquierda = { desde: this.#principio(lugar, trozo), hasta: lugar };
    if (izquierda.desde >= lugar) return [];
    const derecha = { desde: lugar + 1, hasta: hastaElFinal(this.simbolos, lugar + 1) };
    const comun = {
      turno,
      tramo: { desde: izquierda.desde, hasta: derecha.hasta },
      leeAntes: true,
      cuenta: false,
      clausula: trozo.clausula,
    };
    const id = this.#sitio(izquierda) ?? this.#declarado(izquierda);
    if (id === null) return [{ ...comun, en: 'quien-sabe', calcular: () => null }];
    if (id === NO_SE_VE) return [];
    const dato = this.#entorno.despues.memoria.fichas.get(id)?.dato;
    const primero = this.simbolos[derecha.desde];
    if (primero?.texto === '{') return this.#deLista(dato, derecha.desde, comun);
    if (
      dato !== undefined &&
      esTexto(dato) &&
      primero?.clase === 'texto' &&
      derecha.hasta === derecha.desde + 1
    ) {
      return [{ ...comun, en: { id }, calcular: () => [primero] }];
    }
    return [
      {
        ...comun,
        en: { id },
        calcular: () => this.#asignado(signo, izquierda, derecha),
      },
    ];
  }

  #asignado(signo: string, izquierda: Tramo, derecha: Tramo): readonly Resultado[] | null {
    const opciones = this.enBucle(derecha) && this.variantes.length > 0 ? this.variantes : [undefined];
    const resultados: Resultado[] = [];
    for (const variante of opciones) {
      const valor = this.#loUltimo(derecha, variante);
      if (valor === undefined) return null;
      if (signo === '=') {
        resultados.push(valor);
        continue;
      }
      const habia = this.#valorPrevio(izquierda);
      const total = habia === null ? null : componer(signo.slice(0, -1), habia.valor, valor.valor);
      if (habia === null || total === null) return null;
      resultados.push({ valor: total, fuentes: [...habia.fuentes, ...valor.fuentes] });
    }
    return resultados;
  }

  /**
   * Lo que vale la última vez que se escribe. Al volver de `f`, en un bucle de una línea, `x = c ? f(a) : b` se
   * hace con lo devuelto, pero puede dar otra vuelta por `b`: por ahí no se llama a nadie y nada lo para.
   */
  #loUltimo(tramo: Tramo, variante?: Variante): Resultado | undefined {
    const { devuelto } = this.#entorno.antes;
    if (devuelto !== null && this.enBucle(tramo)) {
      const suyos = this.simbolos.slice(tramo.desde, tramo.hasta);
      const llamada = suyos.findIndex(({ clase, texto }) => clase === 'nombre' && texto === devuelto.funcion);
      const seSalta = suyos
        .slice(0, Math.max(0, llamada))
        .some(({ clase, texto }) => clase === 'signo' && ['?', '&&', '||'].includes(texto));
      if (seSalta) return undefined;
    }
    return this.evaluar(tramo, variante)?.resultado;
  }

  /** Lo que había en `x` cuando le toca a `x += y`. En un bucle solo se llega aquí si se hace una vez. */
  #valorPrevio(izquierda: Tramo): Resultado | null {
    if (!this.enBucle(izquierda)) return this.evaluar(izquierda)?.resultado ?? null;
    const lectura = leerExpresion(this.simbolos.slice(izquierda.desde, izquierda.hasta), this.#entorno.antes);
    const suyas = this.#escrituras.filter((escribe) =>
      [...lectura.leidos.keys()].some((id) => this.#toca(escribe, id)),
    );
    return this.#sinTocar(lectura) && suyas.length === 1 ? lectura.resultado : null;
  }

  /** Una lista entre llaves: cada elemento, a su parte. Lo que no encaja uno a uno, no se sabe. */
  #deLista(
    dato: DatoEnMemoria | undefined,
    abierto: number,
    comun: Omit<Escribe, 'en' | 'calcular'>,
  ): readonly Escribe[] {
    if (dato === undefined) return [{ ...comun, en: 'quien-sabe', calcular: () => null }];
    if (dato.partes.length === 0) return [{ ...comun, en: { id: dato.id }, calcular: () => null }];
    const elementos = porComas(this.simbolos, abierto);
    let encaja = true;
    return elementos.flatMap((elemento, lugar): readonly Escribe[] => {
      const parte = dato.partes[lugar];
      if (parte === undefined) return [];
      const primero = this.simbolos[elemento.desde];
      const deLlave = primero?.texto === '{';
      // `{1, 2, 3}` puede repartirse entre las partes de las partes, y `.x = 1` o `[3] = 1` saltan de sitio.
      if (deLlave !== parte.partes.length > 0 || primero?.texto === '.' || primero?.texto === '[')
        encaja = false;
      const en = { id: parte.id };
      if (!encaja)
        return dato.partes.slice(lugar).map(({ id }) => ({ ...comun, en: { id }, calcular: () => null }));
      if (deLlave) return this.#deLista(parte, elemento.desde, comun);
      if (esTexto(parte)) {
        const texto = primero?.clase === 'texto' && elemento.hasta === elemento.desde + 1 ? primero : null;
        return [{ ...comun, en, calcular: () => (texto === null ? null : [texto]) }];
      }
      return [{ ...comun, en, calcular: () => enLista(this.#loUltimo(elemento)) }];
    });
  }

  #deCuenta(lugar: number, trozo: Trozo, turno: number): Escribe {
    const signo = this.simbolos[lugar]?.texto === '++' ? '+' : '-';
    const operando = this.#operandoDeCuenta(lugar, trozo);
    const id = this.#sitio(operando);
    return {
      en: id === null ? 'quien-sabe' : { id },
      turno,
      tramo: { desde: Math.min(lugar, operando.desde), hasta: Math.max(lugar + 1, operando.hasta) },
      leeAntes: operando.hasta === lugar,
      cuenta: true,
      clausula: trozo.clausula,
      calcular: () => {
        const { antes } = this.#entorno;
        const simbolos = this.simbolos.slice(operando.desde, operando.hasta);
        // En un bucle de una línea, si sube uno justo es que se ha contado una vez desde lo que había.
        const habia = this.enBucle(operando)
          ? evaluada(leerExpresion(simbolos, antes), antes)
          : this.evaluar(operando);
        if (habia === null) return null;
        const conEsa = { ...antes, memoria: habia.memoria };
        const total = leerExpresion([...simbolos, SIGNO(signo), UNO], conEsa).resultado;
        // El 1 no está escrito en la línea: la única fuente es la propia variable.
        return total === null ? null : [{ valor: total.valor, fuentes: habia.resultado.fuentes }];
      },
    };
  }

  /** Lo que se sube o se baja: en `*p++` es `p`; en `++*p`, `*p`. */
  #operandoDeCuenta(lugar: number, trozo: Trozo): Tramo {
    const previo = this.simbolos[lugar - 1];
    const abre = previo?.texto === ')' ? pareja(this.simbolos, lugar - 1, -1) : -1;
    const deControl =
      abre > 0 && ['if', 'while', 'for', 'switch'].includes(this.simbolos[abre - 1]?.texto ?? '');
    const detras =
      lugar > trozo.desde &&
      !deControl &&
      ((previo?.clase === 'nombre' && !RESERVADAS.has(previo.texto)) ||
        previo?.texto === ')' ||
        previo?.texto === ']');
    if (detras) return { desde: this.#cadenaHaciaAtras(lugar), hasta: lugar };
    let hasta = lugar + 1;
    while (this.simbolos[hasta]?.texto === '*') hasta++;
    hasta = this.simbolos[hasta]?.texto === '(' ? pareja(this.simbolos, hasta, 1) + 1 : hasta + 1;
    for (;;) {
      const texto = this.simbolos[hasta]?.texto;
      if (texto === '[') hasta = pareja(this.simbolos, hasta, 1) + 1;
      else if (texto === '.' || texto === '->') hasta += 2;
      else break;
      if (hasta <= lugar + 1) break;
    }
    return { desde: lugar + 1, hasta: Math.max(hasta, lugar + 1) };
  }

  /** Dónde empieza `a->b[i].c`, leído desde el final. */
  #cadenaHaciaAtras(hasta: number): number {
    let desde = hasta;
    for (;;) {
      const texto = this.simbolos[desde - 1]?.texto ?? '';
      if (texto === ')' || texto === ']') {
        const abre = pareja(this.simbolos, desde - 1, -1);
        if (abre < 0) return desde;
        desde = abre;
        const nombre = this.simbolos[desde - 1];
        const sigue =
          nombre?.texto === ')' ||
          nombre?.texto === ']' ||
          (nombre?.clase === 'nombre' && !RESERVADAS.has(nombre.texto));
        if (sigue) continue;
      } else {
        desde--;
      }
      const union = this.simbolos[desde - 1]?.texto ?? '';
      if (union !== '.' && union !== '->' && union !== '::') return Math.max(0, desde);
      desde--;
    }
  }

  /** Una función que no se ha grabado puede escribir en lo que se le pasa y en lo que no es de esta función. */
  #deLlamada(lugar: number, trozo: Trozo, turno: number): readonly Escribe[] {
    const funcion = this.simbolos[lugar]?.texto ?? '';
    if (this.simbolos[lugar + 1]?.texto !== '(' || RESERVADAS.has(funcion)) return [];
    if (this.#entorno.propias.has(funcion) || INOCENTES.has(funcion)) return [];
    const cierre = pareja(this.simbolos, lugar + 1, 1);
    const comun = {
      turno,
      tramo: { desde: lugar, hasta: cierre < 0 ? this.simbolos.length : cierre + 1 },
      leeAntes: false,
      cuenta: false,
      clausula: trozo.clausula,
      calcular: () => null,
    };
    const argumentos = porComas(this.simbolos, lugar + 1);
    const [destino, texto] = argumentos;
    const literal = texto === undefined ? undefined : this.simbolos[texto.desde];
    if (
      funcion === 'strcpy' &&
      destino !== undefined &&
      literal?.clase === 'texto' &&
      texto?.hasta === (texto?.desde ?? 0) + 1
    ) {
      const id = this.#apuntado(destino);
      if (id !== null) return [{ ...comun, en: { id }, leeAntes: true, calcular: () => [literal] }];
    }
    const union = this.simbolos[lugar - 1]?.texto;
    const objeto =
      union === '.' || union === '->' ? [{ desde: this.#cadenaHaciaAtras(lugar - 1), hasta: lugar - 1 }] : [];
    const tocados = [...argumentos, ...objeto].flatMap((argumento): readonly Escribe[] => {
      const simbolos = this.simbolos.slice(argumento.desde, argumento.hasta);
      const { antes } = this.#entorno;
      const { id } = buscarSitio(simbolos, antes);
      const { resultado } = leerExpresion(simbolos, antes);
      const apuntado = this.#raizDe(this.#apuntado(argumento));
      const suyos = [id, apuntado].filter((uno) => uno !== null);
      if (suyos.length === 0 && resultado === null && objeto[0] !== argumento)
        return [{ ...comun, en: 'quien-sabe' }];
      return suyos.map((uno) => ({ ...comun, en: { id: uno } }));
    });
    return [{ ...comun, en: 'fuera' }, ...tocados];
  }

  /** `std::cin >> x >> y`: lo que se lee de fuera se escribe en cada una. */
  #deEntrada(trozo: Trozo, turno: number): readonly Escribe[] {
    const simbolos = this.simbolos.slice(trozo.desde, trozo.hasta);
    const primera = simbolos.findIndex(({ texto }) => texto === '>>');
    const nombre = simbolos[primera - 1];
    if (primera < 1 || nombre?.clase !== 'nombre') return [];
    if (buscarSitio([nombre], this.#entorno.antes).id !== null) return [];
    const comun = {
      turno,
      tramo: trozo,
      leeAntes: false,
      cuenta: false,
      clausula: trozo.clausula,
      calcular: () => null,
    };
    const lugares = simbolos.flatMap(({ texto }, lugar) => (texto === '>>' ? [lugar] : []));
    return lugares.map((lugar, cual) => {
      const operando = simbolos.slice(lugar + 1, lugares[cual + 1] ?? simbolos.length);
      const { id } = buscarSitio(operando, this.#entorno.antes);
      return { ...comun, en: id === null ? 'quien-sabe' : { id } };
    });
  }

  /** El dato al que apunta un argumento. */
  #apuntado(argumento: Tramo): string | null {
    const { antes } = this.#entorno;
    const valor = leerExpresion(this.simbolos.slice(argumento.desde, argumento.hasta), antes).resultado
      ?.valor;
    return valor?.clase === 'puntero' ? valor.apuntaA : null;
  }

  /** A quien se le da el segundo elemento de un array se le da el array entero. */
  #raizDe(id: string | null): string | null {
    if (id === null) return null;
    const { memoria } = this.#entorno.antes;
    const ficha = memoria.fichas.get(destinoDe(memoria, id)?.id ?? id);
    if (ficha === undefined) return id;
    return ficha.padre === null ? ficha.dato.id : this.#raizDe(ficha.padre.id);
  }

  /** Dónde empieza lo que hay a la izquierda de un `=`, sin el `if (…)`, el `else` o la etiqueta de delante. */
  #principio(lugar: number, trozo: Trozo): number {
    let cerrados = 0;
    let desde = trozo.desde;
    for (let k = lugar - 1; k >= trozo.desde; k--) {
      const { clase, texto } = this.simbolos[k] ?? { clase: 'signo', texto: '' };
      if (clase !== 'signo') continue;
      if (CIERRA.has(texto)) cerrados++;
      const cortado = ABRE.has(texto)
        ? --cerrados < 0
        : cerrados === 0 && [',', ':', '?', '&&', '||'].includes(texto);
      if (!cortado) continue;
      desde = k + 1;
      break;
    }
    while (['else', 'do', 'return'].includes(this.simbolos[desde]?.texto ?? '')) desde++;
    return desde;
  }

  /** La variable de una declaración: en `struct nodo *nuevo`, `nuevo`; en `int v[6]`, `v`. */
  #declarado({ desde, hasta }: Tramo): string | null {
    const simbolos = this.simbolos.slice(desde, hasta);
    const corchete = simbolos.findIndex(({ texto }) => texto === '[');
    const cabeza = corchete < 0 ? simbolos : simbolos.slice(0, corchete);
    const nombre = cabeza.at(-1);
    const deTipo = cabeza.slice(0, -1);
    const vale = deTipo.every(
      ({ clase, texto }) => clase === 'nombre' || ['*', '&', '&&', '::', '<', '>'].includes(texto),
    );
    if (nombre?.clase !== 'nombre' || !vale) return null;
    const { antes, despues } = this.#entorno;
    const conTipo = deTipo.some(({ clase }) => clase === 'nombre');
    // La `i` de un `for` que acaba en este paso ya solo está en la memoria de antes.
    const [dato] = [despues, antes].flatMap(({ memoria, marco }) => {
      const contenedor = memoria.contenedores.get(marco);
      const datos = contenedor?.clase === 'marco' ? contenedor.marco.datos : [];
      return datos.findLast((uno) => uno.nombre === nombre.texto) ?? [];
    });
    if (dato === undefined) return conTipo ? NO_SE_VE : null;
    // Con su tipo delante es una declaración. Sin él, lo es si la variable aún no tenía valor.
    const previo = antes.memoria.fichas.get(dato.id)?.dato;
    return conTipo || previo === undefined || previo.estado === 'sin-inicializar' ? dato.id : null;
  }

  // — Bucles de una sola línea ————————————————————————————————————————————————————————————

  /**
   * El depurador puede dar en un paso una vuelta de un bucle escrito en una línea, o darlas todas. Consta que
   * ha sido una como mucho si lo que avanza ha avanzado una vez y, siguiendo, no volvería a ese mismo valor.
   */
  #buscarVariantes(): readonly Variante[] {
    if (this.#reparto.bucle === Infinity) return [];
    const { antes, despues } = this.#entorno;
    for (const avanza of this.#escrituras) {
      const { en } = avanza;
      if (avanza.clausula !== 3 || typeof en === 'string') continue;
      const suyas = this.#escrituras.filter((escribe) => this.#toca(escribe, en.id));
      const dato = despues.memoria.fichas.get(en.id)?.dato;
      if (dato === undefined || suyas.some(({ clausula }) => clausula % 2 === 0)) continue;
      const habia = antes.memoria.fichas.get(en.id)?.dato;
      const nace = habia === undefined || habia.estado === 'sin-inicializar';
      const principio = suyas.find(({ clausula }) => clausula === 1);
      if (nace) {
        const calculado = principio?.calcular()?.[0];
        const empieza =
          calculado !== undefined &&
          'fuentes' in calculado &&
          cuadra(despues.memoria, calculado.valor, dato) === 'si';
        if (empieza && suyas.length === 2 && this.#noVuelve(avanza, dato)) return ['despues'];
        continue;
      }
      const siguiente = this.#siguiente(avanza, antes);
      if (siguiente === null || cuadra(despues.memoria, siguiente, dato) !== 'si') continue;
      if (suyas.length <= 2 && this.#noVuelve(avanza, dato)) return ['antes', 'despues'];
    }
    return [];
  }

  /** Lo que valdría tras avanzar una vez, en una memoria dada. */
  #siguiente({ tramo, cuenta, leeAntes }: Escribe, ambito: Ambito): Valor | null {
    if (cuenta) {
      const operando = leeAntes
        ? this.simbolos.slice(tramo.desde, tramo.hasta - 1)
        : this.simbolos.slice(tramo.desde + 1, tramo.hasta);
      const signo = this.#textoEn(leeAntes ? tramo.hasta - 1 : tramo.desde) === '++' ? '+' : '-';
      return leerExpresion([...operando, SIGNO(signo), UNO], ambito).resultado?.valor ?? null;
    }
    const lugar = this.simbolos.findIndex(
      ({ clase, texto }, k) =>
        k >= tramo.desde && k < tramo.hasta && clase === 'signo' && ASIGNACIONES.has(texto),
    );
    const { resultado, leidos } = leerExpresion(this.simbolos.slice(lugar + 1, tramo.hasta), ambito);
    // Si en el cuerpo se cambia algo de lo que lee, la cuenta de aquí no vale.
    const ajeno = this.#escrituras.some(
      (escribe) => escribe.clausula % 2 === 0 && [...leidos.keys()].some((id) => this.#toca(escribe, id)),
    );
    if (resultado === null || ajeno) return null;
    if (this.#textoEn(lugar) === '=') return resultado.valor;
    const habia = leerExpresion(this.simbolos.slice(tramo.desde, lugar), ambito).resultado;
    return habia === null ? null : componer(this.#textoEn(lugar).slice(0, -1), habia.valor, resultado.valor);
  }

  #noVuelve(avanza: Escribe, final: DatoEnMemoria): boolean {
    if (avanza.cuenta) return true;
    const { despues } = this.#entorno;
    let ambito = despues;
    for (let vueltas = 0; vueltas < VUELTAS; vueltas++) {
      const actual = ambito.memoria.fichas.get(final.id)?.dato;
      if (actual === undefined) return false;
      const valor = valorDeDato(actual);
      // De un puntero nulo no se sigue.
      if (valor !== null && esNulo(valor)) return true;
      const siguiente = this.#siguiente(avanza, ambito);
      if (siguiente === null || cuadra(ambito.memoria, siguiente, final) !== 'no') return false;
      ambito = { ...ambito, memoria: conValor(ambito.memoria, actual, siguiente) };
    }
    return false;
  }
}

/** Una variable que se declara en la línea y se va con ella: no es ninguna de las que se siguen. */
const NO_SE_VE = '~';
/** Las vueltas que se siguen para ver si un bucle vuelve al mismo sitio. */
const VUELTAS = 300;
const UNO: Simbolo = { clase: 'numero', texto: '1', desde: 0, hasta: 0 };
const SIGNO = (texto: string): Simbolo => ({ clase: 'signo', texto, desde: 0, hasta: 0 });

/** La misma memoria con una variable cambiada. */
function conValor(memoria: Memoria, { id }: DatoEnMemoria, valor: Valor): Memoria {
  const cambiar = (dato: DatoEnMemoria): DatoEnMemoria => {
    if (dato.id !== id) return dato;
    return valor.clase === 'numero'
      ? { ...dato, valor: String(valor.numero), apuntaA: null }
      : { ...dato, valor: valor.letra ?? (valor.apuntaA === null ? 'NULL' : ''), apuntaA: valor.apuntaA };
  };
  const { instante } = memoria;
  const [activo, ...otros] = instante.hilos;
  const hilo = {
    ...activo,
    pila: activo.pila.map((marco) => ({ ...marco, datos: marco.datos.map(cambiar) })),
  };
  return indexar({ ...instante, hilos: [hilo, ...otros] });
}

const enLista = (resultado: Resultado | undefined): readonly Resultado[] | null =>
  resultado === undefined ? null : [resultado];

function comoResultado({ texto, desde, hasta }: Simbolo): Resultado {
  return {
    valor: { clase: 'puntero', apuntaA: null, letra: null },
    fuentes: [{ clase: 'literal', texto, desde, hasta }],
  };
}

function evaluada({ resultado }: Lectura, { memoria }: Ambito): Evaluada | null {
  return resultado === null ? null : { resultado, memoria };
}

function usaDevuelto({ resultado }: Lectura): boolean {
  return resultado?.fuentes.some(({ clase }) => clase === 'devuelto') === true;
}

/** Lo que guarda un dato, para saber si ha cambiado. De un texto, el byte que se pide. */
function huella(memoria: Memoria, id: string): string | null {
  const destino = destinoDe(memoria, id);
  const dato = destino === null ? undefined : memoria.fichas.get(destino.id)?.dato;
  if (dato === undefined || destino === null) return null;
  if (destino.id !== id) return dato.representacion?.slice(destino.byte * 2, destino.byte * 2 + 2) ?? null;
  return `${dato.estado} ${dato.valor} ${dato.apuntaA ?? ''} ${dato.representacion ?? ''}`;
}

function distinto(una: Memoria, otra: Memoria, id: string): boolean {
  return huella(una, id) !== huella(otra, id);
}
