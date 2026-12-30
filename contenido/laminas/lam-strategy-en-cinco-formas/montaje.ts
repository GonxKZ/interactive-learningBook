/**
 * Cinco caminos que salen de la misma fila de colores y llegan a la misma multiplicación. Cada listón del camino es una
 * de las instrucciones que se ejecutan por color, contando las de mezclar, así que de un vistazo se ve cuál queda más
 * lejos.
 *
 * Encima de cada camino está lo que hay en la memoria, en renglones de ocho bytes. Lo que se pide aparte va sobre una
 * plancha verde. A la derecha la multiplicación está pegada a la fila, y mezcla dieciséis colores a la vez.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  caja,
  cartela,
  conCamara,
  enCuesta,
  flecha,
  flechaConCodos,
  letra,
  medidaDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CUENTA, deUnoEnUno, FORMAS, listonesDe, porDondeVa, REPOSO, resultado } from './casos.ts';
import type { Estado, Forma, Mezcla } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';
export type { Estado } from './casos.ts';

/** El sitio de cada camino, lo que mide de ancho y cómo se llama. */
const CAMINOS = {
  function: { x: -9, ancho: 4.7, nombre: 'std::function' },
  virtual: { x: -4, ancho: 4.7, nombre: 'virtual' },
  puntero: { x: 1.15, ancho: 4.7, nombre: 'puntero' },
  enum: { x: 6.75, ancho: 5.6, nombre: 'enum' },
  plantilla: { x: 12.7, ancho: 5.4, nombre: 'plantilla' },
} as const satisfies Readonly<Record<Forma, { x: number; ancho: number; nombre: string }>>;

// — Las medidas ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Lo que mide un byte a lo ancho. Un renglón son ocho, y en uno caben dos filas de la fila de colores. */
const BYTE = 0.51;
const RENGLON = 8;
const HONDO = 1.55;
/** Lo que mide de fondo una instrucción. */
const LISTON = 0.66;

const BANDEJA = { z: 1.95, fondo: 5.8, alto: 0.3 } as const;
const EMPIEZA = -1.1;
const CODIGO = { ancho: 4.2, alto: 0.7, fondo: 4 } as const;
/** Lo que mide de alto un bucle al que no le toca. */
const ALTO_SIN_TOCAR = 0.4;
const codigoEn = (estado: Estado, forma: Forma): number =>
  EMPIEZA - listonesDe(estado, forma) * LISTON - 0.1 - CODIGO.fondo / 2;
/** El `enum` lleva a la derecha la palanca con la que se elige, y por eso va corrido. */
const xDelCodigo = (forma: Forma): number => CAMINOS[forma].x - (forma === 'enum' ? 0.55 : 0);

/**
 * Lo que mide la letra según lo lejos que esté. Con la misma en todas las filas, las del fondo se verían más pequeñas y
 * en algunas pantallas se leerían unas sí y otras no. Con esta, o se leen todas o no se lee ninguna hasta que uno se
 * acerca.
 */
const cuerpoEn = (z: number): number => 1.11 - 0.026 * (z + 2.65);
const SUELO = 0.12;
const GRUESO = 0.5;
const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;
/** Si la llamada que se está siguiendo ya ha llegado ahí. En las demás formas, siempre. */
const haLlegado = ({ sigue, llega }: Estado, forma: Forma, hasta: number): boolean =>
  sigue !== forma || llega >= hasta;

/** Lo que alza cada cosa al despiezar. */
const ALZA = { aparte: [0, 0.9, 0], turno: 0.4 } as const;

/** Una ficha con el margen justo, para que quepa en su camino. */
function rotulo(
  id: string,
  pieza: IdPieza,
  en: V3,
  texto: string,
  { cuerpo = 1, material = 'papel', ...mas }: Mas & { cuerpo?: number; material?: Material } = {},
): Solido {
  const [ancho] = medidaDe({ renglones: [texto], cuerpo });
  return caja(id, pieza, en, [ancho - 0.7 * cuerpo, 0.15, 1.45 * cuerpo], material, {
    impresos: [letra(texto, cuerpo)],
    ...mas,
  });
}

/** Unos bytes de un renglón, desde el que se diga, con lo que hay en ellos. */
const bytes = (
  id: string,
  pieza: IdPieza,
  /** El centro del renglón. */
  [x, y, z]: V3,
  { desde = 0, cuantos = RENGLON, dice = '' }: { desde?: number; cuantos?: number; dice?: string },
  { material = 'papel', alto = GRUESO, ...mas }: Mas & { material?: Material; alto?: number } = {},
): Solido =>
  caja(
    id,
    pieza,
    [x + (desde + cuantos / 2 - RENGLON / 2) * BYTE, y, z],
    [cuantos * BYTE - 0.06, alto, HONDO - 0.1],
    material,
    {
      // En medio renglón caben tres letras, y no más grandes.
      impresos:
        dice === '' ? [] : [letra(dice, cuantos < RENGLON ? Math.min(1.2, cuerpoEn(z)) : cuerpoEn(z))],
      ...ALZA,
      ...mas,
    },
  );

/** La plancha que lleva debajo lo que está junto en la memoria. */
const plancha = (
  id: string,
  pieza: IdPieza,
  [x, y, z]: V3,
  renglones: number,
  material: Material,
  tono: number,
): Solido =>
  caja(id, pieza, [x, y, z], [RENGLON * BYTE + 0.3, 0.15, renglones * HONDO + 0.2], material, {
    tono,
    turno: 0.3,
  });

// — La fila ———————————————————————————————————————————————————————————————————————————————————————————————————————

/** Un trozo de un paisaje: arriba, el cielo y el sol; abajo, la tierra y la hierba. */
const PAISAJE = [
  ['oxido', -0.35],
  ['oxido', -0.2],
  ['electrodo', 0.3],
  ['cobre', 0.3],
  ['electrodo', 0.3],
  ['oxido', -0.2],
  ['oxido', -0.35],
  ['oxido', -0.2],
  ['ceramica', -0.1],
  ['ceramica', 0.1],
  ['laca', 0.7],
  ['laca', 0.5],
  ['laca', 0.7],
  ['laca', 0.4],
  ['ceramica', 0.1],
  ['ceramica', -0.1],
] as const satisfies readonly (readonly [Material, number])[];

const colorEn = (forma: Forma, i: number): V3 => [
  CAMINOS[forma].x + ((i % RENGLON) - (RENGLON - 1) / 2) * BYTE,
  BANDEJA.alto,
  i < RENGLON ? -0.42 : 0.42,
];

/** La misma en los cinco caminos. Los que ya se han mezclado están más oscuros, y los que se están mezclando, más altos. */
function fila(estado: Estado): readonly Solido[] {
  const pieza = 'fila';
  return [
    caja('fila-bandeja', pieza, [0.2, 0, BANDEJA.z], [31.4, BANDEJA.alto, BANDEJA.fondo], 'plastico', {
      tono: 0.35,
      turno: 0,
    }),
    ...FORMAS.flatMap((forma) => {
      const { hechos, ahora } = porDondeVa(estado, forma);
      return PAISAJE.map(([material, tono], i): Solido => {
        const seMezcla = i >= hechos && i < hechos + ahora;
        return caja(
          `fila-${forma}-${String(i)}`,
          pieza,
          colorEn(forma, i),
          [BYTE - 0.04, seMezcla ? 0.6 : 0.3, 0.8],
          material,
          { tono: i < hechos ? tono - 0.7 : tono, aparte: [0, 0.6, 0], turno: 0.2 },
        );
      });
    }),
    ...marcador(estado),
    // No es de ninguna pieza: habla de los cinco caminos.
    tarjeta(
      'fila-leyenda',
      null,
      [10.2, 0, -16.45],
      {
        renglones: ['cada listón', 'es una', 'instrucción', 'por color'],
        cuerpo: 1.6,
        letra: 'interfaz',
        grosor: 0.2,
        material: 'carton',
      },
      { turno: 0 },
    ),
  ];
}

/** Cuando se las compara: cuántos colores lleva hechos cada una, y debajo con cuántas instrucciones. */
function marcador(estado: Estado): readonly Solido[] {
  if (estado.van === undefined) return [];
  const suyo = (id: string, x: number, z: number, texto: string): Solido =>
    rotulo(`fila-${id}`, 'fila', [x, 0, z], texto, { cuerpo: 1.7, aparte: [0, 0.4, 0], turno: 0.1 });
  return [
    ...FORMAS.map((forma) =>
      suyo(`hechos-${forma}`, CAMINOS[forma].x, 6.3, String(porDondeVa(estado, forma).hechos)),
    ),
    suyo('van', 0.8, 9, `hechos con ${String(estado.van)} instrucciones`),
  ];
}

// — Los caminos y la multiplicación ———————————————————————————————————————————————————————————————————————————————

/** Lo que es igual en los cinco: el nombre, los listones y cuántos son. */
function camino(estado: Estado, forma: Forma): readonly Solido[] {
  const { x, ancho, nombre } = CAMINOS[forma];
  const listones = listonesDe(estado, forma);
  const luz = luzDe(estado, forma);
  const enteros = Math.floor(listones);
  const resto = listones - enteros;
  const liston = (id: string, desde: number, cuanto: number): Solido =>
    caja(
      id,
      forma,
      [x, 0, EMPIEZA - (desde + cuanto / 2) * LISTON],
      [ancho - 0.3, SUELO, cuanto * LISTON - 0.1],
      'carton',
      { tono: 0.15, luz: 0.5 * luz, turno: 0 },
    );
  return [
    rotulo(`${forma}-nombre`, forma, [x - (forma === 'function' ? 2.05 : 0), BANDEJA.alto, 2.05], nombre, {
      luz,
      aparte: [0, 0.4, 0],
      turno: 0.1,
    }),
    { ...liston(`${forma}-listones`, 0, 1), copias: { cuantas: [1, 1, enteros], paso: [0, 0, -LISTON] } },
    ...(resto === 0 ? [] : [liston(`${forma}-trozo`, enteros, resto)]),
    // Es de lo mismo que los listones, porque es lo que cuenta.
    rotulo(`${forma}-cuantas`, forma, [x, BANDEJA.alto, 3.8], String(listones).replace('.', ','), {
      cuerpo: 1.04,
      material: 'carton',
      tono: 0.15,
      luz,
      aparte: [0, 0.4, 0],
      turno: 0.1,
    }),
  ];
}

/** Dónde está el bucle que se ejecuta: el centro, lo que mide de fondo y dónde empieza. */
interface Bucle {
  readonly z: number;
  readonly fondo: number;
}
const delanteDe = ({ z, fondo }: Bucle): number => z + fondo / 2;

/** Los tres bucles del `switch`, del más cercano al más lejano. */
const DEL_SWITCH = ['multiplicar', 'sumar', 'restar'] as const;
const HONDO_DE_LOS_OTROS = 2.4;
function bucleDelSwitch(estado: Estado, cual: number): Bucle {
  const primero = codigoEn(estado, 'enum');
  const fondo = cual === 0 ? CODIGO.fondo : HONDO_DE_LOS_OTROS;
  const z = primero - CODIGO.fondo / 2 + HONDO_DE_LOS_OTROS / 2 - cual * (HONDO_DE_LOS_OTROS + 0.25);
  return { z: cual === 0 ? primero : z, fondo };
}
/** El del `switch` que toca, que es lo que dice el byte. Si no hay ninguno con ese número, no toca ninguno. */
const elDelSwitch = ({ puesta }: Estado): number => DEL_SWITCH.findIndex((una) => una === puesta.enum);

/** El bucle en el que se mezcla. */
const suBucle = (estado: Estado, forma: Forma): Bucle =>
  forma === 'enum'
    ? bucleDelSwitch(estado, Math.max(0, elDelSwitch(estado)))
    : { z: codigoEn(estado, forma), fondo: CODIGO.fondo };

/** Lo que dice encima: la cuenta y, cuando se ha seguido una llamada, lo que ha salido. */
function dice(estado: Estado, forma: Forma): readonly string[] {
  const mezcla = estado.puesta[forma];
  if (mezcla === 'ninguna') return CUENTA.multiplicar;
  return estado.sigue === forma && estado.llega === 4 && !estado.porFilas
    ? [String(resultado(mezcla))]
    : CUENTA[mezcla];
}
/** Si lleva escrita su cuenta. Mientras se sigue una llamada, solo la lleva la del camino que se sigue. */
const llevaCuenta = ({ sigue }: Estado, forma: Forma): boolean => sigue === undefined || sigue === forma;

/**
 * La cuenta escrita encima de su bucle, que tiene el centro en `en`. La de dos renglones va inclinada hacia quien mira,
 * porque tumbada y tan al fondo no se leería.
 */
function cuenta(id: string, pieza: IdPieza, [x, y, z]: V3, renglones: readonly string[], mas: Mas): Solido {
  const inclinada = renglones.length > 1;
  // Las del fondo, más grandes, para que las tres del `switch` se lean a la vez.
  const cuerpo = (inclinada ? 0.9 : 1.27) * Math.min(1.18, 1 + 0.03 * Math.max(0, -4 - z));
  const hondo = (renglones.length * 1.25 + 0.35) * cuerpo;
  const plana = caja(id, pieza, [x, y, z], [CODIGO.ancho - 0.3, 0.15, hondo], 'papel', {
    impresos: renglones.map((uno, i) =>
      letra(uno, cuerpo, [0, (i - (renglones.length - 1) / 2) * 1.25 * cuerpo]),
    ),
    ...mas,
  });
  return inclinada ? enCuesta({ ...plana, en: [x, y, z + 1.3] }) : plana;
}

/** La misma cuenta, una vez por camino. En las que mezclan de dieciséis en dieciséis, un peine que llega a todos. */
function multiplicacion(estado: Estado, forma: Forma): readonly Solido[] {
  const pieza = 'codigo';
  const puesta = estado.puesta[forma];
  // Lo que no compila no llega a ser un programa.
  if (forma === 'plantilla' && puesta === 'ninguna') return [];
  const [x, z] = [xDelCodigo(forma), codigoEn(estado, forma)];
  const mas = { luz: luzDe(estado, `codigo-${forma}`), aparte: [0, 1.2, 0], turno: 0.7 } as const;
  const alPrincipio = 0.75;
  const bucle = suBucle(estado, forma);
  const largo = alPrincipio - delanteDe(bucle);
  const { ahora } = porDondeVa(estado, forma);
  // En el `switch`, el primero puede no ser el que toca. Entonces el peine le pasa por encima, y no dice nada.
  const toca = forma !== 'enum' || puesta === 'multiplicar';
  const conPeine = !deUnoEnUno(estado, forma) && ahora > 0;
  const alto = toca ? CODIGO.alto : ALTO_SIN_TOCAR;
  return [
    caja(
      `codigo-${forma}`,
      pieza,
      [x, 0, z],
      [CODIGO.ancho, alto, CODIGO.fondo],
      toca ? 'cobre' : 'ceramica',
      { ...mas, ...(toca ? {} : { tono: -0.1 }) },
    ),
    ...((toca || !conPeine) && llevaCuenta(estado, forma)
      ? [
          cuenta(
            `codigo-${forma}-dice`,
            pieza,
            // En la plantilla, delante está el dato que ha capturado.
            [x, alto, z - (forma === 'plantilla' && puesta === 'opacidad' ? 1.5 : 0)],
            forma === 'enum' ? CUENTA.multiplicar : dice(estado, forma),
            mas,
          ),
        ]
      : []),
    ...(!conPeine
      ? []
      : [
          {
            ...caja(
              `codigo-${forma}-peine`,
              pieza,
              [colorEn(forma, 0)[0], BANDEJA.alto + 0.61, alPrincipio - largo / 2],
              [0.13, 0.13, largo],
              'cobre',
              mas,
            ),
            copias: { cuantas: [RENGLON, 1, 1] as const, paso: [BYTE, 0, 0] as const },
          },
          caja(
            `codigo-${forma}-mango`,
            pieza,
            [CAMINOS[forma].x, CODIGO.alto, delanteDe(bucle) - 0.2],
            [RENGLON * BYTE, 0.35, 0.4],
            'cobre',
            mas,
          ),
        ]),
  ];
}

/** Desde el color que se está mezclando hasta lo primero que hay que mirar. */
function pregunta(estado: Estado, forma: Forma, a: V3, arco: number, cuando: string): readonly Solido[] {
  const [x, y, z] = colorEn(forma, Math.min(7, porDondeVa(estado, forma).hechos));
  const luz = luzDe(estado, forma, cuando);
  return flecha(
    `${forma}-pregunta`,
    forma,
    [x, y + 0.6, z - 0.2],
    a,
    { arco, radio: 0.09 },
    { luz, turno: 0.2 },
  );
}

/** Desde lo último que se mira hasta la cuenta. Llega por delante, y por detrás si la cuenta queda más cerca. */
function salta(
  estado: Estado,
  pieza: IdPieza,
  de: V3,
  forma: Forma,
  luz: number,
  { arco = 0.6, tendida = true }: { arco?: number; tendida?: boolean } = {},
): readonly Solido[] {
  const bucle = suBucle(estado, forma);
  const porDetras = de[2] < bucle.z;
  const z = bucle.z + (porDetras ? -1 : 1) * (bucle.fondo / 2);
  return flecha(
    `${forma}-salta`,
    pieza,
    de,
    [xDelCodigo(forma), CODIGO.alto - 0.1, z],
    { arco, radio: 0.09, tendida },
    { luz: tendida ? luz : 0, turno: 0.6 },
  );
}

/** De un sitio a otro del mismo camino por fuera, a la derecha o a la izquierda, para no pasar por encima de nada. */
function rodea(
  id: string,
  pieza: IdPieza,
  [x0, y0, z0]: V3,
  [, y1, z1]: V3,
  lado: 1 | -1,
  luz: number,
): readonly Solido[] {
  const { x } = CAMINOS.virtual;
  const alto = 0.35;
  const [borde, fuera] = [x + lado * 2, x + lado * 2.45];
  const sale: V3 = [lado > 0 ? x0 + BYTE / 2 : borde, y0 + alto, z0];
  return flechaConCodos(
    id,
    pieza,
    [sale, [fuera, y0 + alto, z0], [fuera, y1 + alto, z1], [borde + lado * 0.05, y1 + alto, z1]],
    { radio: 0.09 },
    { luz, turno: 0.2 },
  );
}

/** Un letrero de pie en mitad de un camino que no lleva a ninguna parte. */
const letrero = (forma: Forma, z: number, texto: string, corrido = 0): readonly Solido[] =>
  cartela(
    `${forma}-letrero`,
    forma,
    [CAMINOS[forma].x + corrido, SUELO, z],
    { renglones: [texto], cuerpo: 0.95, alza: 0.4 },
    { luz: 0.5 },
  );

// — Lo que hay en la memoria, forma por forma ——————————————————————————————————————————————————————————————————————

/** El borde de atrás y el de delante de un renglón que tiene el centro en `z`. */
const atras = (z: number): number => z - HONDO / 2 + 0.15;
const delante = (z: number): number => z + HONDO / 2 - 0.1;

/** Lo que lleva en el hueco: la opacidad son cuatro bytes, y de la curva solo cabe su dirección. */
const EN_EL_HUECO: Partial<Record<Mezcla, { cuantos: number; dice: string }>> = {
  opacidad: { cuantos: 4, dice: '128' },
  curva: { cuantos: 8, dice: 'curva' },
};

function conFunction(estado: Estado): readonly Solido[] {
  const forma = 'function';
  const mezcla = estado.puesta.function;
  const vacio = mezcla === 'ninguna';
  const toda = luzDe(estado, forma);
  const luz = (cual: string): number => luzDe(estado, forma, cual);
  const { x } = CAMINOS.function;
  // Fuera del camino, porque solo hace falta a veces, y más atrás, para no dar sombra a lo que dicen los renglones.
  const torre = [x - 4.5, -10.2] as const;
  const y = SUELO + 0.15;
  const renglon = (i: number): number => -2.7 - i * HONDO;
  const centro = renglon(1.5);
  const dentro = EN_EL_HUECO[mezcla];
  const hueco = (id: string, i: number, desde: number): readonly Solido[] =>
    desde === RENGLON
      ? []
      : [
          {
            ...bytes(
              id,
              'function/bufer',
              [x, y, renglon(i)],
              { desde, cuantos: 1 },
              { material: 'carton', alto: 0.15, tono: 0.2 },
            ),
            copias: { cuantas: [RENGLON - desde, 1, 1], paso: [BYTE, 0, 0] },
          },
        ];
  const seVeFuera = estado.lasDos || mezcla === 'curva';
  // Primero mira que haya algo, y luego va a quien sabe llamarlo.
  const lee = haLlegado(estado, forma, 2) ? 3 : 2;
  /** Ocho pisos, cada uno como el `std::function` entero. Son 256 bytes. */
  const pisos = (id: string, z: number, encendido: number): readonly Solido[] => [
    plancha(`${id}-plancha`, 'function/fuera', [torre[0], SUELO, z], 4, 'laca', 0.3),
    ...Array.from({ length: 8 }, (_, piso) =>
      caja(
        `${id}-${String(piso)}`,
        'function/fuera',
        [torre[0], y + piso * 0.3, z],
        [RENGLON * BYTE - 0.06, 0.27, 4 * HONDO - 0.1],
        'electrodo',
        {
          tono: piso % 2 === 0 ? 0.35 : 0,
          luz: 0.5 * encendido,
          aparte: [0, 0.35 * piso, 0],
          turno: 0.5,
        },
      ),
    ),
  ];
  const encima = y + 2.4;
  return [
    // De papel, como los renglones, igual que la de las tablas es de cartón.
    caja('function-escala', forma, [torre[0] - 0.3, 0, centro + 0.6], [4.8, 0.2, 4.6], 'papel', {
      impresos: ['cada', 'renglón', '8 bytes'].map((dice, i) =>
        letra(dice, 1.2, [0, (i - 1) * 1.45], { letra: 'interfaz' }),
      ),
      turno: 0,
    }),
    plancha('function-base', forma, [x, SUELO, centro], 4, 'plastico', 0.6),
    ...(dentro === undefined
      ? []
      : [
          bytes('function-dato', 'function/bufer', [x, y, renglon(0)], dentro, {
            luz: luz('function-dato'),
          }),
        ]),
    ...hueco('function-hueco-0', 0, dentro?.cuantos ?? 0),
    ...hueco('function-hueco-1', 1, 0),
    bytes(
      'function-gestor',
      'function/gestor',
      [x, y, renglon(2)],
      { dice: vacio ? '0' : 'copiar' },
      { luz: luz('function-gestor') },
    ),
    bytes(
      'function-invocador',
      'function/invocador',
      [x, y, renglon(3)],
      { dice: vacio ? '0' : 'llamar' },
      { luz: luz('function-invocador') },
    ),
    // Por fuera de los renglones, por el lado del color, para no pasar por encima de lo que dicen.
    ...pregunta(
      estado,
      forma,
      [
        x + (porDondeVa(estado, forma).hechos < 4 ? -1 : 1) * ((RENGLON * BYTE) / 2 + 0.05),
        y + 0.3,
        renglon(vacio ? 2 : lee),
      ],
      0,
      lee === 2 ? 'function-gestor' : 'function-invocador',
    ),
    ...salta(
      estado,
      'function/invocador',
      [x, y + GRUESO, atras(renglon(3))],
      forma,
      luzDe(estado, forma, 'function-invocador', 'function-dato', 'codigo-function'),
      { arco: 1, tendida: !vacio && haLlegado(estado, forma, 2) },
    ),
    // La función pequeña va al hueco a por los datos.
    ...flecha(
      'function-lee',
      'function/invocador',
      [x - 1.7, CODIGO.alto, suBucle(estado, forma).z + CODIGO.fondo / 2 - 0.3],
      [x - (RENGLON * BYTE) / 2 - 0.05, y + 0.3, renglon(0)],
      { arco: 0, radio: 0.09, tendida: estado.sigue === forma && estado.llega >= 3 },
      { turno: 0.6 },
    ),
    ...(vacio ? letrero(forma, renglon(3) - 2.6, 'excepción', -0.7) : []),
    // Lo que no cabe.
    ...(seVeFuera
      ? [
          ...pisos('function-piso', torre[1], luz('function-piso')),
          caja('function-si-no', 'function/fuera', [torre[0], encima, torre[1]], [3.8, 0.15, 3.6], 'papel', {
            impresos: estado.lasDos
              ? [letra('si no', 1.32, [0, -0.82]), letra('cabe', 1.32, [0, 0.82])]
              : [letra('256', 1.4)],
            luz: toda,
            aparte: [0, 2.6, 0],
            turno: 0.5,
          }),
          ...flecha(
            'function-fuera',
            'function/bufer',
            [x - (RENGLON * BYTE) / 2 + 0.4, y + 0.2, renglon(estado.lasDos ? 1 : 0)],
            [torre[0] + 0.8, y + 0.4, torre[1] + 2 * HONDO],
            { arco: 0.4, radio: 0.09, material: 'estaño', tendida: estado.lasDos || estado.llega >= 3 },
            { luz: luz('function-dato'), turno: 0.4 },
          ),
        ]
      : []),
    ...(estado.copiada
      ? [
          ...pisos('function-copia', torre[1] - 4 * HONDO - 0.7, luz('function-copia')),
          ...flecha(
            'function-copiar',
            'function/gestor',
            [x - (RENGLON * BYTE) / 2 + 0.2, y + 0.3, renglon(2)],
            [torre[0] + 1.6, y + 2.5, torre[1] - 2 * HONDO - 0.8],
            { arco: 0.8, radio: 0.09 },
            { turno: 0.4 },
          ),
        ]
      : []),
  ];
}

/** Lo que ya no es de nadie: el color de lo que hay donde estaba un objeto que se ha destruido. */
const LIBRE = { material: 'estaño', tono: 0.3 } as const;

/** Lo que se van hacia atrás el puntero, el objeto y la tabla cuando la cuenta se pone delante. */
const DETRAS = -5;

function conVirtual(estado: Estado): readonly Solido[] {
  const forma = 'virtual';
  const { x } = CAMINOS.virtual;
  const mezcla = estado.puesta.virtual;
  const vacio = mezcla === 'ninguna';
  const luz = (...cuales: readonly string[]): number => luzDe(estado, forma, ...cuales);
  const y = SUELO + 0.15;
  const mas = estado.porFilas ? DETRAS : 0;
  const puntero = mas - 2.65;
  const objeto = [mas - 5.1, mas - 5.1 - HONDO] as const;
  const tabla = [mas - 9.1, mas - 9.1 - HONDO, mas - 9.1 - 2 * HONDO] as const;
  // Por la derecha, encima del relleno, que no dice nada.
  const lado = x + (RENGLON / 2 - 1) * BYTE;
  const { enSuSitio } = estado;
  const libre = enSuSitio === 'otra cosa';
  const conDato = mezcla === 'opacidad' && !libre;
  // El hueco del que se ha destruido sigue siendo de dos renglones, aunque lo que haya ahora gaste uno.
  const renglones = conDato || enSuSitio !== undefined ? 2 : 1;
  return [
    bytes(
      'virtual-puntero',
      'virtual/puntero',
      [x, SUELO, puntero],
      { dice: vacio ? '0' : 'objeto' },
      { luz: luz('virtual-puntero') },
    ),
    ...(estado.porFilas
      ? rodea('virtual-pregunta', forma, colorEn(forma, 7), [x, SUELO, puntero], 1, luz('virtual-puntero'))
      : pregunta(estado, forma, [x + 1.2, SUELO + GRUESO, delante(puntero)], 0.3, 'virtual-puntero')),
    ...(vacio
      ? letrero(forma, objeto[0], 'se para')
      : [
          ...flecha(
            'virtual-al-objeto',
            'virtual/puntero',
            [x, SUELO + GRUESO, atras(puntero)],
            // A la cara de delante, para no rozar lo que pone encima.
            [x, y + GRUESO / 2, delante(objeto[0]) + 0.1],
            { arco: 0.5, radio: 0.09 },
            { luz: luz('virtual-puntero'), turno: 0.4 },
          ),
          plancha(
            'virtual-plancha',
            'virtual/objeto',
            [x, SUELO, objeto[0] - ((renglones - 1) * HONDO) / 2],
            renglones,
            libre ? 'plastico' : 'laca',
            0.3,
          ),
          bytes(
            'virtual-de-quien',
            'virtual/objeto/tabla',
            [x, y, objeto[0]],
            { dice: libre ? 'cosa' : 'tabla' },
            { luz: luz('virtual-de-quien'), ...(libre && LIBRE) },
          ),
          ...(libre
            ? [
                bytes(
                  'virtual-dato',
                  'virtual/objeto/dato',
                  [x, y, objeto[1]],
                  { dice: 'otra' },
                  { luz: luz('virtual-dato'), ...LIBRE },
                ),
              ]
            : []),
          ...(conDato
            ? [
                bytes(
                  'virtual-dato',
                  'virtual/objeto/dato',
                  [x, y, objeto[1]],
                  { cuantos: 4, dice: '128' },
                  { luz: luz('virtual-dato') },
                ),
                {
                  ...bytes(
                    'virtual-relleno',
                    'virtual/objeto/dato',
                    [x, y, objeto[1]],
                    { desde: 4, cuantos: 1 },
                    { material: 'carton', alto: 0.15, tono: -0.2 },
                  ),
                  copias: { cuantas: [4, 1, 1], paso: [BYTE, 0, 0] } as const,
                },
              ]
            : []),
          ...flecha(
            'virtual-a-la-tabla',
            'virtual/objeto/tabla',
            [lado, y + GRUESO, atras(objeto[0]) + 0.1],
            // Lo que se lee donde había un objeto no lleva a ninguna tabla: cae entre dos caminos.
            libre ? [x + 2.58, 0.05, tabla[0]] : [lado, y + GRUESO, delante(tabla[0])],
            { arco: libre ? 1.2 : 0.5, radio: 0.09, tendida: haLlegado(estado, forma, 2) },
            { luz: haLlegado(estado, forma, 2) ? luz('virtual-de-quien') : 0, turno: 0.5 },
          ),
          ...(libre && haLlegado(estado, forma, 2) ? letrero(forma, tabla[0] + 0.3, 'se para', 3) : []),
          plancha('virtual-lomo', 'virtual/tabla', [x, SUELO, tabla[1]], 3, 'oxido', -0.5),
          ...tabla
            .slice(0, 2)
            .map((z, i) =>
              bytes(
                `virtual-destruye-${String(i)}`,
                'virtual/tabla',
                [x, y, z],
                { dice: '~' },
                { luz: luz() },
              ),
            ),
          bytes(
            'virtual-con',
            'virtual/tabla/con',
            [x, y, tabla[2]],
            { dice: 'con' },
            { luz: luz('virtual-con') },
          ),
          ...(estado.porFilas
            ? rodea(
                'virtual-salta',
                'virtual/tabla/con',
                [x, y, tabla[2]],
                [x, 0, suBucle(estado, forma).z],
                -1,
                luz('virtual-con', 'codigo-virtual'),
              )
            : salta(
                estado,
                'virtual/tabla/con',
                [x, y + GRUESO, atras(tabla[2])],
                forma,
                luz('virtual-con', 'codigo-virtual'),
                { tendida: haLlegado(estado, forma, 3) },
              )),
        ]),
  ];
}

function conPuntero(estado: Estado): readonly Solido[] {
  const forma = 'puntero';
  const { x } = CAMINOS.puntero;
  const vacio = estado.puesta.puntero === 'ninguna';
  const luz = luzDe(estado, forma);
  const z = -2.65;
  return [
    bytes('puntero-direccion', forma, [x, SUELO, z], { dice: vacio ? '0' : 'código' }, { luz }),
    ...pregunta(estado, forma, [x + 1.2, SUELO + GRUESO, delante(z)], 0.3, forma),
    ...salta(estado, forma, [x, SUELO + GRUESO, atras(z)], forma, luz, { arco: 1, tendida: !vacio }),
    ...(vacio ? letrero(forma, z - 2.6, 'se para') : []),
  ];
}

/** Los otros dos bucles del `switch`, y la palanca que dice cuál toca. Encima lleva el byte, con su número. */
function conEnum(estado: Estado): readonly Solido[] {
  const pieza = 'enum';
  const x = xDelCodigo(pieza);
  const luz = luzDe(estado, pieza);
  const cual = elDelSwitch(estado);
  const [cerca, , lejos] = DEL_SWITCH.map((_, i) => bucleDelSwitch(estado, i).z);
  if (cerca === undefined || lejos === undefined) throw new RangeError('faltan bucles en el switch');
  const carril = x + CODIGO.ancho / 2 + 0.6;
  // Con un número que no es de ninguno, la palanca se sale del carril y cae al lado.
  const palanca: V3 = cual < 0 ? [carril + 1.3, 0, lejos] : [carril, 0.2, bucleDelSwitch(estado, cual).z];
  return [
    ...DEL_SWITCH.slice(1).flatMap((una, i) => {
      const { z, fondo } = bucleDelSwitch(estado, i + 1);
      const toca = cual === i + 1;
      const alto = toca ? CODIGO.alto : ALTO_SIN_TOCAR;
      const mas = { aparte: [0, 0.6, 0], turno: 0.5 } as const;
      return [
        caja(
          `enum-otro-${String(i)}`,
          pieza,
          [x, 0, z],
          [CODIGO.ancho, alto, fondo],
          toca ? 'cobre' : 'ceramica',
          { ...(toca ? { luz } : { tono: -0.1 }), ...mas },
        ),
        ...(llevaCuenta(estado, pieza)
          ? [
              cuenta(
                `enum-otro-${String(i)}-dice`,
                pieza,
                [x, alto, z],
                una === 'sumar' ? CUENTA.sumar : ['f-t'],
                mas,
              ),
            ]
          : []),
      ];
    }),
    caja(
      'enum-carril',
      pieza,
      [carril, 0, (cerca + lejos) / 2],
      [0.4, 0.2, cerca - lejos + 1.4],
      'plastico',
      {
        tono: 0.5,
        turno: 0.2,
      },
    ),
    caja('enum-palanca', pieza, [palanca[0] - 0.2, palanca[1], palanca[2]], [1.1, 0.5, HONDO], 'cobre', {
      luz,
      aparte: [0, 0.5, 0],
      turno: 0.4,
    }),
    // Tan ancho y tan hondo como un byte de los renglones. En él cabe una cifra.
    caja(
      'enum-byte',
      pieza,
      [palanca[0], palanca[1] + 0.5, palanca[2]],
      [BYTE, GRUESO, HONDO - 0.1],
      'papel',
      {
        luz,
        impresos: [letra(String(cual < 0 ? 7 : cual), 1.15)],
        aparte: [0, 0.5, 0],
        turno: 0.4,
      },
    ),
    ...(cual < 0 ? letrero(pieza, EMPIEZA + 0.1, 'sin tocar') : []),
  ];
}

/** Lo que ha capturado. Con otra mezcla, el bucle se compila otra vez y hay dos. */
function conPlantilla(estado: Estado): readonly Solido[] {
  const pieza = 'plantilla';
  const puesta = estado.puesta.plantilla;
  const luz = luzDe(estado, pieza);
  if (puesta === 'ninguna') return letrero(pieza, -3.4, 'no compila');
  const { x } = CAMINOS.plantilla;
  const z = codigoEn(estado, pieza);
  const otro = z - CODIGO.fondo / 2 - 0.25 - HONDO_DE_LOS_OTROS / 2;
  const mas = { luz, aparte: [0, 1.2, 0], turno: 0.7 } as const;
  return [
    ...(puesta === 'opacidad'
      ? [
          bytes(
            'plantilla-dato',
            'plantilla/dato',
            [x, CODIGO.alto, z + 0.75],
            { desde: 2, cuantos: 4, dice: '128' },
            // Al separarlo sale hacia delante, porque ahí arriba taparía la cuenta, y por encima del peine.
            { alto: 0.3, luz, aparte: [0, 2, 2.3], turno: 0.8 },
          ),
        ]
      : [
          caja(
            'plantilla-otro',
            pieza,
            [x, 0, otro],
            [CODIGO.ancho, CODIGO.alto, HONDO_DE_LOS_OTROS],
            'cobre',
            mas,
          ),
          cuenta('plantilla-otro-dice', pieza, [x, CODIGO.alto, otro], CUENTA.opacidad, mas),
        ]),
  ];
}

/** El camino que se mira se levanta entero. */
const alzado = ({ alza }: Estado, forma: Forma, solidos: readonly Solido[]): readonly Solido[] =>
  alza !== forma
    ? solidos
    : solidos.map((uno): Solido => {
        const sube = ([x, y, z]: V3): V3 => [x, y + 0.7, z];
        return uno.forma === 'hilo'
          ? { ...uno, en: sube(uno.en), hasta: sube(uno.hasta) }
          : { ...uno, en: sube(uno.en) };
      });

const LO_SUYO = {
  function: conFunction,
  virtual: conVirtual,
  puntero: conPuntero,
  enum: conEnum,
  plantilla: conPlantilla,
} as const satisfies Readonly<Record<Forma, (estado: Estado) => readonly Solido[]>>;

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...fila(estado),
  ...FORMAS.flatMap((forma) =>
    alzado(estado, forma, [
      ...camino(estado, forma),
      ...multiplicacion(estado, forma),
      ...LO_SUYO[forma](estado),
    ]),
  ),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -5, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
