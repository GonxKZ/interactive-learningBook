/**
 * En medio, los treinta y dos bits, que son clavijas: bajada es un cero y subida, un uno. Desde el fondo, cada contraseña
 * que se mete pasa por el hash y sube tres. Desde delante, las que se preguntan pasan por el mismo y solo miran. La segunda
 * fila son otros treinta y dos bits, de ocho en ocho, con las mismas contraseñas. Todas las clavijas subidas son iguales,
 * porque el filtro no sabe quién subió cada una. Los sitios son los que da el programa del capítulo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Los tres sitios de cada una, seguidos y por bloques. */
const METIDAS = [
  { id: 'claves/numeros', dice: '123456', x: -9, seguidos: [6, 1, 28], bloques: [19, 20, 21] },
  { id: 'claves/futbol', dice: 'futbol', x: 0, seguidos: [22, 1, 12], bloques: [19, 22, 17] },
  { id: 'claves/tequiero', dice: 'tequiero', x: 9, seguidos: [7, 2, 29], bloques: [27, 26, 25] },
] as const;
const PREGUNTAS = [
  { id: 'preguntas/farola', dice: 'farola', x: -8, seguidos: [27, 12, 29], bloques: [25, 24, 31] },
  { id: 'preguntas/farola50', dice: 'farola50', x: 6, seguidos: [2, 7, 12], bloques: [21, 20, 19] },
] as const;
type Contrasena = (typeof METIDAS)[number] | (typeof PREGUNTAS)[number];
type Fila = 'seguidos' | 'bloques';

export interface Estado {
  /** Cuántas se han metido. */
  readonly dentro: number;
  /** En qué fila se está mirando. */
  readonly fila: Fila;
  /** De cuál se habla: de una que se mete, de una por la que se pregunta o de unos bloques. */
  readonly cual: Contrasena['id'] | 'bloques/lleno' | 'bloques/vacios' | null;
}

export const REPOSO: Estado = { dentro: 3, fila: 'seguidos', cual: null };

export const estadoDelPaso = pasosDe<Estado>({
  'meter-y-preguntar': [
    { ...REPOSO, dentro: 1, cual: 'claves/numeros' },
    { ...REPOSO, dentro: 2, cual: 'claves/futbol' },
    { ...REPOSO, cual: 'claves/tequiero' },
    { ...REPOSO, cual: 'preguntas/farola' },
    { ...REPOSO, cual: 'preguntas/farola50' },
  ],
  'por-bloques': [
    { dentro: 2, fila: 'bloques', cual: 'bloques/lleno' },
    { dentro: 3, fila: 'bloques', cual: 'bloques/vacios' },
    { dentro: 3, fila: 'bloques', cual: 'preguntas/farola50' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const [BITS, PASO, SUELO] = [32, 0.86, 0.25];
/** Dónde queda cada cosa, de atrás adelante. */
const [CLAVES, HASH, PREGUNTAN] = [-9.3, -5, 7.9];
const HASH_DE_PREGUNTAR = 4.3;
const FILA: Readonly<Record<Fila, number>> = { seguidos: -1.6, bloques: 1.2 };
/** Entre un bloque y otro queda un hueco. */
const xDe = (fila: Fila, bit: number): number =>
  (bit - (BITS - 1) / 2) * PASO + (fila === 'bloques' ? (Math.floor(bit / 8) - 1.5) * 0.35 : 0);

/** Los bits que están a uno en una fila con las que se han metido hasta ahora. */
const unosDe = (fila: Fila, dentro: number): ReadonlySet<number> =>
  new Set(METIDAS.slice(0, dentro).flatMap((una) => una[fila]));

const altoDe = (uno: boolean): number => (uno ? 1.15 : 0.22);

/** Si una de las que se meten tiene que ver con lo que se cuenta. */
function seHabla({ cual, fila }: Estado, { id }: Contrasena): boolean {
  if (cual === id) return true;
  if (fila !== 'bloques') return false;
  return cual === 'bloques/lleno'
    ? id === 'claves/numeros' || id === 'claves/futbol'
    : cual === 'bloques/vacios' && id === 'claves/tequiero';
}

/** Una clavija. Se enciende si es de las que mira o sube aquella de la que se habla. */
function clavija(estado: Estado, fila: Fila, bit: number, pieza: string): Solido {
  const { dentro, cual } = estado;
  // En la fila que no se usa ya están todas.
  const uno = unosDe(fila, estado.fila === fila ? dentro : 3).has(bit);
  const suya =
    estado.fila === fila &&
    [...METIDAS, ...PREGUNTAS].some(
      (una) => seHabla(estado, una) && una[fila].some((sitio) => sitio === bit),
    );
  // Con «farola» basta el primer sitio.
  const basta = cual !== 'preguntas/farola' || bit === PREGUNTAS[0].seguidos[0];
  return {
    id: `${fila}/${String(bit)}`,
    pieza,
    forma: 'cilindro',
    en: [xDe(fila, bit), SUELO, FILA[fila]],
    mide: [0.62, altoDe(uno), 0.62],
    material: uno ? 'cobre' : 'aluminio',
    luz: suya && basta ? 1 : 0,
  };
}

function filas(estado: Estado): readonly Solido[] {
  const unos = unosDe('seguidos', estado.fila === 'seguidos' ? estado.dentro : 3);
  const deBloque = (bloque: number): string =>
    bloque < 2 ? 'bloques/vacios' : bloque === 2 ? 'bloques/lleno' : 'bloques';
  const luzDe = (pieza: string): number => (estado.cual === pieza ? 0.3 : 0);
  return [
    caja('tabla', 'bits', [0, 0, FILA.seguidos], [BITS * PASO + 0.4, SUELO, 1.7], 'carton'),
    // La ranura en la que se hunden las que están a cero. Con ella se ven las treinta y dos a la vez al mirar esas.
    caja('ceros/ranura', 'bits/ceros', [0, SUELO, FILA.seguidos], [BITS * PASO, 0.04, 0.95], 'resina'),
    ...[0, BITS - 1].flatMap((bit) =>
      cartela(`numero/${String(bit)}`, 'bits', [xDe('seguidos', bit) * 1.13, 0, FILA.seguidos], {
        renglones: [String(bit)],
        cuerpo: 1.1,
      }),
    ),
    ...Array.from({ length: BITS }, (_, bit) =>
      clavija(estado, 'seguidos', bit, bit === 1 ? 'bits/compartido' : unos.has(bit) ? 'bits' : 'bits/ceros'),
    ),
    ...[0, 1, 2, 3].map((bloque) =>
      caja(
        `bloque/${String(bloque)}`,
        deBloque(bloque),
        [(xDe('bloques', bloque * 8) + xDe('bloques', bloque * 8 + 7)) / 2, 0, FILA.bloques],
        [8 * PASO, SUELO, 1.7],
        'carton',
        { tono: -0.15, luz: luzDe(deBloque(bloque)) },
      ),
    ),
    tarjeta('bloques/dice', 'bloques', [-10.4, 0, FILA.bloques + 1.6], {
      renglones: ['por bloques'],
      cuerpo: 0.8,
      grosor: 0.12,
    }),
    ...Array.from({ length: BITS }, (_, bit) =>
      clavija(estado, 'bloques', bit, deBloque(Math.floor(bit / 8))),
    ),
  ];
}

/** El hash, dos veces: al fondo para meter y delante para preguntar. Es la misma función. */
const maquinas = (estado: Estado): readonly Solido[] =>
  [HASH, HASH_DE_PREGUNTAR].map((z) => {
    const pregunta = estado.cual?.startsWith('preguntas') ?? false;
    const usa = estado.cual !== null && pregunta === z > 0;
    return caja(`hash/${String(z)}`, 'hash', [0, 0, z], [7, 0.8, 1.7], 'aluminio', {
      impresos: [letra('hash', 1.2)],
      luz: usa ? 0.35 : 0,
    });
  });

/** Una contraseña con sus tres sitios, el hilo que entra en el hash y los tres que salen. */
function contrasena(estado: Estado, una: Contrasena, orden: number): readonly Solido[] {
  const { cual, dentro, fila } = estado;
  const pregunta = una.id.startsWith('preguntas');
  const suya = seHabla(estado, una);
  const z = pregunta ? PREGUNTAN : CLAVES;
  const [maquina, sentido] = pregunta ? [HASH_DE_PREGUNTAR, -1] : [HASH, 1];
  // Al meter, los hilos se quedan mientras no se pregunte. Al preguntar, solo los de la que pregunta.
  const tendida = pregunta ? suya : orden < dentro && (suya || cual === null || cual.startsWith('claves'));
  const estaAUno = (sitio: number): boolean => unosDe(fila, dentro).has(sitio);
  const sitios = una[fila];
  // Entre el hash y su fila puede estar la otra, y hay que saltar sus clavijas.
  const pasaPorEncima = pregunta === (fila === 'seguidos');
  const mas = { luz: suya ? 0.8 : 0 };
  const quiza = sitios.every(estaAUno);
  const entraEn: V3 = [una.x * 0.28, 0.6, maquina - sentido * 0.8];
  return [
    ...cartela(
      una.id,
      una.id,
      [una.x, 0, z],
      { renglones: [una.dice, sitios.join(', ')], cuerpo: 0.95, ancho: 6.6 },
      mas,
    ),
    ...flecha(
      `${una.id}/entra`,
      una.id,
      [una.x * 0.8, 0.25, z + (pregunta ? -1 : 1.45)],
      entraEn,
      { arco: 0.5, radio: 0.09, tendida },
      mas,
    ),
    ...sitios.flatMap((sitio, i) =>
      flecha(
        `${una.id}/sitio/${String(i)}`,
        una.id,
        [una.x * 0.28 + (i - 1) * 0.35, 0.4, maquina + sentido * 0.85],
        [xDe(fila, sitio), SUELO + altoDe(estaAUno(sitio)) + 0.05, FILA[fila]],
        {
          arco: pasaPorEncima ? 1.7 : 0.5,
          radio: 0.07,
          // Al preguntar, con el primer cero ya se sabe que no, y los demás no se miran.
          tendida: tendida && (!pregunta || sitios.slice(0, i).every(estaAUno)),
        },
        { luz: suya ? 1 : 0 },
      ),
    ),
    ...(pregunta
      ? cartela(
          `${una.id}/contesta`,
          una.id,
          [una.x + 5.6, 0, z],
          { renglones: [cual === null || suya ? (quiza ? 'quizá' : 'no') : '…'], cuerpo: 1.15, ancho: 4.4 },
          mas,
        )
      : []),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...filas(estado),
      ...maquinas(estado),
      ...METIDAS.flatMap((una, i) => contrasena(estado, una, i)),
      ...PREGUNTAS.flatMap((una, i) => contrasena(estado, una, i)),
    ],
    { grados: -6, altura: 45 },
  );
