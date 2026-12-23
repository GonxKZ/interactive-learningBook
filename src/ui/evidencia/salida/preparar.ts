/**
 * Todo lo que `<Salida>` necesita para pintarse: lo que escribió un paso de verdad, partido en bloques que
 * se pueden plegar, con la orden, las versiones y cómo terminó, y las líneas de nuestro código que
 * señalan sus errores.
 */
import type { EjemploComprobado, Evidencia } from '#aplicacion/libro/libro.ts';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import { comoTermino, describirPaso, fechaDe } from '../comprobacion.ts';
import type { PasoComprobado } from '../comprobacion.ts';
import { colorear, lenguajeDe } from '../codigo/colorear.ts';
import type { LineaColoreada } from '../codigo/colorear.ts';
import { idDeEjemplo } from '../codigo/preparar.ts';
import { leerDiagnosticos } from './diagnosticos.ts';
import type { Diagnostico } from './diagnosticos.ts';

export interface PeticionDeSalida {
  readonly ejemplo: string;
  /** Por omisión, el último paso del ejemplo. */
  readonly paso?: string | undefined;
}

export interface FlujoPreparado {
  /** La salida normal o la de errores del programa. */
  readonly nombre: 'salida' | 'errores';
  readonly bloques: readonly Diagnostico[];
  readonly lineas: number;
}

export interface LineaDeExtracto {
  readonly numero: number;
  readonly trozos: LineaColoreada;
  /** Es la línea señalada. */
  readonly esta: boolean;
}

/** Un lugar de nuestro código que la salida señala, con las líneas de alrededor. */
export interface LugarSenalado {
  readonly archivo: string;
  readonly linea: number;
  readonly extracto: readonly LineaDeExtracto[];
}

export interface SalidaPreparada {
  readonly ejemplo: IdEjemplo;
  readonly paso: PasoComprobado;
  readonly termino: string;
  /** Solo las que escribieron algo, la normal primero. */
  readonly flujos: readonly FlujoPreparado[];
  /** Larga: cada bloque se pliega por separado. */
  readonly plegar: boolean;
  /** «15 errores», «1 error y 2 avisos»; `null` si no hubo ninguno. */
  readonly cuenta: string | null;
  /**
   * Lo que se dice bajo la orden: cómo terminó, lo que se esperaba si no lo dice ya el final, las
   * versiones y, si hubo más de uno, cuántos errores y avisos.
   */
  readonly resumen: readonly string[];
  /** Al guardarla se cambió algo por una marca entre ‹ y ›: una dirección, un número de proceso, una ruta. */
  readonly sustituciones: boolean;
  /** Por `archivo:linea`. */
  readonly lugares: ReadonlyMap<string, LugarSenalado>;
  readonly texto: string;
  readonly fecha: string;
}

/** Cuántas se ven de una salida larga antes de plegar el resto. */
export const LINEAS_A_LA_VISTA = 24;
/** A partir de aquí, una salida se lee mejor plegada por partes. Por tres líneas no compensa: es lo que ocupa abrirlas. */
const LINEAS_SIN_PLEGAR = LINEAS_A_LA_VISTA + 3;
/** Líneas que se enseñan a cada lado de la señalada. */
const ALREDEDOR = 2;

const plural = (n: number, singular: string, varios: string): string => `${n} ${n === 1 ? singular : varios}`;

function contar(bloques: readonly Diagnostico[]): string | null {
  const errores = bloques.filter(({ gravedad }) => gravedad === 'error').length;
  const avisos = bloques.filter(({ gravedad }) => gravedad === 'aviso').length;
  const partes = [
    ...(errores > 0 ? [plural(errores, 'error', 'errores')] : []),
    ...(avisos > 0 ? [plural(avisos, 'aviso', 'avisos')] : []),
  ];
  return partes.length === 0 ? null : partes.join(' y ');
}

/** Lo esperado que ya dice cómo terminó el programa. */
const SE_VE_AL_TERMINAR: ReadonlySet<PasoComprobado['tipoDeEspera']> = new Set([
  'exito',
  'termina-con',
  'muere-por',
]);

const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** La marca que deja `evidencia` donde quitó algo que cambia en cada ejecución o que es de la máquina. */
const SUSTITUCION = /‹[^›\n]+›/u;

const lineasDe = (texto: string): number => (texto === '' ? 0 : texto.replace(/\n$/u, '').split('\n').length);

interface PasoElegido {
  readonly pedido: EjemploComprobado['manifiesto']['pasos'][number];
  readonly obtenido: EjemploComprobado['resultado']['pasos'][number];
}

/** El paso que pide un `<Salida>`, o un error con los que hay. Lo usa también `pnpm contenido:comprobar`. */
export function elegirPaso(
  { manifiesto, resultado }: EjemploComprobado,
  peticion: PeticionDeSalida,
): PasoElegido {
  const ids = manifiesto.pasos.map(({ id }) => id);
  const id = peticion.paso ?? ids.at(-1) ?? '';
  const pedido = manifiesto.pasos.find((paso) => paso.id === id);
  const obtenido = resultado.pasos.find((paso) => paso.id === id);
  if (pedido === undefined || obtenido === undefined) {
    throw new Error(`${peticion.ejemplo} no tiene el paso «${id}». Sus pasos son: ${ids.join(', ')}`);
  }
  return { pedido, obtenido };
}

export async function prepararSalida(
  evidencia: Evidencia,
  peticion: PeticionDeSalida,
): Promise<SalidaPreparada> {
  const ejemplo = idDeEjemplo(peticion.ejemplo);
  const comprobado = await evidencia.ejemplo(ejemplo);
  const { manifiesto, resultado, fuentes } = comprobado;
  const { pedido, obtenido } = elegirPaso(comprobado, peticion);
  const paso = describirPaso(pedido, resultado);

  const flujos: FlujoPreparado[] = (['salida', 'errores'] as const)
    .filter((nombre) => obtenido[nombre] !== '')
    .map((nombre) => ({
      nombre,
      bloques: leerDiagnosticos(obtenido[nombre], manifiesto.archivos),
      lineas: lineasDe(obtenido[nombre]),
    }));
  const bloques = flujos.flatMap((flujo) => flujo.bloques);

  const lugares = new Map<string, LugarSenalado>();
  const coloreados = new Map<string, readonly LineaColoreada[]>();
  for (const { ubicacion, propia } of bloques.flatMap(({ lineas }) => lineas)) {
    if (!propia || typeof ubicacion?.linea !== 'number') continue;
    const archivo = manifiesto.archivos.find(
      (propio) => ubicacion.archivo === propio || ubicacion.archivo.endsWith(`/${propio}`),
    );
    const fuente = archivo === undefined ? undefined : fuentes.get(archivo);
    if (archivo === undefined || fuente === undefined) continue;
    const clave = `${archivo}:${ubicacion.linea}`;
    if (lugares.has(clave)) continue;
    let colores = coloreados.get(archivo);
    if (colores === undefined) {
      colores = await colorear(fuente, lenguajeDe(archivo));
      coloreados.set(archivo, colores);
    }
    const linea = ubicacion.linea;
    const desde = Math.max(1, linea - ALREDEDOR);
    const hasta = Math.min(colores.length, linea + ALREDEDOR);
    const extracto: LineaDeExtracto[] = [];
    for (let numero = desde; numero <= hasta; numero++) {
      extracto.push({ numero, trozos: colores[numero - 1] ?? [], esta: numero === linea });
    }
    lugares.set(clave, { archivo, linea, extracto });
  }

  const termino = comoTermino(obtenido);
  const cuenta = contar(bloques);
  const diagnosticos = bloques.filter(({ clase }) => clase === 'diagnostico').length;
  return {
    ejemplo,
    paso,
    termino,
    flujos,
    plegar: flujos.some(({ lineas }) => lineas > LINEAS_SIN_PLEGAR),
    cuenta,
    resumen: [
      conMayuscula(termino),
      ...(SE_VE_AL_TERMINAR.has(paso.tipoDeEspera) ? [] : [conMayuscula(paso.espera)]),
      ...paso.herramientas,
      ...(cuenta !== null && diagnosticos > 1 ? [cuenta] : []),
    ],
    sustituciones: SUSTITUCION.test(obtenido.salida) || SUSTITUCION.test(obtenido.errores),
    lugares,
    texto: obtenido.salida + obtenido.errores,
    fecha: fechaDe(resultado.ejecutado),
  };
}
