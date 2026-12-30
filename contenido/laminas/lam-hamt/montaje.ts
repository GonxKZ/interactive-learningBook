/**
 * El árbol de las palabras, en una grada. Arriba, la máquina que saca el hash de una palabra y sus 32 bits en grupos de
 * cinco. Cada nodo es una tabla en cuesta con su mapa, un bit por rama, y debajo los huecos, uno por cada bit levantado.
 * De un hueco sale un hilo de cobre, que es una dirección, y llega a una pareja o a otro nodo.
 *
 * A la raíz de ahora los hilos le salen hacia delante, y a la de antes, hacia atrás. En medio quedan las parejas, y las que
 * tienen un hilo por cada lado son de las dos versiones. En verde va lo que se ha hecho para la de ahora.
 */
import { conCamara, flecha, flechaConCodos, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { esFila, esNodo, esPareja, gruposDe, GRUPOS, POR_GRUPO, RAMAS, unosDe } from './arbol.ts';
import type { Hueco, Nodo } from './arbol.ts';
import {
  alLado,
  APOYO,
  BIT,
  CLARO,
  CUERPO,
  DE_LA_FILA,
  enCuesta,
  enElBit,
  enElHueco,
  enLaFila,
  escrito,
  FICHA,
  HUECO,
  idDe,
  laGrada,
  loQueMide,
  loQueSeAparta,
  MITAD,
  PASILLO,
  primero,
  PUESTOS,
  punto,
  repartir,
  TABLA,
  vanJuntos,
} from './sitios.ts';
import type { EnLaTabla, Ficha, Puesto, Reparto } from './sitios.ts';
import { CUATRO, FUNCIONES, IGUALES, REPOSO } from './situaciones.ts';
import type { Estado, Sitio } from './situaciones.ts';

export { estadoDelPaso, REPOSO } from './situaciones.ts';
export type { Estado } from './situaciones.ts';

/** Si algo está encendido: basta con que se nombre el principio de su `id`. */
const luzDe =
  ({ luce }: Estado) =>
  (id: string): number =>
    luce.some((una) => id === una || id.startsWith(`${una}/`)) ? 1 : 0;
type Luz = ReturnType<typeof luzDe>;
/** Una tabla entera encendida taparía con su luz lo que lleva encima. */
const DE_TABLA = 0.35;

/* ---- Las parejas ---- */

interface DePareja {
  readonly pieza: string;
  readonly pie: V3;
  readonly nueva: boolean;
  /** Lo que sobresale de la tabla en la que va, si va en una. */
  readonly sale?: number;
}
/** La clave en papel y, pegado a ella, su valor. */
function laPareja(
  { pareja, clave, valor, seLee }: Ficha,
  { pieza, pie, nueva, sale = 0 }: DePareja,
  luz: Luz,
): readonly Solido[] {
  const id = idDe(pareja);
  const ficha = (cual: string, corre: number, ancho: number, material: Material, que: Mas): Solido =>
    enCuesta(
      `${id}/${cual}`,
      pieza,
      pie,
      [corre, FICHA.alto / 2, sale],
      [ancho, FICHA.grueso, FICHA.alto],
      material,
      { luz: luz(id), ...que },
    );
  return [
    ficha(
      'clave',
      -valor / 2,
      clave - 0.04,
      nueva ? 'laca' : 'papel',
      seLee ? escrito(pareja.clave, nueva ? CLARO : {}) : {},
    ),
    ...(valor === 0 ? [] : [ficha('valor', clave / 2, valor, 'resina', escrito(String(pareja.vale), CLARO))]),
  ];
}

/* ---- La máquina y los 32 bits ---- */

const DEL_HASH: V3 = [0, 6.6, -11];
const MAQUINA = { ancho: 8, centro: -MITAD + 4.1 } as const;
/** Los dos primeros grupos llevan escritas sus cifras. Los demás casi nunca se miran, y van apretados. */
const CON_CIFRAS = 2;
const anchoDelBit = (grupo: number): number => (grupo < CON_CIFRAS ? 0.86 : 0.425);
const bitsDe = (grupo: number): number => (grupo === GRUPOS - 1 ? 32 % POR_GRUPO : POR_GRUPO);
const loQueOcupa = (grupo: number): number => bitsDe(grupo) * anchoDelBit(grupo);
/** El borde derecho de un grupo. El primero es el de más a la derecha. */
const acabaEn = (grupo: number): number =>
  grupo === 0 ? MITAD - 0.1 : acabaEn(grupo - 1) - loQueOcupa(grupo - 1) - 0.4;
const DEL_GRUPO = ['primeros', 'segundos'] as const;

function elHash({ palabra, funcion, leidos }: Estado, luz: Luz): readonly Solido[] {
  const ultimo = GRUPOS - 1;
  const desde = acabaEn(ultimo) - loQueOcupa(ultimo) - 0.2;
  return [
    enCuesta('maquina', 'hash', DEL_HASH, [MAQUINA.centro, 1.5, 0], [MAQUINA.ancho, 0.9, 3], 'plastico', {
      luz: luz('maquina') * DE_TABLA,
      impresos: [letra(funcion, CUERPO, [0, 0.68], CLARO)],
    }),
    enCuesta('tira', 'hash', DEL_HASH, [(desde + MITAD) / 2, 1.5, 0], [MITAD - desde, TABLA, 3], 'plastico'),
    ...gruposDe(FUNCIONES[funcion](palabra)).flatMap((vale, grupo): readonly Solido[] => {
      const [pieza, id] = [DEL_GRUPO[grupo] ?? 'hash', `grupo/${String(grupo)}`];
      const [bit, leido] = [anchoDelBit(grupo), grupo < leidos];
      return [
        ...Array.from({ length: bitsDe(grupo) }, (_, i) => {
          const uno = ((vale >>> i) & 1) === 1;
          return enCuesta(
            `${id}/bit/${String(i)}`,
            pieza,
            DEL_HASH,
            [acabaEn(grupo) - (i + 0.5) * bit, 2.1, TABLA],
            [bit - 0.06, uno ? 0.5 : 0.16, 1.3],
            uno ? 'oro' : 'papel',
            { luz: luz(id), ...(grupo < CON_CIFRAS && escrito(uno ? '1' : '0')) },
          );
        }),
        // Hasta que se lee, el número espera dentro de la tabla.
        enCuesta(
          `${id}/numero`,
          pieza,
          DEL_HASH,
          [acabaEn(grupo) - loQueOcupa(grupo) / 2, 0.75, leido ? TABLA : -0.2],
          [vale < 10 ? 1.1 : 1.75, FICHA.grueso, FICHA.alto],
          'oro',
          { luz: luz(`${id}/numero`), ...(leido && escrito(String(vale))) },
        ),
      ];
    }),
  ];
}

/* ---- Los nodos ---- */

const HILO = { radio: 0.1, arco: 0.5 } as const;
const PIEZAS: Readonly<Record<Sitio, readonly [suya: string, delMapa: string]>> = {
  ahora: ['raiz', 'mapa'],
  antes: ['antes', 'antes'],
  hijo: ['hijo', 'hijo'],
  nieto: ['hijo', 'hijo'],
};

interface DeNodo {
  readonly cual: Sitio;
  readonly nodo: Nodo;
  readonly nuevo: boolean;
  readonly mira: Estado['mira'];
}
function elNodo({ cual, nodo, nuevo, mira }: DeNodo, reparto: Reparto, luz: Luz): readonly Solido[] {
  const puesto = cual === 'antes' ? reparto.antes : PUESTOS[cual];
  const { pie, ancho, largo, bit, filas } = puesto;
  const [pieza, delMapa] = PIEZAS[cual];
  const unos = unosDe(nodo.mapa);
  const cuantos = nodo.huecos.length;
  const juntos = vanJuntos(cuantos);
  return [
    enCuesta(
      `${cual}/tabla`,
      pieza,
      pie,
      [0, largo / 2, 0],
      [ancho, TABLA, largo],
      nuevo ? 'laca' : 'plastico',
      {
        luz: luz(`${cual}/tabla`) * DE_TABLA,
      },
    ),
    ...Array.from({ length: RAMAS }, (_, i) => {
      const hay = unos.includes(i);
      return enCuesta(
        `${cual}/bit/${String(i)}`,
        delMapa,
        pie,
        [enElBit(puesto, i), filas.bits, TABLA],
        [bit * 0.86, hay ? 0.5 : 0.14, 0.85],
        hay ? 'oro' : 'papel',
        { luz: luz(`${cual}/bit/${String(i)}`) },
      );
    }),
    ...(filas.numeros === null || juntos ? [] : losNumeros(cual, unos, puesto, filas.numeros, luz)),
    ...(mira?.en === cual ? laRegla(cual, mira, puesto, luz) : []),
    ...nodo.huecos.flatMap((hueco, i): readonly Solido[] => {
      const id = `${cual}/hueco/${String(i)}`;
      const x = enElHueco(puesto, i, cuantos);
      return [
        enCuesta(
          id,
          pieza,
          pie,
          [x, filas.huecos, TABLA],
          [(juntos ? BIT : HUECO) - 0.12, 0.35, FICHA.alto],
          'cobre',
          { luz: luz(id), ...(!juntos && escrito(String(i), CLARO)) },
        ),
        ...elHilo({ id, pieza, cual, hueco, x }, puesto, reparto, luz),
      ];
    }),
  ];
}

/** El número de cada rama que existe, debajo de su bit. */
const losNumeros = (
  cual: Sitio,
  unos: readonly number[],
  puesto: Puesto,
  sube: number,
  luz: Luz,
): readonly Solido[] =>
  unos.map((rama) => {
    const id = `${cual}/bit/${String(rama)}`;
    return enCuesta(
      `${id}/numero`,
      PIEZAS[cual][1],
      puesto.pie,
      [enElBit(puesto, rama), sube, TABLA],
      [rama < 10 ? 1.1 : 1.7, FICHA.grueso, FICHA.alto],
      'oro',
      { luz: luz(id), ...escrito(String(rama)) },
    );
  });

/** El cursor, encima del bit que se mira, y la regla que sale de él y tapa los que quedan a su derecha. */
function laRegla(
  cual: Sitio,
  { rama, cuenta }: NonNullable<Estado['mira']>,
  puesto: Puesto,
  luz: Luz,
): readonly Solido[] {
  const { pie, bit, acaba, filas } = puesto;
  const [x, sube, pieza] = [enElBit(puesto, rama), filas.bits + 0.6, PIEZAS[cual][1]];
  const largo = cuenta ? acaba - x - bit / 2 : 0;
  return [
    enCuesta(`${cual}/mira`, pieza, pie, [x, sube, TABLA], [bit + 0.1, 0.55, 0.34], 'estaño', {
      luz: luz(`${cual}/mira`),
    }),
    ...(largo > 0
      ? [
          enCuesta(
            `${cual}/regla`,
            pieza,
            pie,
            [acaba - largo / 2, sube, TABLA],
            [largo, 0.2, 0.24],
            'estaño',
            { luz: luz(`${cual}/regla`) },
          ),
        ]
      : []),
  ];
}

interface DeHilo {
  readonly id: string;
  readonly pieza: string;
  readonly cual: Sitio;
  readonly hueco: Hueco;
  /** Lo que se corre su hueco. */
  readonly x: number;
}
/** De un hueco a lo que señala. De la raíz de antes salen hacia atrás, y de los demás nodos, hacia delante. */
function elHilo(
  { id, pieza, cual, hueco, x }: DeHilo,
  { pie, filas }: Puesto,
  { hijo, pies }: Reparto,
  luz: Luz,
): readonly Solido[] {
  const mas: Mas = { luz: luz(id), aparte: loQueSeAparta(pieza) };
  const deAntes = cual === 'antes';
  const de = punto(pie, [x, filas.huecos + (deAntes ? 0.5 : -0.5), TABLA + 0.35]);
  const derecho = (a: V3): readonly Solido[] => flecha(`${id}/hilo`, pieza, de, a, HILO, mas);
  const porAqui = (...puntos: readonly V3[]): readonly Solido[] =>
    flechaConCodos(`${id}/hilo`, pieza, [de, ...puntos], HILO, mas);

  if (esFila(hueco)) return derecho(punto(DE_LA_FILA.enElArbol, [0, DE_LA_FILA.largo - 0.1, TABLA]));
  if (esNodo(hueco)) {
    const suyo = hueco === hijo ? PUESTOS.hijo : PUESTOS.nieto;
    const alBorde = (lado: -1 | 1, sube: number): V3 =>
      punto(suyo.pie, [(lado * suyo.ancho) / 2, sube, TABLA]);
    if (hueco !== hijo)
      return porAqui(
        punto(pie, [x, -0.05, TABLA + 0.2]),
        punto(pie, [5.9, -0.05, TABLA + 0.2]),
        alBorde(-1, 0.9),
      );
    return deAntes
      ? porAqui([PASILLO + 0.2, de[1], de[2] + 0.1], alBorde(1, 1.6))
      : derecho(punto(suyo.pie, [4, suyo.largo - 0.1, TABLA]));
  }
  const [, suyo] = pies.get(idDe(hueco)) ?? [];
  if (suyo === undefined) throw new RangeError(`«${id}» lleva a una pareja que no está en la mesa`);
  // A lo que está al lado del nodo de abajo se llega dando la vuelta: por el pasillo y por delante.
  if (suyo[2] === APOYO.abajo.z && (deAntes || cual === 'ahora')) {
    const llega = punto(suyo, [0, 0, 0.15]);
    const delante = llega[2] + 0.35;
    return porAqui(
      [PASILLO, deAntes ? de[1] - 0.2 : 4.3, deAntes ? de[2] + 0.4 : -7.3],
      [PASILLO, 1.15, delante],
      [llega[0], 1.15, delante],
      llega,
    );
  }
  return derecho(punto(suyo, [0, deAntes ? 0.05 : FICHA.alto - 0.1, FICHA.grueso]));
}

/** Los dos nombres. Si las dos versiones son el mismo árbol, van juntos. */
function losNombres({ antes, ahora, falta, soltada }: Estado, reparto: Reparto, luz: Luz): readonly Solido[] {
  const placa = (dice: 'antes' | 'ahora', pie: V3, en: EnLaTabla): Solido =>
    enCuesta(
      `${dice}/nombre`,
      PIEZAS[dice][0],
      pie,
      en,
      [loQueMide(dice), FICHA.grueso, FICHA.alto],
      'papel',
      { luz: luz(`${dice}/nombre`), ...escrito(dice) },
    );
  const enLaDeAhora = -MITAD + 0.2 + loQueMide('ahora') / 2;
  return [
    ...(falta.includes('raiz') ? [] : [placa('ahora', PUESTOS.ahora.pie, [enLaDeAhora, 0.85, TABLA])]),
    ...(antes === null || soltada
      ? []
      : [
          antes === ahora
            ? placa('antes', PUESTOS.ahora.pie, [enLaDeAhora, 2.3, TABLA])
            : placa('antes', reparto.antes.pie, [-8 + loQueMide('antes') / 2, 0.85, TABLA]),
        ]),
  ];
}

/* ---- Las otras dos clases de nodo ---- */

/** La de las que tienen el mismo hash: delante, como muestra, o en su sitio del árbol. */
function laFila({ fila }: Reparto, luz: Luz): readonly Solido[] {
  const suya = fila ?? primero([IGUALES], esFila);
  if (suya === null) return [];
  const pie = fila === null ? DE_LA_FILA.delante : DE_LA_FILA.enElArbol;
  const { fichas, equis, ancho } = enLaFila(suya);
  return [
    enCuesta(
      'iguales/tabla',
      'iguales',
      pie,
      [0, DE_LA_FILA.largo / 2, 0],
      [ancho, TABLA, DE_LA_FILA.largo],
      'plastico',
      { luz: luz('iguales/tabla') * DE_TABLA },
    ),
    ...fichas.flatMap((una, i) =>
      laPareja(
        una,
        { pieza: 'iguales', pie: punto(pie, [equis[i] ?? 0, 0.22, 0]), nueva: false, sale: TABLA },
        luz,
      ),
    ),
  ];
}

/** El de los treinta y dos huecos. En el papel lleva las cuatro ramas de la raíz de antes. */
function elCompleto(
  { antes, ahora, falta, completa }: Estado,
  { pies }: Reparto,
  luz: Luz,
): readonly Solido[] {
  const deRaiz = completa && !falta.includes('raiz');
  const nuevo = deRaiz && antes !== null;
  const { mapa, huecos } = deRaiz ? ahora : CUATRO;
  const paso = deRaiz ? BIT : 0.29;
  const pie: V3 = deRaiz ? PUESTOS.ahora.pie : [-9.6, APOYO.delante.y, APOYO.delante.z];
  const [ancho, largo, acaba, sube] = deRaiz
    ? [2 * MITAD, 1.9, PUESTOS.ahora.acaba, 0.95]
    : [9.5, 1.75, 4.64, 0.875];
  const x = (rama: number): number => acaba - (rama + 0.5) * paso;
  return [
    enCuesta(
      'completo/tabla',
      'completo',
      pie,
      [0, largo / 2, 0],
      [ancho, TABLA, largo],
      nuevo ? 'laca' : 'plastico',
      { luz: luz('completo/tabla') * DE_TABLA },
    ),
    ...Array.from({ length: RAMAS }, (_, rama) => {
      const [hay, id] = [unosDe(mapa).includes(rama), `completo/hueco/${String(rama)}`];
      return enCuesta(
        id,
        'completo',
        pie,
        [x(rama), sube, TABLA],
        [paso * 0.84, hay ? 0.5 : 0.12, 1.3],
        hay ? 'cobre' : 'papel',
        { luz: luz(id) },
      );
    }),
    ...(deRaiz
      ? huecos.filter(esPareja).flatMap((una, rama): readonly Solido[] => {
          // Con el nodo completo, cada pareja que estaba en la raíz pasa a un nodo propio.
          const [, suyo] = pies.get(idDe(una)) ?? [];
          if (suyo === undefined) throw new RangeError(`La pareja de «${una.clave}» no está en la mesa`);
          const id = `completo/nodo/${String(rama)}`;
          const debajo: V3 = [x(rama), suyo[1], suyo[2]];
          return [
            enCuesta(id, 'completo', debajo, [0, 1.65, 0], [0.62, 0.35, 0.55], nuevo ? 'laca' : 'plastico', {
              luz: luz(id),
            }),
            ...flecha(
              `${id}/hilo`,
              'completo',
              punto(pie, [x(rama), 0.45, TABLA + 0.5]),
              punto(debajo, [0, 1.75, 0.35]),
              { radio: 0.07, arco: 0.35 },
              { luz: luz(id), aparte: loQueSeAparta('completo') },
            ),
          ];
        })
      : []),
  ];
}

/* ---- La palabra ---- */

/** Está en la máquina. Para compararla baja junto a la clave: debajo o, si la clave está en el escalón de abajo, al lado. */
function laPalabra({ palabra, compara }: Estado, { nieto, fila, pies }: Reparto, luz: Luz): Solido {
  const ancho = loQueMide(palabra);
  const debajoDe = (x: number): V3 => [x, APOYO.abajo.y, -3.3];
  const junto = (clave: string): V3 => {
    const enFila = fila?.iguales.findIndex((una) => una.clave === clave) ?? -1;
    if (fila !== null && enFila >= 0) return debajoDe(enLaFila(fila).equis[enFila] ?? 0);
    const suya = [...pies.values()].find(([{ pareja }]) => pareja.clave === clave);
    if (suya === undefined) throw new RangeError(`No está la clave «${clave}» para compararla`);
    const [ficha, [x, y, z]] = suya;
    if (z === APOYO.parejas.z) return debajoDe(x);
    const lado = nieto?.huecos.includes(ficha.pareja) === true ? -1 : 1;
    return [x + lado * alLado(ficha, ancho), y, z];
  };
  return enCuesta(
    'palabra',
    compara === null ? 'hash' : fila === null ? 'pareja' : 'iguales',
    compara === null ? punto(DEL_HASH, [MAQUINA.centro, 1.45, 0.9]) : junto(compara),
    [0, FICHA.alto / 2, 0],
    [ancho, FICHA.grueso, FICHA.alto],
    'papel',
    { luz: luz('palabra'), ...escrito(palabra) },
  );
}

/* ---- Todo junto ---- */

const solidosDe = (estado: Estado): readonly Solido[] => {
  const luz = luzDe(estado);
  const reparto = repartir(estado);
  const { antes, ahora, falta, soltada, mira, completa } = estado;
  const { hijo, nieto, pies } = reparto;
  const deAntes = new Set<Hueco>(
    antes?.huecos.flatMap((uno) => (esNodo(uno) ? [uno, ...uno.huecos] : [uno])),
  );
  const nuevo = (hueco: Hueco): boolean => antes !== null && !deAntes.has(hueco);
  /** Lo nuevo que no se ha hecho todavía, y lo que se ha liberado al soltar la versión de antes. */
  const esta = (hueco: Hueco, cual: 'nodo' | 'pareja'): boolean =>
    !(falta.includes(cual) && nuevo(hueco)) && !(soltada && !ahora.huecos.includes(hueco));
  const conMapa = !completa && (antes === ahora || !falta.includes('raiz'));
  const deAbajo = hijo !== null && esta(hijo, 'nodo') ? hijo : null;
  return [
    ...laGrada({ hijo: deAbajo, nieto }),
    ...elHash(estado, luz),
    laPalabra(estado, reparto, luz),
    ...losNombres(estado, reparto, luz),
    ...(conMapa
      ? elNodo({ cual: 'ahora', nodo: ahora, nuevo: antes !== null && antes !== ahora, mira }, reparto, luz)
      : []),
    ...(antes === null || antes === ahora || soltada
      ? []
      : elNodo({ cual: 'antes', nodo: antes, nuevo: false, mira }, reparto, luz)),
    ...(deAbajo === null
      ? []
      : elNodo({ cual: 'hijo', nodo: deAbajo, nuevo: nuevo(deAbajo), mira }, reparto, luz)),
    ...(nieto === null ? [] : elNodo({ cual: 'nieto', nodo: nieto, nuevo: false, mira }, reparto, luz)),
    ...[...pies.values()].flatMap(([ficha, pie]) =>
      esta(ficha.pareja, 'pareja')
        ? laPareja(ficha, { pieza: 'pareja', pie, nueva: nuevo(ficha.pareja) }, luz)
        : [],
    ),
    ...laFila(reparto, luz),
    ...elCompleto(estado, reparto, luz),
  ];
};

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 42 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
