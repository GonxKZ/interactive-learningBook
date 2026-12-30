/**
 * Baja el cuerpo de una función a pasos sencillos, en el mismo orden en que lo hace `rustc`.
 *
 * El orden importa: `v[i] = f()` evalúa primero `f()`, `v.push(v.len())` reserva `v` antes de leer su longitud, y
 * una referencia exclusiva que se pasa a otra función se vuelve a prestar en vez de moverse.
 */
import { contar } from '../comun/lenguaje.ts';
import { sustituir, traducirTipo } from './firmas.ts';
import type { Declaraciones, FirmaDeFuncion } from './firmas.ts';
import { acabaEnValor, daValor, FueraDeLaMesa } from './lenguaje.ts';
import type { Bloque, Expresion, Funcion, Sentencia, TipoEscrito } from './lenguaje.ts';
import { ESTATICA, esCopia, regionesDe, seDestruye } from './mir.ts';
import type {
  Arista,
  Cuerpo,
  Dura,
  Local,
  ModoDePrestar,
  Motivo,
  Operando,
  Paso,
  Region,
  Sitio,
  Tipo,
  Tramo,
  Valor,
} from './mir.ts';

/** Un sitio con el tipo de lo que hay en él. */
interface ConTipo {
  readonly sitio: Sitio;
  readonly tipo: Tipo;
}
interface Resultado {
  readonly operando: Operando;
  readonly tipo: Tipo;
}
type Sentido = 'co' | 'inv';

const BOOL: Tipo = { clase: 'bool' };
const USIZE: Tipo = { clase: 'usize' };
const NADA: Tipo = { clase: 'nada' };
const STRING: Tipo = { clase: 'string' };
const STR: Tipo = { clase: 'str' };
const CONSTANTE: Operando = { clase: 'constante' };
const DEVUELTO = 0;

const esNumero = ({ clase }: Tipo): boolean => clase === 'i32' || clase === 'usize' || clase === 'entero';
/** El número más grande que cabe. Los que no dicen de qué tipo son acaban siendo `i32`. */
const MAYOR = { i32: 2n ** 31n - 1n, usize: 2n ** 64n - 1n } as const;

/** ¿Es una expresión que nombra un sitio de la memoria, y no un valor recién calculado? */
const esLugar = ({ clase }: Expresion): boolean =>
  clase === 'variable' || clase === 'campo' || clase === 'indice' || clase === 'seguir';

/** ¿Se puede calcular sin ejecutar el programa? */
const esConstante = (expresion: Expresion): boolean => {
  switch (expresion.clase) {
    case 'numero':
    case 'logico':
    case 'texto':
      return true;
    case 'negar':
      return esConstante(expresion.de);
    case 'operar':
      return (
        !['&&', '||'].includes(expresion.operador) &&
        esConstante(expresion.izquierda) &&
        esConstante(expresion.derecha)
      );
    case 'estructura':
      return expresion.campos.every(({ valor }) => esConstante(valor));
    case 'prestar':
      return !expresion.exclusiva && esConstante(expresion.de);
    case 'variable':
    case 'campo':
    case 'indice':
    case 'seguir':
    case 'llamar':
    case 'metodo':
    case 'vec':
      return false;
  }
};

/** Las vueltas que hay abiertas: a cuántos ámbitos hay que volver y quién salta a cada sitio. */
interface Vuelta {
  readonly ambitos: number;
  readonly cabeza: number;
  readonly salen: number[];
}

/** Lo que muere al cerrar un ámbito o al acabar una sentencia, en orden de nacimiento. */
type Ambito = number[];

/** De qué paso se sale y por cuál de sus salidas, cuando todavía no se sabe adónde lleva. */
type Salidas = readonly { readonly paso: number; readonly cual: number }[];

class Bajador {
  private readonly locales: {
    nombre: string | null;
    tipo: Tipo | null;
    cambia: boolean;
    parametro: boolean;
    linea: number;
  }[] = [];
  private readonly pasos: Paso[] = [];
  private readonly siguientes: number[][] = [];
  /** Los pasos que continúan en el próximo que se escriba. Si no hay ninguno, lo que sigue no se ejecuta nunca. */
  private abiertos: readonly number[] = [];
  /** Los pasos a los que no se llega nunca, como los que van detrás de un `return`. */
  private readonly muertos = new Set<number>();
  private readonly llaves: { readonly linea: number; readonly antes: Salidas; readonly despues: Salidas }[] =
    [];
  private readonly duran: Dura[] = [];
  private readonly celdas: ('i32' | 'usize' | number | null)[] = [];
  /** Los números escritos. Hasta el final no se sabe de qué tipo es cada uno, y entonces se mira si cabe. */
  private readonly escritos: { readonly valor: bigint; readonly tipo: Tipo; readonly linea: number }[] = [];
  /** Los pasos que eligen con un `!` delante: `rustc` no calcula el `!`, cambia el orden de las ramas. */
  private readonly alReves: number[] = [];
  private readonly visibles: { nombre: string; local: number }[][] = [];
  private readonly ambitos: Ambito[] = [];
  private readonly vueltas: Vuelta[] = [];
  private cuantasRegiones: number;
  private estropeado: boolean;
  private linea: number;
  private readonly aridades: ReadonlyMap<string, number>;
  private readonly funcion: Funcion;
  private readonly firma: FirmaDeFuncion;
  private readonly declaraciones: Declaraciones;

  constructor(funcion: Funcion, firma: FirmaDeFuncion, declaraciones: Declaraciones) {
    this.funcion = funcion;
    this.firma = firma;
    this.declaraciones = declaraciones;
    this.cuantasRegiones = firma.regiones.length + 1;
    this.linea = funcion.linea;
    this.estropeado = declaraciones.funcionesMalas.has(funcion.nombre);
    this.aridades = new Map(
      [...declaraciones.estructuras].map(([nombre, { regiones }]) => [nombre, regiones.length]),
    );
  }

  bajar(): Cuerpo {
    const { funcion, firma } = this;
    this.locales.push({
      nombre: null,
      tipo: firma.devuelve,
      cambia: true,
      parametro: false,
      linea: funcion.linea,
    });
    this.emitir({ clase: 'nada', linea: funcion.linea });
    this.visibles.push([]);
    this.ambitos.push([]);
    const recibidas: Cuerpo['recibidas'][number][] = [];
    funcion.parametros.forEach(({ nombre, cambia }, lugar) => {
      const suyo = firma.parametros[lugar] ?? NADA;
      const tipo = this.conRegionesNuevas(suyo);
      this.encajar(suyo, tipo, 'inv', 'parametro');
      const local = this.locales.push({ nombre, tipo, cambia, parametro: true, linea: funcion.linea }) - 1;
      const deLaFirma = regionesDe(suyo);
      regionesDe(tipo).forEach((region, cual) => {
        recibidas.push({ region, firma: deLaFirma[cual] ?? ESTATICA, local });
      });
      this.visibles.at(-1)?.push({ nombre, local });
      this.ambitos.at(-1)?.push(local);
    });
    this.bloque(funcion.cuerpo, firma.devuelve);
    this.linea = funcion.cuerpo.cierra;
    this.cerrarAmbitos(0, true);
    if (this.abiertos.length > 0) this.emitir({ clase: 'devolver', linea: this.linea });
    const llevan = (salidas: Salidas): readonly Arista[] =>
      salidas.flatMap(({ paso: de, cual }) => {
        const a = this.siguientes[de]?.[cual];
        return a === undefined ? [] : [{ de, a }];
      });
    const llaves = this.llaves.map(({ linea, antes, despues }) => ({
      linea,
      antes: llevan(antes),
      despues: llevan(despues),
    }));
    for (const elige of this.alReves) this.siguientes[elige]?.reverse();
    this.mirarNumeros();
    this.mirarTipos();
    const universales = firma.regiones.map((nombre, lugar) => ({ region: lugar + 1, nombre }));
    const deEntrada = new Set(firma.parametros.flatMap(regionesDe));
    const soloSalen = ({ region }: { readonly region: Region }): boolean => !deEntrada.has(region);
    const locales = this.locales.map(({ tipo, ...local }): Local => ({
      ...local,
      tipo: this.resolver(tipo ?? NADA),
    }));
    return {
      nombre: funcion.nombre,
      locales,

      pasos: this.pasos,
      siguientes: this.siguientes,
      llaves,
      regiones: this.cuantasRegiones,
      duran: this.duran,
      detrasDeMut: new Set(locales.flatMap(({ tipo }) => this.detrasDeMut(tipo))),
      recibidas,

      estropeado: this.estropeado,
      sabidas: [
        ...firma.cotas,
        ...[...firma.parametros, firma.devuelve].flatMap((tipo) => this.anidadas(tipo)),
      ],
      universales: [...universales.filter(soloSalen), ...universales.filter((una) => !soloSalen(una))],
    };
  }

  // ─── Pasos, regiones y tipos ────────────────────────────────────────────────────────────────────

  /** ¿Se llega alguna vez a donde se está escribiendo? */
  private seLlega(): boolean {
    return this.pasos.length === 0 || this.abiertos.some((abierto) => !this.muertos.has(abierto));
  }
  private emitir(paso: Paso): number {
    if (!this.seLlega()) this.muertos.add(this.pasos.length);
    const lugar = this.pasos.push(paso) - 1;
    this.siguientes.push([]);
    for (const abierto of this.abiertos) this.siguientes[abierto]?.push(lugar);
    this.abiertos = [lugar];
    return lugar;
  }
  private salidas(pasos: readonly number[]): Salidas {
    return pasos.map((paso) => ({ paso, cual: this.siguientes[paso]?.length ?? 0 }));
  }
  /**
   * Por detrás de la última llave que se ha cerrado también pasa quien no cumple la condición, quien sale del bucle y,
   * si es la de un `else`, quien viene de la otra rama.
   */
  private trasLaLlave(elige: number | null, salen: readonly number[] = []): void {
    const ultima = this.llaves.pop();
    if (ultima === undefined) return;
    const siNo = elige === null ? [] : [{ paso: elige, cual: 1 }];
    this.llaves.push({ ...ultima, despues: [...siNo, ...this.salidas(salen)] });
  }
  private asignar(a: Sitio, valor: Valor): void {
    this.emitir({ clase: 'asignar', a, valor, linea: this.linea });
  }
  private fuera(porque: string, noCompila = false): never {
    throw new FueraDeLaMesa(this.linea, porque, noCompila);
  }
  private mirarNumeros(): void {
    for (const { valor, tipo, linea } of this.escritos) {
      const clase = this.resolver(tipo).clase === 'usize' ? 'usize' : 'i32';
      if (valor <= MAYOR[clase]) continue;
      this.linea = linea;
      this.fuera(`${valor} no cabe en un \`${clase}\`, que llega hasta ${MAYOR[clase]}`, true);
    }
  }
  /** Una variable a la que nadie da valor se queda sin tipo. */
  private mirarTipos(): void {
    for (const { nombre, tipo, linea } of this.locales) {
      if (tipo !== null) continue;
      this.linea = linea;
      this.fuera(`no hay manera de saber de qué tipo es \`${nombre ?? ''}\``, true);
    }
  }
  private region(): Region {
    this.cuantasRegiones += 1;
    return this.cuantasRegiones - 1;
  }
  private entero(): Tipo {
    return { clase: 'entero', celda: this.celdas.push(null) - 1 };
  }
  private resolver(tipo: Tipo): Tipo {
    if (tipo.clase === 'entero') {
      const valor = this.celdas[tipo.celda];
      if (typeof valor === 'number') return this.resolver({ clase: 'entero', celda: valor });
      return valor === 'i32' || valor === 'usize' ? { clase: valor } : tipo;
    }
    if (tipo.clase === 'vec' || tipo.clase === 'box')
      return { clase: tipo.clase, de: this.resolver(tipo.de) };
    if (tipo.clase === 'referencia') return { ...tipo, a: this.resolver(tipo.a) };
    return tipo;
  }
  /** El mismo tipo con regiones nuevas, para una variable que se declara. */
  private conRegionesNuevas(tipo: Tipo): Tipo {
    const rehacer = (otro: Tipo): Tipo => {
      if (otro.clase === 'vec' || otro.clase === 'box') return { clase: otro.clase, de: rehacer(otro.de) };
      if (otro.clase === 'estructura') return { ...otro, regiones: otro.regiones.map(() => this.region()) };
      if (otro.clase === 'referencia') return { ...otro, region: this.region(), a: rehacer(otro.a) };
      return otro;
    };
    return rehacer(this.resolver(tipo));
  }
  /** Lo que no se ejecuta nunca no exige nada: `rustc` lo quita antes de mirar los préstamos. */
  private exigir(mayor: Region, menor: Region, motivo: Motivo = 'paso'): void {
    if (mayor !== menor && this.seLlega())
      this.duran.push({ mayor, menor, linea: this.linea, paso: this.pasos.length, motivo });
  }
  /** En `&'a T`, todo lo que haya en `T` dura al menos `'a`. */
  private anidadas(tipo: Tipo): readonly { mayor: Region; menor: Region }[] {
    if (tipo.clase === 'vec' || tipo.clase === 'box') return this.anidadas(tipo.de);
    if (tipo.clase !== 'referencia') return [];
    return [...regionesDe(tipo.a).map((mayor) => ({ mayor, menor: tipo.region })), ...this.anidadas(tipo.a)];
  }

  private readonly camposDe = (nombre: string): readonly Tipo[] => [
    ...(this.declaraciones.estructuras.get(nombre)?.campos.values() ?? []),
  ];
  private seDestruye(tipo: Tipo): boolean {
    return seDestruye(tipo, this.camposDe);
  }

  /** Si una región de una estructura se puede acortar (`co`) o tiene que ser la misma (`inv`). */
  private sentidoDe(nombre: string, lugar: number, vistas: ReadonlySet<string> = new Set()): Sentido {
    const clave = `${nombre}/${lugar}`;
    if (vistas.has(clave)) return 'co';
    const mira = (tipo: Tipo, dentro: Sentido): boolean => {
      switch (tipo.clase) {
        case 'vec':
        case 'box':
          return mira(tipo.de, dentro);
        case 'referencia':
          return (
            (dentro === 'inv' && tipo.region === lugar + 1) || mira(tipo.a, tipo.exclusiva ? 'inv' : dentro)
          );
        case 'estructura':
          return tipo.regiones.some(
            (region, suyo) =>
              region === lugar + 1 &&
              (dentro === 'inv' || this.sentidoDe(tipo.nombre, suyo, new Set([...vistas, clave])) === 'inv'),
          );
        case 'i32':
        case 'usize':
        case 'entero':
        case 'bool':
        case 'nada':
        case 'string':
        case 'str':
          return false;
      }
    };
    return this.camposDe(nombre).some((campo) => mira(campo, 'co')) ? 'inv' : 'co';
  }

  private detrasDeMut(tipo: Tipo, sentido: Sentido = 'co'): readonly Region[] {
    if (tipo.clase === 'vec' || tipo.clase === 'box') return this.detrasDeMut(tipo.de, sentido);
    if (tipo.clase === 'estructura')
      return tipo.regiones.filter(
        (_, lugar) => sentido === 'inv' || this.sentidoDe(tipo.nombre, lugar) === 'inv',
      );
    if (tipo.clase !== 'referencia') return [];
    return [
      ...(sentido === 'inv' ? [tipo.region] : []),
      ...this.detrasDeMut(tipo.a, tipo.exclusiva ? 'inv' : sentido),
    ];
  }

  /** Un valor de tipo `de` va a parar a un sitio de tipo `a`. Los dos tienen que ser el mismo, salvo las regiones. */

  private encajar(de: Tipo, a: Tipo, sentido: Sentido = 'co', motivo: Motivo = 'paso'): void {
    const [uno, otro] = [this.resolver(de), this.resolver(a)];
    if (uno.clase === 'entero' || otro.clase === 'entero') {
      if (!esNumero(uno) || !esNumero(otro)) this.noCasan(uno, otro);
      if (uno.clase === 'entero') {
        if (otro.clase === 'i32' || otro.clase === 'usize') this.celdas[uno.celda] = otro.clase;
        else if (otro.clase === 'entero' && otro.celda !== uno.celda) this.celdas[uno.celda] = otro.celda;
      } else if (otro.clase === 'entero' && (uno.clase === 'i32' || uno.clase === 'usize'))
        this.celdas[otro.celda] = uno.clase;
      return;
    }
    const regiones = (mia: Region, suya: Region, como: Sentido): void => {
      this.exigir(mia, suya, motivo);
      if (como === 'inv') this.exigir(suya, mia, motivo);
    };
    if (uno.clase === 'referencia' && otro.clase === 'referencia' && uno.exclusiva === otro.exclusiva) {
      regiones(uno.region, otro.region, sentido);
      this.encajar(uno.a, otro.a, uno.exclusiva ? 'inv' : sentido, motivo);
    } else if (
      (uno.clase === 'vec' && otro.clase === 'vec') ||
      (uno.clase === 'box' && otro.clase === 'box')
    ) {
      this.encajar(uno.de, otro.de, sentido, motivo);
    } else if (uno.clase === 'estructura' && otro.clase === 'estructura' && uno.nombre === otro.nombre) {
      uno.regiones.forEach((mia, lugar) => {
        const suya = otro.regiones[lugar];
        if (suya !== undefined)
          regiones(mia, suya, sentido === 'inv' ? 'inv' : this.sentidoDe(uno.nombre, lugar));
      });
    } else if (uno.clase !== otro.clase || uno.clase === 'referencia' || uno.clase === 'estructura') {
      this.noCasan(uno, otro);
    }
  }
  /**
   * Los operandos se calculan de uno en uno, pero lo que exige cada uno se exige en el paso que los gasta todos, que es
   * el que venga después de `hacer`.
   */
  private juntos<T>(hacer: (encajar: (de: Tipo, a: Tipo, motivo?: Motivo) => void) => T): T {
    const suyas = new Set<number>();
    const hecho = hacer((de, a, motivo) => {
      const desde = this.duran.length;
      this.encajar(de, a, 'co', motivo);
      for (let cual = desde; cual < this.duran.length; cual++) suyas.add(cual);
    });
    this.duran.forEach((una, cual) => {
      if (suyas.has(cual)) this.duran[cual] = { ...una, paso: this.pasos.length };
    });
    return hecho;
  }
  private noCasan(uno: Tipo, otro: Tipo): never {
    return this.fuera(
      `hay un valor de tipo \`${escribirTipo(uno)}\` donde hace falta \`${escribirTipo(otro)}\``,
    );
  }

  // ─── Variables y ámbitos ────────────────────────────────────────────────────────────────────────

  private variable(nombre: string): number | undefined {
    for (const nombres of this.visibles.toReversed()) {
      const suya = nombres.findLast((una) => una.nombre === nombre);
      if (suya !== undefined) return suya.local;
    }
    return undefined;
  }
  private buscar(nombre: string): number {
    const local = this.variable(nombre);
    if (local !== undefined) return local;
    if (nombre === 'drop' || this.declaraciones.funciones.has(nombre))
      return this.fuera(`\`${nombre}\` es una función, y la mesa solo entiende que se la llame`);
    return this.fuera(`no hay ninguna variable que se llame \`${nombre}\``, true);
  }
  private tipoDeLocal(local: number): Tipo {
    const { tipo = null, nombre = '' } = this.locales[local] ?? {};
    return (
      tipo ?? this.fuera(`la mesa todavía no sabe de qué tipo es \`${nombre}\`: escríbelo al declararla`)
    );
  }
  private temporal(tipo: Tipo): Sitio {
    const local =
      this.locales.push({ nombre: null, tipo, cambia: true, parametro: false, linea: this.linea }) - 1;
    return { local, camino: [] };
  }
  /** El temporal del que se presta algo muere al acabar la sentencia, o con el bloque si es un `let` el que lo presta. */
  private muereConLaSentencia({ local }: Sitio, extiende: 'let' | 'no'): void {
    this.ambitos.at(extiende === 'let' ? -2 : -1)?.push(local);
  }
  private acabar(local: number, conPlaza: boolean): void {
    const { tipo } = this.locales[local] ?? { tipo: null };
    const sitio: Sitio = { local, camino: [] };
    if (tipo !== null && this.seDestruye(tipo))
      this.emitir({ clase: 'destruir', sitio, cambia: false, linea: this.linea });
    if (conPlaza) this.emitir({ clase: 'acabar', local, linea: this.linea });
  }
  /** Mata lo que haya en los ámbitos que quedan por encima de `hasta`, sin olvidarlos si se sale a medias. */
  private cerrarAmbitos(hasta: number, olvidar: boolean): void {
    for (let lugar = this.ambitos.length - 1; lugar >= hasta; lugar--) {
      for (const local of (this.ambitos[lugar] ?? []).toReversed()) {
        // Los parámetros no tienen plaza propia que soltar: mueren con la función, en el paso `devolver`.
        this.acabar(local, this.locales[local]?.parametro !== true);
      }
      if (olvidar) this.ambitos.pop();
    }
  }
  /** Hace algo con su propio ámbito de temporales, que mueren al acabar. */
  private conTemporales<T>(hacer: () => T): T {
    this.ambitos.push([]);
    const hecho = hacer();
    this.cerrarAmbitos(this.ambitos.length - 1, true);
    return hecho;
  }

  // ─── Sentencias ─────────────────────────────────────────────────────────────────────────────────

  private bloque({ sentencias, valor, cierra }: Bloque, devuelve: Tipo | null = null): void {
    this.visibles.push([]);
    this.ambitos.push([]);
    for (const sentencia of sentencias)
      if (sentencia.clase === 'si' && daValor(sentencia)) this.condicional(sentencia, devuelve);
      else this.sentencia(sentencia);
    if (valor !== null) {
      this.linea = valor.linea;
      this.conTemporales(() => {
        this.devolver(valor, devuelve ?? NADA);
      });
    } else if (
      devuelve !== null &&
      this.abiertos.length > 0 &&
      !acabaEnValor({ sentencias, valor, cierra })
    ) {
      this.linea = cierra;
      if (devuelve.clase !== 'nada') this.fuera('la función se acaba sin devolver ningún valor');
    }
    this.linea = cierra;
    this.llaves.push({ linea: cierra, antes: this.salidas(this.abiertos), despues: [] });
    this.cerrarAmbitos(this.ambitos.length - 1, true);
    this.visibles.pop();
  }

  private devolver(valor: Expresion, tipo: Tipo): void {
    if (tipo.clase === 'nada') {
      this.encajar(this.descartar(valor), NADA);
      return;
    }
    const { operando, tipo: suyo } = this.valorPara(valor, tipo, 'no');
    this.encajar(suyo, tipo, 'co', 'devolver');
    this.asignar({ local: DEVUELTO, camino: [] }, { clase: 'usar', operando });
  }

  private sentencia(sentencia: Sentencia): void {
    this.linea = sentencia.linea;
    switch (sentencia.clase) {
      case 'sea':
        this.sea(sentencia);
        return;
      case 'asignar':
        this.conTemporales(() => {
          this.reasignar(sentencia.lugar, sentencia.valor);
        });
        return;
      case 'operar-y-asignar':
        if (!esLugar(sentencia.lugar))
          this.fuera(
            `a la izquierda de \`${sentencia.operador}=\` tiene que haber un sitio donde guardar`,
            true,
          );
        this.conTemporales(() => {
          const { operando, tipo } = this.valor(sentencia.valor, null);
          const lugar = this.lugar(sentencia.lugar, true);
          if (!esNumero(this.resolver(lugar.tipo))) this.fuera('solo se puede operar y asignar con números');
          this.encajar(tipo, lugar.tipo);
          this.asignar(lugar.sitio, {
            clase: 'juntar',
            operandos: [{ clase: 'copiar', sitio: lugar.sitio }, operando],
            desborda: true,
          });
        });
        return;
      case 'expresion':
        this.conTemporales(() => {
          this.descartar(sentencia.valor);
        });
        return;
      case 'mostrar':
        this.conTemporales(() => {
          const argumentos = sentencia.valores.map((valor): Operando => {
            this.linea = valor.linea;
            const { operando, tipo } = this.prestar(valor, false, 'compartido');
            this.seMuestra(tipo);
            return operando;
          });
          this.linea = sentencia.linea;
          this.llamar(argumentos, NADA);
        });
        return;
      case 'si':
        this.condicional(sentencia);
        return;
      case 'mientras':
        this.vuelta(sentencia.linea, sentencia.condicion, sentencia.cuerpo);
        return;
      case 'bucle':
        this.vuelta(sentencia.linea, null, sentencia.cuerpo);
        return;
      case 'bloque':
        this.bloque(sentencia.cuerpo);
        return;
      case 'salir':
      case 'seguir': {
        const vuelta = this.vueltas.at(-1);
        if (vuelta === undefined) return this.fuera('no hay ningún bucle del que salir', true);
        this.cerrarAmbitos(vuelta.ambitos, false);
        this.emitir({ clase: 'nada', linea: this.linea });
        if (sentencia.clase === 'salir') vuelta.salen.push(...this.abiertos);
        else for (const abierto of this.abiertos) this.siguientes[abierto]?.push(vuelta.cabeza);
        this.abiertos = [];
        return;
      }
      case 'devolver': {
        const { devuelve } = this.firma;
        const { valor } = sentencia;
        if (valor !== null)
          this.conTemporales(() => {
            this.devolver(valor, devuelve);
          });
        else if (devuelve.clase !== 'nada') this.fuera('falta el valor que devuelve la función');
        this.cerrarAmbitos(0, false);
        this.emitir({ clase: 'devolver', linea: this.linea });
        this.abiertos = [];
      }
    }
  }

  private sea({ nombre, cambia, tipo: escrito, valor, linea }: Sentencia & { clase: 'sea' }): void {
    const tipo = escrito === null ? null : this.tipoEscrito(escrito);
    const declarar = (suyo: Tipo | null): Sitio => {
      const local = this.locales.push({ nombre, tipo: suyo, cambia, parametro: false, linea }) - 1;
      return { local, camino: [] };
    };
    let sitio: Sitio;
    if (valor === null) sitio = declarar(tipo);
    else {
      // Los temporales que se prestan con `&` en el propio `let` viven lo que la variable, y nacen antes que ella.
      this.ambitos.push([]);
      const leido = tipo === null ? this.valor(valor, null, 'let') : this.valorPara(valor, tipo, 'no', 'let');
      sitio = declarar(tipo ?? this.conRegionesNuevas(leido.tipo));
      this.encajar(leido.tipo, this.tipoDeLocal(sitio.local), 'co', 'guardar');
      this.asignar(sitio, { clase: 'usar', operando: leido.operando });
      this.cerrarAmbitos(this.ambitos.length - 1, true);
    }
    this.ambitos.at(-1)?.push(sitio.local);
    this.visibles.at(-1)?.push({ nombre, local: sitio.local });
  }

  private reasignar(lugar: Expresion, valor: Expresion): void {
    if (lugar.clase === 'variable' && this.locales[this.buscar(lugar.nombre)]?.tipo === null) {
      const local = this.buscar(lugar.nombre);
      const leido = this.valor(valor, null);
      const declarada = this.locales[local];
      if (declarada !== undefined) declarada.tipo = this.conRegionesNuevas(leido.tipo);
      this.encajar(leido.tipo, this.tipoDeLocal(local), 'co', 'guardar');
      this.asignar({ local, camino: [] }, { clase: 'usar', operando: leido.operando });
      return;
    }
    if (!esLugar(lugar)) this.fuera('a la izquierda del `=` tiene que haber un sitio donde guardar');
    const esperado = this.tipoDeLugar(lugar);
    const leido = this.valorPara(valor, esperado, 'no');
    this.linea = lugar.linea;
    const { sitio, tipo } = this.lugar(lugar, true);
    if (this.seDestruye(tipo)) this.emitir({ clase: 'destruir', sitio, cambia: true, linea: this.linea });
    this.encajar(leido.tipo, tipo, 'co', 'guardar');
    this.asignar(sitio, { clase: 'usar', operando: leido.operando });
  }

  /** Calcula una expresión, tira lo que dé y dice de qué tipo era. */
  private descartar(valor: Expresion): Tipo {
    const { operando, tipo } = this.valor(valor, null);
    if (operando.clase === 'mover' && this.seDestruye(tipo)) {
      const sitio = this.temporal(tipo);
      this.asignar(sitio, { clase: 'usar', operando });
      this.ambitos.at(-1)?.push(sitio.local);
    }
    return tipo;
  }

  /** `println!` escribe números, `bool` y textos, y lo que haya detrás de una referencia o de una caja. */
  private seMuestra(tipo: Tipo): void {
    const suyo = this.resolver(tipo);
    if (suyo.clase === 'referencia') this.seMuestra(suyo.a);
    if (suyo.clase === 'box') this.seMuestra(suyo.de);
    if (suyo.clase === 'nada')
      this.fuera('`println!` no tiene nada que escribir: eso no da ningún valor', true);
    if (suyo.clase === 'vec' || suyo.clase === 'estructura')
      this.fuera(
        `\`println!\` no sabe escribir \`${escribirTipo(suyo)}\`: hay que darle ${suyo.clase === 'vec' ? 'un elemento, o su longitud' : 'uno de sus campos'}`,
        true,
      );
  }

  /** Con `devuelve`, cada rama acaba en lo que da la función. */
  private condicional(
    { condicion, entonces, siNo }: Sentencia & { clase: 'si' },
    devuelve: Tipo | null = null,
  ): void {
    const elige = this.elegir(condicion);
    this.bloque(entonces, devuelve);
    // Aunque la rama esté vacía hace falta un paso suyo, para que la primera salida sea siempre la del «sí».
    if (this.abiertos.includes(elige)) this.emitir({ clase: 'nada', linea: entonces.cierra });
    this.trasLaLlave(elige);
    const trasEntonces = this.abiertos;
    this.abiertos = [elige];
    if (siNo !== null) {
      this.bloque(siNo, devuelve);
      this.trasLaLlave(null, trasEntonces);
    }
    this.abiertos = [...trasEntonces, ...this.abiertos];
  }

  private elegir(condicion: Expresion): number {
    let sinNegar = condicion;
    let alReves = false;
    while (sinNegar.clase === 'negar') {
      sinNegar = sinNegar.de;
      alReves = !alReves;
    }
    const operando = this.conTemporales(() => {
      const leido = this.valor(sinNegar, BOOL);
      this.encajar(leido.tipo, BOOL);
      return leido.operando;
    });
    const elige = this.emitir({ clase: 'elegir', operando, linea: this.linea });
    if (alReves) this.alReves.push(elige);
    return elige;
  }

  private vuelta(linea: number, condicion: Expresion | null, cuerpo: Bloque): void {
    const cabeza = this.emitir({ clase: 'nada', linea });
    const vuelta: Vuelta = { ambitos: this.ambitos.length, cabeza, salen: [] };
    const elige = condicion === null ? null : this.elegir(condicion);
    this.vueltas.push(vuelta);
    this.bloque(cuerpo);
    this.trasLaLlave(elige, vuelta.salen);
    this.vueltas.pop();
    for (const abierto of this.abiertos) this.siguientes[abierto]?.push(cabeza);
    this.abiertos = [...(elige === null ? [] : [elige]), ...vuelta.salen];
  }

  // ─── Sitios ─────────────────────────────────────────────────────────────────────────────────────

  private tipoEscrito(escrito: TipoEscrito): Tipo {
    const deNombre = (nombre: string): Region => {
      if (nombre === 'static') return ESTATICA;
      const lugar = this.firma.regiones.indexOf(nombre);
      return lugar === -1
        ? this.fuera(`no hay ningún tiempo de vida que se llame \`'${nombre}\``, true)
        : lugar + 1;
    };
    return traducirTipo(escrito, this.aridades, { deNombre, callada: () => this.region() }, this.linea);
  }

  private tipoDelCampo(tipo: Tipo, campo: string): Tipo {
    if (tipo.clase !== 'estructura') return this.fuera(`\`${escribirTipo(tipo)}\` no tiene campos`);
    const suyo = this.declaraciones.estructuras.get(tipo.nombre)?.campos.get(campo);
    if (suyo === undefined) return this.fuera(`\`${tipo.nombre}\` no tiene ningún campo \`${campo}\``, true);
    if (this.declaraciones.camposMalos.has(`${tipo.nombre}.${campo}`)) this.estropeado = true;
    return sustituir(suyo, tipo.regiones);
  }

  /** El tipo de lo que hay en un sitio, sin escribir ningún paso. */
  private tipoDeLugar(expresion: Expresion): Tipo {
    switch (expresion.clase) {
      case 'variable':
        return this.resolver(this.tipoDeLocal(this.buscar(expresion.nombre)));
      case 'campo':
        return this.tipoDelCampo(this.sinPunteros(this.tipoDeLugar(expresion.de)), expresion.campo);
      case 'indice': {
        const base = this.sinPunteros(this.tipoDeLugar(expresion.de));
        return base.clase === 'vec' ? base.de : this.fuera('solo se puede entrar con corchetes en un `Vec`');
      }
      case 'seguir': {
        const base = this.tipoDeLugar(expresion.de);
        if (base.clase === 'referencia') return base.a;
        return base.clase === 'box'
          ? base.de
          : this.fuera(`\`${escribirTipo(base)}\` no se puede seguir con \`*\``);
      }
      case 'numero':
      case 'logico':
      case 'texto':
      case 'prestar':
      case 'operar':
      case 'negar':
      case 'llamar':
      case 'metodo':
      case 'vec':
      case 'estructura':
        return this.fuera('hace falta nombrar un sitio, como una variable o un campo');
    }
  }
  private sinPunteros(tipo: Tipo): Tipo {
    if (tipo.clase === 'referencia') return this.sinPunteros(this.resolver(tipo.a));
    return tipo.clase === 'box' ? this.sinPunteros(this.resolver(tipo.de)) : tipo;
  }

  private seguir({ sitio, tipo }: ConTipo): ConTipo {
    if (tipo.clase === 'referencia')
      return {
        sitio: {
          ...sitio,
          camino: [
            ...sitio.camino,
            { paso: 'seguir', por: tipo.exclusiva ? 'exclusiva' : 'compartida', region: tipo.region },
          ],
        },
        tipo: this.resolver(tipo.a),
      };
    if (tipo.clase === 'box')
      return {
        sitio: { ...sitio, camino: [...sitio.camino, { paso: 'seguir', por: 'caja', region: null }] },
        tipo: this.resolver(tipo.de),
      };
    return this.fuera(`\`${escribirTipo(tipo)}\` no se puede seguir con \`*\``);
  }
  /** Sigue punteros hasta que `basta`, como hacen el punto y los corchetes. */
  private seguirHasta(desde: ConTipo, basta: (tipo: Tipo) => boolean, porque: string): ConTipo {
    let aqui = desde;
    while (!basta(aqui.tipo)) {
      if (aqui.tipo.clase !== 'referencia' && aqui.tipo.clase !== 'box') this.fuera(porque);
      aqui = this.seguir(aqui);
    }
    return aqui;
  }

  /** `cambia` dice que se va a escribir en el sitio o a prestarlo en exclusiva: `v[i]` pide entonces `v` entero para sí. */
  private lugar(expresion: Expresion, cambia: boolean, extiende: 'let' | 'no' = 'no'): ConTipo {
    switch (expresion.clase) {
      case 'variable': {
        const local = this.buscar(expresion.nombre);
        return { sitio: { local, camino: [] }, tipo: this.resolver(this.tipoDeLocal(local)) };
      }
      case 'campo': {
        const base = this.seguirHasta(
          this.lugar(expresion.de, cambia, extiende),
          ({ clase }) => clase === 'estructura',
          `lo que hay delante de \`.${expresion.campo}\` no tiene campos`,
        );
        const tipo = this.resolver(this.tipoDelCampo(base.tipo, expresion.campo));
        const tramo: Tramo = { paso: 'campo', campo: expresion.campo, lleva: regionesDe(tipo).length > 0 };
        return { sitio: { ...base.sitio, camino: [...base.sitio.camino, tramo] }, tipo };
      }
      case 'seguir':
        return this.seguir(this.lugar(expresion.de, cambia, extiende));
      case 'indice': {
        const base = this.seguirHasta(
          this.lugar(expresion.de, cambia, extiende),
          ({ clase }) => clase === 'vec',
          'solo se puede entrar con corchetes en un `Vec`',
        );
        const prestado = this.prestarSitio(base, cambia ? 'exclusivo' : 'compartido');
        const indice = this.valor(expresion.indice, USIZE);
        this.encajar(indice.tipo, USIZE);
        const { tipo } = base;
        if (tipo.clase !== 'vec' || prestado.tipo.clase !== 'referencia')
          return this.fuera('esto no es un `Vec`');
        const elemento: Tipo = { ...prestado.tipo, a: tipo.de };
        const puntero = this.temporal(elemento);
        this.emitir({
          clase: 'llamar',
          a: puntero,
          argumentos: [prestado.operando, indice.operando],
          linea: this.linea,
        });
        this.muereConLaSentencia(puntero, extiende);
        return this.seguir({ sitio: puntero, tipo: elemento });
      }
      case 'numero':
      case 'logico':
      case 'texto':
      case 'prestar':
      case 'operar':
      case 'negar':
      case 'llamar':
      case 'metodo':
      case 'vec':
      case 'estructura': {
        // Un valor recién calculado al que hay que buscarle un sitio.
        const { operando, tipo } = this.valor(expresion, null, extiende);
        const sitio = this.temporal(tipo);
        this.asignar(sitio, { clase: 'usar', operando });
        this.muereConLaSentencia(sitio, extiende);
        return { sitio, tipo: this.resolver(tipo) };
      }
    }
  }

  // ─── Valores ────────────────────────────────────────────────────────────────────────────────────

  private prestarSitio({ sitio, tipo }: ConTipo, modo: ModoDePrestar): Resultado {
    const region = this.region();
    // Quien vuelve a prestar lo que hay detrás de una referencia no puede durar más que ella.
    for (const tramo of sitio.camino.toReversed()) {
      if (tramo.paso !== 'seguir' || tramo.region === null) continue;
      this.exigir(tramo.region, region);
      if (tramo.por === 'compartida') break;
    }
    for (const dentro of regionesDe(tipo)) this.exigir(dentro, region);
    const referencia: Tipo = { clase: 'referencia', exclusiva: modo !== 'compartido', region, a: tipo };
    const destino = this.temporal(referencia);
    this.asignar(destino, { clase: 'prestar', modo, region, sitio });
    return { operando: { clase: 'mover', sitio: destino }, tipo: referencia };
  }

  /** `&e` o `&mut e`, escrito o no: `println!` presta lo que muestra. */
  private prestar(
    de: Expresion,
    exclusiva: boolean,
    modo: ModoDePrestar,
    extiende: 'let' | 'no' = 'no',
  ): Resultado {
    if (!exclusiva && esConstante(de)) {
      // `&5` y `&(2 + 3)` señalan a una constante del ejecutable. No muere nunca, así que la región puede ser cualquiera.
      const { tipo } = this.valor(de, null);
      return {
        operando: CONSTANTE,
        tipo: { clase: 'referencia', exclusiva: false, region: this.region(), a: tipo },
      };
    }
    return this.prestarSitio(this.lugar(de, exclusiva, extiende), modo);
  }

  private llamar(argumentos: readonly Operando[], devuelve: Tipo): Resultado {
    const a = this.temporal(devuelve);
    this.emitir({ clase: 'llamar', a, argumentos, linea: this.linea });
    if (devuelve.clase === 'nada') return { operando: CONSTANTE, tipo: devuelve };
    return { operando: { clase: esCopia(devuelve) ? 'copiar' : 'mover', sitio: a }, tipo: devuelve };
  }

  /**
   * Un valor que va a un sitio cuyo tipo se conoce. Si se espera una referencia y en el sitio hay otra, no se mueve ni
   * se copia: se vuelve a prestar lo que señala. `espera` permite que ese préstamo sea de dos fases.
   */
  private valorPara(
    expresion: Expresion,
    tipo: Tipo,
    espera: 'dos-fases' | 'no',
    extiende: 'let' | 'no' = 'no',
  ): Resultado {
    const { linea } = this;
    this.linea = expresion.linea;
    const leido = this.adaptar(expresion, tipo, espera, extiende);
    this.linea = linea;
    return leido;
  }
  private adaptar(
    expresion: Expresion,
    tipo: Tipo,
    espera: 'dos-fases' | 'no',
    extiende: 'let' | 'no',
  ): Resultado {
    const esperado = this.resolver(tipo);
    if (esperado.clase !== 'referencia') return this.valor(expresion, esperado, extiende);
    if (esperado.a.clase === 'str' && !esperado.exclusiva)
      return this.comoTrozo(this.adaptar(expresion, { ...esperado, a: STRING }, espera, extiende));
    const modo: ModoDePrestar = !esperado.exclusiva
      ? 'compartido'
      : espera === 'dos-fases'
        ? 'en-dos-fases'
        : 'exclusivo';
    if (esLugar(expresion)) {
      const suyo = this.resolver(this.tipoDeLugarOTemporal(expresion));
      if (suyo.clase !== 'referencia' || (esperado.exclusiva && !suyo.exclusiva))
        return this.valor(expresion, esperado, extiende);
      return this.prestarSitio(this.seguir(this.lugar(expresion, esperado.exclusiva, extiende)), modo);
    }
    const leido = this.valor(expresion, esperado, extiende);
    if (leido.tipo.clase !== 'referencia' || !leido.tipo.exclusiva) return leido;
    const sitio = this.temporal(leido.tipo);
    this.asignar(sitio, { clase: 'usar', operando: leido.operando });
    this.muereConLaSentencia(sitio, 'no');
    return this.prestarSitio(this.seguir({ sitio, tipo: leido.tipo }), modo);
  }
  /** Donde hace falta un `&str` sirve un `&String`, que se queda en lo que señala. */
  private comoTrozo({ operando, tipo }: Resultado): Resultado {
    const suyo = this.resolver(tipo);
    return suyo.clase === 'referencia' && suyo.a.clase === 'string'
      ? { operando, tipo: { ...suyo, exclusiva: false, a: STR } }
      : { operando, tipo };
  }
  /** Como `tipoDeLugar`, pero para `f(x).campo` no sabe qué decir y contesta que no es una referencia. */
  private tipoDeLugarOTemporal(expresion: Expresion): Tipo {
    let base = expresion;
    while (base.clase === 'campo' || base.clase === 'indice' || base.clase === 'seguir') base = base.de;
    return base.clase === 'variable' ? this.tipoDeLugar(expresion) : NADA;
  }

  private valor(expresion: Expresion, esperado: Tipo | null, extiende: 'let' | 'no' = 'no'): Resultado {
    const { linea } = this;
    this.linea = expresion.linea;
    const leido = this.calcular(expresion, esperado, extiende);
    this.linea = linea;
    return leido;
  }

  private calcular(expresion: Expresion, esperado: Tipo | null, extiende: 'let' | 'no'): Resultado {
    switch (expresion.clase) {
      case 'numero': {
        const tipo = this.entero();
        this.escritos.push({ valor: expresion.valor, tipo, linea: expresion.linea });
        return { operando: CONSTANTE, tipo };
      }
      case 'logico':
        return { operando: CONSTANTE, tipo: BOOL };
      case 'texto': {
        // Está en el ejecutable y no muere nunca.
        const region = this.region();
        this.exigir(ESTATICA, region);
        return { operando: CONSTANTE, tipo: { clase: 'referencia', exclusiva: false, region, a: STR } };
      }
      case 'variable':
      case 'campo':
      case 'indice':
      case 'seguir': {
        const { sitio, tipo } = this.lugar(expresion, false);
        const copia = this.temporal(tipo);
        const clase = esCopia(tipo) ? 'copiar' : 'mover';
        this.asignar(copia, { clase: 'usar', operando: { clase, sitio } });
        return { operando: { clase, sitio: copia }, tipo };
      }
      case 'prestar':
        return this.prestar(
          expresion.de,
          expresion.exclusiva,
          expresion.exclusiva ? 'exclusivo' : 'compartido',
          extiende,
        );
      case 'operar':
        return this.operar(expresion);
      case 'negar': {
        const { operando, tipo } = this.valor(expresion.de, BOOL);
        this.encajar(tipo, BOOL);
        return this.juntar([operando], BOOL);
      }
      case 'llamar':
        return this.deFuncion(expresion, esperado);
      case 'metodo':
        return this.deMetodo(expresion);
      case 'vec': {
        const deseado = esperado?.clase === 'vec' ? esperado.de : null;
        if (deseado === null && expresion.elementos.length === 0) return this.fuera(SIN_ELEMENTO);
        let de = deseado === null ? null : this.conRegionesNuevas(deseado);
        const operandos = this.juntos((encajar) =>
          expresion.elementos.map((elemento) => {
            const leido = de === null ? this.valor(elemento, null) : this.valorPara(elemento, de, 'no');
            de ??= this.conRegionesNuevas(leido.tipo);
            encajar(leido.tipo, de);
            return leido.operando;
          }),
        );
        return this.juntar(operandos, { clase: 'vec', de: de ?? NADA });
      }
      case 'estructura': {
        const suya = this.declaraciones.estructuras.get(expresion.nombre);
        if (suya === undefined)
          return this.fuera(`no hay ninguna estructura que se llame \`${expresion.nombre}\``, true);
        const regiones = suya.regiones.map(() => this.region());
        const tipo: Tipo = { clase: 'estructura', nombre: expresion.nombre, regiones };
        const faltan = new Set(suya.campos.keys());
        const operandos = this.juntos((encajar) =>
          expresion.campos.map(({ nombre, valor }) => {
            const campo = this.tipoDelCampo(tipo, nombre);
            if (!faltan.delete(nombre)) this.fuera(`el campo \`${nombre}\` está dos veces`, true);
            const leido = this.valorPara(valor, campo, 'no', extiende);
            encajar(leido.tipo, campo);
            return leido.operando;
          }),
        );
        const [falta] = faltan;
        if (falta !== undefined) return this.fuera(`falta el campo \`${falta}\``, true);
        return this.juntar(operandos, tipo);
      }
    }
  }

  private juntar(operandos: readonly Operando[], tipo: Tipo, desborda = false): Resultado {
    const sitio = this.temporal(tipo);
    this.asignar(sitio, { clase: 'juntar', operandos, desborda });
    return { operando: { clase: esCopia(tipo) ? 'copiar' : 'mover', sitio }, tipo };
  }

  private operar({ operador, izquierda, derecha }: Expresion & { clase: 'operar' }): Resultado {
    if (operador === '&&' || operador === '||') {
      const destino = this.temporal(BOOL);
      const primero = this.valor(izquierda, BOOL);
      this.encajar(primero.tipo, BOOL);
      const elige = this.emitir({ clase: 'elegir', operando: primero.operando, linea: this.linea });
      this.asignar(destino, { clase: 'usar', operando: CONSTANTE });
      const corta = this.abiertos;
      this.abiertos = [elige];
      const segundo = this.valor(derecha, BOOL);
      this.encajar(segundo.tipo, BOOL);
      this.asignar(destino, { clase: 'usar', operando: segundo.operando });
      this.abiertos = [...corta, ...this.abiertos];
      return { operando: { clase: 'copiar', sitio: destino }, tipo: BOOL };
    }
    const uno = this.valor(izquierda, null);
    const otro = this.valor(derecha, null);
    const compara = operador !== '+' && operador !== '-' && operador !== '*';
    const numero = (tipo: Tipo): Tipo => {
      const suyo = this.resolver(tipo);
      // `r + 1` vale aunque `r` sea `&i32`, pero no si es `&mut i32`. Para comparar hacen falta dos números o dos `bool`.
      const visto = !compara && suyo.clase === 'referencia' && !suyo.exclusiva ? this.resolver(suyo.a) : suyo;
      if (esNumero(visto) || (compara && visto.clase === 'bool')) return visto;
      return this.fuera(
        `la mesa solo sabe usar \`${operador}\` con números, y aquí hay \`${escribirTipo(suyo)}\``,
      );
    };
    const [tipoUno, tipoOtro] = [numero(uno.tipo), numero(otro.tipo)];
    this.encajar(tipoOtro, tipoUno);
    return this.juntar([uno.operando, otro.operando], compara ? BOOL : this.resolver(tipoUno), !compara);
  }

  /** Evalúa los argumentos de una función en orden, cada uno para el parámetro que le toca. */
  private argumentos(
    nombre: string,
    argumentos: readonly Expresion[],
    parametros: readonly Tipo[],
  ): readonly Operando[] {
    if (argumentos.length !== parametros.length)
      this.fuera(
        `\`${nombre}\` recibe ${contar(parametros.length, 'valor', 'valores')} y aquí hay ${argumentos.length}`,
        true,
      );
    return this.juntos((encajar) =>
      parametros.map((parametro, lugar) => {
        const argumento = argumentos[lugar];
        if (argumento === undefined) return CONSTANTE;
        const leido = this.valorPara(argumento, parametro, 'dos-fases');
        encajar(leido.tipo, parametro, 'argumento');
        return leido.operando;
      }),
    );
  }

  private deFuncion(
    { funcion, argumentos }: Expresion & { clase: 'llamar' },
    esperado: Tipo | null,
  ): Resultado {
    const uno = (): Expresion =>
      argumentos.length === 1 && argumentos[0] !== undefined
        ? argumentos[0]
        : this.fuera(`\`${funcion}\` recibe un valor`);
    if (this.variable(funcion) !== undefined)
      return this.fuera(`\`${funcion}\` es una variable, y no se la puede llamar como a una función`, true);
    switch (funcion) {
      case 'String::from': {
        if (uno().clase === 'texto') return this.llamar([], STRING);
        const { operando, tipo } = this.valorPara(uno(), this.unTrozo(), 'no');
        if (tipo.clase !== 'referencia' || tipo.a.clase !== 'str')
          return this.fuera('`String::from` recibe un texto');
        return this.llamar([operando], STRING);
      }
      case 'String::new':
        this.argumentos(funcion, argumentos, []);
        return this.llamar([], STRING);
      case 'Vec::new': {
        this.argumentos(funcion, argumentos, []);
        if (esperado?.clase !== 'vec') return this.fuera(SIN_ELEMENTO);
        return this.llamar([], this.conRegionesNuevas(esperado));
      }
      case 'Box::new': {
        const dentro = esperado?.clase === 'box' ? esperado.de : null;
        const leido = dentro === null ? this.valor(uno(), null) : this.valorPara(uno(), dentro, 'dos-fases');
        return this.llamar([leido.operando], { clase: 'box', de: leido.tipo });
      }
      case 'drop':
        return this.llamar([this.valor(uno(), null).operando], NADA);
      default: {
        const firma = this.declaraciones.funciones.get(funcion);
        if (firma === undefined) return this.fuera(`la mesa no conoce la función \`${funcion}\``);
        if (this.declaraciones.funcionesMalas.has(funcion)) this.estropeado = true;
        const regiones = firma.regiones.map(() => this.region());
        const parametros = firma.parametros.map((tipo) => sustituir(tipo, regiones));
        const devuelve = sustituir(firma.devuelve, regiones);
        const operandos = this.argumentos(funcion, argumentos, parametros);
        const suya = (region: Region): Region =>
          region === ESTATICA ? ESTATICA : (regiones[region - 1] ?? region);
        for (const { mayor, menor } of firma.cotas) this.exigir(suya(mayor), suya(menor), 'argumento');
        for (const { mayor, menor } of [...parametros, devuelve].flatMap((tipo) => this.anidadas(tipo)))
          this.exigir(mayor, menor);
        return this.llamar(operandos, devuelve);
      }
    }
  }

  private deMetodo({ de, metodo, argumentos }: Expresion & { clase: 'metodo' }): Resultado {
    const tiene = (tipo: Tipo): boolean => Object.hasOwn(metodosDe(this.resolver(tipo)), metodo);
    const tabla = metodosDe(this.sinPunteros(this.tipoDeLugarOTemporal(de)));
    const cambia = (Object.hasOwn(tabla, metodo) ? tabla[metodo] : (DE_VEC[metodo] ?? DE_STRING[metodo]))
      ?.cambia;
    if (cambia === undefined) return this.fuera(`la mesa no conoce el método \`${metodo}\``);
    const base = this.seguirHasta(this.lugar(de, cambia), tiene, `no se puede llamar a \`${metodo}\``);
    const yo = this.prestarSitio(base, cambia ? 'en-dos-fases' : 'compartido');
    const elemento = base.tipo.clase === 'vec' ? base.tipo.de : NADA;
    const suyo = metodosDe(base.tipo)[metodo];
    if (suyo === undefined) return this.fuera(`la mesa no conoce el método \`${metodo}\``);
    if (suyo.recibe === 'texto') {
      const [texto, ...mas] = argumentos;
      if (texto === undefined || mas.length > 0) return this.fuera(`\`${metodo}\` recibe un texto`);
      if (texto.clase === 'texto') return this.llamar([yo.operando], NADA);
      return this.llamar([yo.operando, ...this.argumentos(metodo, argumentos, [this.unTrozo()])], NADA);
    }
    const parametros = suyo.recibe.map((cual) => (cual === 'elemento' ? elemento : USIZE));
    const operandos = this.argumentos(metodo, argumentos, parametros);
    const devuelve: Record<typeof suyo.da, Tipo> = {
      nada: NADA,
      usize: USIZE,
      bool: BOOL,
      elemento,
      igual: base.tipo,
      string: STRING,
    };
    if (suyo.da === 'igual' && base.tipo.clase === 'vec' && !this.seClona(elemento))
      return this.fuera('la mesa no sabe clonar un `Vec` de eso');
    return this.llamar([yo.operando, ...operandos], devuelve[suyo.da]);
  }
  private unTrozo(): Tipo {
    return { clase: 'referencia', exclusiva: false, region: this.region(), a: STR };
  }
  private seClona(tipo: Tipo): boolean {
    if (tipo.clase === 'vec' || tipo.clase === 'box') return this.seClona(tipo.de);
    return tipo.clase !== 'estructura' && !(tipo.clase === 'referencia' && tipo.exclusiva);
  }
}

interface Metodo {
  /** Pide `&mut self` en lugar de `&self`. */
  readonly cambia: boolean;
  readonly recibe: 'texto' | readonly ('elemento' | 'usize')[];
  readonly da: 'nada' | 'usize' | 'bool' | 'elemento' | 'igual' | 'string';
}
const DE_VEC: Readonly<Record<string, Metodo>> = {
  push: { cambia: true, recibe: ['elemento'], da: 'nada' },
  insert: { cambia: true, recibe: ['usize', 'elemento'], da: 'nada' },
  remove: { cambia: true, recibe: ['usize'], da: 'elemento' },
  clear: { cambia: true, recibe: [], da: 'nada' },
  len: { cambia: false, recibe: [], da: 'usize' },
  is_empty: { cambia: false, recibe: [], da: 'bool' },
  clone: { cambia: false, recibe: [], da: 'igual' },
};
const DE_STR: Readonly<Record<string, Metodo>> = {
  len: { cambia: false, recibe: [], da: 'usize' },
  is_empty: { cambia: false, recibe: [], da: 'bool' },
  to_string: { cambia: false, recibe: [], da: 'string' },
};
const DE_STRING: Readonly<Record<string, Metodo>> = {
  push_str: { cambia: true, recibe: 'texto', da: 'nada' },
  clear: { cambia: true, recibe: [], da: 'nada' },
  clone: { cambia: false, recibe: [], da: 'igual' },
  ...DE_STR,
};
/** Los métodos de un tipo que la mesa conoce. */
const metodosDe = ({ clase }: Tipo): Readonly<Record<string, Metodo>> => {
  if (clase === 'vec') return DE_VEC;
  if (clase === 'string') return DE_STRING;
  return clase === 'str' ? DE_STR : {};
};

const SIN_ELEMENTO = 'hay que escribir de qué es este `Vec`, como en `let v: Vec<i32> = Vec::new();`';

/** El tipo como se escribe en Rust, sin tiempos de vida. */
export function escribirTipo(tipo: Tipo): string {
  switch (tipo.clase) {
    case 'nada':
      return '()';
    case 'entero':
      return 'i32';
    case 'string':
      return 'String';
    case 'str':
      return 'str';
    case 'vec':
      return `Vec<${escribirTipo(tipo.de)}>`;
    case 'box':
      return `Box<${escribirTipo(tipo.de)}>`;
    case 'referencia':
      return `&${tipo.exclusiva ? 'mut ' : ''}${escribirTipo(tipo.a)}`;
    case 'estructura':
      return tipo.nombre;
    case 'i32':
    case 'usize':
    case 'bool':
      return tipo.clase;
  }
}

export function bajarFuncion(funcion: Funcion, declaraciones: Declaraciones): Cuerpo {
  const firma = declaraciones.funciones.get(funcion.nombre);
  if (firma === undefined) throw new FueraDeLaMesa(funcion.linea, `falta la firma de \`${funcion.nombre}\``);
  return new Bajador(funcion, firma, declaraciones).bajar();
}
