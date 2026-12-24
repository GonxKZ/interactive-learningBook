/**
 * El montón de `siete.py` a mitad de una copia. La memoria es una fila de 42 celdas, y aquí está doblada por la mitad:
 * así cada objeto queda enfrente de su copia, y las direcciones que se dejan escritas cruzan el pasillo sin enredarse.
 * Los números salen de copiar de verdad. Aquí debajo está el recolector, y cada paso es una foto suya.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const MIDE = 3;
const CUANTOS = 7;
const MITAD = CUANTOS * MIDE;
type Celda = string | number | null;

export interface Estado {
  readonly memoria: readonly Celda[];
  /** Lo que guarda la variable `lista`. */
  readonly lista: number;
  readonly mira: number;
  readonly libre: number;
  /** De qué se habla, para encenderlo. */
  readonly habla?: 'f' | 'nota' | 'libre' | 'mira' | 'esperan' | 'sobra';
}

/** El orden en que los crea el programa, con sus dos referencias. La de `f` a `a` se pone al final. */
const AL_EMPEZAR: readonly Celda[] = [
  ...['f', 18, null, 'e', 0, null, 'd', 3, null, 'c', 3, null, 'x', 6, null, 'b', 6, 3, 'a', 15, 9],
  ...Array.from({ length: MITAD }, () => null),
];

/** Copia todo lo que se alcanza y saca una foto detrás de cada cosa que escribe. */
function copiando(): readonly Estado[] {
  const memoria = [...AL_EMPEZAR];
  const fotos: Estado[] = [];
  let [lista, mira, libre] = [MITAD - MIDE, MITAD, MITAD];
  const foto = (): void => {
    fotos.push({ memoria: [...memoria], lista, mira, libre });
  };
  const lleva = (viejo: Celda | undefined): number | null => {
    if (typeof viejo !== 'number') return null;
    const primera = memoria[viejo];
    if (typeof primera === 'number') return primera;
    const nuevo = libre;
    memoria.splice(nuevo, MIDE, ...memoria.slice(viejo, viejo + MIDE));
    libre += MIDE;
    foto();
    memoria[viejo] = nuevo;
    foto();
    return nuevo;
  };
  lista = lleva(lista) ?? lista;
  foto();
  while (mira < libre) {
    for (const campo of [mira + 1, mira + 2]) memoria[campo] = lleva(memoria[campo]);
    foto();
    mira += MIDE;
    foto();
  }
  return fotos;
}

const FOTOS = copiando();
const cuando = (vale: (foto: Estado) => boolean, habla?: Estado['habla']): Estado => {
  const foto = FOTOS.find(vale);
  if (foto === undefined) throw new RangeError('La copia no pasa por ahí');
  return { ...foto, ...(habla !== undefined && { habla }) };
};
const con = (mira: number, libre: number, habla?: Estado['habla']): Estado =>
  cuando((foto) => foto.mira === mira && foto.libre === libre, habla);

export const REPOSO: Estado = con(30, 36);

export const estadoDelPaso = pasosDe({
  'un-objeto': [
    con(33, 36, 'f'),
    con(33, 39, 'f'),
    cuando(({ memoria }) => memoria[34] === 36, 'nota'),
    con(39, 39, 'f'),
  ],
  'la-cola': [con(24, 33, 'libre'), con(27, 36, 'esperan'), con(33, 36, 'mira'), con(39, 39, 'sobra')],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const SITIO = 0.1;
const PASO = 3.3;
const ANCHO = 2.6;
const FONDO = 1.6;
const HUECO = 0.08;
const ALTO = 0.62;
/** Medio pasillo, y lo hondo de la tira en la que van las direcciones, que en las dos mitades queda por delante. */
const PASILLO = 1.5;
const TIRA = 1.5;
/** Lo que suben los objetos al despiezar. Debajo se quedan los sitios, que son los que tienen dirección. */
const SUBEN = { aparte: [0, 2.2, 0], turno: 0 } as const;

const PRIMERA = { viejo: -(PASILLO + TIRA + FONDO / 2), nuevo: PASILLO + 0.4 + FONDO / 2 } as const;
const esVieja = (celda: number): boolean => celda < MITAD;
/** Dónde está una celda. La del nombre da al pasillo en las dos mitades, y la fila da la vuelta por la izquierda. */
function sitio(celda: number): V3 {
  const [objeto, campo] = [Math.floor((celda % MITAD) / MIDE), celda % MIDE];
  const lejos = campo * (FONDO + HUECO);
  const x = (objeto - (CUANTOS - 1) / 2) * PASO;
  return esVieja(celda) ? [-x, SUELO + SITIO, PRIMERA.viejo - lejos] : [x, SUELO + SITIO, PRIMERA.nuevo + lejos];
}
const encima = (celda: number, corre: readonly [x: number, z: number]): V3 => {
  const [x, y, z] = sitio(celda);
  return [x + corre[0], y + ALTO, z + corre[1]];
};

/** Qué es cada sitio de tres celdas, según cómo va la copia. */
function piezaDe(objeto: number, { memoria, mira, libre }: Estado): string {
  const primera = memoria[objeto];
  if (objeto >= MITAD)
    return objeto < mira ? 'destino/hechas' : objeto < libre ? 'destino/pendientes' : 'destino/libre';
  if (typeof primera === 'number') return 'origen/copiado';
  return primera === 'x' ? 'origen/basura' : 'origen/sin-copiar';
}

/** Los tres colores del marcado: en blanco lo que nadie ha traído, en gris lo que espera y en negro lo repasado. */
const DE_QUE: Readonly<Record<string, { readonly material: Material; readonly tono: number }>> = {
  'origen/copiado': { material: 'carton', tono: 0.32 },
  'origen/basura': { material: 'papel', tono: 0.1 },
  'origen/sin-copiar': { material: 'papel', tono: 0.1 },
  'destino/pendientes': { material: 'aluminio', tono: 0 },
  'destino/hechas': { material: 'plastico', tono: 0.1 },
};
const NOMBRES = ['a', 'b', 'c', 'd', 'e', 'f', 'x'] as const;
type Nombre = (typeof NOMBRES)[number];
const viejoDe = (nombre: Nombre): number => AL_EMPEZAR.indexOf(nombre);
const nuevoDe = (nombre: Nombre, { memoria }: Estado): number | null => {
  const donde = memoria.indexOf(nombre, MITAD);
  return donde === -1 ? null : donde;
};

const brilla = (nombre: Nombre, objeto: number, { habla, mira }: Estado): boolean =>
  (habla === 'f' && nombre === 'f') ||
  (habla === 'esperan' && objeto >= mira) ||
  (habla === 'mira' && objeto === mira);

/** Un objeto son tres celdas sobre su base: el nombre y las dos referencias. */
function objeto(
  id: string,
  donde: number,
  { pieza, luz, encogido = 1, ...estado }: Estado & { pieza: string; luz: number; encogido?: number },
): readonly Solido[] {
  const { material, tono } = DE_QUE[pieza] ?? { material: 'papel', tono: 0 };
  const [x, y, z] = sitio(donde + 1);
  const oscuro = material === 'plastico';
  return [
    caja(
      id,
      pieza,
      [x, y, z],
      [(ANCHO + 0.16) * encogido, 0.14, (3 * FONDO + 2 * HUECO + 0.16) * encogido],
      material,
      { ...SUBEN, tono: tono - 0.25, luz },
    ),
    ...[0, 1, 2].map((campo): Solido => {
      const celda = donde + campo;
      const vale = estado.memoria[celda] ?? '·';
      const nota = esVieja(celda) && campo === 0 && typeof vale === 'number' && encogido === 1;
      const [cx, cy, cz] = sitio(celda);
      return caja(
        `${id}/${String(campo)}`,
        nota && (estado.habla !== 'nota' || vale === 36) && estado.habla !== 'f' ? 'origen/nota' : pieza,
        [cx, cy + 0.14, cz],
        [ANCHO * encogido, (ALTO - 0.14) * encogido, FONDO * encogido],
        nota ? 'cobre' : material,
        {
          ...SUBEN,
          tono: nota ? 0 : tono,
          luz: nota && estado.habla === 'nota' && vale === 36 ? 0.7 : luz,
          impresos:
            encogido === 1
              ? [
                  letra(String(vale), campo === 0 ? 1.55 : 1.3, [0, 0], {
                    ...(oscuro && { tinta: 'claro' }),
                  }),
                ]
              : [],
        },
      );
    }),
  ];
}

/** El original se queda donde estaba. La copia, mientras no se hace, espera escondida dentro de él. */
function deUno(nombre: Nombre, estado: Estado): readonly Solido[] {
  const [viejo, nuevo] = [viejoDe(nombre), nuevoDe(nombre, estado)];
  const original = piezaDe(viejo, estado);
  const seVe = (donde: number): number => (brilla(nombre, donde, estado) ? 0.55 : 0);
  return [
    ...objeto(`original-${nombre}`, viejo, { ...estado, pieza: original, luz: seVe(viejo) }),
    ...(nombre === 'x'
      ? []
      : objeto(
          `copia-${nombre}`,
          nuevo ?? viejo,
          nuevo === null
            ? { ...estado, pieza: original, luz: 0, encogido: 0.9 }
            : { ...estado, pieza: piezaDe(nuevo, estado), luz: seVe(nuevo) },
        )),
  ];
}

const DE_LADO = 0.95;
const AL_PASILLO = FONDO / 2 - 0.12;

function hilos(estado: Estado): readonly Solido[] {
  const { memoria, libre, habla } = estado;
  const avisos = NOMBRES.flatMap((nombre): readonly Solido[] => {
    const viejo = viejoDe(nombre);
    const nota = memoria[viejo];
    const hay = typeof nota === 'number';
    const sale = encima(viejo, [DE_LADO, AL_PASILLO]);
    const deEsta = habla !== 'f' && (habla !== 'nota' || nombre === 'f');
    return flecha(
      `aviso-${nombre}`,
      deEsta ? 'origen/nota' : 'origen/copiado',
      sale,
      hay ? encima(nota, [DE_LADO, -AL_PASILLO]) : sale,
      { tendida: hay, arco: 0.9, radio: 0.075 },
      { ...SUBEN, luz: habla === 'nota' && nombre === 'f' ? 0.8 : 0 },
    );
  });
  /** Las referencias que llevan todavía las copias que esperan, y la del que se pierde. */
  const viejas = NOMBRES.flatMap((nombre): readonly Solido[] => {
    const suyo = nombre === 'x' ? viejoDe(nombre) : nuevoDe(nombre, estado);
    const lleva = suyo === null ? null : memoria[suyo + 1];
    const espera = suyo !== null && (nombre === 'x' || suyo < libre) && typeof lleva === 'number' && lleva < MITAD;
    const sale = encima((suyo ?? viejoDe(nombre)) + 1, [nombre === 'x' ? DE_LADO : 0.75, 0]);
    const llega = espera
      ? encima(lleva + (nombre === 'x' ? 1 : 0), [-DE_LADO, nombre === 'x' ? 0 : 0.3])
      : sale;
    return flecha(
      `vieja-${nombre}`,
      nombre === 'x' ? 'origen/basura' : 'destino/pendientes',
      sale,
      llega,
      { tendida: espera, arco: nombre === 'x' ? 2 : 2.6, radio: 0.055, material: 'aluminio' },
      { ...SUBEN, luz: 0 },
    );
  });
  return [...avisos, ...viejas];
}

/** La mitad de la fila: su bandeja, con las direcciones por delante, y el codo por el que sigue en la otra mitad. */
function mitad(cual: 'viejo' | 'nuevo', { libre, habla }: Estado): readonly Solido[] {
  const pieza = cual === 'viejo' ? 'origen' : 'destino';
  const primera = cual === 'viejo' ? 0 : MITAD;
  const suyos = Array.from({ length: CUANTOS }, (_, i) => primera + i * MIDE);
  const sitios = suyos.map((donde): Solido => {
    const [x, , z] = sitio(donde + 1);
    const vacio = donde >= libre;
    return caja(
      `sitio-${String(donde)}`,
      vacio ? 'destino/libre' : pieza,
      [x, SUELO, z],
      [ANCHO + 0.34, SITIO, 3 * FONDO + 2 * HUECO + 0.34],
      vacio ? 'papel' : 'carton',
      { tono: vacio ? 0.1 : -0.18, luz: vacio && habla === 'sobra' ? 0.6 : 0 },
    );
  });
  const [ancho, fondo] = [CUANTOS * PASO + 0.5, 3 * FONDO + 2 * HUECO + TIRA + 0.55];
  const z = cual === 'viejo' ? -(PASILLO + fondo / 2) : PASILLO + fondo / 2;
  const enLaTira = z + fondo / 2 - TIRA / 2 - 0.02;
  return [
    caja(`bandeja-${cual}`, pieza, [0, 0, z], [ancho, SUELO, fondo], 'carton', {
      impresos: suyos.map((donde) => {
        const [x] = sitio(donde);
        return letra(String(donde), 1.15, [x - (cual === 'viejo' ? 0.4 : 0), enLaTira - z]);
      }),
    }),
    caja(
      `codo-${cual}`,
      pieza,
      [-ancho / 2 - 0.6, 0, cual === 'viejo' ? -PASILLO / 2 - 1.5 : PASILLO / 2 + 1.5],
      [1.2, SUELO, PASILLO + 3],
      'carton',
    ),
    ...sitios,
  ];
}

/** Un separador entre dos sitios, con su pestaña: `mira` cuelga hacia lo ya repasado, y `libre`, hacia lo vacío. */
function marca(cual: 'mira' | 'donde', donde: number, encendida: boolean): readonly Solido[] {
  const lado = cual === 'mira' ? -1 : 1;
  const x = sitio(donde)[0] - PASO / 2 + lado * 0.1;
  const [detras, delante] = [PASILLO + 0.15, PASILLO + 3 * FONDO + 2 * HUECO + TIRA + 0.55];
  const mas = { luz: encendida ? 0.9 : 0, aparte: [0, 0, 1.1], turno: 1 } as const;
  const ancho = 6.1;
  const ficha = delante + 0.55 + 1.9 / 2;
  return [
    caja(
      `separador-${cual}`,
      `marcas/${cual}`,
      [x, SUELO, (detras + delante) / 2],
      [0.16, 1.25, delante - detras],
      'cobre',
      mas,
    ),
    caja(
      `pie-${cual}`,
      `marcas/${cual}`,
      [x, 0, (delante + 0.01 + ficha + 0.95) / 2],
      [0.16, 0.5, ficha + 0.95 - delante - 0.01],
      'cobre',
      mas,
    ),
    tarjeta(
      `marca-${cual}`,
      `marcas/${cual}`,
      [x + lado * (ancho / 2 + 0.08), 0, ficha],
      {
        renglones: [`${cual === 'mira' ? 'mira' : 'libre'} ${String(donde)}`],
        cuerpo: 1.3,
        ancho,
        fondo: 1.9,
        grosor: 0.5,
        material: 'cobre',
      },
      mas,
    ),
  ];
}

function raices({ lista }: Estado): readonly Solido[] {
  const [x, , z] = [-(CUANTOS * PASO) / 2 - 5.2, 0, PRIMERA.nuevo + 0.6];
  const ficha = tarjeta(
    'lista',
    'raices',
    [x, SUELO, z],
    { renglones: ['lista', String(lista)], cuerpo: 1.4, ancho: 5, fondo: 4.2, grosor: ALTO },
    SUBEN,
  );
  return [
    bandeja('bandeja-de-las-raices', 'raices', [ficha], { margen: 0.35, grosor: SUELO }),
    ficha,
    ...flecha(
      'de-la-lista',
      'raices',
      [x + 2.35, SUELO + ALTO, PRIMERA.nuevo],
      encima(lista, [-ANCHO / 2 + 0.25, 0]),
      { arco: 1, radio: 0.075 },
      { ...SUBEN, luz: 0 },
    ),
  ];
}

const cuerpos = (estado: Estado): readonly Solido[] => [
  ...mitad('viejo', estado),
  ...mitad('nuevo', estado),
  ...NOMBRES.flatMap((nombre) => deUno(nombre, estado)),
  ...hilos(estado),
  ...marca('mira', estado.mira, estado.habla === 'mira' || estado.habla === 'sobra'),
  ...marca('donde', estado.libre, estado.habla === 'libre' || estado.habla === 'sobra'),
  ...raices(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(cuerpos(REPOSO), { grados: -10, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: cuerpos(estado) });
