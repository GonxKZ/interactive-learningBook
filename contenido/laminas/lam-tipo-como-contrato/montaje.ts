/**
 * Cada tipo es una forma (`tacos.ts`). Escribir `int` pone en la línea un molde con esquinas: el 25 entra, y un texto no.
 *
 * A la izquierda, de detrás adelante, lo que dice el tipo, en un atril; la declaración, y los bytes que salen de ella. A la
 * derecha, la función, con un molde por el que recibe y otro por el que devuelve, y la tarjeta en la que contestan el
 * compilador o el programa. Delante, a todo lo ancho, la línea siguiente del programa, con los valores que mueve.
 *
 * Lo de delante es siempre de la pieza de la que se habla. Así la cámara ve la mesa entera en todos los pasos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CASOS, REPOSO as AL_EMPEZAR } from './casos.ts';
import type { ConContrato, Escena, Ficha, Linea, Objeto, Respuesta, Taco } from './casos.ts';
import { anchoDe, anchoDelMolde, anchoDelTaco, DE_LEER, enPalabras, molde, TACO, taco } from './tacos.ts';

export type Estado = Escena;
export const REPOSO: Estado = AL_EMPEZAR;
export const estadoDelPaso = pasosDe<Estado>(CASOS) satisfies EstadoDelPaso<Estado>;

/* Dónde va cada cosa ------------------------------------------------------------------------------------ */

/** Las dos columnas y la fila de delante, por sus bordes. */
const IZQUIERDA = { desde: -12.8, hasta: 1.5 } as const;
const DERECHA = { desde: 1.9, hasta: 12.8 } as const;
const LINEA = { detras: -4.5, delante: -0.1, alto: 0.4 } as const;
const MEMORIA = { detras: 0.3, delante: 4.3, alto: 0.3 } as const;
const FUNCION = { detras: -9.7, delante: -3.2, alto: 0.9 } as const;
const TARJETA = { detras: -2.8, delante: 4.3, alto: 0.3 } as const;
const FILA = { detras: 4.7, delante: 8.7, alto: 0.3 } as const;

const enMedio = ({ desde, hasta }: { readonly desde: number; readonly hasta: number }): number =>
  (desde + hasta) / 2;

/** Una bandeja del tamaño de su sitio. */
function bandejaDe(
  id: string,
  pieza: string | null,
  columna: { readonly desde: number; readonly hasta: number },
  { detras, delante, alto }: { readonly detras: number; readonly delante: number; readonly alto: number },
  mas: Mas,
): Solido {
  const en: V3 = [enMedio(columna), 0, (detras + delante) / 2];
  return caja(id, pieza, en, [columna.hasta - columna.desde, alto, delante - detras], 'carton', mas);
}

const APARTE = {
  contrato: { aparte: [-1.2, 1.4, -2], turno: 0.1 },
  linea: { aparte: [-1.2, 0.4, 0], turno: 0.3 },
  memoria: { aparte: [-1.2, 0.2, 1.4], turno: 0.4 },
  funcion: { aparte: [1.2, 0.8, -2], turno: 0.1 },
  tarjeta: { aparte: [1.2, 0.4, 0.4], turno: 0.5 },
  fila: { aparte: [0, 0, 2.6], turno: 0.6 },
} as const satisfies Readonly<Record<string, Mas>>;

/* De qué pieza es cada cosa ------------------------------------------------------------------------------- */

const PADRES: Readonly<Record<string, string>> = {
  tipo: 'declaracion',
  nombre: 'declaracion',
  valor: 'declaracion',
  valores: 'contrato',
  operaciones: 'contrato',
  representacion: 'contrato',
  entra: 'funcion',
  sale: 'funcion',
};
const enciende = ({ mira }: Escena, pieza: string): number => (mira === pieza ? 0.8 : 0);
/**
 * De quién es un sólido que siempre lleva una pieza. Si de ella se habla delante, el de aquí pasa a ser de su madre: así la
 * cámara se acerca a leer lo de delante, que es donde ocurre.
 */
function deQuien({ mira, fila, respuesta }: Escena, pieza: string): string {
  const ocurreDelante = fila.length > 0 || respuesta !== undefined;
  return mira === pieza && ocurreDelante ? (PADRES[pieza] ?? pieza) : pieza;
}

/* Lo que dice el tipo --------------------------------------------------------------------------------------- */

interface Clausulas {
  readonly valores: readonly string[];
  readonly operaciones: string;
  readonly representacion: string;
}
const fino = (cifra: string): string => cifra.replaceAll(' ', '\u202f');
const CONTRATOS: Readonly<Record<ConContrato, Clausulas>> = {
  int: {
    valores: [`de ${fino('−2 147 483 648')}`, `a ${fino('2 147 483 647')}`],
    operaciones: '+ - * / % <',
    representacion: '4 bytes',
  },
  short: {
    valores: [`de ${fino('−32 768')}`, `a ${fino('32 767')}`],
    operaciones: '+ - * / % <',
    representacion: '2 bytes',
  },
  char: { valores: ['de −128', 'a 127'], operaciones: '+ - * / % <', representacion: '1 byte' },
  long: {
    valores: ['de −2⁶³', 'a 2⁶³ − 1'],
    operaciones: '+ - * / % <',
    representacion: '8 bytes',
  },
  unsigned: {
    valores: ['de 0', `a ${fino('4 294 967 295')}`],
    operaciones: '+ - * / % <',
    representacion: '4 bytes',
  },
  double: {
    valores: ['con decimales,', 'unas 15 cifras'],
    operaciones: '+ - * /   <',
    representacion: '8 bytes',
  },
  'const char[3]': { valores: ['tres letras'], operaciones: '[ ]', representacion: '3 bytes' },
  'int de Python': {
    valores: ['cualquier entero'],
    operaciones: '+ - * / % <',
    representacion: '28 bytes con un 25',
  },
  'str de Python': { valores: ['textos'], operaciones: '+   *   % <', representacion: '52 bytes con este' },
};
/** El nombre del tipo, tal como cabe en el lomo del atril. */
const enElLomo = (tipo: ConContrato): string =>
  tipo === 'const char[3]' ? 'char[3]' : tipo.replace(' de Python', '');

const CUESTA = atril([enMedio(IZQUIERDA), 0.35, -4.95], 48);
const ATRIL = { ancho: IZQUIERDA.hasta - IZQUIERDA.desde, fondo: 5.5, lomo: 2.9 } as const;
const CLAUSULA = {
  desde: -ATRIL.ancho / 2 + ATRIL.lomo + 0.35,
  ancho: ATRIL.ancho - ATRIL.lomo - 0.55,
  /** Dónde empieza lo que dice cada una, después de su verbo. */
  dice: 3,
  cuerpo: 1.12,
} as const;
const SITIOS = [
  { id: 'valores', verbo: 'guarda', sube: 4, fondo: 2.7 },
  { id: 'operaciones', verbo: 'admite', sube: 1.95, fondo: 1.36 },
  { id: 'representacion', verbo: 'ocupa', sube: 0.55, fondo: 1.36 },
] as const;

/** Lo que se lee, empezando en `x`. */
const desdeAqui = (
  texto: string,
  cuerpo: number,
  [x, z]: Impreso['en'],
  tipoDeLetra: 'interfaz' | 'codigo',
): Impreso =>
  letra(
    texto,
    cuerpo,
    [x + anchoDe(texto, cuerpo, tipoDeLetra === 'interfaz' ? DE_LEER : undefined) / 2, z],
    { letra: tipoDeLetra },
  );

function contrato(escena: Escena): readonly Solido[] {
  const { contrato: tipo } = escena;
  const { giro, punto } = CUESTA;
  const comun: Mas = { giro, ...APARTE.contrato };
  const nombre = tipo === undefined ? '' : enElLomo(tipo);
  const izquierda = -CLAUSULA.ancho / 2 + 0.35;
  return [
    caja('contrato', 'contrato', punto(0, ATRIL.fondo / 2), [ATRIL.ancho, 0.3, ATRIL.fondo], 'carton', {
      ...comun,
      tono: -0.2,
      luz: enciende(escena, 'contrato'),
    }),
    caja('contrato/pie', 'contrato', [enMedio(IZQUIERDA), 0, -8.3], [ATRIL.ancho - 1, 3.9, 0.5], 'carton', {
      ...APARTE.contrato,
      tono: -0.35,
    }),
    caja(
      'contrato/lomo',
      'contrato',
      punto((ATRIL.lomo - ATRIL.ancho) / 2 + 0.15, ATRIL.fondo / 2, 0.3),
      [ATRIL.lomo, 0.2, ATRIL.fondo - 0.3],
      'resina',
      {
        ...comun,
        tono: 0.15,
        impresos:
          nombre === '' ? [] : [letra(nombre, Math.min(1.7, (ATRIL.lomo - 0.4) / anchoDe(nombre, 1)))],
      },
    ),
    ...SITIOS.map(({ id, verbo, sube, fondo }): Solido => {
      const dice = tipo === undefined ? [] : [CONTRATOS[tipo][id]].flat();
      const { cuerpo } = CLAUSULA;
      return caja(
        id,
        deQuien(escena, id),
        punto(CLAUSULA.desde + CLAUSULA.ancho / 2, sube, 0.3),
        [CLAUSULA.ancho, 0.15, fondo],
        'papel',
        {
          ...comun,
          luz: enciende(escena, id),
          impresos: [
            desdeAqui(verbo, cuerpo, [izquierda, 0], 'interfaz'),
            ...dice.map((renglon, i) =>
              desdeAqui(
                renglon,
                cuerpo,
                [izquierda + CLAUSULA.dice, (i - (dice.length - 1) / 2) * 1.15 * cuerpo],
                id === 'operaciones' ? 'codigo' : 'interfaz',
              ),
            ),
          ],
        },
      );
    }),
  ];
}

/* La declaración ---------------------------------------------------------------------------------------------- */

const HUECO_Z = -2.95;
const CUERPO = 1.5;
const AIRE = 0.3;
/** Los números largos van en letra más pequeña: un `int` mide lo mismo valga lo que valga. */
const cuerpoDelValor = (dice: string): number => Math.min(CUERPO, 3.5 / anchoDe(dice === '' ? ' ' : dice, 1));

interface Puesta {
  readonly solidos: readonly Solido[];
  /** Dónde ha quedado el nombre, para la flecha que va de él a su sitio en la memoria. */
  readonly nombre?: number;
}

function linea(escena: Escena): Puesta {
  const { externa = false, tipo, hueco, nombre, valor, dentro = false }: Linea = escena.linea;
  const suelo = LINEA.alto;
  const signos: Impreso[] = [];
  const solidos: Solido[] = [];
  let x = IZQUIERDA.desde + 0.45;
  /** El centro del siguiente, que mide eso de ancho. */
  const pon = (ancho: number): number => {
    const centro = x + ancho / 2;
    x += ancho + AIRE;
    return centro;
  };
  const centro = (LINEA.detras + LINEA.delante) / 2;
  const escribe = (texto: string, enX: number, z = HUECO_Z): void => {
    signos.push(letra(texto, 1.6, [enX - enMedio(IZQUIERDA), z - centro]));
  };

  if (externa)
    solidos.push(
      tarjeta(
        'externa',
        deQuien(escena, 'declaracion'),
        [pon(4.2), suelo, HUECO_Z],
        { renglones: ['extern'], cuerpo: 1.35, ancho: 4.2, fondo: 2.2 },
        { ...APARTE.linea, luz: enciende(escena, 'declaracion') },
      ),
    );
  const cuerpo = cuerpoDelValor(valor?.dice ?? '');
  const mide = valor === undefined ? TACO.menor : anchoDelTaco(valor, cuerpo);
  let enElMolde = 0;
  if (tipo !== undefined) {
    const letrero = Math.min(CUERPO, (anchoDelMolde(mide) - 0.35) / anchoDe(tipo, 1));
    enElMolde = pon(anchoDelMolde(mide));
    solidos.push(
      ...molde(
        'tipo',
        deQuien(escena, 'tipo'),
        [enElMolde, suelo, HUECO_Z],
        { hueco, ancho: mide, letrero: tipo, cuerpo: letrero },
        { ...APARTE.linea, luz: enciende(escena, 'tipo') },
      ),
    );
  }
  const anchoDelNombre = anchoDe(nombre ?? '', CUERPO) + 0.9;
  const enElNombre = nombre === undefined ? undefined : pon(anchoDelNombre);
  if (nombre !== undefined && enElNombre !== undefined)
    solidos.push(
      caja(
        'nombre',
        deQuien(escena, 'nombre'),
        [enElNombre, suelo, HUECO_Z],
        [anchoDelNombre, 0.5, 2.3],
        'papel',
        { ...APARTE.linea, luz: enciende(escena, 'nombre'), impresos: [letra(nombre, CUERPO)] },
      ),
    );
  if (valor !== undefined) {
    escribe('=', pon(0.9));
    const sitio = pon(mide);
    const enX = dentro && tipo !== undefined ? enElMolde : sitio;
    solidos.push(
      taco(
        'valor',
        deQuien(escena, 'valor'),
        valor,
        [enX, suelo, HUECO_Z],
        { cuerpo, ancho: mide },
        {
          ...APARTE.linea,
          luz: enciende(escena, 'valor'),
        },
      ),
    );
  }
  if (tipo !== undefined && nombre !== undefined) escribe(';', pon(0.5));
  const bandeja = bandejaDe('linea', 'declaracion', IZQUIERDA, LINEA, {
    ...APARTE.linea,
    tono: -0.25,
    luz: enciende(escena, 'declaracion') / 2,
    impresos: signos,
  });
  return {
    solidos: [bandeja, ...solidos],
    ...(enElNombre !== undefined && { nombre: enElNombre }),
  };
}

/* La memoria ---------------------------------------------------------------------------------------------------- */

const CASILLA = { ancho: 1.6, hueco: 0.12, alto: 0.7, fondo: 1.95, z: 3.1 } as const;
const ETIQUETA = { cuerpo: 1.2, fondo: 1.6, z: 1.3 } as const;
/** Lo que lleva escrito debajo un valor que se enseña entero. */
const PIE = 1.1;

/** Los bytes de un objeto, uno al lado de otro desde `desde`. */
function casillas(escena: Escena, id: string, suyos: readonly string[], desde: number): readonly Solido[] {
  // Doce letras caben si van más juntas.
  const paso = Math.min(CASILLA.ancho + CASILLA.hueco, 14.1 / suyos.length);
  const deLaRepresentacion =
    escena.mira === 'representacion' && deQuien(escena, 'representacion') === 'representacion';
  return suyos.map((byte, i) =>
    caja(
      `${id}/${String(i)}`,
      deLaRepresentacion ? 'representacion' : deQuien(escena, 'objeto'),
      [desde + (i + 0.5) * paso, MEMORIA.alto, CASILLA.z],
      [paso - CASILLA.hueco, CASILLA.alto, CASILLA.fondo],
      'papel',
      {
        ...APARTE.memoria,
        tono: byte === '' ? -0.35 : i % 2 === 0 ? 0 : -0.1,
        luz: Math.max(enciende(escena, 'objeto'), enciende(escena, 'representacion')),
        impresos: byte === '' ? [] : [letra(byte, byte.length === 1 ? 1.2 : 1.35)],
      },
    ),
  );
}

/** Un valor con su tipo escrito encima, como lo guarda Python, o un texto entero. */
function entero(escena: Escena, id: string, suyo: Taco, desde: number): Solido {
  const { dice, pie = '' } = suyo;
  const ancho = Math.max(anchoDe(dice, 1.2), anchoDe(pie, PIE, DE_LEER)) + 0.8;
  const conPie = pie !== '';
  const { material = 'oro' } = taco(id, 'objeto', suyo, [0, 0, 0], { cuerpo: 1.2 });
  return caja(
    id,
    deQuien(escena, 'objeto'),
    [desde + ancho / 2, MEMORIA.alto, CASILLA.z],
    [ancho, 0.8, CASILLA.fondo],
    material,
    {
      ...APARTE.memoria,
      luz: enciende(escena, 'objeto'),
      impresos: [
        ...enPalabras(dice, 1.2, [0, conPie ? -0.42 : 0]),
        ...(conPie ? [letra(pie, PIE, [0, 0.5], { letra: 'interfaz' })] : []),
      ],
    },
  );
}

function objeto(
  escena: Escena,
  { etiqueta, bytes, taco: suyo, tapada = false }: Objeto,
  cual: number,
  desde: number,
  nombre: number | undefined,
): readonly Solido[] {
  const id = `objeto-${String(cual)}`;
  const mide = anchoDe(etiqueta ?? '', ETIQUETA.cuerpo) + 0.8;
  const luz = enciende(escena, 'nombre');
  return [
    ...(bytes === undefined ? [] : casillas(escena, id, bytes, desde)),
    ...(suyo === undefined ? [] : [entero(escena, id, suyo, desde)]),
    ...(etiqueta === undefined
      ? []
      : [
          caja(
            // En Python es el nombre el que se va de un objeto a otro.
            etiqueta === 'edad' ? 'etiqueta-edad' : `etiqueta-${String(cual)}`,
            deQuien(escena, 'nombre'),
            [desde + mide / 2, MEMORIA.alto, ETIQUETA.z],
            [mide, 0.25, ETIQUETA.fondo],
            tapada ? 'carton' : 'papel',
            {
              ...APARTE.memoria,
              luz: tapada ? 0 : luz,
              impresos: enPalabras(etiqueta, ETIQUETA.cuerpo, [0, 0]),
            },
          ),
          ...(nombre === undefined || cual > 0 || tapada
            ? []
            : flecha(
                'nombre/hilo',
                deQuien(escena, 'nombre'),
                [nombre, LINEA.alto + 0.5, HUECO_Z + 1.3],
                [
                  Math.min(Math.max(nombre, desde + 0.6), desde + mide - 0.6),
                  MEMORIA.alto + 0.45,
                  ETIQUETA.z - ETIQUETA.fondo / 2 - 0.1,
                ],
                { radio: 0.1, arco: 0.15, material: 'tungsteno' },
                { ...APARTE.memoria, luz },
              )),
        ]),
  ];
}

function memoria(escena: Escena, nombre: number | undefined): readonly Solido[] {
  const desde = IZQUIERDA.desde + 0.4;
  const [primero, segundo] = escena.memoria;
  const anchoDelPrimero =
    primero?.taco === undefined
      ? (primero?.bytes?.length ?? 0) * (CASILLA.ancho + CASILLA.hueco)
      : Math.max(anchoDe(primero.taco.dice, 1.2), anchoDe(primero.taco.pie ?? '', PIE, DE_LEER)) + 0.8;
  return [
    bandejaDe('memoria', null, IZQUIERDA, MEMORIA, { ...APARTE.memoria, tono: -0.45 }),
    ...(primero === undefined ? [] : objeto(escena, primero, 0, desde, nombre)),
    ...(segundo === undefined ? [] : objeto(escena, segundo, 1, desde + anchoDelPrimero + 0.4, undefined)),
  ];
}

/* La función --------------------------------------------------------------------------------------------------------- */

const FIRMA = atril([enMedio(DERECHA), FUNCION.alto, -7.35], 40);
const MOLDES = { z: -5.85, ancho: 3.2, entra: 4.6, sale: 10.1 } as const;

function funcion(escena: Escena): readonly Solido[] {
  const { firma, pide, entra, sale } = escena.funcion;
  const ancho = DERECHA.hasta - DERECHA.desde - 0.2;
  const cuerpo = Math.min(1.25, ...firma.map((uno) => (ancho - 0.25) / anchoDe(uno, 1)));
  const fondo = firma.length * 1.25 * cuerpo + 0.35;
  const lados = [
    { id: 'entra', x: MOLDES.entra, letrero: pide.registro, hueco: pide.tipo, lleva: entra },
    { id: 'sale', x: MOLDES.sale, letrero: 'xmm0', hueco: 'double', lleva: sale },
  ] as const;
  return [
    bandejaDe('funcion', 'funcion', DERECHA, FUNCION, {
      ...APARTE.funcion,
      tono: 0.05,
      luz: enciende(escena, 'funcion') / 2,
    }),
    caja('funcion/firma', 'funcion', FIRMA.punto(0, fondo / 2), [ancho, 0.2, fondo], 'papel', {
      ...APARTE.funcion,
      giro: FIRMA.giro,
      luz: enciende(escena, 'funcion'),
      impresos: firma.flatMap((renglon, i) =>
        enPalabras(renglon, cuerpo, [0, (i - (firma.length - 1) / 2) * 1.25 * cuerpo]),
      ),
    }),
    ...lados.flatMap(({ id, x, letrero, hueco, lleva }) => {
      const mas: Mas = { ...APARTE.funcion, luz: enciende(escena, id) };
      return [
        ...molde(
          id,
          deQuien(escena, id),
          [x, FUNCION.alto, MOLDES.z],
          { hueco, ancho: MOLDES.ancho, letrero, cuerpo: 1.4 },
          mas,
        ),
        ...(lleva === undefined
          ? []
          : [
              taco(
                `${id}/taco`,
                deQuien(escena, id),
                lleva,
                [x, FUNCION.alto + 0.05, MOLDES.z],
                { cuerpo: 1.3, ancho: MOLDES.ancho },
                { ...APARTE.funcion, luz: 0.8 * enciende(escena, id) },
              ),
            ]),
      ];
    }),
  ];
}

/* Quién contesta ---------------------------------------------------------------------------------------------------------- */

const PLANCHAS: Readonly<Record<Respuesta['clase'], { readonly material: Material; readonly tono: number }>> =
  {
    no: { material: 'laca', tono: -0.7 },
    avisa: { material: 'cobre', tono: 0.2 },
    escribe: { material: 'resina', tono: 0 },
  };

function respuesta(escena: Escena): readonly Solido[] {
  const { mira, respuesta: suya } = escena;
  const bandeja = bandejaDe('tarjeta', null, DERECHA, TARJETA, { ...APARTE.tarjeta, tono: -0.1 });
  if (suya === undefined) return [bandeja];
  const { quien, clase, dice } = suya;
  const [ancho, fondo] = [DERECHA.hasta - DERECHA.desde - 0.3, TARJETA.delante - TARJETA.detras - 0.3];
  const cabe = Math.min(
    ...dice.map((uno) => (ancho - 0.5) / anchoDe(uno, 1)),
    (fondo - 1.8) / (dice.length * 1.2),
  );
  const cuerpo = Math.min(clase === 'escribe' ? 1.8 : 1.3, cabe);
  const tinta = clase === 'avisa' ? 'tinta' : 'claro';
  const medio = 0.7;
  return [
    bandeja,
    caja(
      `respuesta-${clase}`,
      mira,
      [enMedio(DERECHA), TARJETA.alto, (TARJETA.detras + TARJETA.delante) / 2],
      [ancho, 0.35, fondo],
      PLANCHAS[clase].material,
      {
        ...APARTE.tarjeta,
        tono: PLANCHAS[clase].tono,
        impresos: [
          letra(quien, 1.2, [0, 1 - fondo / 2], { letra: 'interfaz', tinta }),
          ...dice.flatMap((renglon, i) =>
            enPalabras(renglon, cuerpo, [0, medio + (i - (dice.length - 1) / 2) * 1.2 * cuerpo], tinta),
          ),
        ],
      },
    ),
  ];
}

/* La fila de delante --------------------------------------------------------------------------------------------------------- */

const SITIO_DE_LA_FILA = { desde: IZQUIERDA.desde, hasta: DERECHA.hasta } as const;
const DELANTE = { z: 6.1, pie: 8, cuerpo: 1.28, delPie: 1.2, aire: 0.35 } as const;
const CIFRA = 1.06;

/** Lo que mide una ficha a lo ancho, contando lo que se lee delante de ella. */
function anchoDeLaFicha(ficha: Ficha): number {
  const { cuerpo, delPie } = DELANTE;
  if ('signo' in ficha) return 1.2;
  if ('nombre' in ficha) return anchoDe(ficha.nombre, 1.5) + 0.9;
  if ('programa' in ficha) return anchoDe(ficha.programa, cuerpo) + 0.8;
  if ('maquina' in ficha) return anchoDe(ficha.maquina, cuerpo) + 0.8;
  if ('cifras' in ficha) return ficha.cifras.length * CIFRA;
  const { pie = ficha.de } = ficha;
  return Math.max(anchoDelTaco(ficha, cuerpo), anchoDe(pie, delPie, DE_LEER) + 0.3);
}

const placa = (
  id: string,
  mira: string,
  texto: string,
  material: Material,
  en: V3,
  ancho: number,
  veces: number,
): Solido =>
  caja(id, mira, en, [ancho, 0.35, 2 * veces], material, {
    ...APARTE.fila,
    impresos: enPalabras(texto, DELANTE.cuerpo * veces, [0, 0]),
  });

/** Una ficha con su centro en `x`, y lo que se lee delante de ella. */
function ponLaFicha(
  { mira }: Escena,
  ficha: Ficha,
  {
    id,
    x,
    ancho,
    veces,
  }: { readonly id: string; readonly x: number; readonly ancho: number; readonly veces: number },
): { readonly solidos: readonly Solido[]; readonly letras: readonly Impreso[] } {
  const y = FILA.alto;
  const en: V3 = [x, y, DELANTE.z];
  const enLaBandeja = (z: number): Impreso['en'] => [
    x - enMedio(SITIO_DE_LA_FILA),
    z - (FILA.detras + FILA.delante) / 2,
  ];
  const debajo = (texto: string): readonly Impreso[] =>
    texto === ''
      ? []
      : [letra(texto, DELANTE.delPie * veces, enLaBandeja(DELANTE.pie), { letra: 'interfaz' })];
  if ('signo' in ficha)
    return { solidos: [], letras: [letra(ficha.signo, 1.7 * veces, enLaBandeja(DELANTE.z))] };
  if ('nombre' in ficha)
    return {
      solidos: [
        tarjeta(
          `${id}/nombre`,
          mira,
          en,
          { renglones: [ficha.nombre], cuerpo: 1.5 * veces, ancho, fondo: 2.2 },
          APARTE.fila,
        ),
      ],
      letras: [],
    };
  if ('programa' in ficha)
    return {
      solidos: [placa(`${id}/programa`, mira, ficha.programa, 'papel', en, ancho, veces)],
      letras: [],
    };
  if ('maquina' in ficha)
    return {
      solidos: [placa(`${id}/maquina`, mira, ficha.maquina, 'aluminio', en, ancho, veces)],
      letras: [],
    };
  if ('cifras' in ficha) {
    const paso = CIFRA * veces;
    const ultima = ficha.cifras.length - 1;
    return {
      solidos: Array.from(ficha.cifras).map((cifra, i) => {
        const seBorra = ficha.borra === true && i === ultima;
        return caja(
          `${id}/cifra-${String(i)}`,
          mira,
          [x + (i - ultima / 2) * paso, y + (seBorra ? 0.5 : 0), DELANTE.z],
          [paso - 0.08, 0.7, 1.9],
          seBorra ? 'plastico' : 'oro',
          {
            ...APARTE.fila,
            luz: ficha.luz === true ? 0.75 : 0,
            impresos: [letra(cifra, 1.35 * veces)],
          },
        );
      }),
      letras: debajo(ficha.pie),
    };
  }
  const { pie = ficha.de } = ficha;
  const cuerpo = DELANTE.cuerpo * veces;
  return {
    solidos: [
      taco(`${id}/taco`, mira, ficha, en, { cuerpo, ancho: anchoDelTaco(ficha, cuerpo) }, APARTE.fila),
    ],
    letras: debajo(pie),
  };
}

function fila(escena: Escena): readonly Solido[] {
  const { fila: fichas, mira } = escena;
  const anchos = fichas.map(anchoDeLaFicha);
  const total = anchos.reduce((suma, uno) => suma + uno, Math.max(0, fichas.length - 1) * DELANTE.aire);
  const veces = Math.min(1, (SITIO_DE_LA_FILA.hasta - SITIO_DE_LA_FILA.desde - 0.8) / total);
  let x = SITIO_DE_LA_FILA.desde + 0.4;
  const puestas = fichas.map((ficha, i) => {
    const ancho = (anchos[i] ?? 0) * veces;
    const centro = x + ancho / 2;
    x += ancho + DELANTE.aire * veces;
    return ponLaFicha(escena, ficha, { id: `fila-${String(i)}`, x: centro, ancho, veces });
  });
  return [
    bandejaDe('fila', mira, SITIO_DE_LA_FILA, FILA, {
      ...APARTE.fila,
      tono: -0.25,
      impresos: puestas.flatMap(({ letras }) => letras),
    }),
    ...puestas.flatMap(({ solidos }) => solidos),
  ];
}

function solidosDe(escena: Escena): readonly Solido[] {
  const { solidos, nombre } = linea(escena);
  return [
    ...contrato(escena),
    ...solidos,
    ...memoria(escena, nombre),
    ...funcion(escena),
    ...respuesta(escena),
    ...fila(escena),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
