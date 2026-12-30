/** Los cien retratos de `retratos.cpp`, cargados al abrir el menú o detrás de un proxy que espera a que se dibujen. */
import type { Avance, Llamada } from './llamada.ts';

export const RETRATOS = 100;
/** 256 por 256 píxeles de cuatro bytes. */
export const BYTES_DE_RETRATO = 256 * 256 * 4;
/** Los que se pueden dibujar a mano. Con cuatro ya se ve la diferencia entre uno nuevo y uno repetido. */
export const A_LA_VISTA = 4;
/** Abrir el menú, preguntar el ancho de todos o dibujar uno. */
export type DelMenu = 'abre' | 'anchos' | number;

export interface Retratos {
  readonly clase: 'retratos';
  readonly conProxy: boolean;
  readonly guion: readonly DelMenu[];
  /** Las cosas que quedan por hacer, se siga el guion o no. */
  readonly quedan: number;
  readonly abierto: boolean;
  readonly dibujados: readonly number[];
  /** Los que están en la memoria. */
  readonly cargados: readonly number[];
}

export const losRetratos = (conProxy: boolean, guion: readonly DelMenu[]): Retratos => ({
  clase: 'retratos',
  conProxy,
  guion,
  quedan: guion.length,
  abierto: false,
  dibujados: [],
  cargados: [],
});

export const enMB = (bytes: number): string =>
  `${(bytes / 1e6).toFixed(bytes === 0 ? 0 : 2).replace('.', ',')} MB`;
/** Lo leído del disco hasta ahora. */
export const leidos = ({ cargados }: Pick<Retratos, 'cargados'>): number =>
  cargados.length * BYTES_DE_RETRATO;

export function delMenu({ quedan, abierto }: Retratos): readonly DelMenu[] {
  if (quedan === 0) return [];
  return abierto ? ['anchos', ...Array.from({ length: A_LA_VISTA }, (_, i) => i)] : ['abre'];
}

export function avanzarRetratos(antes: Retratos, que: DelMenu): Avance<Retratos> | null {
  if (!delMenu(antes).includes(que)) return null;
  const [tocaba, ...guion] = antes.guion;
  const mundo: Retratos = { ...antes, quedan: antes.quedan - 1, guion: tocaba === que ? guion : antes.guion };
  const { conProxy, cargados, dibujados } = mundo;
  const con = (
    llama: string,
    llega: Llamada['llega'],
    dice: string,
  ): Omit<Avance<Retratos>, 'mundo' | 'texto'> => ({
    llamada: { quien: 'el menú', llama, llega, dice, como: 'hecha' },
    nueva: true,
  });
  const suyo = conProxy ? 'proxy' : 'de-verdad';
  if (que === 'abre') {
    const todos = conProxy ? [] : Array.from({ length: RETRATOS }, (_, i) => i);
    const leido = enMB(leidos({ cargados: todos }));
    return {
      mundo: { ...mundo, abierto: true, cargados: todos },
      ...con('crea los cien', suyo, leido),
      texto: conProxy
        ? 'Se abre el menú y se crean cien proxies. No se lee nada del disco.'
        : `Se abre el menú y se crean los cien retratos. Cada uno lee el suyo del disco, y son ${leido}.`,
    };
  }
  if (que === 'anchos')
    return {
      mundo,
      ...con('ancho()', suyo, '256'),
      texto: conProxy
        ? 'El menú le pregunta a cada uno su ancho. El proxy lo sabe, y contesta sin cargar nada.'
        : 'El menú le pregunta a cada uno su ancho, y cada retrato contesta.',
    };
  const hayQueCargar = !cargados.includes(que);
  const uno = enMB(BYTES_DE_RETRATO);
  return {
    mundo: {
      ...mundo,
      dibujados: dibujados.includes(que) ? dibujados : [...dibujados, que],
      cargados: hayQueCargar ? [...cargados, que] : cargados,
    },
    ...con(`dibuja(${que})`, 'de-verdad', hayQueCargar ? uno : 'ya estaba'),
    texto: hayQueCargar
      ? `Se dibuja el ${que}. Es la primera vez, así que el proxy crea el de verdad, que lee ${uno}, y le pasa la llamada.`
      : `Se dibuja el ${que}, que ya está en la memoria. No se lee nada.`,
  };
}
