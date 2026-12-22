/** Hace unas acciones en la mesa de la ocupación y guarda lo que se cuenta en cada una. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { motorDeOcupacion as motor } from '../motor.ts';
import type { AccionDeOcupacion, ConfiguracionDeOcupacion, EstadoDeOcupacion } from '../motor.ts';
import type { Programa } from '../programa.ts';

export const cadenas = (tamano: number): Programa => ({ nombre: 'cadenas', tamano, tope: null });
export const tesela = (tamano: number, tope: number | null = null): Programa => ({
  nombre: 'tesela',
  tamano,
  tope,
});

export const inicio = (
  programa: Programa,
  bloques: number,
  demas: Partial<ConfiguracionDeOcupacion> = {},
): EstadoDeOcupacion => motor.iniciar({ programa, bloques, guion: [], ...demas });

/** Con espacios corrientes en vez de los finos de las cifras, para poder escribirlo en una prueba. */
export const llano = (texto: string): string => texto.replaceAll('\u202F', ' ');

export const CICLO = { tipo: 'seguir', hasta: 'un-ciclo' } as const;
export const BLOQUE = { tipo: 'seguir', hasta: 'un-bloque' } as const;
export const FINAL = { tipo: 'seguir', hasta: 'el-final' } as const;

export function hacer(
  desde: EstadoDeOcupacion,
  ...acciones: readonly AccionDeOcupacion[]
): { readonly estado: EstadoDeOcupacion; readonly relato: readonly string[] } {
  let estado = desde;
  const relato: string[] = [];
  for (const accion of acciones) {
    const hecho = motor.reducir(estado, accion);
    estado = hecho.estado;
    for (const suceso of hecho.sucesos) {
      const { texto, piezas } = motor.narrar(suceso);
      relato.push(llano(piezas === undefined ? texto : `${texto} [${piezas.join(', ')}]`));
    }
  }
  return { estado, relato };
}

export function pieza(estado: EstadoDeOcupacion, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No se puede examinar «${id}»`);
  return suya;
}

/** Una pieza en una línea: de quién es, cómo se llama, qué vale, sus cifras y con qué se relaciona. */
export function ficha(estado: EstadoDeOcupacion, id: string): string {
  const { padre, nombre, valor, cifras = [], relaciones } = pieza(estado, id);
  const linea = [
    padre ?? 'suelta',
    nombre,
    valor,
    cifras.map((una) => `${una.nombre}: ${una.valor}`).join('; '),
    relaciones.map((una) => `${una.tipo} ${una.hacia}`).join('; '),
  ].join(' | ');
  return llano(linea);
}
