/**
 * Las dos mitades del montón de `siete.py`, una frente a otra. Cada objeto es un cajón de tres celdas: la del nombre da
 * al pasillo, y detrás van sus dos referencias. Por el pasillo cruzan las direcciones que quedan escritas en el sitio
 * viejo. Los números salen de copiar de verdad: aquí debajo está el recolector, y cada paso es una foto suya.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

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
  readonly habla?: 'f' | 'libre' | 'mira' | 'esperan' | 'sobra';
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
    cuando(({ memoria }) => memoria[34] === 36, 'f'),
    con(39, 39, 'f'),
  ],
  'la-cola': [con(24, 33, 'libre'), con(27, 36, 'esperan'), con(33, 36, 'mira'), con(39, 39, 'sobra')],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const ANCHO = 2.5;
const FONDO = 1.9;
const PASO = 3.1;
const ALTO = 0.7;
/** De la fila de los nombres, al medio del pasillo. */
const PASILLO = 3.4;

/** Dónde está una celda. En las dos mitades, la del nombre es la que da al pasillo. */
function sitio(celda: number): V3 {
  const vieja = celda < MITAD;
  const [objeto, campo] = [Math.floor((celda % MITAD) / MIDE), celda % MIDE];
  const lejos = PASILLO + campo * (FONDO + 0.08);
  return [(objeto - (CUANTOS - 1) / 2) * PASO, SUELO, vieja ? -lejos : lejos];
}
const encima = (celda: number, corre: V3 = [0, 0, 0]): V3 => {
  const [x, y, z] = sitio(celda);
  return [x + corre[0], y + ALTO + corre[1], z + corre[2]];
};

/** Qué es cada sitio de tres celdas, según cómo va la copia. */
function piezaDe(objeto: number, { memoria, mira, libre }: Estado): string {
  const primera = memoria[objeto];
  if (objeto >= MITAD)
    return objeto < mira ? 'destino/hechas' : objeto < libre ? 'destino/pendientes' : 'destino/libre';
  if (typeof primera === 'number') return 'origen/copiado';
  return primera === 'x' ? 'origen/basura' : 'origen/sin-copiar';
}

const TONOS: Readonly<Record<string, number>> = {
  'origen/copiado': -0.3,
  'origen/basura': -0.55,
  'destino/hechas': -0.35,
};

function cajon(objeto: number, estado: Estado): readonly Solido[] {
  const pieza = piezaDe(objeto, estado);
  const { memoria, habla, mira } = estado;
  const vieja = objeto < MITAD;
  const vacio = pieza === 'destino/libre';
  const esLaF = memoria[objeto] === 'f' || (objeto === 0 && habla === 'f');
  const luz =
    (habla === 'f' && esLaF) ||
    (habla === 'esperan' && pieza === 'destino/pendientes') ||
    (habla === 'mira' && objeto === mira) ||
    (habla === 'sobra' && vacio)
      ? 0.6
      : 0;
  const aparte: V3 = [0, vieja ? 1 : 2.4, 0];
  const turno = vieja ? 0.2 : 0.6;
  const suyas = [0, 1, 2].map((campo): Solido => {
    const celda = objeto + campo;
    const vale = memoria[celda] ?? '·';
    const nota = vieja && campo === 0 && typeof vale === 'number';
    return caja(
      `celda-${String(celda)}`,
      nota ? 'origen/nota' : pieza,
      sitio(celda),
      [ANCHO, vacio ? 0.12 : ALTO, FONDO],
      nota ? 'cobre' : pieza === 'destino/hechas' ? 'aluminio' : 'papel',
      {
        aparte: nota ? [0, 2.4, 0] : aparte,
        turno: nota ? 0.4 : turno,
        tono: nota ? 0 : (TONOS[pieza] ?? 0) + (campo === 0 ? 0.12 : 0),
        luz: nota ? Math.max(luz, 0.3) : luz,
        impresos: vacio
          ? []
          : [{ texto: String(vale), en: [0, 0], cuerpo: campo === 0 ? 1.35 : 1.15, letra: 'codigo' }],
      },
    );
  });
  const [x, y, z] = sitio(objeto + 2);
  return [
    ...suyas,
    caja(
      `direccion-${String(objeto)}`,
      vieja ? 'origen' : 'destino',
      [x, y, z + (vieja ? -1 : 1) * (FONDO / 2 + 0.75)],
      [ANCHO, 0.05, 1.1],
      'carton',
      { impresos: [{ texto: String(objeto), en: [0, 0], cuerpo: 0.95, letra: 'codigo' }] },
    ),
  ];
}

const OBJETOS = Array.from({ length: 2 * CUANTOS }, (_, i) => i * MIDE);

/** Las direcciones escritas en el sitio viejo, las que llevan todavía las copias que esperan y la del que se pierde. */
function direcciones(estado: Estado): readonly Solido[] {
  const { memoria, libre, habla } = estado;
  return OBJETOS.flatMap((objeto): readonly Solido[] => {
    const pieza = piezaDe(objeto, estado);
    const primera = memoria[objeto];
    if (objeto < MITAD) {
      const nota = typeof primera === 'number' ? primera : objeto;
      const basura = pieza === 'origen/basura';
      const senala = memoria[objeto + 1];
      return [
        // Sale del borde del cajón viejo y entra por el borde del nuevo, a ras del suelo del pasillo.
        ...flecha(
          `aviso-${String(objeto)}`,
          'origen/nota',
          encima(objeto, [0, 0, FONDO / 2 - 0.15]),
          encima(nota, [0, 0, 0.15 - FONDO / 2]),
          { tendida: nota !== objeto, arco: 0.5, radio: 0.07 },
          {
            aparte: [0, 2.4, 0],
            turno: 0.4,
            luz: habla === 'f' && objeto === 0 && nota !== objeto ? 1 : 0.25,
          },
        ),
        ...(basura && typeof senala === 'number'
          ? flecha(
              'perdida',
              'origen/basura',
              encima(objeto + 1, [-ANCHO / 2 + 0.2, 0, 0]),
              encima(senala, [ANCHO / 2 - 0.1, 0, -0.6]),
              { arco: 1.2, radio: 0.05, material: 'aluminio' },
              { aparte: [0, 1, 0], turno: 0.2, luz: 0 },
            )
          : []),
      ];
    }
    const lleva = memoria[objeto + 1];
    const vieja = objeto < libre && typeof lleva === 'number' && lleva < MITAD ? lleva : null;
    return flecha(
      `vuelta-${String(objeto)}`,
      'destino/pendientes',
      encima(objeto + 1, [-0.8, 0, -0.5]),
      vieja === null ? encima(objeto + 1, [-0.8, 0, -0.5]) : encima(vieja, [0.8, 0, 0.4]),
      { tendida: vieja !== null, arco: 2.6, radio: 0.05, material: 'aluminio' },
      { aparte: [0, 2.4, 0], turno: 0.6, luz: 0 },
    );
  });
}

/** Una marca es una ficha delante de la mitad nueva, con una varilla que toca la dirección que tiene apuntada. */
function marca(cual: 'mira' | 'donde', donde: number, fila: number, encendida: boolean): readonly Solido[] {
  const [x, , z] = sitio(donde + 2);
  const nombre = cual === 'mira' ? 'mira' : 'libre';
  const lado = cual === 'mira' ? -0.55 : 0.55;
  const mas = { luz: encendida ? 1 : 0.15, aparte: [0, 0.6, 1.2], turno: 0.9 } as const;
  const enZ = z + FONDO / 2 + 2.7 + fila * 2.5;
  return [
    tarjeta(
      `marca-${cual}`,
      `marcas/${cual}`,
      [x, 0, enZ],
      {
        renglones: [`${nombre} ${String(donde)}`],
        cuerpo: 1.15,
        ancho: 6,
        fondo: 1.9,
        grosor: 0.5,
        material: 'cobre',
      },
      mas,
    ),
    caja(
      `varilla-${cual}`,
      `marcas/${cual}`,
      [x + lado, 0.45, (enZ + z + FONDO / 2 + 0.9) / 2],
      [0.22, 0.22, enZ - z - FONDO / 2 - 0.9],
      'cobre',
      mas,
    ),
    {
      id: `punta-${cual}`,
      pieza: `marcas/${cual}`,
      forma: 'esfera',
      en: [x + lado, 0.35, z + FONDO / 2 + 0.9],
      mide: [0.5, 0.5, 0.5],
      material: 'cobre',
      ...mas,
    },
  ];
}

function raices({ lista }: Estado): readonly Solido[] {
  const x = sitio(0)[0] - PASO * 1.75;
  const mas = { aparte: [-1, 0.8, 0], turno: 0 } as const;
  const ficha = tarjeta(
    'lista',
    'raices',
    [x, SUELO, PASILLO],
    { renglones: ['lista', String(lista)], cuerpo: 1.15, ancho: 4.4, fondo: 3.6, grosor: ALTO },
    { ...mas, luz: 0 },
  );
  return [
    bandeja('bandeja-de-las-raices', 'raices', [ficha], { margen: 0.4, grosor: SUELO }),
    ficha,
    ...flecha(
      'de-la-lista',
      'raices',
      [x + 2.1, SUELO + ALTO, PASILLO],
      encima(lista, [-ANCHO / 2 + 0.3, 0, 0]),
      { arco: 0.6, radio: 0.08 },
      { ...mas, luz: 0.25 },
    ),
  ];
}

const cuerpos = (estado: Estado): readonly Solido[] => {
  const cajones = OBJETOS.map((objeto) => cajon(objeto, estado));
  return [
    bandeja('bandeja-vieja', 'origen', cajones.slice(0, CUANTOS).flat(), { margen: 0.5, grosor: SUELO }),
    bandeja('bandeja-nueva', 'destino', cajones.slice(CUANTOS).flat(), { margen: 0.5, grosor: SUELO }),
    ...cajones.flat(),
    ...direcciones(estado),
    ...marca('mira', estado.mira, 0, estado.habla === 'mira' || estado.habla === 'sobra'),
    ...marca('donde', estado.libre, 1, estado.habla === 'libre' || estado.habla === 'sobra'),
    ...raices(estado),
  ];
};

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(cuerpos(REPOSO), { grados: -12, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: cuerpos(estado) });
