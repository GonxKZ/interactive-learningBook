/**
 * El patrón es una regla de cartón con una ventana, y el argumento, una ficha con un trozo que sobresale. La regla se
 * pone encima de la ficha, y lo que asoma por la ventana es `T`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Cuántos pasos se han dado, y si se está contando alguno. */
export interface Estado {
  readonly van: number;
  readonly enElPapel?: boolean;
}

export const REPOSO: Estado = { van: 8, enElPapel: true };
export const estadoDelPaso = pasosDe<Estado>({
  comparar: [1, 2, 3, 4, 5, 6, 7, 8].map((van) => ({ van })),
}) satisfies EstadoDelPaso<Estado>;

const [MIRAR_P, MIRAR_A, APARTAR, PONER, ASOMAR, ACORDAR, SABER, CONVERTIR] = [
  1, 2, 3, 4, 5, 6, 7, 8,
] as const;
/** Lo que ocurre ahora va encendido. En el papel, solo lo que se ha averiguado. */
const luzDe = ({ van, enElPapel = false }: Estado, paso: number): number =>
  enElPapel ? (paso === ASOMAR || paso === SABER ? 1 : 0) : van === paso ? 1 : 0;

const SUELO = 0.4;
const CUERPO = 1.28;
const GROSOR = 0.5;
/** De izquierda a derecha: lo fijo, la ventana, lo que cierra y el `const&`. */
const FIJO = 9.8;
const VENTANA = 4.8;
const CIERRE = 2;
const ENVOLTURA = 6;
const HONDO = 3.6;
/** Lo que se corre el `const&` a la derecha cuando se quita de la comparación. */
const APARTADA = 2.8;
const X_FIJO = -11;
const X_VENTANA = X_FIJO + FIJO / 2 + VENTANA / 2;
const X_CIERRE = X_VENTANA + VENTANA / 2 + CIERRE / 2;
const X_ENVOLTURA = X_CIERRE + CIERRE / 2 + ENVOLTURA / 2;
/** Donde espera el patrón y donde está la ficha. */
const DETRAS = -6.6;
const DELANTE = 0.6;
const ALTO_DEL_TROZO = 1.6;

function ficha(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, MIRAR_A) * 0.7;
  const fija = (id: string, x: number, ancho: number, texto: string): Solido =>
    caja(id, 'a/forma', [x, SUELO, DELANTE], [ancho, GROSOR, HONDO - 0.4], 'papel', {
      luz: Math.max(luz, luzDe(estado, PONER) * 0.6),
      impresos: [letra(texto, CUERPO)],
    });
  const suyas = [
    fija('ficha-fija', X_FIJO, FIJO, 'std::vector<'),
    fija('ficha-cierre', X_CIERRE, CIERRE, '>'),
    caja(
      'ficha-trozo',
      'a/trozo',
      [X_VENTANA, SUELO, DELANTE],
      [VENTANA - 0.8, ALTO_DEL_TROZO, HONDO - 1.4],
      'cobre',
      { luz: Math.max(luz, luzDe(estado, ASOMAR)), impresos: [letra('char*', CUERPO)] },
    ),
  ];
  return [bandeja('bandeja-de-la-ficha', 'a', suyas, { margen: 0.7, grosor: SUELO }), ...suyas];
}

function patron(estado: Estado): readonly Solido[] {
  const puesto = estado.van >= PONER;
  const y = puesto ? SUELO + GROSOR + 0.02 : SUELO;
  const z = puesto ? DELANTE : DETRAS;
  const mas: Mas = { aparte: [0, 7.2, 0], turno: 0.4 };
  const luz = luzDe(estado, MIRAR_P) * 0.7;
  const deForma: Mas = { ...mas, luz: Math.max(luz, luzDe(estado, PONER)) };
  const barra = (id: string, [corre, , fondo]: V3, mide: V3): Solido =>
    caja(id, 'p/hueco', [X_VENTANA + corre, y, z + fondo], mide, 'cobre', { ...mas, luz });
  return [
    caja('patron-fijo', 'p/forma', [X_FIJO, y, z], [FIJO, GROSOR, HONDO], 'resina', {
      ...deForma,
      impresos: [letra('std::vector<', CUERPO)],
    }),
    caja('patron-cierre', 'p/forma', [X_CIERRE, y, z], [CIERRE, GROSOR, HONDO], 'resina', {
      ...deForma,
      impresos: [letra('>', CUERPO)],
    }),
    barra('ventana-detras', [0, 0, -HONDO / 2 + 0.25], [VENTANA, GROSOR, 0.5]),
    barra('ventana-delante', [0, 0, HONDO / 2 - 0.25], [VENTANA, GROSOR, 0.5]),
    caja('ventana-nombre', 'p/hueco', [X_VENTANA, y, z + HONDO / 2 + 0.8], [2.2, GROSOR, 1.6], 'cobre', {
      ...mas,
      luz,
      impresos: [letra('T', CUERPO)],
    }),
    caja(
      'envoltura',
      'p/envoltura',
      [X_ENVOLTURA + (estado.van >= APARTAR ? APARTADA : 0), SUELO, DETRAS],
      [ENVOLTURA, GROSOR, HONDO],
      'estaño',
      {
        luz: Math.max(luz, luzDe(estado, APARTAR)),
        // Al levantar el patrón sube también, para que no lo tape el `>`.
        aparte: [0, 4.6, 0],
        turno: 0.4,
        impresos: [letra('const&', 1.36)],
      },
    ),
  ];
}

/** Donde espera el patrón. Se queda vacía cuando se pone encima de la ficha. */
const sitioDelPatron = (): Solido => {
  const desde = X_FIJO - FIJO / 2 - 0.7;
  const hasta = X_ENVOLTURA + ENVOLTURA / 2 + APARTADA + 0.7;
  return caja(
    'bandeja-del-patron',
    'p',
    [(desde + hasta) / 2, 0, DETRAS + 0.6],
    [hasta - desde, SUELO, HONDO + 2.8],
    'carton',
  );
};

const X_DE_LA_CUENTA = 19.4;
const ANCHO_DE_LA_CUENTA = 14.3;
/** De detrás adelante. El primero queda enfrente de la ficha, y su hilo no pasa por encima del `const&`. */
const Z_DE_LA_CUENTA = [-2.4, 2.8, 8] as const;

function cuenta(estado: Estado): readonly Solido[] {
  const { van } = estado;
  const una = (
    id: string,
    pieza: string,
    z: number,
    renglones: readonly string[],
    paso: number,
    material: 'papel' | 'cobre' = 'papel',
  ): Solido =>
    tarjeta(
      id,
      pieza,
      [X_DE_LA_CUENTA, SUELO, z],
      { renglones, cuerpo: CUERPO, ancho: ANCHO_DE_LA_CUENTA, fondo: 3.6, material, letra: 'interfaz' },
      { luz: luzDe(estado, paso), aparte: [0, 1.5, 0], turno: 0 },
    );
  const suyas = [
    una(
      'acuerdo',
      'acuerdo',
      Z_DE_LA_CUENTA[0],
      ['1 parámetro dice', van >= ACORDAR ? 'char*' : '…'],
      ACORDAR,
    ),
    una('respuesta', 'respuesta', Z_DE_LA_CUENTA[1], [van >= SABER ? 'T = char*' : 'T = ?'], SABER, 'cobre'),
    una(
      'conversion',
      'conversion',
      Z_DE_LA_CUENTA[2],
      ['conversiones', van >= CONVERTIR ? 'ninguna' : 'al final'],
      CONVERTIR,
    ),
  ];
  const lado = X_DE_LA_CUENTA - ANCHO_DE_LA_CUENTA / 2;
  const canto = SUELO + 0.2;
  return [
    caja(
      'bandeja-de-la-cuenta',
      'respuesta',
      [X_DE_LA_CUENTA, 0, Z_DE_LA_CUENTA[1]],
      [ANCHO_DE_LA_CUENTA + 1, SUELO, 15.4],
      'carton',
    ),
    ...suyas,
    ...flecha(
      'del-trozo',
      'a/trozo',
      [X_VENTANA + 1.6, SUELO + ALTO_DEL_TROZO, DELANTE - 0.8],
      [lado, canto, Z_DE_LA_CUENTA[0]],
      { tendida: van >= ACORDAR, arco: 2.4 },
    ),
    ...flecha(
      'del-acuerdo',
      'acuerdo',
      [X_DE_LA_CUENTA, SUELO + 0.4, Z_DE_LA_CUENTA[0] + 1.7],
      [X_DE_LA_CUENTA, SUELO + 0.4, Z_DE_LA_CUENTA[1] - 1.8],
      { tendida: van >= SABER, arco: 0.5 },
    ),
    ...flecha(
      'de-la-respuesta',
      'respuesta',
      [X_DE_LA_CUENTA, SUELO + 0.4, Z_DE_LA_CUENTA[1] + 1.7],
      [X_DE_LA_CUENTA, SUELO + 0.4, Z_DE_LA_CUENTA[2] - 1.8],
      { tendida: van >= CONVERTIR, arco: 0.5 },
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  sitioDelPatron(),
  ...ficha(estado),
  ...patron(estado),
  ...cuenta(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara([...solidos({ van: 0 }), ...solidos(REPOSO)], { grados: -12, altura: 46 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
