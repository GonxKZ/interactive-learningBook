/**
 * El montón de `siete.py` a mitad de una copia. La memoria es una fila de 42 celdas, y aquí está doblada por la mitad:
 * así cada objeto queda enfrente de su copia, y las direcciones que se dejan escritas cruzan el pasillo sin enredarse.
 * Los números salen de copiar de verdad. Aquí debajo está el recolector, y cada paso es una foto suya.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  conCamara,
  flecha,
  letra,
  medidaDe,
  pasosDe,
  tarjeta,
  type Mas,
} from '#dominio/montaje/formas.ts';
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
  return esVieja(celda)
    ? [-x, SUELO + SITIO, PRIMERA.viejo - lejos]
    : [x, SUELO + SITIO, PRIMERA.nuevo + lejos];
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
  'destino/pendientes': { material: 'oxido', tono: -0.82 },
  'destino/hechas': { material: 'resina', tono: 0.1 },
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

/** Lo que se levantan las chapas hacia quien lee. Tumbado, el cobre refleja el cielo en unos sitios sí y en otros no. */
const EN_PIE = 74;
/** Una chapa de cobre de pie, con un letrero. `en` es el centro de su canto de abajo. */
function chapa(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  [ancho, alto]: readonly [number, number],
  letrero: { readonly texto: string; readonly cuerpo: number },
  mas: Mas,
): Solido {
  const giro = (EN_PIE * Math.PI) / 180;
  return caja(
    id,
    pieza,
    [x, y + (alto / 2) * Math.sin(giro), z - (alto / 2) * Math.cos(giro)],
    [ancho, 0.2, alto],
    'cobre',
    {
      giro: [EN_PIE, 0, 0],
      // Oscuro, para que el brillo de lo que se enciende al lado no cambie la tinta de unas sí y de otras no.
      tono: -0.45,
      impresos: [letra(letrero.texto, letrero.cuerpo, [0, 0], { tinta: 'claro' })],
      ...mas,
    },
  );
}

/** Dónde se apoya la nota: en el canto de delante de la celda del nombre, que es la que deja de verse. */
const piesDeLaNota = (nombre: Nombre): V3 => {
  const [x, y, z] = sitio(viejoDe(nombre));
  return [x, y + ALTO, z + FONDO / 2 - 0.05];
};
/** La dirección nueva, escrita donde estaba el nombre. Hasta entonces, la chapa espera tumbada dentro de la celda. */
function nota(nombre: Nombre, estado: Estado): readonly Solido[] {
  const { habla, memoria } = estado;
  const viejo = viejoDe(nombre);
  const nueva = memoria[viejo];
  const id = `nota-${nombre}`;
  if (typeof nueva !== 'number') {
    const [x, y, z] = sitio(viejo);
    return [caja(id, piezaDe(viejo, estado), [x, y + 0.2, z], [ANCHO * 0.9, 0.2, 1.3], 'cobre', SUBEN)];
  }
  const suya = habla === undefined || habla === 'nota' ? habla !== 'nota' || nombre === 'f' : habla !== 'f';
  return [
    chapa(
      id,
      suya ? 'origen/nota' : 'origen/copiado',
      piesDeLaNota(nombre),
      [ANCHO, 1.25],
      { texto: String(nueva), cuerpo: 1.35 },
      { ...SUBEN, luz: habla === 'nota' && nombre === 'f' ? 0.8 : 0 },
    ),
  ];
}

/** Un objeto son tres celdas sobre su base: el nombre y las dos referencias. */
function objeto(
  id: string,
  donde: number,
  { pieza, luz, encogido = 1, ...estado }: Estado & { pieza: string; luz: number; encogido?: number },
): readonly Solido[] {
  const { material, tono } = DE_QUE[pieza] ?? { material: 'papel', tono: 0 };
  const [x, y, z] = sitio(donde + 1);
  const oscuro = material === 'resina';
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
      const debajoDeLaNota = campo === 0 && typeof vale === 'number';
      const [cx, cy, cz] = sitio(celda);
      return caja(
        `${id}/${String(campo)}`,
        pieza,
        [cx, cy + 0.14, cz],
        [ANCHO * encogido, (ALTO - 0.14) * encogido, FONDO * encogido],
        material,
        {
          ...SUBEN,
          tono,
          luz,
          impresos:
            encogido === 1 && !debajoDeLaNota
              ? [letra(String(vale), campo === 0 ? 1.55 : 1.3, [0, 0], oscuro ? { tinta: 'claro' } : {})]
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
      : [
          ...nota(nombre, estado),
          ...objeto(
            `copia-${nombre}`,
            nuevo ?? viejo,
            nuevo === null
              ? { ...estado, pieza: original, luz: 0, encogido: 0.9 }
              : { ...estado, pieza: piezaDe(nuevo, estado), luz: seVe(nuevo) },
          ),
        ]),
  ];
}

const DE_LADO = 0.95;
const AL_PASILLO = FONDO / 2 - 0.12;
/** El borde de las bandejas que da al pasillo, y el de detrás de la vieja. */
const AL_BORDE = PASILLO + 0.14;
const POR_DETRAS = PRIMERA.viejo - 2 * (FONDO + HUECO) - FONDO / 2 - 0.35;
/** Lo que se corren hacia la derecha los números de la vieja, para dejar sitio a los hilos que bajan. */
const NUMERO = 0.45;

function hilos(estado: Estado): readonly Solido[] {
  const { memoria, libre, habla } = estado;
  const avisos = NOMBRES.flatMap((nombre): readonly Solido[] => {
    const viejo = viejoDe(nombre);
    const nueva = memoria[viejo];
    const hay = typeof nueva === 'number';
    const [x, y, z] = piesDeLaNota(nombre);
    const sale: V3 = [x - DE_LADO, y + 0.1, z + 0.24];
    const deEsta = habla !== 'f' && (habla !== 'nota' || nombre === 'f');
    return flecha(
      `aviso-${nombre}`,
      deEsta ? 'origen/nota' : 'origen/copiado',
      sale,
      hay ? encima(nueva, [sitio(nueva)[0] < sitio(viejo)[0] ? DE_LADO : -DE_LADO, -AL_PASILLO]) : sale,
      { tendida: hay, arco: 0.7, radio: 0.075 },
      { ...SUBEN, luz: habla === 'nota' && nombre === 'f' ? 0.8 : 0 },
    );
  });
  /**
   * Las referencias que llevan todavía las copias que esperan. Salen de detrás de la copia y acaban en el número de la
   * dirección, así que solo cruzan el pasillo. La del que se pierde va por el otro lado, por detrás de su fila.
   */
  const viejas = NOMBRES.flatMap((nombre): readonly Solido[] => {
    const suyo = nombre === 'x' ? viejoDe(nombre) : nuevoDe(nombre, estado);
    const lleva = suyo === null ? null : memoria[suyo + 1];
    const espera =
      suyo !== null && (nombre === 'x' || suyo < libre) && typeof lleva === 'number' && lleva < MITAD;
    const [x] = sitio(suyo ?? viejoDe(nombre));
    const sale: V3 = [x, SUELO, nombre === 'x' ? POR_DETRAS : (suyo === null ? -1 : 1) * AL_BORDE];
    const [hasta] = espera ? sitio(lleva) : [x];
    return flecha(
      `vieja-${nombre}`,
      nombre === 'x' ? 'origen/basura' : 'destino/pendientes',
      sale,
      nombre === 'x' ? [hasta, SUELO, POR_DETRAS] : [hasta + NUMERO, SUELO + 0.05, -AL_BORDE],
      { tendida: espera, arco: nombre === 'x' ? 2 : 0.6, radio: 0.06, material: 'aluminio' },
      { luz: 0 },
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
  const enLaTira = z + fondo / 2 - TIRA / 2 + 0.16;
  return [
    caja(`bandeja-${cual}`, pieza, [0, 0, z], [ancho, SUELO, fondo], 'carton', {
      impresos: suyos.map((donde) => {
        const [x] = sitio(donde);
        return letra(String(donde), 1.15, [x + (cual === 'viejo' ? NUMERO : 0), enLaTira - z]);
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

/** El borde de delante de la bandeja nueva. */
const DELANTE = PASILLO + 3 * FONDO + 2 * HUECO + TIRA + 0.55;

/** Un separador entre dos sitios, con su letrero: el de `mira` cae del lado de lo ya repasado, y el de `libre`, del vacío. */
function marca(cual: 'mira' | 'donde', donde: number, encendida: boolean): readonly Solido[] {
  const lado = cual === 'mira' ? -1 : 1;
  const x = sitio(donde)[0] - PASO / 2 + lado * 0.1;
  const detras = PASILLO + 0.15;
  const mas = { luz: encendida ? 0.9 : 0, aparte: [0, 0, 1.1], turno: 1 } as const;
  const letrero = { texto: `${cual === 'mira' ? 'mira' : 'libre'} ${String(donde)}`, cuerpo: 1.3 };
  const [ancho, alto] = medidaDe({ renglones: [letrero.texto], cuerpo: letrero.cuerpo });
  // Más cerca de la bandeja, los letreros taparían las direcciones.
  const canto = DELANTE + 2.1;
  return [
    caja(
      `separador-${cual}`,
      `marcas/${cual}`,
      [x, SUELO, (detras + DELANTE) / 2],
      [0.16, 1.25, DELANTE - detras],
      'cobre',
      mas,
    ),
    caja(
      `pie-${cual}`,
      `marcas/${cual}`,
      [x, 0, (DELANTE + 0.01 + canto + 0.1) / 2],
      [0.16, 0.5, canto + 0.1 - DELANTE - 0.01],
      'cobre',
      mas,
    ),
    chapa(
      `marca-${cual}`,
      `marcas/${cual}`,
      [x + lado * (ancho / 2 + 0.08), 0, canto],
      [ancho, alto],
      letrero,
      mas,
    ),
  ];
}

/** Por donde corren las dos marcas, delante del sitio nuevo. */
const carril = caja('carril', 'marcas', [0, 0, DELANTE + 0.36], [CUANTOS * PASO + 0.5, 0.2, 0.26], 'cobre', {
  tono: -0.25,
  aparte: [0, 0, 1.1],
  turno: 1,
});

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
  carril,
  ...raices(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(cuerpos(REPOSO), { grados: -10, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: cuerpos(estado) });
