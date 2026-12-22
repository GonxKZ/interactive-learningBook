/**
 * Lo que pasa en el cauce en un ciclo de reloj.
 *
 * Las cinco etapas trabajan a la vez, así que el ciclo siguiente se calcula entero a partir del anterior,
 * de la salida a la entrada: primero lo que sale por WB, luego quién pasa a MEM, a EX, a ID y a IF.
 *
 * El estado del ciclo `c` cuenta lo que ocurre durante `c`. Una instrucción que está en EX ya ha operado,
 * con los valores que leyó en ID o con los que le llegan por un atajo; una carga que está en MEM ya tiene
 * su dato, y una instrucción que está en WB ya ha escrito su registro.
 *
 * Un fallo (una carga desalineada, por ejemplo) viaja con la instrucción que lo provoca y se atiende
 * cuando llega a WB: entonces ya han salido todas las anteriores y ninguna posterior ha tocado la memoria.
 */
import { DIRECCION_DEL_CODIGO } from '../comun/riscv/ensamblador.ts';
import { bancosDe, claseDe, destinoDe } from '../comun/riscv/instrucciones.ts';
import type { Instruccion, Registro } from '../comun/riscv/instrucciones.ts';
import { CAUSA_DEL_FALLO, paradaAlLlegar } from '../comun/riscv/maquina.ts';
import type { Parada } from '../comun/riscv/maquina.ts';
import { escribir, falloDeAcceso, leer } from '../comun/riscv/memoria.ts';
import type { Memoria } from '../comun/riscv/memoria.ts';
import { nombreDe } from '../comun/riscv/registros.ts';
import { calcular } from '../comun/riscv/semantica.ts';
import { ETAPAS } from './tipos.ts';
import type {
  Burbuja,
  CausaDeBurbuja,
  Cuentas,
  Entrada,
  EstadoDeCanal,
  Etapa,
  Etapas,
  Fila,
  InstruccionEnVuelo,
  Ocupante,
  Origen,
  SucesoDeCanal,
} from './tipos.ts';

const BURBUJAS_GUARDADAS = 48;
const FILAS_GUARDADAS = 64;
const PALABRAS_VISIBLES = 16;

export const palabraDe = (direccion: number): number => (direccion & ~3) >>> 0;
export const idDeRegistro = ({ banco, numero }: Registro): string => `reg-${banco}-${String(numero)}`;
export const idDePalabra = (direccion: number): string => `mem-${palabraDe(direccion).toString(16)}`;
export const rotuloDe = ({ banco, numero }: Registro): string => nombreDe(banco, numero);

const esElMismo = (a: Registro, b: Registro): boolean => a.banco === b.banco && a.numero === b.numero;
const conCambio = <T>(lista: readonly T[], indice: number, valor: T): readonly T[] =>
  lista.map((anterior, posicion) => (posicion === indice ? valor : anterior));

const esInstruccion = (ocupante: Ocupante | null): ocupante is InstruccionEnVuelo =>
  ocupante?.tipo === 'instruccion';

/** La instrucción que hay en una etapa, o `null` si está vacía o tiene una burbuja. */
export const enLaEtapa = (etapas: Etapas, etapa: Etapa): InstruccionEnVuelo | null => {
  const ocupante = etapas[etapa];
  return esInstruccion(ocupante) ? ocupante : null;
};

export function codigoDe({ programa }: Pick<EstadoDeCanal, 'programa'>, indice: number): Instruccion {
  const ensamblada = programa.instrucciones[indice];
  if (ensamblada === undefined) throw new RangeError(`No hay instrucción ${String(indice)}`);
  return ensamblada.instruccion;
}

const esSalto = (instruccion: Instruccion): boolean => {
  const clase = claseDe(instruccion.operacion);
  return clase === 'bifurcacion' || clase === 'salto';
};
const esCarga = (instruccion: Instruccion): boolean => claseDe(instruccion.operacion) === 'carga';
const usaLaMemoria = (instruccion: Instruccion): boolean =>
  esCarga(instruccion) || claseDe(instruccion.operacion) === 'almacenamiento';

interface Bancos {
  readonly x: readonly number[];
  readonly f: readonly number[];
}

const enElBanco = ({ x, f }: Bancos, { banco, numero }: Registro): number =>
  (banco === 'x' ? x : f)[numero] ?? 0;

/** Quién puede tener el valor que falta y por dónde llegaría; `null`, si en este ciclo aún no lo tiene. */
interface Productora {
  readonly instruccion: InstruccionEnVuelo | null;
  readonly origen: Exclude<Origen, 'banco'> | null;
}

interface Lectura {
  /** Las que van por delante, de la más cercana a la más lejana. */
  readonly productoras: readonly Productora[];
  /** El banco durante el ciclo en que se lee, y la instrucción que lo escribe en ese mismo ciclo. */
  readonly bancos: Bancos;
  readonly escribiendo: InstruccionEnVuelo | null;
}

/** Lo que impide a una instrucción seguir adelante: a qué registro espera y de quién. */
interface Espera {
  readonly registro: Registro;
  readonly productora: InstruccionEnVuelo;
}

/**
 * Busca el valor de un registro. Manda la instrucción más cercana que lo escribe; si ninguna de las que
 * van por delante lo escribe, vale lo que pone en el banco.
 */
function buscarValor(
  estado: EstadoDeCanal,
  registro: Registro,
  { productoras, bancos, escribiendo }: Lectura,
): Entrada | Espera {
  const { adelantamiento, bancoEnDosMitades, detectaRiesgos } = estado.configuracion;
  const escribe = (instruccion: InstruccionEnVuelo | null): instruccion is InstruccionEnVuelo => {
    const destino = instruccion === null ? null : destinoDe(codigoDe(estado, instruccion.indice));
    return destino !== null && esElMismo(destino, registro);
  };
  const enBanco = enElBanco(bancos, registro);
  const leido = !bancoEnDosMitades && escribe(escribiendo) ? (escribiendo.pisado ?? enBanco) : enBanco;
  const delBanco: Entrada = { registro, leido, usado: leido, origen: 'banco', productor: null };
  for (const { instruccion, origen } of productoras) {
    if (!escribe(instruccion)) continue;
    if (bancoEnDosMitades && instruccion.id === escribiendo?.id) break;
    // Una carga que está en MEM no tiene el dato hasta que acaba el ciclo.
    const enCamino = origen === 'ex-mem' && esCarga(codigoDe(estado, instruccion.indice));
    if (!adelantamiento || origen === null || enCamino || instruccion.resultado === null)
      return detectaRiesgos ? { registro, productora: instruccion } : delBanco;
    return { registro, leido, usado: instruccion.resultado, origen, productor: instruccion.id };
  }
  return delBanco;
}

const falta = (busqueda: Entrada | Espera | null): busqueda is Espera =>
  busqueda !== null && 'productora' in busqueda;

/** Los dos operandos de una instrucción, o el que falta. Leer `x0` no espera a nadie. */
function buscarEntradas(
  estado: EstadoDeCanal,
  { operacion, rs1, rs2 }: Instruccion,
  lectura: Lectura,
): InstruccionEnVuelo['entradas'] | Espera {
  const [, bancoA, bancoB] = bancosDe(operacion);
  const buscar = (banco: typeof bancoA, numero: number): Entrada | Espera | null =>
    banco === null || (banco === 'x' && numero === 0)
      ? null
      : buscarValor(estado, { banco, numero }, lectura);
  const a = buscar(bancoA, rs1);
  const b = buscar(bancoB, rs2);
  // Si faltan los dos, el que decide cuánto se espera es el que calcula la instrucción más reciente.
  if (falta(a) && falta(b)) return b.productora.id >= a.productora.id ? b : a;
  if (falta(a)) return a;
  return falta(b) ? b : [a, b];
}

const estaEsperando = (busqueda: InstruccionEnVuelo['entradas'] | Espera): busqueda is Espera =>
  'productora' in busqueda;

/** Hace la operación con los valores que han llegado. */
function operar(
  estado: EstadoDeCanal,
  instruccion: InstruccionEnVuelo,
  entradas: InstruccionEnVuelo['entradas'],
): InstruccionEnVuelo {
  const [a, b] = entradas;
  const efecto = calcular(codigoDe(estado, instruccion.indice), a?.usado ?? 0, b?.usado ?? 0, instruccion.pc);
  const salta = efecto.tipo === 'salto' || (efecto.tipo === 'bifurcacion' && efecto.tomada);
  const parada: Parada | null =
    salta && efecto.destino % 4 !== 0
      ? { causa: 'salto-desalineado', pc: instruccion.pc, direccion: efecto.destino }
      : null;
  const resultado = efecto.tipo === 'valor' || efecto.tipo === 'salto' ? efecto.valor : null;
  return { ...instruccion, entradas, efecto, resultado, parada };
}

/** Adónde manda ir una instrucción que ya sabe que salta; `null` si sigue de largo o si ha fallado. */
function destinoDelSalto({ efecto, parada }: InstruccionEnVuelo): number | null {
  if (efecto === null || parada !== null) return null;
  if (efecto.tipo === 'salto') return efecto.destino;
  return efecto.tipo === 'bifurcacion' && efecto.tomada ? efecto.destino : null;
}

/** Lee o escribe la memoria de datos, o apunta el fallo si la dirección no vale. */
function pasarPorMemoria(
  instruccion: InstruccionEnVuelo,
  memoria: Memoria,
): { readonly instruccion: InstruccionEnVuelo; readonly memoria: Memoria } {
  const { efecto, pc } = instruccion;
  if (efecto?.tipo !== 'carga' && efecto?.tipo !== 'almacenamiento') return { instruccion, memoria };
  const { direccion, ancho } = efecto;
  const fallo = falloDeAcceso(memoria, direccion, ancho);
  if (fallo !== null) {
    const parada = { causa: CAUSA_DEL_FALLO[efecto.tipo][fallo], pc, direccion };
    return { instruccion: { ...instruccion, parada }, memoria };
  }
  if (efecto.tipo === 'almacenamiento')
    return { instruccion, memoria: escribir(memoria, direccion, ancho, efecto.valor) };
  const resultado = leer(memoria, direccion, ancho, efecto.conSigno);
  return { instruccion: { ...instruccion, resultado }, memoria };
}

/** Lo que va cambiando mientras se calcula un ciclo. Vive y muere dentro de `avanzarCiclo`. */
class Ciclo {
  readonly sucesos: SucesoDeCanal[] = [];
  readonly antes: EstadoDeCanal;
  readonly numero: number;
  burbujas: readonly Burbuja[];
  filas: readonly Fila[];
  cuentas: Cuentas;

  constructor(antes: EstadoDeCanal) {
    this.antes = antes;
    this.numero = antes.ciclo + 1;
    this.burbujas = antes.burbujas;
    this.filas = antes.filas;
    this.cuentas = antes.cuentas;
  }

  /** Abre un hueco en `etapa` y cuenta por qué. */
  abrirBurbuja(
    etapa: Etapa,
    causa: CausaDeBurbuja,
    motivo: string,
    causante: number | null,
    afectada: number | null,
  ): Ocupante {
    const numero = this.cuentas.burbujas + 1;
    this.cuentas = { ...this.cuentas, burbujas: numero };
    this.burbujas = [
      ...this.burbujas,
      { numero, causa, ciclo: this.numero, etapa, motivo, causante, afectada, situacion: 'dentro' as const },
    ].slice(-BURBUJAS_GUARDADAS);
    this.sucesos.push({
      tipo: 'burbuja',
      etapa,
      motivo,
      piezas: ['burbujas', `burbuja-${String(numero)}`, `etapa-${etapa}`],
    });
    return { tipo: 'burbuja', numero };
  }

  cerrarBurbuja(numero: number, situacion: 'fuera' | 'tapada'): Burbuja | undefined {
    this.burbujas = this.burbujas.map((burbuja) =>
      burbuja.numero === numero ? { ...burbuja, situacion } : burbuja,
    );
    return this.burbujas.find((burbuja) => burbuja.numero === numero);
  }

  /** Marca cómo ha salido una instrucción. */
  despedir(id: number, salida: Fila['salida']): void {
    this.filas = this.filas.map((fila) => (fila.id === id ? { ...fila, salida } : fila));
  }

  /** Cambia una instrucción que sobra por una burbuja; una etapa vacía o con burbuja se queda igual. */
  anular(ocupante: Ocupante | null, etapa: Etapa, salto: InstruccionEnVuelo): Ocupante | null {
    if (!esInstruccion(ocupante)) return ocupante;
    this.despedir(ocupante.id, 'anulada-por-salto');
    this.cuentas = { ...this.cuentas, anuladas: this.cuentas.anuladas + 1 };
    return this.abrirBurbuja(
      etapa,
      'control',
      `\`${ocupante.texto}\` entró detrás del salto \`${salto.texto}\` y no tocaba ejecutarla: se tira y queda el hueco.`,
      salto.id,
      ocupante.id,
    );
  }

  contarAtajos({ texto, id, entradas }: InstruccionEnVuelo): void {
    const llegadas = entradas
      .filter((entrada) => entrada !== null)
      .filter(({ origen }) => origen !== 'banco');
    this.cuentas = { ...this.cuentas, atajos: this.cuentas.atajos + llegadas.length };
    const [primera, segunda] = llegadas;
    const enLasDos =
      primera !== undefined &&
      segunda !== undefined &&
      idDeRegistro(primera.registro) === idDeRegistro(segunda.registro);
    for (const entrada of enLasDos ? [primera] : llegadas) {
      this.sucesos.push({
        tipo: 'atajo',
        texto,
        registro: rotuloDe(entrada.registro),
        entrada,
        enLasDos,
        piezas: ['adelantamiento', `inst-${String(id)}`],
      });
    }
  }
}

/** Escribe el registro de la instrucción que llega a WB y anota lo que había. */
function escribirRegistro(
  estado: EstadoDeCanal,
  instruccion: InstruccionEnVuelo,
): { readonly bancos: Bancos; readonly instruccion: InstruccionEnVuelo } {
  const destino = destinoDe(codigoDe(estado, instruccion.indice));
  if (destino === null || instruccion.resultado === null) return { bancos: estado, instruccion };
  const { banco, numero } = destino;
  const cambiado = conCambio(estado[banco], numero, instruccion.resultado);
  return {
    bancos: { x: estado.x, f: estado.f, [banco]: cambiado },
    instruccion: { ...instruccion, pisado: enElBanco(estado, destino) },
  };
}

/** Atiende un fallo: la instrucción se detiene y las que venían detrás no han hecho nada. */
function detener(ciclo: Ciclo, instruccion: InstruccionEnVuelo, parada: Parada): EstadoDeCanal {
  const { antes } = ciclo;
  for (const etapa of ['ex', 'id', 'if'] as const) {
    const posterior = enLaEtapa(antes.etapas, etapa);
    if (posterior === null) continue;
    ciclo.despedir(posterior.id, 'anulada-por-fallo');
    ciclo.cuentas = { ...ciclo.cuentas, anuladas: ciclo.cuentas.anuladas + 1 };
  }
  ciclo.filas = ciclo.filas.map((fila) =>
    fila.id === instruccion.id ? { ...fila, etapas: [...fila.etapas, 'wb'], salida: 'detenida' } : fila,
  );
  ciclo.sucesos.push({ tipo: 'parada', parada, ciclo: ciclo.numero, piezas: ['cauce'] });
  return {
    ...antes,
    ciclo: ciclo.numero,
    pc: parada.pc,
    etapas: { if: null, id: null, ex: null, mem: null, wb: instruccion },
    parada,
    cuentas: ciclo.cuentas,
    filas: ciclo.filas,
  };
}

/** Cuenta quién sale por WB en este ciclo: una instrucción, una burbuja o nadie todavía. */
function contarSalida(ciclo: Ciclo, ocupante: Ocupante | null): void {
  const { cuentas } = ciclo;
  if (ocupante === null) {
    ciclo.cuentas = { ...cuentas, arranque: cuentas.arranque + 1 };
  } else if (ocupante.tipo === 'burbuja') {
    const burbuja = ciclo.cerrarBurbuja(ocupante.numero, 'fuera');
    if (burbuja === undefined) return;
    const { causa } = burbuja;
    ciclo.cuentas = {
      ...cuentas,
      perdidos: { ...cuentas.perdidos, [causa]: cuentas.perdidos[causa] + 1 },
    };
  } else {
    ciclo.cuentas = { ...cuentas, retiradas: cuentas.retiradas + 1 };
  }
}

function contarRetirada(ciclo: Ciclo, { id, indice, texto, resultado }: InstruccionEnVuelo): void {
  const destino = destinoDe(codigoDe(ciclo.antes, indice));
  ciclo.despedir(id, 'retirada');
  ciclo.sucesos.push({
    tipo: 'retirada',
    texto,
    escribe:
      destino === null || resultado === null ? null : { registro: rotuloDe(destino), valor: resultado },
    piezas: ['etapa-wb', `inst-${String(id)}`, ...(destino === null ? [] : [idDeRegistro(destino)])],
  });
}

function contarMemoria(ciclo: Ciclo, { efecto, parada, texto, resultado, id }: InstruccionEnVuelo): void {
  if (parada !== null || (efecto?.tipo !== 'carga' && efecto?.tipo !== 'almacenamiento')) return;
  ciclo.sucesos.push({
    tipo: 'memoria',
    texto,
    acceso: efecto.tipo === 'carga' ? 'lee' : 'escribe',
    direccion: efecto.direccion,
    valor: efecto.tipo === 'carga' ? (resultado ?? 0) : efecto.valor,
    piezas: ['etapa-mem', `inst-${String(id)}`, idDePalabra(efecto.direccion)],
  });
}

function motivoDeEspera(
  texto: string,
  { registro, productora }: Espera,
  causa: CausaDeBurbuja,
  enId: boolean,
  calculando: boolean,
): string {
  const nombre = rotuloDe(registro);
  const { texto: otra } = productora;
  if (causa === 'carga-y-uso')
    return `\`${texto}\` necesita \`${nombre}\`, y \`${otra}\` todavía lo estaba trayendo de la memoria. Repite ID y por EX pasa un hueco.`;
  return enId
    ? `\`${texto}\` compara en ID y necesita \`${nombre}\`, que \`${otra}\` ${calculando ? 'todavía estaba calculando' : 'aún no había escrito'}. Repite ID y por EX pasa un hueco.`
    : `Cuando \`${texto}\` leyó sus registros, \`${otra}\` aún no había escrito \`${nombre}\`. Repite ID y por EX pasa un hueco.`;
}

/** ¿Queda dentro algún salto que IF no sabe todavía cómo acabará? */
function haySaltoPendiente(estado: EstadoDeCanal, etapas: Omit<Etapas, 'if' | 'wb'>): boolean {
  const hasta = ETAPAS.indexOf(estado.configuracion.resolucionDeSalto);
  return (['id', 'ex', 'mem'] as const).some((etapa) => {
    const ocupante = etapas[etapa];
    return (
      ETAPAS.indexOf(etapa) <= hasta && esInstruccion(ocupante) && esSalto(codigoDe(estado, ocupante.indice))
    );
  });
}

/** Pasa a EX la instrucción que estaba en ID, o la deja esperando y mete un hueco en su lugar. */
function pasarAEx(
  ciclo: Ciclo,
  enId: InstruccionEnVuelo,
  mem: InstruccionEnVuelo | null,
  wb: InstruccionEnVuelo | null,
): { readonly ex: Ocupante; readonly espera: boolean } {
  const { antes } = ciclo;
  if (enId.efecto !== null) return { ex: enId, espera: false };
  const codigo = codigoDe(antes, enId.indice);
  const decideEnId = antes.configuracion.resolucionDeSalto === 'id' && esSalto(codigo);
  const saliente = enLaEtapa(antes.etapas, 'wb');
  const busqueda = decideEnId
    ? leerEnId(antes, codigo, antes.etapas, antes)
    : buscarEntradas(antes, codigo, {
        productoras: [
          { instruccion: mem, origen: 'ex-mem' },
          { instruccion: wb, origen: 'mem-wb' },
          { instruccion: saliente, origen: 'wb' },
        ],
        bancos: antes,
        escribiendo: saliente,
      });
  if (estaEsperando(busqueda)) {
    const { productora } = busqueda;
    const deUnaCarga = esCarga(codigoDe(antes, productora.indice));
    const esperaCarga = antes.configuracion.adelantamiento && deUnaCarga;
    const calculando = !deUnaCarga && enLaEtapa(antes.etapas, 'ex')?.id === productora.id;
    const causa = esperaCarga ? 'carga-y-uso' : 'datos';
    const motivo = motivoDeEspera(enId.texto, busqueda, causa, decideEnId, calculando);
    return {
      ex: ciclo.abrirBurbuja('ex', causa, motivo, productora.id, enId.id),
      espera: true,
    };
  }
  const ex = operar(antes, enId, busqueda);
  ciclo.contarAtajos(ex);
  return { ex, espera: false };
}

/** Lo que ve en ID, durante su ciclo, un salto que se decide allí. */
function leerEnId(
  estado: EstadoDeCanal,
  codigo: Instruccion,
  etapas: Pick<Etapas, 'ex' | 'mem' | 'wb'>,
  bancos: Bancos,
): InstruccionEnVuelo['entradas'] | Espera {
  const instruccionEn = (etapa: 'ex' | 'mem' | 'wb'): InstruccionEnVuelo | null => {
    const ocupante = etapas[etapa];
    return esInstruccion(ocupante) ? ocupante : null;
  };
  const wb = instruccionEn('wb');
  return buscarEntradas(estado, codigo, {
    productoras: [
      { instruccion: instruccionEn('ex'), origen: null },
      { instruccion: instruccionEn('mem'), origen: 'ex-mem' },
      { instruccion: wb, origen: 'mem-wb' },
    ],
    bancos,
    escribiendo: wb,
  });
}

/** Lo que entra en IF: una instrucción, un hueco con su motivo o nada, si el programa se ha acabado. */
function buscar(
  ciclo: Ciclo,
  pc: number,
  etapas: Omit<Etapas, 'if'>,
): { readonly entra: InstruccionEnVuelo } | { readonly hueco: Ocupante | null } {
  const { antes } = ciclo;
  const { segmentado, puertoUnicoDeMemoria } = antes.configuracion;
  const indice = (pc - DIRECCION_DEL_CODIGO) / 4;
  const ensamblada = antes.programa.instrucciones[indice];
  const pendiente = haySaltoPendiente(antes, etapas);
  if (ensamblada === undefined && !pendiente) return { hueco: null };
  const dentro = (['id', 'ex', 'mem', 'wb'] as const).map((etapa) => etapas[etapa]).find(esInstruccion);
  if (!segmentado && dentro !== undefined) {
    const motivo = `Sin segmentar, IF no busca nada mientras \`${dentro.texto}\` siga dentro.`;
    return { hueco: ciclo.abrirBurbuja('if', 'sin-segmentar', motivo, dentro.id, null) };
  }
  if (ensamblada === undefined) {
    const motivo = 'Detrás del salto ya no hay más código. IF espera a saber si se salta.';
    return { hueco: ciclo.abrirBurbuja('if', 'control', motivo, null, null) };
  }
  const { mem } = etapas;
  if (puertoUnicoDeMemoria && esInstruccion(mem) && usaLaMemoria(codigoDe(antes, mem.indice))) {
    const motivo = `\`${mem.texto}\` está usando la memoria, que solo atiende una petición por ciclo. IF no puede buscar la instrucción siguiente.`;
    return { hueco: ciclo.abrirBurbuja('if', 'estructural', motivo, mem.id, null) };
  }
  return {
    entra: {
      tipo: 'instruccion',
      id: antes.entradas + 1,
      indice,
      pc,
      texto: ensamblada.escrito,
      entradas: [null, null],
      efecto: null,
      resultado: null,
      pisado: null,
      parada: null,
    },
  };
}

/** Apunta en el cuadro dónde ha estado cada instrucción en este ciclo. */
function anotarFilas(ciclo: Ciclo, etapas: Etapas): readonly Fila[] {
  const etapaDe = new Map<number, Etapa>();
  for (const etapa of ETAPAS) {
    const instruccion = enLaEtapa(etapas, etapa);
    if (instruccion !== null) etapaDe.set(instruccion.id, etapa);
  }
  const filas = ciclo.filas.map((fila) => {
    const etapa = etapaDe.get(fila.id);
    return etapa === undefined ? fila : { ...fila, etapas: [...fila.etapas, etapa] };
  });
  const nueva = enLaEtapa(etapas, 'if');
  if (nueva === null || nueva.id === ciclo.antes.entradas) return filas;
  const { id, indice, pc, texto } = nueva;
  return [
    ...filas,
    { id, indice, pc, texto, entro: ciclo.numero, etapas: ['if' as const], salida: 'dentro' as const },
  ].slice(-FILAS_GUARDADAS);
}

function anotarPalabra(
  palabras: readonly number[],
  instruccion: InstruccionEnVuelo | null,
): readonly number[] {
  const efecto = instruccion?.parada === null ? instruccion.efecto : null;
  if (efecto?.tipo !== 'carga' && efecto?.tipo !== 'almacenamiento') return palabras;
  const palabra = palabraDe(efecto.direccion);
  if (palabras.includes(palabra) || palabras.length >= PALABRAS_VISIBLES) return palabras;
  return [...palabras, palabra].toSorted((a, b) => a - b);
}

/** Avanza un ciclo de reloj. El programa tiene que estar bien escrito y sin terminar. */
export function avanzarCiclo(antes: EstadoDeCanal): {
  readonly estado: EstadoDeCanal;
  readonly sucesos: readonly SucesoDeCanal[];
} {
  const ciclo = new Ciclo(antes);
  const { etapas, configuracion } = antes;

  // WB: sale lo que estaba en MEM.
  const saliente = enLaEtapa(etapas, 'mem');
  if (saliente !== null && saliente.parada !== null)
    return { estado: detener(ciclo, saliente, saliente.parada), sucesos: ciclo.sucesos };
  contarSalida(ciclo, etapas.mem);
  let bancos: Bancos = antes;
  let wb: Ocupante | null = etapas.mem;
  if (saliente !== null) {
    const escrito = escribirRegistro(antes, saliente);
    ({ bancos } = escrito);
    wb = escrito.instruccion;
    contarRetirada(ciclo, saliente);
  }

  // El salto que se decidió en el ciclo anterior cambia lo que busca IF y tira lo que entró detrás.
  const etapaDelSalto = configuracion.resolucionDeSalto;
  const salto = enLaEtapa(etapas, etapaDelSalto);
  const destino = salto === null ? null : destinoDelSalto(salto);
  if (salto !== null && destino !== null) {
    const detras = ETAPAS.slice(0, ETAPAS.indexOf(etapaDelSalto));
    ciclo.sucesos.push({
      tipo: 'salto',
      texto: salto.texto,
      destino,
      etapa: etapaDelSalto,
      sobran: detras.filter((etapa) => esInstruccion(etapas[etapa])).length,
      piezas: ['etapa-if', `etapa-${etapaDelSalto}`],
    });
  }
  const tirar = (etapa: 'if' | 'id' | 'ex', siguiente: Etapa): Ocupante | null =>
    salto !== null && destino !== null && ETAPAS.indexOf(etapa) < ETAPAS.indexOf(etapaDelSalto)
      ? ciclo.anular(etapas[etapa], siguiente, salto)
      : etapas[etapa];
  const desdeEx = tirar('ex', 'mem');
  const desdeId = tirar('id', 'ex');
  const desdeIf = tirar('if', 'id');

  // MEM
  let { memoria } = antes;
  let mem = desdeEx;
  if (esInstruccion(desdeEx)) {
    const paso = pasarPorMemoria(desdeEx, memoria);
    ({ memoria } = paso);
    mem = paso.instruccion;
    contarMemoria(ciclo, paso.instruccion);
  }

  // EX e ID
  const paso = esInstruccion(desdeId)
    ? pasarAEx(ciclo, desdeId, esInstruccion(mem) ? mem : null, esInstruccion(wb) ? wb : null)
    : { ex: desdeId, espera: false };
  const { ex, espera } = paso;
  let id = espera ? desdeId : desdeIf;
  if (etapaDelSalto === 'id' && esInstruccion(id) && id.efecto === null) {
    const codigo = codigoDe(antes, id.indice);
    const entradas = esSalto(codigo) ? leerEnId(antes, codigo, { ex, mem, wb }, bancos) : null;
    if (entradas !== null && !estaEsperando(entradas)) {
      id = operar(antes, id, entradas);
      ciclo.contarAtajos(id);
    }
  }

  // IF
  let pc = destino ?? antes.pc;
  let enIf: Ocupante | null = desdeIf;
  let entra: string | null = null;
  let entradas = antes.entradas;
  if (!espera || !esInstruccion(desdeIf)) {
    // Con ID parada, el hueco que había en IF no avanza: IF vuelve a intentarlo y el hueco no cuesta nada.
    if (espera && desdeIf?.tipo === 'burbuja') ciclo.cerrarBurbuja(desdeIf.numero, 'tapada');
    const busqueda = buscar(ciclo, pc, { id, ex, mem, wb });
    if ('entra' in busqueda) {
      enIf = busqueda.entra;
      entra = enIf.texto;
      entradas += 1;
      pc += 4;
    } else {
      enIf = busqueda.hueco;
    }
  }

  const nuevas: Etapas = { if: enIf, id, ex, mem, wb };
  const quedan = (['if', 'id', 'ex', 'mem'] as const).filter((etapa) => esInstruccion(nuevas[etapa]));
  const parada = quedan.length === 0 ? paradaAlLlegar(antes.programa, pc) : null;
  if (parada !== null) ciclo.sucesos.push({ tipo: 'parada', parada, ciclo: ciclo.numero, piezas: ['cauce'] });
  ciclo.sucesos.unshift({
    tipo: 'ciclo',
    ciclo: ciclo.numero,
    dentro: quedan.length + (esInstruccion(wb) ? 1 : 0),
    entra,
    piezas: ['cauce', 'cuentas', 'etapa-if'],
  });
  return {
    estado: {
      ...antes,
      ciclo: ciclo.numero,
      pc,
      entradas,
      etapas: nuevas,
      x: bancos.x,
      f: bancos.f,
      memoria,
      parada,
      cuentas: ciclo.cuentas,
      burbujas: ciclo.burbujas,
      filas: anotarFilas(ciclo, nuevas),
      palabras: anotarPalabra(antes.palabras, esInstruccion(mem) ? mem : null),
    },
    sucesos: ciclo.sucesos,
  };
}
