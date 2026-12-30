/** La mochila de `cerrojo.cpp` con dos hilos. El proxy cierra al empezar cada llamada y abre al acabarla. */
import type { Avance, Llamada } from './llamada.ts';

export const CABEN = 2;
export interface HiloDeLaMochila {
  readonly cosa: string;
  /** Lo que hace ahora, o lo que va a hacer. `null` si ha acabado. */
  readonly llama: 'cuantas' | 'mete' | 'mete_si_cabe' | null;
  /** Dónde va: sin el cerrojo, con él cogido, o con lo suyo hecho y sin haber abierto. */
  readonly fase: 'fuera' | 'dentro' | 'hecho';
  /** Cuántas le dijeron que había. */
  readonly vio: number | null;
}
export interface Mochila {
  readonly clase: 'mochila';
  /** Si hay una función que mira y mete sin abrir en medio. */
  readonly deUnaVez: boolean;
  /** Qué hilo avanza en cada paso, mientras nadie elija otro. */
  readonly guion: readonly number[];
  readonly cosas: readonly string[];
  readonly hilos: readonly HiloDeLaMochila[];
  readonly cerrojo: number | null;
}

export const laMochila = (
  deUnaVez: boolean,
  guion: readonly number[] = [],
  cosas: readonly string[] = ['una cuerda', 'un farol'],
): Mochila => ({
  clase: 'mochila',
  deUnaVez,
  guion,
  cosas: ['una llave'],
  hilos: cosas.map((cosa) => ({
    cosa,
    llama: deUnaVez ? 'mete_si_cabe' : 'cuantas',
    fase: 'fuera',
    vio: null,
  })),
  cerrojo: null,
});

/** Si quiere el cerrojo y lo tiene otro. */
export const espera = ({ cerrojo }: Mochila, { llama, fase }: HiloDeLaMochila): boolean =>
  llama !== null && fase === 'fuera' && cerrojo !== null;
export const losQuePueden = (mochila: Mochila): readonly number[] =>
  mochila.hilos.flatMap((hilo, i) => (hilo.llama === null || espera(mochila, hilo) ? [] : [i]));

export const comoSeEscribe = ({ llama, cosa }: HiloDeLaMochila): string => {
  if (llama === null) return '';
  // Sin el artículo, que la línea es corta.
  return llama === 'cuantas' ? 'cuantas()' : `${llama}(${cosa.split(' ').at(-1) ?? cosa})`;
};

/** Se mete, si es que cabe o si no se mira. */
function meter({ cosas }: Mochila, { llama, cosa }: HiloDeLaMochila) {
  const hay = cosas.length;
  if (llama === 'mete_si_cabe' && hay >= CABEN)
    return { cosas, dice: 'no cabe', texto: `Hay ${hay}, así que ${cosa} no se mete.` };
  return {
    cosas: [...cosas, cosa],
    dice: `hay ${hay + 1}`,
    texto: `Se mete ${cosa}. Ya hay ${hay + 1}${hay >= CABEN ? `, y solo caben ${CABEN}` : ''}.`,
  };
}

export function avanzarMochila(antes: Mochila, cual: number): Avance<Mochila> | null {
  const hilo = antes.hilos[cual];
  if (hilo === undefined || hilo.llama === null || !losQuePueden(antes).includes(cual)) return null;
  const [tocaba, ...guion] = antes.guion;
  const con = (cambios: Partial<HiloDeLaMochila>, resto: Partial<Mochila> = {}): Mochila => ({
    ...antes,
    guion: tocaba === cual ? guion : [],
    hilos: antes.hilos.with(cual, { ...hilo, ...cambios }),
    ...resto,
  });
  const llamada = (llega: Llamada['llega'], dice: string, como: Llamada['como']): Llamada => ({
    quien: `el hilo ${cual + 1}`,
    llama: comoSeEscribe(hilo),
    llega,
    dice,
    como,
  });
  const { cosas } = antes;
  if (hilo.fase === 'fuera')
    return {
      mundo: con({ fase: 'dentro' }, { cerrojo: cual }),
      llamada: llamada('proxy', '', 'a-medias'),
      nueva: true,
      texto: `El hilo ${cual + 1} llama a \`${comoSeEscribe(hilo)}\`, y el proxy cierra el cerrojo.`,
    };
  if (hilo.fase === 'dentro') {
    if (hilo.llama === 'cuantas')
      return {
        mundo: con({ fase: 'hecho', vio: cosas.length }),
        llamada: llamada('de-verdad', String(cosas.length), 'a-medias'),
        nueva: false,
        texto: `La mochila contesta que hay ${cosas.length}.`,
      };
    const { texto, dice, cosas: ahora } = meter(antes, hilo);
    return {
      mundo: con({ fase: 'hecho' }, { cosas: ahora }),
      llamada: llamada('de-verdad', dice, 'a-medias'),
      nueva: false,
      texto,
    };
  }
  // Decide con lo que le dijeron, que puede haber dejado de ser verdad.
  const vio = hilo.llama === 'cuantas' ? (hilo.vio ?? 0) : null;
  const vaAMeter = vio !== null && vio < CABEN;
  const decide = ` El hilo ${cual + 1} ha visto ${vio ?? 0}, y ${vaAMeter ? `va a meter ${hilo.cosa}` : 'no mete nada'}.`;
  return {
    mundo: con({ fase: 'fuera', llama: vaAMeter ? 'mete' : null }, { cerrojo: null }),
    llamada: llamada('de-verdad', vio === null ? `hay ${cosas.length}` : String(vio), 'hecha'),
    nueva: false,
    texto: `El proxy abre el cerrojo.${vio === null ? '' : decide}`,
  };
}
