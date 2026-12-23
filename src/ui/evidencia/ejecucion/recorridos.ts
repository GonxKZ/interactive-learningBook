/**
 * Lo que ha podido hacer una línea con un bucle dentro.
 *
 * El depurador puede dar varias vueltas en un solo paso, y cada una por un camino distinto. Aquí no se deduce: se
 * ejecuta la línea desde la memoria que había, por todos los sitios en los que pudo empezar, y se mira en cada
 * sitio en el que pudo pararse si la memoria queda como la vio el depurador. De ahí sale la única regla: algo
 * se afirma si lo dicen todos los recorridos que cuadran. Si no coinciden, si hay algo que no se entiende, si C
 * no fija el orden o si son demasiados, no se afirma nada.
 */
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';
import { esNulo, esReferencia, hacerExpresion, NoSeSabe, valorDeDato } from './expresiones.ts';
import type { Mano, Resultado, Simbolo, Valor } from './expresiones.ts';
import { deFlujo, deLibreria } from './impresion.ts';
import type { DatoImpreso, Pieza } from './impresion.ts';
import { cuadra, distinto, INOCENTES } from './linea.ts';
import type { Evaluada } from './linea.ts';
import { destinoDe, esTexto, naceEn } from './memoria.ts';
import type { Contenedor, Ficha, Memoria } from './memoria.ts';
import { alGuardar, cabe } from './numeros.ts';
import { ordenesDe } from './ordenes.ts';
import type { Orden } from './ordenes.ts';
import { ASIGNACIONES, pareja, porComas } from './reparto.ts';
import type { Tramo } from './reparto.ts';

/** Por dónde pudo empezar el paso. */
export type Arranque =
  | { readonly clase: 'principio' }
  /** La línea ya se había parado antes: puede ser cualquier sitio de ella. */
  | { readonly clase: 'cualquiera' }
  /** Vuelve de una función a la que ha llamado. `alEntrar` es la memoria que había cuando la llamó. */
  | {
      readonly clase: 'vuelta';
      readonly funcion: string;
      readonly valor: Valor | null;
      readonly alEntrar: Memoria;
    };

/** Dónde acaba: en otra función, en esta misma línea, fuera de ella o fuera de la función. */
export type Final =
  | { readonly clase: 'entra'; readonly funcion: string; readonly parametros: readonly DatoEnMemoria[] }
  | { readonly clase: 'sigue' }
  | { readonly clase: 'sale' }
  | { readonly clase: 'vuelve' };

export interface Situacion {
  readonly simbolos: readonly Simbolo[];
  readonly antes: Memoria;
  readonly despues: Memoria;
  /** El marco que ejecuta la línea. */
  readonly marco: string;
  /** El número de la línea en su archivo. */
  readonly linea: number | null;
  readonly propias: ReadonlySet<string>;
  readonly arranque: Arranque;
  readonly final: Final;
  /** Los datos que han cambiado: cada recorrido tiene que explicarlos todos. */
  readonly cambiados: readonly string[];
  /** Lo nuevo de la salida, y si puede haber delante algo de otra línea que no se había visto. */
  readonly salida: { readonly texto: string; readonly pendiente: boolean } | null;
}

export interface Recorridos {
  /** De dónde sale lo último que se ha escrito en cada dato. */
  readonly escrito: ReadonlyMap<string, Resultado>;
  /** De dónde sale cada parámetro de la función en la que se ha entrado. */
  readonly argumentos: readonly (Resultado | null)[];
  readonly impresos: readonly DatoImpreso[];
  readonly devuelto: Resultado | null;
}

/** Órdenes que se siguen como mucho, entre todos los recorridos de un paso: un bucle de treinta vueltas, mirado desde cada una. */
const DEMASIADAS = 1000;
/** Las de la biblioteca que no tocan nada y cuyo resultado no se sabe. */
const SIN_EFECTO = new Set(['strlen', 'strcmp', 'strncmp', 'abs']);

/** Se llega a una función del programa: ahí se para el depurador. */
class Entra extends Error {
  readonly funcion: string;
  readonly argumentos: readonly (Resultado | null)[];

  constructor(funcion: string, argumentos: readonly (Resultado | null)[]) {
    super();
    this.funcion = funcion;
    this.argumentos = argumentos;
  }
}

const guardaDireccion = ({ tipo, apuntaA, valor }: DatoEnMemoria): boolean =>
  apuntaA !== null || valor.startsWith('‹') || valor === 'NULL' || /\*(?:\s*const)?$/u.test(tipo);

/** El dato con otro valor, tal como lo grabaría el depurador. Si al guardarse cambiaría, no se sabe. */
function conValor(dato: DatoEnMemoria, valor: Valor): DatoEnMemoria {
  const comun = { ...dato, estado: 'vivo' } as const;
  if (guardaDireccion(dato)) {
    if (valor.clase === 'puntero') {
      const { letra, apuntaA } = valor;
      return { ...comun, valor: letra ?? (apuntaA === null ? 'NULL' : ''), apuntaA };
    }
    if (valor.numero !== 0) throw new NoSeSabe();
    return { ...comun, valor: 'NULL', apuntaA: null };
  }
  if (valor.clase === 'puntero') throw new NoSeSabe();
  const guardado = alGuardar(valor, dato);
  if (!cabe(guardado, dato)) throw new NoSeSabe();
  return { ...comun, valor: guardado.cifras ?? String(guardado.numero), apuntaA: null };
}

/** El texto con un byte cambiado. */
function conByte(dato: DatoEnMemoria, byte: number, valor: Valor): DatoEnMemoria {
  if (valor.clase === 'puntero' || !cabe(valor, { ...dato, tipo: 'char', bytes: 1 })) throw new NoSeSabe();
  if (dato.bytes === null || byte >= dato.bytes) throw new NoSeSabe();
  const base = (dato.representacion ?? '').padEnd(dato.bytes * 2, '_');
  const nuevo = (valor.numero & 0xff).toString(16).padStart(2, '0');
  const representacion = base.slice(0, byte * 2) + nuevo + base.slice(byte * 2 + 2);
  return { ...dato, estado: 'vivo', representacion };
}

/** La memoria de antes, para ir cambiándola. Lo que solo se ve después aún no tiene valor. */
function copiar({ antes, despues, marco, linea }: Situacion): {
  memoria: Memoria;
  fichas: Map<string, Ficha>;
} {
  const fichas = new Map(antes.fichas);
  const contenedores = new Map<string, Contenedor>(antes.contenedores);
  const [viejo, nuevo] = [antes.contenedores.get(marco), despues.contenedores.get(marco)];
  if (viejo?.clase === 'marco' && nuevo?.clase === 'marco') {
    // El depurador puede enseñar ya lo que declara la línea de abajo, y eso no es de esta.
    const deAqui = (id: string): boolean => (naceEn(id) ?? linea) === linea;
    const nacidos = nuevo.marco.datos.filter(
      ({ id, partes }) => !fichas.has(id) && partes.length === 0 && deAqui(id),
    );
    // Si se llama como otra que ya estaba, no se sabe hasta dónde manda cada una.
    const deAntes = viejo.marco.datos.filter(({ id }) => (naceEn(id) ?? 0) <= (linea ?? Infinity));
    const nombres = [...deAntes, ...nacidos].map(({ nombre }) => nombre);
    if (nacidos.some(({ nombre }) => nombres.indexOf(nombre) !== nombres.lastIndexOf(nombre))) {
      throw new NoSeSabe();
    }
    const datos = nacidos.map((dato) => ({
      ...dato,
      estado: 'sin-inicializar' as const,
      representacion: null,
    }));
    const contenedor = { ...viejo, marco: { ...viejo.marco, datos: [...viejo.marco.datos, ...datos] } };
    contenedores.set(marco, contenedor);
    for (const dato of datos) fichas.set(dato.id, { dato, contenedor, padre: null });
  }
  return { memoria: { ...antes, fichas, contenedores }, fichas };
}

/** Un recorrido: por dónde va, cómo está la memoria y de dónde ha salido lo que ha escrito. */
class Recorrido implements Mano {
  readonly #situacion: Situacion;
  readonly #ordenes: readonly Orden[];
  readonly #memoria: Memoria;
  readonly #fichas: Map<string, Ficha>;
  readonly escrito = new Map<string, Resultado>();
  readonly piezas: Pieza[] = [];
  devuelto: Resultado | null = null;
  lugar: number;
  /** La función de la que se vuelve, hasta que se usa lo que devolvió. */
  #vuelta: Extract<Arranque, { clase: 'vuelta' }> | null;
  /** La orden en curso empieza en esa vuelta. */
  #volviendo = false;
  /** La orden en curso entera, y dónde empieza lo que se está leyendo de ella. */
  #tramo: Tramo = { desde: 0, hasta: 0 };
  #base = 0;
  /** Lo que ha escrito la orden en curso. */
  #recientes: string[] = [];

  constructor(situacion: Situacion, ordenes: readonly Orden[], lugar: number) {
    this.#situacion = situacion;
    this.#ordenes = ordenes;
    this.lugar = lugar;
    this.#vuelta = situacion.arranque.clase === 'vuelta' ? situacion.arranque : null;
    ({ memoria: this.#memoria, fichas: this.#fichas } = copiar(situacion));
  }

  get acabado(): boolean {
    return this.lugar >= this.#ordenes.length;
  }

  /**
   * Todo lo que decide lo que viene detrás. Un bucle que vuelve a estar igual en el mismo sitio va a repetir lo
   * mismo para siempre. De lo impreso basta con saber cuánto es, hasta pasarse de lo que se vio.
   */
  get estado(): string {
    const visto = this.#situacion.salida?.texto.length ?? 0;
    const impreso = this.piezas.reduce((suma, pieza) => suma + (pieza?.texto.length ?? 0), 0);
    return JSON.stringify([this.lugar, Math.min(impreso, visto + 1), ...this.escrito]);
  }

  // — La memoria ———————————————————————————————————————————————————————————————————————

  escribir(id: string, resultado: Resultado): void {
    const destino = destinoDe(this.#memoria, id);
    const ficha = destino === null ? undefined : this.#fichas.get(destino.id);
    if (destino === null || ficha === undefined || ficha.dato.partes.length > 0) throw new NoSeSabe();
    const deTexto = esTexto(ficha.dato);
    if (deTexto && destino.id === id) throw new NoSeSabe();
    const dato = deTexto
      ? conByte(ficha.dato, destino.byte, resultado.valor)
      : conValor(ficha.dato, resultado.valor);
    this.#fichas.set(destino.id, { ...ficha, dato });
    this.escrito.set(id, resultado);
    this.#recientes.push(id);
  }

  /** La memoria queda como la vio el depurador. */
  cuadra(): boolean {
    const { despues, cambiados } = this.#situacion;
    const tocados = new Set<string>();
    for (const id of this.escrito.keys()) {
      const base = destinoDe(this.#memoria, id)?.id ?? id;
      tocados.add(base);
      const [mio, visto] = [this.#fichas.get(base)?.dato, despues.fichas.get(base)?.dato];
      if (mio === undefined || visto === undefined) continue;
      // Sin valor después, es que en este paso no se ha llegado a escribir.
      if (visto.estado === 'sin-inicializar') return false;
      if (esTexto(mio)) {
        if (mio.representacion !== visto.representacion) return false;
        continue;
      }
      const valor = valorDeDato(mio);
      if (valor === null) return false;
      const como = cuadra(despues, valor, visto);
      if (como === 'no') return false;
      // Un número que no se puede comprobar no descarta el camino ni lo da por bueno.
      if (como === 'puede' && valor.clase === 'numero') throw new NoSeSabe();
    }
    return cambiados.every((id) => tocados.has(id));
  }

  // — Las llamadas ——————————————————————————————————————————————————————————————————————

  llamar(funcion: string, argumentos: readonly (Resultado | null)[], lugar: number): Resultado | null {
    if (this.#situacion.propias.has(funcion)) {
      if (this.#conEfectos()) throw new NoSeSabe();
      const suyo = this.#base + lugar;
      const otras = this.#propiasEn(this.#tramo).filter((otra) => otra !== suyo);
      const vuelta = this.#vuelta;
      if (vuelta === null) {
        // Entre `f(a)` y `g(b)`, C no dice cuál se llama antes. Entre `f` y `g` en `f(g(b))`, sí.
        const { simbolos } = this.#situacion;
        const clara = otras.every((otra) => otra < suyo && pareja(simbolos, otra + 1, 1) > suyo);
        throw new Entra(funcion, clara ? argumentos : []);
      }
      if (vuelta.funcion !== funcion || otras.length > 0) throw new NoSeSabe();
      this.#vuelta = null;
      return vuelta.valor === null ? null : { valor: vuelta.valor, fuentes: [{ clase: 'devuelto' }] };
    }
    if (SIN_EFECTO.has(funcion) && INOCENTES.has(funcion)) return null;
    throw new NoSeSabe();
  }

  #propiasEn({ desde, hasta }: Tramo): readonly number[] {
    const { simbolos, propias } = this.#situacion;
    return llamadasA(simbolos, propias).filter((lugar) => lugar >= desde && lugar < hasta);
  }

  /** Con una llamada en medio, lo que se cuenta o se asigna por dentro puede ir antes o después de ella. */
  #conEfectos(): boolean {
    const { desde, hasta } = this.#tramo;
    let [abiertos, asignadas] = [0, 0];
    for (const { clase, texto } of this.#situacion.simbolos.slice(desde, hasta)) {
      if (clase !== 'signo') continue;
      if (texto === '++' || texto === '--') return true;
      if (texto === '(' || texto === '[') abiertos++;
      if (texto === ')' || texto === ']') abiertos--;
      if (ASIGNACIONES.has(texto) && (++asignadas > 1 || abiertos > 0)) return true;
    }
    return false;
  }

  // — Las órdenes ———————————————————————————————————————————————————————————————————————

  /** Hace la orden que toca. Contesta falso si con ella se sale de la función. */
  avanzar(): boolean {
    const orden = this.#ordenes[this.lugar];
    this.#volviendo = this.#vuelta !== null;
    this.#recientes = [];
    if (orden !== undefined && 'tramo' in orden && orden.tramo !== null) this.#tramo = orden.tramo;
    switch (orden?.clase) {
      case undefined:
        return false;
      case 'salta':
        this.lugar = orden.a.lugar;
        return true;
      case 'haz':
        if (this.#hacer(orden.tramo) === null && !this.#esLlamada(orden.tramo)) throw new NoSeSabe();
        this.lugar++;
        break;
      case 'si': {
        const valor = this.#hacer(orden.tramo)?.valor;
        if (valor === undefined) throw new NoSeSabe();
        const cumple = valor.clase === 'numero' ? valor.numero !== 0 : !esNulo(valor);
        this.lugar = cumple ? this.lugar + 1 : orden.siNo.lugar;
        break;
      }
      case 'imprime':
        this.piezas.push(...(orden.flujo ? [this.#hueco(orden.tramo)] : this.#imprimir(orden.tramo)));
        this.lugar++;
        break;
      case 'vuelve':
        this.devuelto = orden.tramo === null ? null : this.#hacer(orden.tramo);
        break;
    }
    // El paso empezaba en esta llamada: si el camino no pasa por ella, es que no era este.
    if (this.#volviendo && this.#vuelta !== null) throw new NoSeSabe();
    return orden.clase !== 'vuelve';
  }

  /** Una llamada suelta está hecha aunque no se sepa lo que devuelve. */
  #esLlamada({ desde, hasta }: Tramo): boolean {
    const { simbolos } = this.#situacion;
    const nombre = simbolos[desde]?.clase === 'nombre' && simbolos[desde + 1]?.texto === '(';
    return nombre && pareja(simbolos, desde + 1, 1) === hasta - 1;
  }

  #hacer(tramo: Tramo): Resultado | null {
    return this.#leer(tramo).resultado;
  }

  #leer(tramo: Tramo): ReturnType<typeof hacerExpresion> {
    const { simbolos, marco, linea, arranque, antes } = this.#situacion;
    this.#base = tramo.desde;
    const ambito = { memoria: this.#memoria, marco, linea };
    const lectura = hacerExpresion(simbolos.slice(tramo.desde, tramo.hasta), ambito, this);
    // Lo que se leyó antes de llamar tiene que seguir igual al volver.
    if (this.#volviendo && arranque.clase === 'vuelta') {
      const { alEntrar } = arranque;
      if ([...lectura.leidos.keys()].some((id) => distinto(alEntrar, antes, id))) throw new NoSeSabe();
    }
    return lectura;
  }

  #lector(evaluar: (tramo: Tramo) => Evaluada | null) {
    return { simbolos: this.#situacion.simbolos, evaluar, intacto: () => true };
  }

  #evaluada(resultado: Resultado | null): Evaluada | null {
    return resultado === null ? null : { resultado, memoria: this.#memoria };
  }

  #hueco(tramo: Tramo): Pieza {
    return deFlujo(
      this.#lector((suyo) => this.#evaluada(this.#hacer(suyo))),
      tramo,
    );
  }

  /** Primero se calculan todos los argumentos, sin orden entre ellos, y luego se escribe. */
  #imprimir(tramo: Tramo): readonly Pieza[] {
    const { simbolos } = this.#situacion;
    const hechos = porComas(simbolos, tramo.desde + 1).map((argumento) => {
      const literal = simbolos
        .slice(argumento.desde, argumento.hasta)
        .every(({ clase }) => clase === 'texto');
      this.#recientes = [];
      const lectura = literal ? null : this.#leer(argumento);
      return { argumento, lectura, escritos: this.#recientes };
    });
    const chocan = hechos.some(({ escritos }, uno) =>
      hechos.some(
        (otro, cual) =>
          cual !== uno &&
          escritos.some((id) => otro.lectura?.leidos.has(id) === true || otro.escritos.includes(id)),
      ),
    );
    if (chocan) throw new NoSeSabe();
    const lector = this.#lector(({ desde }) =>
      this.#evaluada(hechos.find(({ argumento }) => argumento.desde === desde)?.lectura?.resultado ?? null),
    );
    const funcion = simbolos[tramo.desde]?.texto ?? '';
    return deLibreria(
      lector,
      funcion,
      hechos.map(({ argumento }) => argumento),
    ).flat();
  }
}

/** Dónde se llama a alguna de estas funciones. */
function llamadasA(simbolos: readonly Simbolo[], funciones: ReadonlySet<string>): readonly number[] {
  return simbolos.flatMap(({ clase, texto }, lugar) =>
    clase === 'nombre' && funciones.has(texto) && simbolos[lugar + 1]?.texto === '(' ? [lugar] : [],
  );
}

/** Lo que dicen todos, o nada. */
class Acuerdo<T> {
  #dicho: { readonly clave: string; readonly valor: T } | null = null;
  #roto = false;

  decir(valor: T | null): void {
    const clave = JSON.stringify(valor);
    if (valor === null || (this.#dicho !== null && this.#dicho.clave !== clave)) this.#roto = true;
    else this.#dicho = { clave, valor };
  }

  get roto(): boolean {
    return this.#roto;
  }

  get valor(): T | null {
    return this.#roto ? null : (this.#dicho?.valor ?? null);
  }
}

/**
 * Los datos de lo que escribe un recorrido, donde han quedado en la salida. En un terminal no se ve nada hasta que
 * hay un salto de línea. `undefined` si eso no es lo que salió; `null` si hay algo que no se sabe rehacer.
 */
function enLaSalida(
  piezas: readonly Pieza[],
  { texto: visto, pendiente }: NonNullable<Situacion['salida']>,
): readonly DatoImpreso[] | null | undefined {
  let texto = '';
  const datos: DatoImpreso[] = [];
  for (const pieza of piezas) {
    if (pieza === null) return null;
    if (pieza.fuentes.some(({ clase }) => clase !== 'literal')) datos.push({ ...pieza, lugar: texto.length });
    texto += pieza.texto;
  }
  if (texto === visto) return datos;
  const hasta = texto.lastIndexOf('\n') + 1;
  const primero = visto.length - hasta;
  const cabe = pendiente ? primero >= 0 : primero === 0;
  if (!cabe || !visto.endsWith(texto.slice(0, hasta))) return undefined;
  return datos
    .filter((dato) => dato.lugar + dato.texto.length <= hasta)
    .map((dato) => ({ ...dato, lugar: dato.lugar + primero }));
}

/** Lo que tienen en común todos los recorridos que cuadran. */
class Comun {
  readonly #situacion: Situacion;
  readonly #escrito = new Map<string, Acuerdo<Resultado>>();
  readonly #argumentos: Acuerdo<Resultado>[] = [];
  readonly #impresos = new Acuerdo<readonly DatoImpreso[]>();
  readonly #devuelto = new Acuerdo<Resultado>();
  #cuantos = 0;

  constructor(situacion: Situacion) {
    this.#situacion = situacion;
  }

  anadir(recorrido: Recorrido, entra: Entra | null): void {
    const { final, despues, salida } = this.#situacion;
    if (entra !== null) {
      if (final.clase !== 'entra' || final.funcion !== entra.funcion) return;
      const casan = final.parametros.every((parametro, lugar) => {
        const valor = entra.argumentos[lugar]?.valor;
        return valor === undefined || cuadra(despues, valor, parametro) !== 'no';
      });
      if (!casan) return;
    }
    if (!recorrido.cuadra()) return;
    this.#cuantos++;
    for (const id of new Set([...this.#escrito.keys(), ...recorrido.escrito.keys()])) {
      const acuerdo = this.#escrito.get(id) ?? new Acuerdo();
      this.#escrito.set(id, acuerdo);
      acuerdo.decir(recorrido.escrito.get(id) ?? null);
    }
    if (final.clase === 'entra') {
      final.parametros.forEach((parametro, lugar) => {
        const acuerdo = (this.#argumentos[lugar] ??= new Acuerdo());
        acuerdo.decir(esReferencia(parametro) ? null : (entra?.argumentos[lugar] ?? null));
      });
    }
    if (final.clase === 'vuelve' || recorrido.devuelto !== null) this.#devuelto.decir(recorrido.devuelto);
    const datos = salida === null ? [] : enLaSalida(recorrido.piezas, salida);
    if (datos !== undefined) this.#impresos.decir(datos);
  }

  /** Ya no queda nada en lo que coincidan: mirar más recorridos no va a cambiarlo. */
  get perdido(): boolean {
    const { cambiados, salida, final } = this.#situacion;
    return (
      this.#cuantos > 0 &&
      final.clase === 'sigue' &&
      cambiados.every((id) => this.#escrito.get(id)?.roto === true) &&
      (salida === null || this.#impresos.roto)
    );
  }

  get resultado(): Recorridos | null {
    if (this.#cuantos === 0) return null;
    return {
      escrito: new Map(
        [...this.#escrito].flatMap(([id, { valor }]) => (valor === null ? [] : [[id, valor] as const])),
      ),
      argumentos: this.#argumentos.map(({ valor }) => valor),
      impresos: this.#impresos.valor ?? [],
      devuelto: this.#devuelto.valor,
    };
  }
}

/** Las órdenes por las que pudo empezar el paso, o `null` si no hay manera de saberlo. */
function principios(
  { arranque, simbolos, propias }: Situacion,
  ordenes: readonly Orden[],
): readonly number[] | null {
  if (arranque.clase === 'principio') return [0];
  if (arranque.clase === 'cualquiera') return ordenes.map((_, lugar) => lugar);
  const { funcion } = arranque;
  const [llamada, ...otras] = propias.has(funcion) ? llamadasA(simbolos, new Set([funcion])) : [];
  if (llamada === undefined || otras.length > 0) return null;
  const lugar = ordenes.findIndex(
    (orden) =>
      'tramo' in orden && orden.tramo !== null && llamada >= orden.tramo.desde && llamada < orden.tramo.hasta,
  );
  return lugar < 0 ? null : [lugar];
}

export function recorrer(situacion: Situacion): Recorridos | null {
  const ordenes = ordenesDe(situacion.simbolos);
  const desde = ordenes === null ? null : principios(situacion, ordenes);
  if (ordenes === null || desde === null) return null;
  const { final } = situacion;
  const comun = new Comun(situacion);
  let quedan = DEMASIADAS;
  try {
    for (const principio of desde) {
      const recorrido = new Recorrido(situacion, ordenes, principio);
      let [sigue, entra]: [boolean, Entra | null] = [true, null];
      const vueltas = new Set<string>();
      let gira = false;
      while (sigue && entra === null && !recorrido.acabado) {
        if (quedan-- <= 0) return null;
        if (ordenes[recorrido.lugar]?.clase === 'salta') {
          gira = vueltas.has(recorrido.estado);
          if (gira) break;
          vueltas.add(recorrido.estado);
        }
        try {
          sigue = recorrido.avanzar();
        } catch (error) {
          if (!(error instanceof Entra)) throw error;
          entra = error;
        }
        // El depurador puede pararse entre dos órdenes, si no ha salido de la línea.
        if (final.clase === 'sigue' && sigue && entra === null) {
          comun.anadir(recorrido, null);
          if (comun.perdido) return null;
        }
      }
      if (entra !== null) comun.anadir(recorrido, entra);
      else if (!gira && (final.clase === 'sale' || final.clase === 'vuelve')) comun.anadir(recorrido, null);
    }
  } catch (error) {
    if (error instanceof NoSeSabe) return null;
    throw error;
  }
  return comun.resultado;
}
