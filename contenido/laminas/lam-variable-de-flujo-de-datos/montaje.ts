/**
 * Un paso a nivel. Cada hilo es una canica que rueda hacia quien mira. Las de los lados leen la variable y tienen que cruzar
 * la barrera, que es el aviso. La de en medio trae el 200 y lo deja en el hueco. Entonces la barrera se levanta, una sola vez,
 * y la que estaba parada sigue con el valor.
 *
 * En el papel, `suma` ha llegado antes de tiempo y espera. Los nombres son los del programa del capítulo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Los pasos ---- */

const PASOS = ['hueco', 'quien-llega-antes', 'quien-da', 'aviso', 'quien-llega-despues'] as const;
export interface Estado {
  readonly toca: (typeof PASOS)[number] | null;
  readonly antes: 'sale' | 'espera' | 'sigue';
  /** El 200 ya está en el hueco. */
  readonly dado: boolean;
  /** La barrera está levantada. */
  readonly avisado: boolean;
  readonly despues: 'sale' | 'sigue';
}
export const REPOSO: Estado = { toca: null, antes: 'espera', dado: false, avisado: false, despues: 'sale' };
export const estadoDelPaso = pasosDe<Estado>({
  'un-valor-y-dos-lectores': [
    { ...REPOSO, toca: 'hueco', antes: 'sale' },
    { ...REPOSO, toca: 'quien-llega-antes' },
    { ...REPOSO, toca: 'quien-da', dado: true },
    { ...REPOSO, toca: 'aviso', dado: true, avisado: true, antes: 'sigue' },
    { toca: 'quien-llega-despues', dado: true, avisado: true, antes: 'sigue', despues: 'sigue' },
  ],
}) satisfies EstadoDelPaso<Estado>;
const luzDe = (pieza: (typeof PASOS)[number], { toca }: Estado): number => (toca === pieza ? 1 : 0);

/* ---- La mesa y los carriles ---- */

const [ANCHO, HONDO, SUELO] = [26, 17, 1.2] as const;
const CARRIL = { antes: -6.9, da: 0, despues: 6.9 } as const;
type Hilo = keyof typeof CARRIL;
const PIEZA: Readonly<Record<Hilo, (typeof PASOS)[number]>> = {
  antes: 'quien-llega-antes',
  da: 'quien-da',
  despues: 'quien-llega-despues',
};
/** De atrás adelante: donde salen las canicas, la barrera, el hueco y donde acaban las que leen. */
const EN_Z = { sale: -4.1, barrera: 0.6, hueco: 2.6, acaba: 5.6 } as const;
const CANICA = 1.7;
const RANURA = { ancho: 2, hondo: 0.35 } as const;
const laMesa: readonly Solido[] = [
  caja('mesa', null, [0, 0, 0], [ANCHO, SUELO, HONDO], 'carton'),
  ...(['antes', 'da', 'despues'] as const).map((hilo) => {
    const hasta = hilo === 'da' ? EN_Z.hueco - 2.6 : HONDO / 2 - 1.6;
    const desde = EN_Z.sale - 1.2;
    return caja(
      `carril/${hilo}`,
      PIEZA[hilo],
      [CARRIL[hilo], SUELO, (desde + hasta) / 2],
      [RANURA.ancho, 0.08, hasta - desde],
      'plastico',
    );
  }),
];

/* ---- Lo que se lee ---- */

const CUERPO = 1.35;
const ALTO = 1.65;
const paraLeer = (texto: string, veces = 1): number =>
  (Array.from(texto).length * 0.62 * CUERPO + 0.4) * veces;
const SUBE: Mas = { aparte: [0, 1.3, 0] };
interface Ficha extends Mas {
  readonly dice: string;
  readonly material?: Material;
  readonly veces?: number;
}
/** Una ficha en cuesta, con el centro de su borde de delante en `en`. */
const ficha = (
  id: string,
  pieza: string,
  en: V3,
  { dice, material = 'papel', veces = 1, ...mas }: Ficha,
): Solido =>
  enCuesta(
    caja(id, pieza, en, [paraLeer(dice, veces), 0.25, ALTO * veces], material, {
      impresos: [letra(dice, CUERPO * veces, [0, 0], material === 'papel' ? {} : { tinta: 'claro' })],
      ...SUBE,
      ...mas,
    }),
  );
const losNombres = (estado: Estado): readonly Solido[] => [
  ...(
    [
      ['antes', 'suma'],
      ['da', 'da(200)'],
      ['despues', 'impuesto'],
    ] as const
  ).map(([hilo, dice]) =>
    ficha(`nombre/${hilo}`, PIEZA[hilo], [CARRIL[hilo], SUELO, EN_Z.sale - 1.9], {
      dice,
      veces: 1.04,
      luz: luzDe(PIEZA[hilo], estado),
    }),
  ),
  // Lo que hace cada una al llegar a la barrera.
  ...(['antes', 'despues'] as const).map((hilo) =>
    ficha(
      `lee/${hilo}`,
      PIEZA[hilo],
      [
        CARRIL[hilo] + (hilo === 'antes' ? -1 : 1) * (RANURA.ancho / 2 + 0.5 + paraLeer('lee()') / 2),
        SUELO,
        -0.4,
      ],
      { dice: 'lee()', luz: luzDe(PIEZA[hilo], estado) },
    ),
  ),
  ficha('nombre/variable', 'variable', [0, SUELO, HONDO / 2 - 0.5], { dice: 'base', material: 'laca' }),
];

/* ---- La variable ---- */

const VASO = { ancho: 5.2, alto: 0.9, hondo: 3.4, pared: 0.3 } as const;
const elHueco = (estado: Estado): Solido => ({
  id: 'vaso',
  pieza: 'hueco',
  forma: 'vaso',
  en: [0, SUELO, EN_Z.hueco + 0.4],
  mide: [VASO.ancho, VASO.alto, VASO.hondo],
  pared: VASO.pared,
  material: 'laca',
  luz: luzDe('hueco', estado),
  ...SUBE,
});

/** La barrera tiene dos brazos, uno para cada lector, y los dos se levantan a la vez. */
const BRAZO = { largo: 3.8, grueso: 0.42, eje: 4.6, poste: 1.35 } as const;
const LEVANTADA = 72;
function elAviso(estado: Estado): readonly Solido[] {
  const mas: Mas = { luz: luzDe('aviso', estado), ...SUBE };
  return (['antes', 'despues'] as const).flatMap((hilo) => {
    const lado = hilo === 'antes' ? -1 : 1;
    const grados = estado.avisado ? LEVANTADA : 0;
    const angulo = (grados * Math.PI) / 180;
    const eje = lado * BRAZO.eje;
    const medio = BRAZO.largo / 2;
    return [
      caja(
        `poste/${hilo}`,
        'aviso',
        [eje, SUELO, EN_Z.barrera],
        [0.7, BRAZO.poste + 0.3, 0.7],
        'resina',
        mas,
      ),
      caja(
        `barrera/${hilo}`,
        'aviso',
        [
          eje + lado * medio * Math.cos(angulo),
          SUELO + BRAZO.poste - 0.3 + medio * Math.sin(angulo),
          EN_Z.barrera + 0.1,
        ],
        [BRAZO.largo, BRAZO.grueso, BRAZO.grueso],
        estado.avisado ? 'laca' : 'cobre',
        { giro: [0, 0, lado * grados], ...mas },
      ),
    ];
  });
}

/* ---- Las canicas y lo que llevan ---- */

/** Al levantarse la barrera se habla también de quien despierta, y tiene que entrar en el encuadre. */
const deQuien = (hilo: Hilo, { toca }: Estado): string =>
  hilo === 'antes' && toca === 'aviso' ? 'aviso' : PIEZA[hilo];
const DE_QUE: Readonly<Record<Hilo, Material>> = { antes: 'cobre', da: 'oro', despues: 'estaño' };
const VALOR = '200';
function lasCanicas(estado: Estado): readonly Solido[] {
  const { antes, dado, despues } = estado;
  const donde: Readonly<Record<Hilo, number>> = {
    antes: { sale: EN_Z.sale, espera: EN_Z.barrera - 1.3, sigue: EN_Z.acaba }[antes],
    da: dado ? EN_Z.hueco - 3.5 : EN_Z.sale,
    despues: { sale: EN_Z.sale, sigue: EN_Z.acaba }[despues],
  };
  return (['antes', 'da', 'despues'] as const).map((hilo): Solido => ({
    id: `canica/${hilo}`,
    pieza: deQuien(hilo, estado),
    forma: 'esfera',
    en: [CARRIL[hilo], SUELO + 0.08, donde[hilo]],
    mide: [CANICA, CANICA, CANICA],
    material: DE_QUE[hilo],
    luz: luzDe(PIEZA[hilo], estado),
    ...SUBE,
  }));
}
function losValores(estado: Estado): readonly Solido[] {
  const { antes, dado, despues, toca } = estado;
  /** El que se lleva un lector sale del hueco, y el del hueco se queda. */
  const llevado = (hilo: 'antes' | 'despues', loLleva: boolean): Solido =>
    loLleva
      ? ficha(`llevado/${hilo}`, deQuien(hilo, estado), [CARRIL[hilo], SUELO, HONDO / 2 - 0.4], {
          dice: VALOR,
          luz: toca === (hilo === 'antes' ? 'aviso' : 'quien-llega-despues') ? 1 : 0,
        })
      : caja(`llevado/${hilo}`, PIEZA[hilo], [0, SUELO - 0.4, EN_Z.hueco], [0.4, 0.1, 0.4], 'papel');
  return [
    // Viaja delante de la canica de en medio y acaba dentro del hueco.
    ficha(
      'valor',
      'quien-da',
      dado ? [0, SUELO + 0.45, EN_Z.hueco + 1.5] : [0, SUELO + 0.1, EN_Z.sale + 2.9],
      {
        dice: VALOR,
        luz: luzDe('quien-da', estado),
      },
    ),
    llevado('antes', antes === 'sigue'),
    llevado('despues', despues === 'sigue'),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...laMesa,
  ...losNombres(estado),
  elHueco(estado),
  ...elAviso(estado),
  ...lasCanicas(estado),
  ...losValores(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 46 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
