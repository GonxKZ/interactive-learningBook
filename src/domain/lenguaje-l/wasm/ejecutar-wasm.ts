/**
 * Ejecuta un programa de L compilado a WebAssembly. Poner en marcha un módulo es cosa del navegador o de Node,
 * así que llega de fuera como `Instanciar`.
 */
import type { ProgramaComprobado } from '../analisis.ts';
import {
  CONDICIONES,
  abrirLlamada,
  cargar,
  cuentaNueva,
  gastar,
  redondear,
  type Condiciones,
  type Devuelto,
  type Implementacion,
  type Particula,
  type PasoDeParticulas,
  type ProgramaCargado,
  type ReglaFallida,
  type Resultado,
} from '../anfitrion.ts';
import { CLASES_DE_FALLO, Fallo, sitioDe, type Sitio } from '../fallos.ts';
import { OPERACIONES, gastoDe } from '../operaciones.ts';
import { buscar, en } from '../tablas.ts';
import { PARTICULA } from '../tipos.ts';
import { escribirNum, type Valor } from '../valores.ts';
import { BYTES_DE_PARTICULA, FIJAS, type Fija } from './ayudas.ts';
import { bytesDe, emitirWasm, tipoWasm, type ModuloWasm } from './emisor-wasm.ts';

type NumeroWasm = number | bigint;
/** Un módulo en marcha. */
export interface ModuloEnMarcha {
  readonly leer: (global: string) => NumeroWasm;
  readonly poner: (global: string, valor: NumeroWasm) => void;
  readonly llamar: (funcion: string, argumentos: readonly NumeroWasm[]) => unknown;
  /** Hay que pedirla cada vez: si la memoria crece, la de antes deja de valer. */
  readonly memoria: () => ArrayBuffer;
  /** Hace sitio hasta esa dirección. */
  readonly llegarHasta: (bytes: number) => void;
}
export interface AnfitrionWasm {
  readonly falla: (clase: number, linea: number, columna: number) => void;
  readonly une: (a: number, b: number, linea: number, columna: number) => number;
  readonly iguales: (a: number, b: number, linea: number, columna: number) => number;
  readonly texto_e: (numero: bigint) => number;
  readonly texto_n: (numero: number) => number;
  readonly escribe: (texto: number, linea: number, columna: number) => void;
  readonly resto: (a: number, b: number) => number;
}
export type Instanciar = (bytes: Uint8Array<ArrayBuffer>, anfitrion: AnfitrionWasm) => ModuloEnMarcha;

class FalloConSitio extends Fallo {
  readonly sitio: Sitio;
  constructor(clase: Fallo['clase'], sitio: Sitio) {
    super(clase);
    this.sitio = sitio;
  }
}

interface Traducido {
  readonly modulo: ModuloWasm;
  readonly bytes: Uint8Array<ArrayBuffer>;
}
/** Un programa da siempre los mismos bytes, y cargarlo otra vez no tiene por qué traducirlo de nuevo. */
const traducidos = new WeakMap<ProgramaComprobado, Traducido>();
function traducir(comprobado: ProgramaComprobado): Traducido {
  const conocido = traducidos.get(comprobado);
  if (conocido !== undefined) return conocido;
  const modulo = emitirWasm(comprobado);
  const traducido = { modulo, bytes: bytesDe(modulo) };
  traducidos.set(comprobado, traducido);
  return traducido;
}

/** Un programa en marcha, con los textos que guarda el anfitrión y lo que lleva escrito. */
class Marcha {
  readonly modulo: ModuloWasm;
  readonly textos: string[];
  salida: string[] = [];
  /** Las líneas que se guardan de cada llamada. Las demás se escriben igual, pero se pierden. */
  lineas = Infinity;
  private readonly limites: Condiciones['limites'];
  private readonly suya: ModuloEnMarcha;
  /** Dónde empieza lo que el programa reserva, y dónde acababa al terminar de cargarlo. */
  private readonly principio: number;
  private alCargar: { readonly memoria: Uint8Array; readonly textos: number } | null = null;

  constructor(instanciar: Instanciar, comprobado: ProgramaComprobado, { caja, limites }: Condiciones) {
    const { modulo, bytes } = traducir(comprobado);
    this.modulo = modulo;
    this.limites = limites;
    this.textos = [...modulo.textos];
    this.suya = instanciar(bytes, this.anfitrion());
    this.principio = this.entero('cima');
    this.poner('radio', caja.radio);
    this.poner('lado', caja.lado);
  }

  entero(fija: Fija): number {
    return Number(this.suya.leer(fija));
  }
  poner(fija: Fija, valor: number): void {
    const { tipo } = en(
      FIJAS,
      FIJAS.findIndex(({ nombre }) => nombre === fija),
    );
    this.suya.poner(fija, tipo === 'i64' ? BigInt(valor) : valor);
  }
  llamar(funcion: string, argumentos: readonly NumeroWasm[]): unknown {
    return this.suya.llamar(funcion, argumentos);
  }
  memoria(): DataView<ArrayBuffer> {
    return new DataView(this.suya.memoria());
  }
  llegarHasta(bytes: number): void {
    this.suya.llegarHasta(bytes);
  }

  private anfitrion(): AnfitrionWasm {
    const { textos } = this;
    const guardar = (texto: string): number => textos.push(texto) - 1;
    /** Lo que gasta el anfitrión sale de la misma cuenta que lo que gasta el programa. */
    const cobrar = (unidades: number, sitio: Sitio): void => {
      const { presupuesto } = this.limites;
      const cuenta = { ...cuentaNueva(), gastado: presupuesto - this.entero('presupuesto') };
      try {
        gastar(cuenta, this.limites, unidades);
      } catch (error) {
        throw error instanceof Fallo ? new FalloConSitio(error.clase, sitio) : error;
      } finally {
        this.poner('presupuesto', presupuesto - cuenta.gastado);
      }
    };
    return {
      falla: (clase, linea, columna) => {
        const cual = CLASES_DE_FALLO[clase - 1];
        if (cual === undefined) throw new RangeError('El programa ha llenado la memoria.');
        throw new FalloConSitio(cual, { linea, columna });
      },
      une: (a, b, linea, columna) => {
        const [uno, otro] = [en(textos, a), en(textos, b)];
        cobrar(gastoDe('UNE', uno, otro), { linea, columna });
        return guardar(uno + otro);
      },
      iguales: (a, b, linea, columna) => {
        const [uno, otro] = [en(textos, a), en(textos, b)];
        cobrar(gastoDe('IGUAL_T', uno, otro), { linea, columna });
        return Number(OPERACIONES.IGUAL_T(uno, otro));
      },
      texto_e: (numero) => guardar(numero.toString()),
      texto_n: (numero) => guardar(escribirNum(numero)),
      escribe: (texto, linea, columna) => {
        const escrito = en(textos, texto);
        cobrar(gastoDe('UNE', escrito, ''), { linea, columna });
        if (this.salida.length < this.lineas) this.salida.push(escrito);
      },
      resto: (a, b) => a % b,
    };
  }

  /** Llama a una función del módulo y recoge lo que deja, también si falla a medias. */
  correr(hacer: () => Valor, sitio: Sitio, gastado = 0, niveles = 0): Devuelto {
    this.salida = [];
    const { limites } = this;
    this.poner('presupuesto', limites.presupuesto - gastado);
    this.poner('niveles', limites.niveles - niveles);
    let valor: Valor = null;
    let fallo: Devuelto['fallo'] = null;
    try {
      valor = hacer();
    } catch (error) {
      if (!(error instanceof Fallo)) throw error;
      fallo = { clase: error.clase, sitio: error instanceof FalloConSitio ? error.sitio : sitio };
    }
    return { valor, salida: this.salida, fallo, gastado: limites.presupuesto - this.entero('presupuesto') };
  }

  /** Deja la memoria y los textos como estaban al terminar de cargar el programa. */
  reponer(): void {
    if (this.alCargar === null) {
      const memoria = new Uint8Array(this.suya.memoria()).slice(0, this.entero('cima'));
      this.alCargar = { memoria, textos: this.textos.length };
      return;
    }
    const { memoria, textos } = this.alCargar;
    new Uint8Array(this.suya.memoria()).set(memoria);
    this.poner('cima', memoria.length);
    this.textos.length = textos;
  }

  /** Si al cargar ha reservado memoria, puede haber en ella variables que cambien. */
  get ocupada(): number {
    const cima = this.alCargar?.memoria.length ?? this.entero('cima');
    return cima === this.principio ? 0 : cima;
  }

  /** Un valor del anfitrión como lo espera el módulo. Las estructuras se copian a su memoria. */
  aNumero(valor: Valor): NumeroWasm {
    if (typeof valor === 'bigint' || typeof valor === 'number') return valor;
    if (typeof valor !== 'object' || valor?.clase !== 'estructura')
      throw new TypeError('El anfitrión solo pasa números y partículas.');
    const donde = this.entero('cima');
    this.poner('cima', donde + 8 * valor.campos.length);
    this.llegarHasta(donde + 8 * valor.campos.length);
    escribirCampos(this.memoria(), donde, valor.campos);
    return donde;
  }
}

function escribirCampos(memoria: DataView, donde: number, campos: readonly Valor[]): void {
  for (const [lugar, campo] of campos.entries()) {
    if (typeof campo === 'bigint') memoria.setBigInt64(donde + 8 * lugar, campo, true);
    else if (typeof campo === 'number') memoria.setFloat64(donde + 8 * lugar, campo, true);
    else throw new TypeError('Una partícula solo tiene números.');
  }
}

/** Lo que devuelve `principal`, que es nada, o una regla, que es una partícula. */
function deVuelta(memoria: DataView, devuelto: unknown): Valor {
  if (typeof devuelto !== 'number') return null;
  const campos = PARTICULA.campos.map(({ tipo }, lugar) =>
    tipoWasm(tipo) === 'i64'
      ? memoria.getBigInt64(devuelto + 8 * lugar, true)
      : memoria.getFloat64(devuelto + 8 * lugar, true),
  );
  return { clase: 'estructura', numero: PARTICULA.numero, nombre: PARTICULA.nombre, campos };
}

function cargarEn(marcha: Marcha, comprobado: ProgramaComprobado, { limites }: Condiciones): ProgramaCargado {
  const { modulo } = marcha;
  return cargar(comprobado, {
    declarar: ({ id, clase, tramoNombre }) => {
      if (clase !== 'ligadura') return { salida: [], fallo: null, gastado: 0 };
      const calcular = (): Valor => {
        marcha.llamar(buscar(modulo.calculan, id), [0]);
        return null;
      };
      return marcha.correr(calcular, sitioDe(tramoNombre.inicio));
    },
    llamar: ({ id, tramoNombre }, argumentos) => {
      marcha.reponer();
      const { exportada, niveles } = buscar(modulo.entradas, id);
      const sitio = sitioDe(tramoNombre.inicio);
      const cuenta = cuentaNueva();
      try {
        abrirLlamada(cuenta, limites, niveles);
      } catch (error) {
        if (!(error instanceof Fallo)) throw error;
        const { salida, gastado } = cuenta;
        return { valor: null, salida, fallo: { clase: error.clase, sitio }, gastado };
      }
      const invocar = (): Valor => {
        const pasados = argumentos.map((argumento) => marcha.aNumero(argumento));
        return deVuelta(marcha.memoria(), marcha.llamar(exportada, [0, ...pasados]));
      };
      return marcha.correr(invocar, sitio, cuenta.gastado, niveles);
    },
  });
}

export const ejecutarEnWasm =
  (instanciar: Instanciar): Implementacion =>
  (comprobado, condiciones = CONDICIONES) =>
    cargarEn(new Marcha(instanciar, comprobado, condiciones), comprobado, condiciones);

// Una caja con muchas partículas

/** Lo que ha dado de sí una llamada a `avanzar`. */
export interface Avance extends Omit<PasoDeParticulas, 'particulas'> {
  /** Si ya se han movido todas. Si no, la llamada siguiente sigue con las que faltan. */
  readonly acabado: boolean;
}
export interface CajaEnMarcha {
  /** Lo que ha pasado al calcular los `sea` del programa. Si ha fallado, las reglas no se aplican. */
  readonly inicio: Resultado;
  readonly cuantas: number;
  /** Las seis casillas de cada partícula, una detrás de otra. Hay que pedirla después de cada avance. */
  readonly casillas: () => Float64Array<ArrayBuffer>;
  readonly leer: (cual: number) => Particula;
  /** Cambia una por otra, sin tocar las demás. */
  readonly poner: (cual: number, particula: Particula) => void;
  readonly avanzar: (dt: number, tope?: number) => Avance;
}

/**
 * Un programa con sus partículas guardadas en la memoria del módulo, para moverlas todas sin salir de él. De lo
 * que escriban las reglas en cada avance se conservan las primeras `lineas`.
 */
export function abrirCaja(
  instanciar: Instanciar,
  comprobado: ProgramaComprobado,
  particulas: readonly Particula[],
  condiciones: Condiciones = CONDICIONES,
  lineas = Infinity,
): CajaEnMarcha {
  const marcha = new Marcha(instanciar, comprobado, condiciones);
  const { inicio } = cargarEn(marcha, comprobado, condiciones);
  marcha.reponer();
  marcha.lineas = lineas;
  const { limites } = condiciones;
  const { reglas } = marcha.modulo;
  const cuantas = particulas.length;
  // Detrás de lo que ocupa el programa van las partículas, después la copia de su memoria y luego el sitio libre.
  const { ocupada } = marcha;
  const primera = marcha.entero('cima');
  const fin = primera + BYTES_DE_PARTICULA * cuantas;
  marcha.llegarHasta(fin + ocupada);
  const poner = (cual: number, particula: Particula): void => {
    const { id, x, y, vx, vy, edad } = redondear(particula);
    escribirCampos(marcha.memoria(), primera + BYTES_DE_PARTICULA * cual, [id, x, y, vx, vy, edad]);
  };
  for (const [cual, particula] of particulas.entries()) poner(cual, particula);
  new Uint8Array(marcha.memoria().buffer).copyWithin(fin, 0, ocupada);
  marcha.poner('copia', fin);
  marcha.poner('ocupada', ocupada);
  marcha.poner('base', fin + ocupada);
  marcha.poner('presupuesto_entero', limites.presupuesto);
  marcha.poner('niveles_enteros', limites.niveles);

  const cuantosTextos = marcha.textos.length;
  let sigue = primera;
  const fallida = (error: Fallo): ReglaFallida => {
    const { nombre, sitio } = en(reglas, marcha.entero('regla'));
    const id = marcha.memoria().getBigInt64(marcha.entero('cual'), true);
    return {
      regla: nombre,
      id,
      fallo: { clase: error.clase, sitio: error instanceof FalloConSitio ? error.sitio : sitio },
    };
  };
  return {
    inicio,
    cuantas,
    poner,
    casillas: () => new Float64Array(marcha.memoria().buffer, primera, 6 * cuantas),
    leer: (cual) => {
      const lugar = primera + BYTES_DE_PARTICULA * cual;
      const casillas = marcha.memoria();
      const real = (sitio: number): number => casillas.getFloat64(lugar + 8 * sitio, true);
      return {
        id: casillas.getBigInt64(lugar, true),
        x: real(1),
        y: real(2),
        vx: real(3),
        vy: real(4),
        edad: casillas.getBigInt64(lugar + 40, true),
      };
    },
    avanzar: (dt, tope = Number.MAX_SAFE_INTEGER) => {
      const fallos: ReglaFallida[] = [];
      marcha.salida = [];
      marcha.poner('gastado', 0);
      const acabar = (acabado: boolean): Avance => {
        if (acabado) sigue = primera;
        return { acabado, salida: marcha.salida, fallos, gastado: marcha.entero('gastado') };
      };
      if (inicio.fallo !== null) return acabar(true);
      while (sigue < fin) {
        marcha.textos.length = cuantosTextos;
        try {
          sigue = Number(marcha.llamar('mueve', [sigue, fin, dt, BigInt(tope)]));
          return acabar(sigue >= fin);
        } catch (error) {
          if (!(error instanceof Fallo)) throw error;
          fallos.push(fallida(error));
          const gastado = limites.presupuesto - marcha.entero('presupuesto');
          marcha.poner('gastado', marcha.entero('gastado') + gastado);
          sigue = marcha.entero('cual') + BYTES_DE_PARTICULA;
        }
      }
      return acabar(true);
    },
  };
}
