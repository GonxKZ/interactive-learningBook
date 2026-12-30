/**
 * Lo que pasa en el núcleo en un ciclo de reloj.
 *
 * El estado del ciclo `c` cuenta lo que ocurre durante `c`, y se calcula de la salida a la entrada:
 *
 * 1. Se retiran, en orden, las que habían terminado antes de este ciclo. Es el único momento en que se
 *    escribe la memoria.
 * 2. Se da por hecho lo que acabó en el ciclo anterior: su valor está en el registro físico y despierta a
 *    quien lo esperaba. Si era un salto mal previsto, se tira lo que entró detrás.
 * 3. Empiezan las que tienen todos sus datos y un puerto libre. Primero las más viejas.
 * 4. Se renombran las siguientes, si hay sitio para ellas en todas partes.
 * 5. Se buscan las siguientes, por donde se prevé que irá el programa.
 *
 * Con anchura 1 y sin demora, la segunda de dos instrucciones que dependen una de otra hace en `c` su
 * primer ciclo de ejecución si la primera hizo el último en `c - 1`, y una instrucción se retira dos
 * ciclos después de acabar. Son las cuentas de los cuadros de Mutlu («Digital Design and Computer
 * Architecture», primavera de 2021, clase 15b), que el contraste repite.
 *
 * Una carga espera a que todos los almacenamientos anteriores hayan calculado su dirección, y ninguno la
 * calcula hasta que tiene también el dato. Los núcleos de verdad hacen las dos cosas por separado y apuestan
 * a que no chocan. Este no: de esa apuesta se ocupa otra parte del libro.
 */
import { acceder } from '../comun/cache.ts';
import type { EstadoDeCache } from '../comun/cache.ts';
import { DIRECCION_DEL_CODIGO } from '../comun/riscv/ensamblador.ts';
import { bancosDe, claseDe, destinoDe } from '../comun/riscv/instrucciones.ts';
import type { Instruccion, Registro } from '../comun/riscv/instrucciones.ts';
import { CAUSA_DEL_FALLO, paradaAlLlegar, paso } from '../comun/riscv/maquina.ts';
import type { EstadoDeMaquina, Parada } from '../comun/riscv/maquina.ts';
import { escribir, falloDeAcceso, leer, palabraDe, recordarPalabra } from '../comun/riscv/memoria.ts';
import type { Memoria } from '../comun/riscv/memoria.ts';
import { calcular } from '../comun/riscv/semantica.ts';
import type { Efecto } from '../comun/riscv/semantica.ts';
import type {
  Atasco,
  ConfiguracionDeNucleo,
  Cuentas,
  Destino,
  EnVuelo,
  EstadoDeNucleo,
  Fisico,
  Fuente,
  Nombrada,
  PorBanco,
  Salida,
  SucesoDeNucleo,
  Traida,
} from './tipos.ts';

const SALIDAS_GUARDADAS = 64;
/** Hasta cuántas cosas iguales se cuentan de una en una en el mismo ciclo. */
const DE_UNA_EN_UNA = 2;
/** Cómo empieza el contador de dos bits de un salto que no se había visto: por poco, no se toma. */
const CONTADOR_AL_EMPEZAR = 1;

export const idDeFisico = ({ registro: { banco }, fisico }: Fuente): string =>
  `fis-${banco}-${String(fisico)}`;
export const idDelNombre = ({ banco, numero }: Registro): string => `mapa-${banco}-${String(numero)}`;
export const idDeInstruccion = ({ id }: { readonly id: number }): string => `inst-${String(id)}`;
export const idDeLinea = (linea: number): string => `linea-${linea.toString(16)}`;
export const idDePalabra = (direccion: number): string => `mem-${palabraDe(direccion).toString(16)}`;

export const nombrar = ({ id, texto }: EnVuelo): Nombrada => ({ id, texto });

export function codigoDe({ programa }: Pick<EstadoDeNucleo, 'programa'>, indice: number): Instruccion {
  const ensamblada = programa.instrucciones[indice];
  if (ensamblada === undefined) throw new RangeError(`No hay instrucción ${String(indice)}`);
  return ensamblada.instruccion;
}

/** Está en el búfer de reordenación: ha pasado por el renombrado y no se ha retirado. */
export const estaEnElBufer = ({ fase }: EnVuelo): boolean => fase !== 'buscada';

/** En qué estaciones espera: las de coma flotante solo sirven a las operaciones de coma flotante. */
export const bancoDelTrabajo = ({ clase }: Pick<EnVuelo, 'clase'>): 'x' | 'f' =>
  clase.startsWith('flotante') ? 'f' : 'x';

/** Lo que ocupan ahora las instrucciones que hay dentro. */
export interface Ocupacion {
  readonly frente: number;
  readonly bufer: number;
  readonly estaciones: PorBanco<number>;
  readonly cargas: number;
  readonly almacenamientos: number;
}

export function ocupacionDe(enVuelo: readonly EnVuelo[]): Ocupacion {
  const cuantas = (cumple: (una: EnVuelo) => boolean): number => enVuelo.filter(cumple).length;
  return {
    frente: cuantas(({ fase }) => fase === 'buscada'),
    bufer: cuantas(estaEnElBufer),
    estaciones: {
      x: cuantas((una) => una.fase === 'esperando' && bancoDelTrabajo(una) === 'x'),
      f: cuantas((una) => una.fase === 'esperando' && bancoDelTrabajo(una) === 'f'),
    },
    cargas: cuantas((una) => estaEnElBufer(una) && una.clase === 'carga'),
    almacenamientos: cuantas((una) => estaEnElBufer(una) && una.clase === 'almacenamiento'),
  };
}

/** Las que caben entre la búsqueda y el renombrado. */
export const capacidadDelFrente = ({ anchura, demora }: ConfiguracionDeNucleo): number =>
  anchura * (demora + 1);

type Banco = Registro['banco'];
const fisicoEn = (fisicos: PorBanco<readonly Fisico[]>, banco: Banco, numero: number): Fisico =>
  fisicos[banco][numero] ?? { valor: 0, listo: true };

/** Los datos que todavía no ha calculado nadie. */
export const pendientesDe = (
  { fuentes }: Pick<EnVuelo, 'fuentes'>,
  fisicos: PorBanco<readonly Fisico[]>,
): readonly Fuente[] =>
  fuentes
    .filter((fuente) => fuente !== null)
    .filter(({ registro, fisico }) => !fisicoEn(fisicos, registro.banco, fisico).listo);

type AccesoAMemoria = Extract<Efecto, { readonly tipo: 'carga' | 'almacenamiento' }>;
type Escrito = Extract<Efecto, { readonly tipo: 'almacenamiento' }>;

const sePisan = (a: AccesoAMemoria, b: AccesoAMemoria): boolean =>
  a.direccion < b.direccion + b.ancho && b.direccion < a.direccion + a.ancho;
const loCubre = (escrito: Escrito, leido: AccesoAMemoria): boolean =>
  escrito.direccion <= leido.direccion && leido.direccion + leido.ancho <= escrito.direccion + escrito.ancho;

/** Qué ha encontrado una carga entre los almacenamientos que tiene delante. */
export type EnLaCola =
  | { readonly tipo: 'nada' }
  /** Este almacenamiento tiene todo lo que pide. */
  | { readonly tipo: 'entrega'; readonly quien: EnVuelo; readonly efecto: Escrito }
  /** Hay que esperar a este, o porque no se sabe dónde escribe o porque solo tiene un trozo. */
  | { readonly tipo: 'espera'; readonly quien: EnVuelo };

/** Mira los almacenamientos anteriores a una carga cuya dirección ya se puede calcular. */
export function mirarLaCola(anteriores: readonly EnVuelo[], leido: AccesoAMemoria): EnLaCola {
  const escritores = anteriores.filter(({ clase }) => clase === 'almacenamiento');
  const sinDireccion = escritores.find(({ fase }) => fase !== 'terminada');
  if (sinDireccion !== undefined) return { tipo: 'espera', quien: sinDireccion };
  for (const quien of escritores.toReversed()) {
    const { efecto, parada } = quien;
    if (efecto?.tipo !== 'almacenamiento' || parada !== null || !sePisan(efecto, leido)) continue;
    return loCubre(efecto, leido) ? { tipo: 'entrega', quien, efecto } : { tipo: 'espera', quien };
  }
  return { tipo: 'nada' };
}

/** Los bytes que pide una carga, sacados del valor que espera en la cola. */
function sacarDeLaCola(escrito: Escrito, leido: Extract<Efecto, { readonly tipo: 'carga' }>): number {
  const sobrante = 32 - 8 * leido.ancho;
  const arriba = (escrito.valor >>> (8 * (leido.direccion - escrito.direccion))) << sobrante;
  return leido.conSigno ? arriba >> sobrante : arriba >>> sobrante;
}

/** El efecto de una instrucción que tiene todos sus datos. */
export function efectoDe(
  estado: Pick<EstadoDeNucleo, 'programa' | 'fisicos'>,
  { indice, pc, fuentes }: Pick<EnVuelo, 'indice' | 'pc' | 'fuentes'>,
): Efecto {
  const valor = (fuente: Fuente | null): number =>
    fuente === null ? 0 : fisicoEn(estado.fisicos, fuente.registro.banco, fuente.fisico).valor;
  return calcular(codigoDe(estado, indice), valor(fuentes[0]), valor(fuentes[1]), pc);
}

/** Lo que vale cada registro para el programa: lo que han dejado las instrucciones retiradas. */
export const valoresRetirados = (
  { mapaRetirado, fisicos }: Pick<EstadoDeNucleo, 'mapaRetirado' | 'fisicos'>,
  banco: Banco,
): readonly number[] => mapaRetirado[banco].map((fisico) => fisicoEn(fisicos, banco, fisico).valor);

const copiar = <T>({ x, f }: PorBanco<readonly T[]>): PorBanco<T[]> => ({ x: [...x], f: [...f] });

type Mutable<T> = { -readonly [Clave in keyof T]: T[Clave] };

/** Lo que va cambiando mientras se calcula un ciclo. Vive y muere dentro de `avanzarCiclo`. */
class Ciclo {
  readonly antes: EstadoDeNucleo;
  readonly configuracion: ConfiguracionDeNucleo;
  readonly numero: number;
  readonly sucesos: SucesoDeNucleo[] = [];
  readonly entran: Nombrada[] = [];
  readonly enVuelo: EnVuelo[];
  readonly fisicos: PorBanco<Fisico[]>;
  readonly mapa: PorBanco<number[]>;
  readonly mapaRetirado: PorBanco<number[]>;
  readonly libres: PorBanco<number[]>;
  ocupadas: EstadoDeNucleo['ocupadas'];
  readonly salidas: Salida[];
  readonly cuentas: Mutable<Cuentas>;
  pc: number | null;
  guia: EstadoDeMaquina | null;
  entradas: number;
  memoria: Memoria;
  cache: EstadoDeCache | null;
  pedidas: EstadoDeNucleo['pedidas'];
  huellas: readonly number[];
  palabras: readonly number[];
  costumbres: EstadoDeNucleo['costumbres'];
  atasco: EstadoDeNucleo['atasco'] = null;
  parada: Parada | null = null;

  constructor(antes: EstadoDeNucleo) {
    this.antes = antes;
    this.configuracion = antes.configuracion;
    this.numero = antes.ciclo + 1;
    this.enVuelo = [...antes.enVuelo];
    this.fisicos = copiar(antes.fisicos);
    this.mapa = copiar(antes.mapa);
    this.mapaRetirado = copiar(antes.mapaRetirado);
    this.libres = copiar(antes.libres);
    this.ocupadas = antes.ocupadas.filter(({ hasta }) => hasta >= this.numero);
    this.salidas = [...antes.salidas];
    this.cuentas = { ...antes.cuentas };
    this.pc = antes.pc;
    this.guia = antes.guia;
    this.entradas = antes.entradas;
    this.memoria = antes.memoria;
    this.cache = antes.cache;
    this.pedidas = antes.pedidas.filter(({ llega }) => llega >= this.numero);
    this.huellas = antes.huellas;
    this.palabras = antes.palabras;
    this.costumbres = antes.costumbres;
  }

  // -------------------------------------------------------------------------------------------------
  // 1. Retirar

  retirar(): void {
    const quienes: EnVuelo[] = [];
    const escrituras: SucesoDeNucleo[] = [];
    while (quienes.length < this.configuracion.retiro) {
      const [cabeza] = this.enVuelo;
      if (cabeza?.fase !== 'terminada') break;
      if (cabeza.parada !== null) {
        this.detener(cabeza, cabeza.parada, quienes, escrituras);
        return;
      }
      this.enVuelo.shift();
      this.despedir(cabeza, 'retirada');
      this.cuentas.retiradas += 1;
      quienes.push(cabeza);
      if (cabeza.destino !== null) {
        const { registro, fisico, anterior } = cabeza.destino;
        this.mapaRetirado[registro.banco][registro.numero] = fisico;
        this.libres[registro.banco].push(anterior);
      }
      if (cabeza.efecto?.tipo === 'almacenamiento') escrituras.push(this.guardar(cabeza, cabeza.efecto));
      if (cabeza.efecto?.tipo === 'bifurcacion') this.aprender(cabeza.pc, cabeza.efecto.tomada);
    }
    this.contarRetiradas(quienes, escrituras);
  }

  private contarRetiradas(quienes: readonly EnVuelo[], escrituras: readonly SucesoDeNucleo[]): void {
    if (quienes.length === 0) return;
    this.sucesos.push(
      {
        tipo: 'retirada',
        quienes: quienes.map(nombrar),
        piezas: [
          'bufer',
          ...quienes.map(idDeInstruccion),
          ...quienes.flatMap(({ destino }) =>
            destino === null ? [] : [idDeFisico({ ...destino, fisico: destino.anterior })],
          ),
        ],
      },
      ...escrituras,
    );
  }

  private guardar(quien: EnVuelo, { direccion, ancho, valor }: Escrito): SucesoDeNucleo {
    this.memoria = escribir(this.memoria, direccion, ancho, valor);
    this.traer(direccion, ancho, 'escritura');
    return {
      tipo: 'escritura',
      quien: nombrar(quien),
      direccion,
      valor: leer(this.memoria, direccion, ancho, true),
      piezas: ['cola', 'memoria', idDePalabra(direccion)],
    };
  }

  private aprender(pc: number, tomada: boolean): void {
    if (this.configuracion.prevision !== 'dos-bits') return;
    const contador = Math.min(Math.max(this.contadorDe(pc) + (tomada ? 1 : -1), 0), 3);
    this.costumbres = [...this.costumbres.filter((una) => una.pc !== pc), { pc, contador }].toSorted(
      (a, b) => a.pc - b.pc,
    );
  }

  /** Una instrucción que falla se atiende cuando le toca retirarse: entonces lo de delante ya está hecho. */
  private detener(
    cabeza: EnVuelo,
    parada: Parada,
    quienes: readonly EnVuelo[],
    escrituras: readonly SucesoDeNucleo[],
  ): void {
    this.contarRetiradas(quienes, escrituras);
    const { cuantas } = this.tirarDesde(0, 'fallo');
    this.parada = parada;
    this.pc = null;
    this.sucesos.push({
      tipo: 'parada',
      parada,
      ciclo: this.numero,
      tiradas: cuantas - 1,
      piezas: ['bufer', idDeInstruccion(cabeza)],
    });
  }

  private despedir(una: EnVuelo, como: Salida['como']): void {
    const { id, indice, pc, texto, buscada, renombrada, empieza, acaba } = una;
    this.salidas.push({
      id,
      indice,
      pc,
      texto,
      buscada,
      renombrada,
      empieza,
      acaba,
      sale: this.numero,
      como,
    });
    if (this.salidas.length > SALIDAS_GUARDADAS) this.salidas.shift();
  }

  /**
   * Tira las que hay desde una posición, de la más joven a la más vieja, y deja el mapa y la lista de
   * registros libres como estaban antes de que entraran. En la caché no toca nada.
   */
  private tirarDesde(
    posicion: number,
    porque: 'salto' | 'fallo' = 'salto',
  ): { readonly cuantas: number; readonly recuperados: readonly Destino[]; readonly huellas: number } {
    const tiradas = this.enVuelo.splice(posicion);
    const recuperados = new Map<string, Destino>();
    for (const { destino } of tiradas.toReversed()) {
      if (destino === null) continue;
      const { registro, fisico, anterior } = destino;
      this.mapa[registro.banco][registro.numero] = anterior;
      this.libres[registro.banco].unshift(fisico);
      recuperados.set(idDelNombre(registro), destino);
    }
    const nuevas = tiradas.flatMap(({ traida }) =>
      traida === null || traida.linea === null || traida.desde === 0 || this.huellas.includes(traida.linea)
        ? []
        : [traida.linea],
    );
    this.huellas = [...new Set([...this.huellas, ...nuevas])];
    // Si es por un fallo, la primera es la que ha fallado. No se tira: es la que detiene el programa.
    const detenidas = porque === 'fallo' ? 1 : 0;
    for (const [orden, una] of tiradas.entries())
      this.despedir(una, orden < detenidas ? 'detenida' : `tirada-por-${porque}`);
    this.cuentas.tiradas += tiradas.length - detenidas;
    return { cuantas: tiradas.length, recuperados: [...recuperados.values()], huellas: new Set(nuevas).size };
  }

  // -------------------------------------------------------------------------------------------------
  // 2. Terminar

  terminar(): void {
    const contados: SucesoDeNucleo[] = [];
    let cuantas = 0;
    let despiertan = 0;
    // La lista se acorta si un salto tira lo que tiene detrás, y entonces no hay nada más que mirar.
    for (let posicion = 0; posicion < this.enVuelo.length; posicion += 1) {
      const una = this.enVuelo[posicion];
      if (una?.fase !== 'ejecutando' || una.acaba === null || una.acaba >= this.numero) continue;
      this.enVuelo[posicion] = { ...una, fase: 'terminada' };
      const despierta = this.entregar(una);
      const detras = this.enVuelo.find(({ fase }) => fase !== 'terminada');
      cuantas += 1;
      despiertan += despierta.length;
      contados.push({
        tipo: 'termina',
        quien: nombrar(una),
        destino: una.destino,
        valor: una.resultado,
        falla: una.parada !== null,
        despierta: despierta.map(nombrar),
        detras: detras === undefined || detras.id > una.id ? null : nombrar(detras),
        piezas: [
          idDeInstruccion(una),
          ...(una.destino === null ? [] : [idDeFisico(una.destino)]),
          ...despierta.map(idDeInstruccion),
        ],
      });
      const prevision = this.comprobarPrevision(una, posicion);
      if (prevision !== null) contados.push(prevision);
    }
    if (cuantas <= DE_UNA_EN_UNA) this.sucesos.push(...contados);
    else
      this.sucesos.push(
        { tipo: 'terminan', cuantas, despiertan, piezas: ['bufer', 'fisicos', 'estaciones'] },
        ...contados.filter(({ tipo }) => tipo !== 'termina'),
      );
  }

  /** Deja el resultado en su registro físico y dice quién estaba esperando solo por él. */
  private entregar({ destino, resultado }: EnVuelo): readonly EnVuelo[] {
    if (destino === null) return [];
    const { registro, fisico } = destino;
    this.fisicos[registro.banco][fisico] = { valor: resultado ?? 0, listo: true };
    return this.enVuelo.filter(
      (una) =>
        una.fase === 'esperando' &&
        una.fuentes.some((fuente) => fuente?.fisico === fisico && fuente.registro.banco === registro.banco) &&
        pendientesDe(una, this.fisicos).length === 0,
    );
  }

  /** Compara adónde va un salto con adónde se siguió buscando. */
  private comprobarPrevision(salto: EnVuelo, posicion: number): SucesoDeNucleo | null {
    const { efecto, parada, pc, prevista } = salto;
    if (parada !== null || (efecto?.tipo !== 'bifurcacion' && efecto?.tipo !== 'salto')) return null;
    const toma = efecto.tipo === 'salto' || efecto.tomada;
    const destino = toma ? efecto.destino : pc + 4;
    if (prevista === destino) return null;
    this.pc = destino;
    const { cuantas, recuperados, huellas } = this.tirarDesde(posicion + 1);
    if (prevista !== null) this.cuentas.fallos += 1;
    return {
      tipo: 'prevision',
      quien: nombrar(salto),
      toma,
      destino,
      esperaba: prevista === null,
      tiradas: cuantas,
      recuperados,
      huellas,
      piezas: [
        'frente',
        idDeInstruccion(salto),
        ...recuperados.map(({ registro }) => idDelNombre(registro)),
        ...(huellas === 0 ? [] : ['cache']),
      ],
    };
  }

  // -------------------------------------------------------------------------------------------------
  // 3. Empezar

  empezar(): void {
    const esperan: EnVuelo[] = [];
    const empiezan: {
      readonly quien: EnVuelo;
      readonly puerto: string;
      readonly adelanta: readonly EnVuelo[];
    }[] = [];
    for (const [posicion, una] of this.enVuelo.entries()) {
      if (una.fase !== 'esperando') continue;
      if (this.configuracion.enOrden && empiezan.length === this.configuracion.anchura) break;
      const empezada = this.probar(una, posicion);
      if (empezada === null) {
        esperan.push(una);
        if (this.configuracion.enOrden) break;
        continue;
      }
      this.enVuelo[posicion] = empezada.quien;
      if (esperan.length > 0) this.cuentas.adelantos += 1;
      empiezan.push({ ...empezada, adelanta: [...esperan] });
    }
    this.contarComienzos(empiezan);
  }

  private contarComienzos(
    empiezan: readonly {
      readonly quien: EnVuelo;
      readonly puerto: string;
      readonly adelanta: readonly EnVuelo[];
    }[],
  ): void {
    if (empiezan.length > DE_UNA_EN_UNA)
      this.sucesos.push({
        tipo: 'empiezan',
        quienes: empiezan.map(({ quien }) => nombrar(quien)),
        adelantan: empiezan.filter(({ adelanta }) => adelanta.length > 0).length,
        piezas: ['estaciones', 'puertos', ...empiezan.map(({ quien }) => idDeInstruccion(quien))],
      });
    for (const { quien, puerto, adelanta } of empiezan) {
      if (empiezan.length <= DE_UNA_EN_UNA)
        this.sucesos.push({
          tipo: 'empieza',
          quien: nombrar(quien),
          puerto,
          adelanta: adelanta.map(nombrar),
          piezas: ['estaciones', `puerto-${String(quien.puerto)}`, idDeInstruccion(quien)],
        });
      const { efecto, traida } = quien;
      // De una carga que encuentra su dato en el primer sitio donde mira no hay nada que contar.
      if (efecto?.tipo === 'carga' && traida !== null && (traida.desde !== 0 || traida.enCamino))
        this.sucesos.push(this.contarCarga(quien, efecto.direccion, traida));
    }
  }

  private contarCarga(quien: EnVuelo, direccion: number, traida: Traida): SucesoDeNucleo {
    const { empieza, acaba } = quien;
    const del = this.enVuelo.find(({ id }) => id === traida.almacenamiento);
    return {
      tipo: 'carga',
      quien: nombrar(quien),
      direccion,
      traida,
      sitio: sitioDe(this.configuracion, traida.desde),
      ciclos: (acaba ?? 0) - (empieza ?? 0) + 1,
      del: del === undefined ? null : nombrar(del),
      piezas: [
        'cola',
        idDeInstruccion(quien),
        ...(traida.linea === null ? [] : ['cache', idDeLinea(traida.linea)]),
      ],
    };
  }

  /** Empieza a ejecutar una instrucción si tiene sus datos, su puerto y, si es una carga, vía libre. */
  private probar(
    una: EnVuelo,
    posicion: number,
  ): { readonly quien: EnVuelo; readonly puerto: string } | null {
    if (pendientesDe(una, this.fisicos).length > 0) return null;
    const puerto = this.puertoPara(una);
    if (puerto === null) return null;
    const efecto = efectoDe({ programa: this.antes.programa, fisicos: this.fisicos }, una);
    const hecho = this.hacer(una, efecto, posicion);
    if (hecho === null) return null;
    const { latencias, ocupa } = this.configuracion;
    const { resultado = null, parada = null, traida = null, ciclos = latencias[una.clase] } = hecho;
    const hasta = this.numero + (ocupa?.[una.clase] ?? 1) - 1;
    this.ocupadas = [
      ...this.ocupadas,
      { puerto: puerto.numero, clase: una.clase, desde: this.numero, hasta },
    ];
    const empezada = {
      ...una,
      fase: 'ejecutando' as const,
      puerto: puerto.numero,
      empieza: this.numero,
      acaba: this.numero + ciclos - 1,
      efecto,
      resultado,
      parada,
      traida,
    };
    return { quien: empezada, puerto: puerto.nombre };
  }

  /** El puerto libre que sirve para menos cosas, para no quitarle el sitio a otra. */
  private puertoPara({ clase }: EnVuelo): { readonly numero: number; readonly nombre: string } | null {
    const [mejor] = this.configuracion.puertos
      .map(({ nombre, clases }, numero) => ({ nombre, clases, numero }))
      .filter(({ clases, numero }) => clases.includes(clase) && !this.noAdmite(numero, clase))
      .toSorted((a, b) => a.clases.length - b.clases.length);
    return mejor ?? null;
  }

  /** Por un puerto empieza una por ciclo, y una unidad que no ha acabado no admite otra de su clase. */
  private noAdmite(puerto: number, clase: EnVuelo['clase']): boolean {
    return this.ocupadas.some(
      (una) => una.puerto === puerto && (una.desde === this.numero || una.clase === clase),
    );
  }

  /** Lo que sale de ejecutar una instrucción; `null` si una carga aún no puede ir a la memoria. */
  private hacer(
    { pc, destino }: EnVuelo,
    efecto: Efecto,
    posicion: number,
  ): {
    readonly resultado?: number;
    readonly parada?: Parada;
    readonly traida?: Traida;
    readonly ciclos?: number;
  } | null {
    switch (efecto.tipo) {
      case 'valor':
        return { resultado: efecto.valor };
      case 'bifurcacion':
      case 'salto': {
        const salta = efecto.tipo === 'salto' || efecto.tomada;
        if (salta && efecto.destino % 4 !== 0)
          return { parada: { causa: 'salto-desalineado', pc, direccion: efecto.destino } };
        return efecto.tipo === 'salto' ? { resultado: efecto.valor } : {};
      }
      case 'almacenamiento':
      case 'carga': {
        const { direccion, ancho } = efecto;
        const fallo = falloDeAcceso(this.memoria, direccion, ancho);
        if (fallo !== null) return { parada: { causa: CAUSA_DEL_FALLO[efecto.tipo][fallo], pc, direccion } };
        if (efecto.tipo === 'almacenamiento') {
          this.palabras = recordarPalabra(this.palabras, direccion);
          return {};
        }
        const cargada = this.cargar(efecto, posicion);
        if (cargada !== null) this.palabras = recordarPalabra(this.palabras, direccion);
        const extra = destino?.registro.banco === 'f' ? (this.configuracion.extraDeFlotante ?? 0) : 0;
        return cargada === null ? null : { ...cargada, ciclos: cargada.ciclos + extra };
      }
    }
  }

  private cargar(
    leido: Extract<Efecto, { readonly tipo: 'carga' }>,
    posicion: number,
  ): { readonly resultado: number; readonly traida: Traida; readonly ciclos: number } | null {
    const cola = mirarLaCola(this.enVuelo.slice(0, posicion), leido);
    if (cola.tipo === 'espera') return null;
    if (cola.tipo === 'entrega') {
      this.cuentas.reenvios += 1;
      return {
        resultado: sacarDeLaCola(cola.efecto, leido),
        traida: { desde: 'cola', almacenamiento: cola.quien.id, linea: null, enCamino: false },
        ciclos: this.configuracion.latencias.carga,
      };
    }
    const { direccion, ancho, conSigno } = leido;
    const { ciclos, ...traida } = this.traer(direccion, ancho, 'lectura');
    if (traida.desde !== 0) this.cuentas.fallosDeCache += 1;
    return {
      resultado: leer(this.memoria, direccion, ancho, conSigno),
      traida: { ...traida, almacenamiento: null },
      ciclos,
    };
  }

  /** Pasa un acceso por la caché. Si la línea ya está pedida, no se pide otra vez: se espera a que llegue. */
  private traer(
    direccion: number,
    bytes: number,
    tipo: 'lectura' | 'escritura',
  ): Pick<Traida, 'linea' | 'enCamino'> & { readonly desde: number | 'memoria'; readonly ciclos: number } {
    const { cache: niveles, esperas, latencias } = this.configuracion;
    if (niveles === null || this.cache === null)
      return { desde: 0, linea: null, enCamino: false, ciclos: latencias.carga };
    const { estado, ocurrido } = acceder(niveles, this.cache, { tipo, direccion, bytes });
    this.cache = estado;
    const [{ linea, desde } = { linea: 0, desde: 0 }] = ocurrido.lineas;
    const nivel = desde === 'memoria' ? niveles.niveles.length : desde;
    const ciclos = esperas[nivel] ?? latencias.carga;
    const pedida = this.pedidas.find((una) => una.linea === linea);
    if (pedida !== undefined && pedida.llega > this.numero + ciclos - 1)
      return { desde, linea, enCamino: true, ciclos: pedida.llega - this.numero + 1 };
    if (nivel > 0) this.pedidas = [...this.pedidas, { linea, llega: this.numero + ciclos - 1 }];
    return { desde, linea, enCamino: false, ciclos };
  }

  // -------------------------------------------------------------------------------------------------
  // 4. Renombrar

  renombrar(): void {
    const hechas: { readonly una: EnVuelo; readonly fuentes: readonly Fuente[] }[] = [];
    for (const [posicion, una] of this.enVuelo.entries()) {
      if (una.fase !== 'buscada') continue;
      if (hechas.length === this.configuracion.anchura) break;
      if (una.buscada + 1 + this.configuracion.demora > this.numero) break;
      const causa = this.impide(una, posicion);
      if (causa !== null) {
        this.contarAtasco(causa, una);
        break;
      }
      const renombrada = this.darRegistros(una);
      this.enVuelo[posicion] = renombrada;
      hechas.push({ una: renombrada, fuentes: renombrada.fuentes.filter((fuente) => fuente !== null) });
    }
    const { bufer } = ocupacionDe(this.enVuelo);
    this.cuentas.masEnVuelo = Math.max(this.cuentas.masEnVuelo, bufer);
    if (hechas.length > DE_UNA_EN_UNA)
      this.sucesos.push({
        tipo: 'renombran',
        cuantas: hechas.length,
        piezas: ['frente', 'mapa', 'bufer', 'estaciones', ...hechas.map(({ una }) => idDeInstruccion(una))],
      });
    else
      for (const { una, fuentes } of hechas)
        this.sucesos.push({
          tipo: 'renombra',
          quien: nombrar(una),
          fuentes,
          destino: una.destino,
          piezas: [
            idDeInstruccion(una),
            ...(una.destino === null ? [] : [idDelNombre(una.destino.registro), idDeFisico(una.destino)]),
          ],
        });
  }

  /** Lo primero que falta para que quepa una instrucción más, o `null` si cabe. */
  private impide(una: EnVuelo, posicion: number): Atasco | null {
    const { bufer, estaciones, cargas, almacenamientos, renombrado } = this.configuracion;
    const ocupacion = ocupacionDe(this.enVuelo);
    const destino = destinoDe(codigoDe(this.antes, una.indice));
    if (ocupacion.bufer >= bufer) return 'bufer';
    const banco = bancoDelTrabajo(una);
    if (ocupacion.estaciones[banco] >= estaciones[banco]) return 'estaciones';
    if (una.clase === 'carga' && ocupacion.cargas >= cargas) return 'cargas';
    if (una.clase === 'almacenamiento' && ocupacion.almacenamientos >= almacenamientos)
      return 'almacenamientos';
    if (destino === null) return null;
    if (this.libres[destino.banco].length === 0) return 'fisicos';
    return !renombrado && this.enUso(destino, posicion) ? 'nombre-ocupado' : null;
  }

  /** ¿Hay alguna más vieja que tenga pendiente escribir en ese registro o leer de él? */
  private enUso({ banco, numero }: Registro, posicion: number): boolean {
    const es = (otro: { readonly registro: Registro } | null): boolean =>
      otro?.registro.banco === banco && otro.registro.numero === numero;
    return this.enVuelo
      .slice(0, posicion)
      .some(
        ({ fase, destino, fuentes }) =>
          (fase !== 'terminada' && es(destino)) || (fase === 'esperando' && fuentes.some(es)),
      );
  }

  private contarAtasco(causa: Atasco, una: EnVuelo): void {
    this.cuentas.atascos = { ...this.cuentas.atascos, [causa]: this.cuentas.atascos[causa] + 1 };
    const escribe = destinoDe(codigoDe(this.antes, una.indice))?.banco ?? 'x';
    const banco = causa === 'estaciones' ? bancoDelTrabajo(una) : escribe;
    const tapon = { causa, id: una.id, tope: topeDe(this.configuracion, causa, banco), banco };
    this.atasco = tapon;
    const { atasco } = this.antes;
    if (atasco?.causa === causa && atasco.id === una.id) return;
    const [cabeza] = this.enVuelo;
    this.sucesos.push({
      tipo: 'atasco',
      tapon,
      quien: nombrar(una),
      cabeza: cabeza === undefined ? null : nombrar(cabeza),
      piezas: ['frente', idDeInstruccion(una)],
    });
  }

  /** Cambia los nombres de los registros por registros físicos: los de ahora al leer y uno libre al escribir. */
  private darRegistros(una: EnVuelo): EnVuelo {
    const codigo = codigoDe(this.antes, una.indice);
    const [, bancoA, bancoB] = bancosDe(codigo.operacion);
    const buscar = (banco: typeof bancoA, numero: number): Fuente | null =>
      banco === null || (banco === 'x' && numero === 0)
        ? null
        : { registro: { banco, numero }, fisico: this.mapa[banco][numero] ?? 0 };
    const fuentes = [buscar(bancoA, codigo.rs1), buscar(bancoB, codigo.rs2)] as const;
    const registro = destinoDe(codigo);
    const fisico = registro === null ? undefined : this.libres[registro.banco].shift();
    let destino: Destino | null = null;
    if (registro !== null && fisico !== undefined) {
      const { banco, numero } = registro;
      destino = { registro, fisico, anterior: this.mapa[banco][numero] ?? 0 };
      this.mapa[banco][numero] = fisico;
      this.fisicos[banco][fisico] = { valor: 0, listo: false };
    }
    return { ...una, fase: 'esperando', renombrada: this.numero, fuentes, destino };
  }

  // -------------------------------------------------------------------------------------------------
  // 5. Buscar

  buscar(): void {
    const { anchura, busca = anchura } = this.configuracion;
    const caben = capacidadDelFrente(this.configuracion) - ocupacionDe(this.enVuelo).frente;
    for (let hueco = Math.min(busca, caben); hueco > 0 && this.pc !== null; hueco -= 1) {
      const pc = this.pc;
      const indice = (pc - DIRECCION_DEL_CODIGO) / 4;
      const ensamblada = this.antes.programa.instrucciones[indice];
      if (ensamblada === undefined) return;
      const { instruccion, escrito } = ensamblada;
      const prevista = this.prever(instruccion, pc);
      this.entradas += 1;
      const nueva: EnVuelo = {
        id: this.entradas,
        indice,
        pc,
        texto: escrito,
        buscada: this.numero,
        renombrada: null,
        empieza: null,
        acaba: null,
        clase: claseDe(instruccion.operacion),
        fase: 'buscada',
        prevista,
        fuentes: [null, null],
        destino: null,
        puerto: null,
        efecto: null,
        resultado: null,
        traida: null,
        parada: null,
      };
      this.enVuelo.push(nueva);
      this.entran.push(nombrar(nueva));
      this.pc = prevista;
      // Detrás de un salto que se toma hay que ir a buscar a otro sitio, y eso ya es otro ciclo.
      if (prevista !== pc + 4) return;
    }
  }

  private contadorDe(pc: number): number {
    return this.costumbres.find((una) => una.pc === pc)?.contador ?? CONTADOR_AL_EMPEZAR;
  }

  /** Por dónde se seguirá buscando; `null` si no hay forma de saberlo hasta que se ejecute. */
  private prever({ operacion, inmediato }: Instruccion, pc: number): number | null {
    if (this.guia !== null) {
      this.guia = paso(this.antes.programa, this.guia).maquina;
      return this.guia.parada === null || this.guia.parada.causa === 'fin' ? this.guia.pc : pc + 4;
    }
    const clase = claseDe(operacion);
    if (clase === 'salto') return operacion === 'jal' ? pc + inmediato : null;
    if (clase !== 'bifurcacion') return pc + 4;
    const toma =
      this.configuracion.prevision === 'hacia-atras'
        ? inmediato < 0
        : this.configuracion.prevision === 'dos-bits' && this.contadorDe(pc) >= 2;
    return toma ? pc + inmediato : pc + 4;
  }

  // -------------------------------------------------------------------------------------------------

  /** El programa se acaba cuando no queda nada dentro ni nada que buscar. */
  acabar(): void {
    if (this.parada !== null || this.enVuelo.length > 0 || this.pc === null) return;
    this.parada = paradaAlLlegar(this.antes.programa, this.pc);
    if (this.parada !== null)
      this.sucesos.push({
        tipo: 'parada',
        parada: this.parada,
        ciclo: this.numero,
        tiradas: 0,
        piezas: ['bufer'],
      });
  }

  resultado(): EstadoDeNucleo {
    const { antes, numero, pc, guia, entradas, enVuelo, fisicos, mapa, mapaRetirado, libres, ocupadas } =
      this;
    const { memoria, cache, pedidas, huellas, costumbres, atasco, parada, cuentas, salidas, palabras } = this;
    return {
      configuracion: antes.configuracion,
      programa: antes.programa,
      errores: antes.errores,
      guia,
      ciclo: numero,
      pc,
      entradas,
      enVuelo,
      fisicos,
      mapa,
      mapaRetirado,
      libres,
      ocupadas,
      memoria,
      cache,
      pedidas,
      huellas,
      costumbres,
      atasco,
      parada,
      cuentas,
      salidas,
      registros: antes.registros,
      palabras,
    };
  }
}

/** Cómo se llama el sitio del que sale un dato. */
export function sitioDe({ cache }: ConfiguracionDeNucleo, desde: Traida['desde']): string {
  if (desde === 'cola') return 'la cola de almacenamientos';
  return desde === 'memoria' ? 'la memoria' : (cache?.niveles[desde]?.nombre ?? 'el primer nivel');
}

function topeDe(configuracion: ConfiguracionDeNucleo, causa: Atasco, banco: Banco): number {
  if (causa === 'nombre-ocupado') return 1;
  return causa === 'estaciones' || causa === 'fisicos' ? configuracion[causa][banco] : configuracion[causa];
}

/** El ciclo siguiente y lo que ha pasado en él, sin contar el paso del reloj. */
export function avanzarCiclo(antes: EstadoDeNucleo): {
  readonly estado: EstadoDeNucleo;
  readonly sucesos: readonly SucesoDeNucleo[];
  readonly entran: readonly Nombrada[];
} {
  const ciclo = new Ciclo(antes);
  ciclo.retirar();
  if (ciclo.parada === null) {
    ciclo.terminar();
    ciclo.empezar();
    ciclo.renombrar();
    ciclo.buscar();
  }
  ciclo.acabar();
  return { estado: ciclo.resultado(), sucesos: ciclo.sucesos, entran: ciclo.entran };
}
