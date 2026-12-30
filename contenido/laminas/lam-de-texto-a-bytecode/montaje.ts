/**
 * Una mesa de imprenta con cuatro tableros, de izquierda a derecha. En el primero están el texto, sus piezas cortadas como
 * tipos de plomo, el árbol que se hace con ellas y a quién pertenece cada nombre. En el segundo, la secuencia que sale de
 * recorrer el árbol. En el tercero, la misma secuencia cortada en bloques y arreglada. En el cuarto, el objeto de código:
 * los bytes, con cada instrucción a la altura de su tira, y sus tablas. Delante está el archivo `.pyc`.
 *
 * Es de oro lo que sale del trozo del texto que se sigue, y así se ve en qué se ha quedado en cada etapa.
 *
 * Lo que todavía no está hecho espera metido en el tablero del que sale: las piezas, en su sitio del texto; los nodos, en su
 * pieza; las instrucciones, en su nodo, y los bytes, en su tira.
 */
import { caja, conCamara, flechaConCodos, letra, sitiosDelArbol } from '#dominio/montaje/formas.ts';
import type { Mas, Rama } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { PROGRAMAS, type Compilado, type Fila, type Nodo, type Programa } from './programas.ts';
import { REPOSO, vaAntes, type Estado, type Etapa } from './situaciones.ts';

export { estadoDelPaso, REPOSO } from './situaciones.ts';
export type { Estado } from './situaciones.ts';

/* ---- Las medidas ---- */

/** Lo que avanza cada letra de código, en cuerpos. */
const AVANCE = 0.43;
const largo = (texto: string, cuerpo = 1): number => Array.from(texto).length * AVANCE * cuerpo;

/** Por dónde empieza cada tablero y lo que mide a lo ancho. */
const TEXTO = { x: -23.5, ancho: 10.7 } as const;
const SECUENCIA = { x: -11.4, ancho: 8 } as const;
const GRAFO = { x: -2.1, ancho: 8.5 } as const;
const BYTES = { x: 7.4, ancho: 10.7 } as const;
const TABLAS = { x: 18.1, ancho: 5.2 } as const;
/** El borde de atrás, que es el mismo en los cuatro. */
const ATRAS = -10.6;
const TABLERO = 0.25;
/** De una tira a la siguiente, y lo que mide una. */
const RENGLON = 1.12;
const TIRA = { alto: 0.3, fondo: 1.02 } as const;

/** Todo lo que lleva letra sube a la vez al separar las piezas, y abajo quedan los tableros. */
const SUBE: Mas = { aparte: [0, 0.7, 0], turno: 0.4 };
const GRIS = -0.7;

/** Lo que viene del trozo que se sigue va entre «». */
const leer = (escrito: string): { readonly dice: string; readonly oro: boolean } => ({
  dice: escrito.replaceAll(/[«»]/gu, ''),
  oro: escrito.startsWith('«'),
});

/** Lo mismo, antes de salir: un punto dentro del tablero, que no es de ninguna pieza para que la cámara no lo busque. */
function porSalir(solido: Solido, desde: V3): Solido {
  if (solido.forma !== 'caja') return solido;
  const { pieza: _, ...suyo } = solido;
  return { ...suyo, en: desde, mide: [0.02, 0.02, 0.02], impresos: [], luz: 0, aparte: [0, 0, 0] };
}
const siEsta = (esta: boolean, solido: Solido, desde: V3): Solido =>
  esta ? solido : porSalir(solido, desde);

const compilado = (programa: Programa): Compilado | null => ('arbol' in programa ? programa : null);

interface Situacion extends Estado {
  readonly suyo: Programa;
  readonly hecho: Compilado | null;
  /** Si esa etapa está hecha y en la mesa. */
  readonly esta: (etapa: Etapa) => boolean;
  readonly luz: (...quienes: readonly string[]) => number;
}

function situacionDe(estado: Estado): Situacion {
  const { programa, hasta, desde = 'texto', mira = [] } = estado;
  const suyo = PROGRAMAS[programa];
  return {
    ...estado,
    suyo,
    hecho: compilado(suyo),
    esta: (etapa) => !vaAntes(hasta, etapa) && !vaAntes(etapa, desde),
    luz: (...quienes) => (quienes.some((uno) => mira.includes(uno)) ? 1 : 0),
  };
}

/* ---- El texto ---- */

const LETRA_DEL_TEXTO = 1.08;
const LINEA = 1.16;
const MARGEN = 0.62;
/** La hoja tiene cinco renglones. Con un programa de cuatro líneas, el de atrás lleva la regla de las columnas. */
const RENGLONES = 5;
const zDeLinea = (renglon: number): number => ATRAS + 0.2 + (renglon + 0.5) * LINEA;
const xDeColumna = (columna: number): number => TEXTO.x + MARGEN + columna * AVANCE * LETRA_DEL_TEXTO;
const CENTRO_DEL_TEXTO = TEXTO.x + TEXTO.ancho / 2;

/** Un trozo de renglón, impreso en sus columnas. */
const enColumnas = (texto: string, columna: number): readonly Impreso[] => {
  const suyo = texto.trim();
  if (suyo === '') return [];
  const empieza = columna + texto.length - texto.trimStart().length;
  return [letra(suyo, LETRA_DEL_TEXTO, [xDeColumna(empieza + suyo.length / 2) - CENTRO_DEL_TEXTO, 0])];
};

/** El renglón partido por el trozo que se sigue. */
function partir(linea: string): { readonly antes: string; readonly trozo: string; readonly despues: string } {
  const [antes = '', resto = ''] = linea.split('«');
  const [trozo = '', despues = ''] = resto.split('»');
  return { antes, trozo, despues };
}

/** En qué renglón de la hoja cae la primera línea. */
const primerRenglon = ({ texto }: Programa): number => (texto.length < RENGLONES ? 1 : 0);

function elTexto(situacion: Situacion): readonly Solido[] {
  const { suyo, pone, hora, senala, luz } = situacion;
  const escrito = pone === undefined ? suyo : PROGRAMAS[pone];
  const primero = primerRenglon(escrito);
  const lineas = Array.from({ length: RENGLONES }, (_, i) => escrito.texto[i - primero] ?? '');
  const donde = lineas.findIndex((linea) => linea.includes('«'));
  const { antes, trozo } = partir(lineas[donde] ?? '');
  const enElBorde = zDeLinea((senala?.linea ?? 0) - 1 + primero) + LINEA / 2;
  const [de, a] = [xDeColumna(senala?.de ?? 0), xDeColumna(senala?.a ?? 1)];
  return [
    caja(
      'hoja',
      'texto',
      [CENTRO_DEL_TEXTO, 0, zDeLinea(2)],
      [TEXTO.ancho, TABLERO, RENGLONES * LINEA + 0.4],
      'carton',
    ),
    ...lineas.map((linea, i) => {
      const partes = partir(linea);
      const deLaRegla = i === 0 && primero === 1;
      return caja(
        `linea-${String(i)}`,
        'texto',
        [CENTRO_DEL_TEXTO, TABLERO, zDeLinea(i)],
        [TEXTO.ancho - 0.3, 0.14, LINEA],
        'papel',
        {
          tono: deLaRegla ? -0.35 : 0,
          luz: luz(`linea-${String(i)}`),
          impresos: deLaRegla
            ? hora === undefined
              ? [0, 5, 10, 15].flatMap((columna) => enColumnas(String(columna), columna))
              : []
            : [
                ...enColumnas(partes.antes, 0),
                ...enColumnas(partes.despues, partes.antes.length + partes.trozo.length),
              ],
          ...SUBE,
        },
      );
    }),
    caja(
      'trozo',
      'cuenta-escrita',
      [xDeColumna(antes.length + trozo.length / 2), TABLERO + 0.14, zDeLinea(donde)],
      [largo(trozo, LETRA_DEL_TEXTO) + 0.06, 0.2, LINEA - 0.06],
      'oro',
      { impresos: [letra(trozo, LETRA_DEL_TEXTO)], luz: luz('trozo'), ...SUBE },
    ),
    siEsta(
      hora !== undefined,
      caja(
        'hora',
        'texto',
        [CENTRO_DEL_TEXTO, TABLERO + 0.14, zDeLinea(0)],
        [TEXTO.ancho - 0.6, 0.12, LINEA - 0.1],
        'papel',
        { impresos: [letra(`${hora ?? ''} · 66 bytes`, LETRA_DEL_TEXTO)], luz: luz('hora'), ...SUBE },
      ),
      [CENTRO_DEL_TEXTO, 0.05, zDeLinea(0)],
    ),
    siEsta(
      senala !== undefined,
      caja('marca', 'texto', [(de + a) / 2, TABLERO + 0.14, enElBorde], [a - de, 0.22, 0.2], 'cobre', {
        luz: luz('marca'),
        ...SUBE,
      }),
      [(de + a) / 2, 0.05, enElBorde],
    ),
  ];
}

/* ---- Las piezas ---- */

const Z_DE_LAS_PIEZAS = zDeLinea(RENGLONES - 1) + LINEA / 2 + 0.75;
const zDeFila = (fila: number): number => Z_DE_LAS_PIEZAS + (fila + 0.5) * 1.16;
const FILAS = 4;
/** Los tipos que no son letras: los del sangrado, el del final de una línea y el del final del archivo. */
const SIGNOS: Readonly<Record<string, string>> = { entra: '→', sale: '←', fin: '↵', acaba: '∎' };
const esDelSangrado = (que: string): boolean => que === 'entra' || que === 'sale';

interface Tipo {
  readonly id: string;
  readonly que: string;
  readonly oro: boolean;
  /** Dónde queda en la mesa y de dónde sale en el texto. */
  readonly en: V3;
  readonly ancho: number;
  readonly sale: V3;
}

/** Las líneas del texto que dan piezas, con el renglón en el que están: las de comentario no dan ninguna. */
const lineasCon = (programa: Programa) =>
  programa.texto.flatMap((linea, i) => {
    const { dice } = leer(linea);
    return dice.trimStart().startsWith('#') ? [] : [{ dice, renglon: i + primerRenglon(programa) }];
  });

/** Los tipos de una fila, uno detrás de otro, con el nombre de cada uno por lo que es y su turno. */
function tiposDe(programa: Programa, fila: Fila, i: number): readonly Tipo[] {
  const lineas = lineasCon(programa);
  const suya = lineas[i] ?? lineas.at(-1);
  if (suya === undefined) return [];
  const { dice: linea, renglon } = suya;
  let [x, columna] = [TEXTO.x + 0.2, 0];
  const cuantos = new Map<string, number>();
  return fila.map((escrito): Tipo => {
    const { dice: que, oro } = leer(escrito);
    const especial = que in SIGNOS;
    const clase = especial ? que : 'pieza';
    const turno = cuantos.get(clase) ?? 0;
    cuantos.set(clase, turno + 1);
    const ancho = especial ? (que === 'acaba' ? 0.8 : 1.06) : Math.max(0.8, largo(que) + 0.36);
    const empieza = especial ? (que === 'entra' ? 0 : linea.length) : linea.indexOf(que, columna);
    if (!especial) columna = empieza + que.length;
    const en: V3 = [x + ancho / 2, TABLERO, zDeFila(i)];
    x += ancho + 0.07;
    return {
      id: `${clase}-${String(i)}-${String(turno)}`,
      que,
      oro,
      en,
      ancho,
      sale: [xDeColumna(empieza + (especial ? 0 : que.length / 2)), 0.05, zDeLinea(renglon)],
    };
  });
}

/** Cuántos tipos de cada clase hay como mucho en cada fila. Los que no salen se quedan en el texto. */
const TIPOS: readonly Readonly<Record<string, number>>[] = Array.from({ length: FILAS }, (_, i) => {
  const cuantos: Record<string, number> = {};
  for (const programa of Object.values(PROGRAMAS)) {
    const suyos: Record<string, number> = {};
    for (const escrito of programa.piezas[i] ?? []) {
      const { dice } = leer(escrito);
      const clase = dice in SIGNOS ? dice : 'pieza';
      suyos[clase] = (suyos[clase] ?? 0) + 1;
    }
    for (const [clase, n] of Object.entries(suyos)) cuantos[clase] = Math.max(cuantos[clase] ?? 0, n);
  }
  return cuantos;
});

const losTipos = (programa: Programa): readonly Tipo[] =>
  programa.piezas.flatMap((fila, i) => tiposDe(programa, fila, i));

function lasPiezas({ suyo, esta, rastro = false, luz }: Situacion): readonly Solido[] {
  const suyos = new Map(losTipos(suyo).map((uno) => [uno.id, uno]));
  const tablero = zDeFila((FILAS - 1) / 2);
  return [
    caja(
      'componedor',
      'piezas',
      [CENTRO_DEL_TEXTO, 0, tablero],
      [TEXTO.ancho, TABLERO, FILAS * 1.16 + 0.3],
      'carton',
      { tono: -0.3 },
    ),
    ...TIPOS.flatMap((clases, i) =>
      Object.entries(clases).flatMap(([clase, n]) =>
        Array.from({ length: n }, (_, turno): Solido => {
          const id = `${clase}-${String(i)}-${String(turno)}`;
          const suyoEs = suyos.get(id);
          const {
            que = '',
            oro = false,
            en = [CENTRO_DEL_TEXTO, 0.05, zDeFila(i)],
            ancho = 0.8,
          } = suyoEs ?? {};
          const pieza = esDelSangrado(clase) ? 'sangrado' : 'piezas';
          // Si las cuatro flechas midieran lo mismo, al tocar el sangrado la cámara iría solo a una.
          const alto = clase === 'sale' ? 0.5 : 0.55;
          return siEsta(
            suyoEs !== undefined && esta('piezas') && (oro || !rastro),
            caja(id, pieza, en, [ancho, alto, 1], oro ? 'oro' : 'estaño', {
              tono: clase === 'pieza' ? 0 : -0.2,
              impresos: [letra(SIGNOS[que] ?? que, 1)],
              luz: luz(id, pieza),
              ...SUBE,
            }),
            suyoEs?.sale ?? [CENTRO_DEL_TEXTO, 0.05, zDeFila(i)],
          );
        }),
      ),
    ),
  ];
}

/* ---- El árbol ---- */

const Z_DEL_ARBOL = zDeFila(FILAS - 1) + 0.58 + 0.75;
const NIVELES = 5;
const GRADA = { fondo: 1.46, alto: 0.26 } as const;
const alturaDe = (nivel: number): number => TABLERO + (NIVELES - 1 - nivel) * GRADA.alto;
const zDeNivel = (nivel: number): number => Z_DEL_ARBOL + (nivel + 0.5) * GRADA.fondo;

/** Los nodos de la condición y los demás, cada uno con su nombre: así, al cambiar la condición, los otros no se mueven. */
const NODOS = [
  'def',
  'if',
  ...['c0', 'c1', 'c2', 'c3', 'c4'],
  ...['r0', 'r1', 'r2', 'r3', 'r4', 'r5'],
] as const;
type Cual = (typeof NODOS)[number];

interface Puesto {
  readonly id: Cual;
  readonly dice: string;
  readonly oro: boolean;
  readonly padre: Cual | null;
  readonly hijos: readonly Puesto[];
}

/** El árbol con el nombre de cada nodo. Se cuentan en el orden en que se leen en el texto. */
function conNombres([pone, hijos = []]: Nodo): Puesto {
  const cuantos = { c: 0, r: 0 };
  const poner = ([escrito, suyos = []]: Nodo, grupo: 'c' | 'r', padre: Cual | null): Puesto => {
    const { dice, oro } = leer(escrito);
    // Los signos van entre sus dos lados. Las palabras, delante de lo que llevan.
    const enMedio = suyos.length === 2;
    const [izquierda, ...resto] = suyos;
    const antes = enMedio && izquierda !== undefined ? [izquierda] : [];
    const despues = enMedio ? resto : suyos;
    // El nombre se sabe después de contar lo de la izquierda, y lo de la izquierda necesita saber cómo se llama su padre.
    const porDelante = antes.map((uno) => poner(uno, grupo, null));
    const id = nombreDe(grupo, cuantos[grupo]++);
    const porDetras = despues.map((uno) => poner(uno, grupo, id));
    return {
      id,
      dice,
      oro,
      padre,
      hijos: [...porDelante.map((uno) => ({ ...uno, padre: id })), ...porDetras],
    };
  };
  const { dice, oro } = leer(pone);
  return {
    id: 'def',
    dice,
    oro,
    padre: null,
    hijos: hijos.map((hijo) => {
      const [suyo, [condicion, ...cuerpo] = []] = hijo;
      return suyo === 'if' && condicion !== undefined
        ? {
            id: 'if',
            dice: 'if',
            oro: false,
            padre: 'def',
            hijos: [poner(condicion, 'c', 'if'), ...cuerpo.map((uno) => poner(uno, 'r', 'if'))],
          }
        : poner(hijo, 'r', 'def');
    }),
  };
}

function nombreDe(grupo: 'c' | 'r', n: number): Cual {
  const cual = NODOS.find((uno) => uno === `${grupo}${String(n)}`);
  if (cual === undefined) throw new RangeError(`No hay sitio para el nodo ${grupo}${String(n)}`);
  return cual;
}

const aplanar = (nodo: Puesto): readonly Puesto[] => [nodo, ...nodo.hijos.flatMap(aplanar)];
const enElTexto = (nodo: Puesto): readonly Puesto[] => {
  const [izquierda, derecha] = nodo.hijos;
  return /^[>*/]$/u.test(nodo.dice) && izquierda !== undefined && derecha !== undefined
    ? [...enElTexto(izquierda), nodo, ...enElTexto(derecha)]
    : [nodo, ...nodo.hijos.flatMap(enElTexto)];
};

/** Dónde está cada nodo, y la pieza de la que sale. */
function sitiosDeLosNodos(programa: Compilado): ReadonlyMap<Cual, { readonly en: V3; readonly sale: V3 }> {
  const raiz = conNombres(programa.arbol);
  const ramaDe = ({ id, hijos }: Puesto): Rama => ({ id, hijos: hijos.map(ramaDe) });
  const sitios = sitiosDelArbol(ramaDe(raiz), {
    entreHojas: 1.68,
    entreNiveles: 1,
    centro: [CENTRO_DEL_TEXTO, 0, 2],
  });
  const tipos = losTipos(programa);
  let siguiente = 0;
  return new Map(
    enElTexto(raiz).map(({ id, dice }) => {
      const [palabra] = dice.split(' ');
      siguiente = Math.max(
        siguiente,
        tipos.findIndex(({ que }, i) => i >= siguiente && que === palabra),
      );
      const [x, , z] = tipos[siguiente]?.en ?? [CENTRO_DEL_TEXTO, 0, zDeFila(0)];
      siguiente += 1;
      const [enX, , nivel] = sitios.get(id) ?? [CENTRO_DEL_TEXTO, 0, 0];
      return [id, { en: [enX, alturaDe(nivel), zDeNivel(nivel)], sale: [x, 0.05, z] }];
    }),
  );
}

/** El mensaje partido en renglones que quepan en el cartel. */
function enRenglones(texto: string, letras: number): readonly string[] {
  const renglones: string[] = [];
  for (const palabra of texto.split(' ')) {
    const ultimo = renglones.at(-1);
    if (ultimo === undefined || ultimo.endsWith(':') || ultimo.length + 1 + palabra.length > letras)
      renglones.push(palabra);
    else renglones[renglones.length - 1] = `${ultimo} ${palabra}`;
  }
  return renglones;
}

function elArbol({ suyo, hecho, esta, rastro = false, luz }: Situacion): readonly Solido[] {
  const nodos = hecho === null ? [] : aplanar(conNombres(hecho.arbol));
  const sitios = hecho === null ? null : sitiosDeLosNodos(hecho);
  const enMedio: V3 = [CENTRO_DEL_TEXTO, 0.05, zDeNivel(2)];
  const hay = esta('arbol') && hecho !== null;
  const falla = 'error' in suyo && esta('arbol');
  const mensaje = 'error' in suyo ? enRenglones(suyo.error, 22) : [];
  const caida = (Math.atan2(GRADA.alto, GRADA.fondo) * 180) / Math.PI;
  return [
    ...Array.from({ length: NIVELES }, (_, nivel) =>
      caja(
        `grada-${String(nivel)}`,
        'arbol',
        [CENTRO_DEL_TEXTO, 0, zDeNivel(nivel)],
        [TEXTO.ancho, alturaDe(nivel), GRADA.fondo],
        'carton',
        { tono: nivel % 2 === 0 ? 0 : -0.1 },
      ),
    ),
    ...NODOS.flatMap((id): readonly Solido[] => {
      const nodo = nodos.find((uno) => uno.id === id);
      const { en = enMedio, sale = enMedio } = sitios?.get(id) ?? {};
      const deLaCuenta = nodo?.oro === true;
      const pieza = deLaCuenta ? 'multiplicacion-en-el-arbol' : 'arbol';
      const seVe = hay && nodo !== undefined && (deLaCuenta || !rastro);
      const padre =
        nodo?.padre === undefined || nodo.padre === null ? undefined : sitios?.get(nodo.padre)?.en;
      const cuelgaDeLaCuenta = nodos.some((uno) => uno.id === nodo?.padre && uno.oro);
      const conRama = seVe && padre !== undefined && (cuelgaDeLaCuenta || !rastro);
      const arriba: V3 = padre === undefined ? en : [padre[0], padre[1] + 0.12, padre[2] + 0.2];
      const abajo: V3 = [en[0], en[1] + 0.12, en[2] - 0.2];
      return [
        siEsta(
          seVe,
          caja(
            `nodo-${id}`,
            pieza,
            en,
            [Math.max(1, largo(nodo?.dice ?? '') + 0.44), 0.36, 1],
            deLaCuenta ? 'oro' : 'papel',
            { impresos: [letra(nodo?.dice ?? '', 1)], luz: luz(`nodo-${id}`, pieza), ...SUBE },
          ),
          sale,
        ),
        ...(id === 'def'
          ? []
          : [
              {
                id: `rama-${id}`,
                pieza: deLaCuenta && cuelgaDeLaCuenta ? pieza : 'arbol',
                forma: 'hilo',
                en: conRama ? abajo : enMedio,
                hasta: conRama ? arriba : [enMedio[0], enMedio[1] + 0.01, enMedio[2]],
                radio: conRama ? 0.09 : 0.001,
                material: 'cobre',
                ...(conRama && SUBE),
              } satisfies Solido,
            ]),
      ];
    }),
    siEsta(
      falla,
      caja(
        'fallo',
        'arbol',
        [CENTRO_DEL_TEXTO, (alturaDe(0) + alturaDe(NIVELES - 1)) / 2 + 0.12, zDeNivel(2)],
        [TEXTO.ancho - 0.5, 0.2, 5.4],
        'papel',
        {
          giro: [caida, 0, 0],
          impresos: mensaje.map((renglon, i) => letra(renglon, 1, [0, (i - (mensaje.length - 1) / 2) * 1.2])),
          luz: luz('fallo') * 0.35,
          ...SUBE,
        },
      ),
      enMedio,
    ),
  ];
}

/* ---- De quién es cada nombre ---- */

const Z_DE_LOS_NOMBRES = zDeNivel(NIVELES - 1) + GRADA.fondo / 2 + 1.05;

function losNombres({ hecho, esta, rastro = false, luz }: Situacion): readonly Solido[] {
  const suyos = (hecho?.nombres ?? []).map(leer);
  const ancho = [largo('x: suya') + 0.5, largo('y: de fuera') + 0.5];
  return [
    caja(
      'nombres-tablero',
      'nombres',
      [CENTRO_DEL_TEXTO, 0, Z_DE_LOS_NOMBRES],
      [TEXTO.ancho, TABLERO, 1.3],
      'carton',
      { tono: -0.3 },
    ),
    ...ancho.map((mide, i) => {
      const { dice = '', oro = false } = suyos[i] ?? {};
      const x = TEXTO.x + 0.25 + (i === 0 ? 0 : (ancho[0] ?? 0) + 0.15) + mide / 2;
      return siEsta(
        esta('nombres') && dice !== '' && (oro || !rastro),
        caja(
          `nombre-${String(i)}`,
          'nombres',
          [x, TABLERO, Z_DE_LOS_NOMBRES],
          [mide, 0.3, 1.02],
          oro ? 'oro' : 'papel',
          {
            impresos: [letra(dice, 1)],
            luz: luz('nombres', `nombre-${String(i)}`),
            ...SUBE,
          },
        ),
        [CENTRO_DEL_TEXTO, 0.05, zDeNivel(NIVELES - 1)],
      );
    }),
  ];
}

/* ---- La primera secuencia ---- */

const FILAS_DE_LA_SECUENCIA = 17;
const zDeTira = (fila: number): number => ATRAS + 0.3 + (fila + 0.5) * RENGLON;
const CENTRO_DE_LA_SECUENCIA = SECUENCIA.x + SECUENCIA.ancho / 2;

/** De qué nodo sale cada instrucción, en el orden en que se escriben: lo de abajo antes, y el nodo después. */
function deQueNodoSale({ arbol }: Compilado): readonly Cual[] {
  const cuenta = (nodo: Puesto): readonly Cual[] => [...nodo.hijos.flatMap(cuenta), nodo.id];
  const frase = (nodo: Puesto): readonly Cual[] => {
    const [primero, ...cuerpo] = nodo.hijos;
    if (primero === undefined) return [nodo.id];
    if (nodo.id === 'if') return [...cuenta(primero), 'if', 'if', ...cuerpo.flatMap(frase)];
    // Si se devuelve un número, delante va un `NOP` que solo sirve para tener algo de esa línea.
    return primero.hijos.length === 0 ? [nodo.id, primero.id, nodo.id] : [...cuenta(primero), nodo.id];
  };
  return ['def', ...conNombres(arbol).hijos.flatMap(frase), 'def', 'def'];
}

function laSecuencia({ hecho, esta, filas, rastro = false, luz }: Situacion): readonly Solido[] {
  const suyas = (hecho?.secuencia ?? []).map(leer);
  const nodos = hecho === null ? null : sitiosDeLosNodos(hecho);
  const salen = hecho === null ? [] : deQueNodoSale(hecho);
  const cuantas = esta('secuencia') ? (filas ?? suyas.length) : 0;
  const [desde, a] = hecho?.salta ?? [0, 0];
  const conSalto = cuantas > desde && !rastro;
  const y = TABLERO + TIRA.alto;
  return [
    caja(
      'secuencia-tablero',
      'secuencia',
      [CENTRO_DE_LA_SECUENCIA, 0, zDeTira((FILAS_DE_LA_SECUENCIA - 1) / 2)],
      [SECUENCIA.ancho, TABLERO, FILAS_DE_LA_SECUENCIA * RENGLON + 0.4],
      'carton',
    ),
    ...Array.from({ length: FILAS_DE_LA_SECUENCIA }, (_, i): Solido => {
      const { dice = '', oro = false } = suyas[i] ?? {};
      const nodo = nodos?.get(salen[i] ?? 'def')?.en ?? [CENTRO_DE_LA_SECUENCIA, 0, zDeTira(i)];
      const pieza = oro ? 'multiplicacion-en-la-secuencia' : 'secuencia';
      return siEsta(
        i < cuantas && dice !== '' && (oro || !rastro),
        caja(
          `fila-${String(i)}`,
          pieza,
          [CENTRO_DE_LA_SECUENCIA, TABLERO, zDeTira(i)],
          [SECUENCIA.ancho - 0.3, TIRA.alto, TIRA.fondo],
          oro ? 'oro' : 'papel',
          { impresos: [letra(dice, 1)], luz: luz(`fila-${String(i)}`, pieza), ...SUBE },
        ),
        [nodo[0], 0.05, nodo[2]],
      );
    }),
    ...flechaConCodos(
      'salto',
      'salto-a-una-fila',
      [
        [SECUENCIA.x + 0.35, y, zDeTira(desde)],
        [SECUENCIA.x - 0.65, y, zDeTira(desde)],
        [SECUENCIA.x - 0.65, y, zDeTira(a)],
        [SECUENCIA.x + 0.3, y, zDeTira(a)],
      ],
      { tendida: conSalto, radio: 0.12 },
      { luz: conSalto ? Math.max(0.15, luz('salto-a-una-fila')) : 0, ...(conSalto && SUBE) },
    ),
  ];
}

/* ---- El grafo ---- */

const ENTRE_BLOQUES = 0.3;
/** El que no sirve se aparta más cuando ya se han quitado instrucciones y hay sitio. */
const APARTADO = { conTodas: 0.6, arreglado: 1.1 } as const;
const PIEZA_DEL_BLOQUE = ['bloque-condicion', 'bloque-mitad', 'bloque-cero', 'bloque-muerto'] as const;
const CENTRO_DEL_GRAFO = GRAFO.x + GRAFO.ancho / 2;

interface Bloque {
  readonly pieza: (typeof PIEZA_DEL_BLOQUE)[number];
  readonly filas: readonly number[];
  /** Si queda algo suyo en el bytecode. */
  readonly vive: boolean;
}

/** La secuencia, cortada detrás de cada salto y de cada vuelta, y delante de la fila a la que se salta. */
function bloquesDe({ secuencia, salta, instrucciones }: Compilado): readonly Bloque[] {
  const [, destino] = salta;
  const trozos: number[][] = [];
  secuencia.forEach((_, i) => {
    const anterior = leer(secuencia[i - 1] ?? '').dice;
    const empieza = i === 0 || i === destino || /^(?:POP_JUMP|RETURN)/u.test(anterior);
    if (empieza) trozos.push([i]);
    else trozos.at(-1)?.push(i);
  });
  return trozos.map((filas, i) => ({
    // El último es siempre el `return None` que pone el compilador.
    pieza: (i === trozos.length - 1 ? undefined : PIEZA_DEL_BLOQUE[i]) ?? 'bloque-muerto',
    filas,
    vive: instrucciones.some(([, , , , era]) => era !== null && filas.includes(era)),
  }));
}

interface Tira {
  readonly dice: string;
  readonly oro: boolean;
  readonly z: number;
  readonly pieza: string;
  readonly muerta: boolean;
}

interface Tablilla {
  readonly pieza: Bloque['pieza'];
  readonly de: number;
  readonly a: number;
  readonly muerta: boolean;
}

/** El nombre de la tira nueva que se añade detrás del salto. */
const NUEVA = FILAS_DE_LA_SECUENCIA;

/** Dónde está cada tira en cada momento del arreglo, y qué lleva escrito. */
function elGrafoDe(
  programa: Compilado,
  etapa: Etapa,
): { readonly tiras: ReadonlyMap<number, Tira>; readonly tablillas: readonly Tablilla[] } {
  const { secuencia, instrucciones } = programa;
  const [apartado, conCuenta, comparado, arreglado] = (
    ['sin el muerto', 'con la cuenta', 'comparado', 'arreglado'] as const
  ).map((una) => !vaAntes(etapa, una));
  const bloques = bloquesDe(programa);
  const vivos = bloques.filter(({ vive }) => vive);
  const muertos = bloques.filter(({ vive }) => !vive);
  const tiras = new Map<number, Tira>();
  const tablillas: Tablilla[] = [];
  let z = zDeTira(0);
  const enOrden = apartado === true ? [...vivos, ...muertos] : bloques;
  enOrden.forEach(({ pieza, filas, vive }, k) => {
    const muerta = apartado === true && !vive;
    if (k > 0) {
      const primera = muerta && (enOrden[k - 1]?.vive ?? false);
      z += primera ? APARTADO[arreglado === true ? 'arreglado' : 'conTodas'] : ENTRE_BLOQUES;
    }
    const de = z;
    const poner = (cual: number, escrito: string): void => {
      const { dice, oro } = leer(escrito);
      const deLaCuenta = oro && /^LOAD_(?:SMALL_INT|CONST) /u.test(dice) && conCuenta === true;
      tiras.set(cual, { dice, oro, z, pieza: deLaCuenta ? 'cuenta-hecha' : pieza, muerta });
      z += RENGLON;
    };
    for (const i of filas) {
      const queda = instrucciones.findIndex(([, , , , era]) => era === i);
      const antes = secuencia[i] ?? '';
      const [ahora] = instrucciones[queda] ?? [antes];
      const esConstante = antes.includes('LOAD_CONST') || /LOAD_(?:SMALL_INT|CONST)/u.test(ahora);
      if (arreglado === true && vive) {
        if (queda < 0) continue;
        poner(i, ahora);
        // Detrás del salto va la tira nueva, que no sale de ninguna fila.
        const nueva = instrucciones[queda + 1];
        if (nueva?.[4] === null) poner(NUEVA, nueva[0]);
      } else if (conCuenta === true && vive && esConstante) {
        poner(i, queda < 0 ? (leer(antes).oro ? '«NOP»' : 'NOP') : ahora);
      } else if (comparado === true && vive && /COMPARE_OP|TO_BOOL/u.test(antes)) {
        poner(i, queda < 0 ? 'NOP' : ahora);
      } else poner(i, antes);
    }
    tablillas.push({ pieza, de: de - RENGLON / 2, a: z - RENGLON / 2, muerta });
  });
  return { tiras, tablillas };
}

function elGrafo({ hecho, hasta, esta, rastro = false, luz }: Situacion): readonly Solido[] {
  const hay = esta('cortado') && hecho !== null;
  const { tiras, tablillas } =
    hecho === null ? { tiras: new Map<number, Tira>(), tablillas: [] } : elGrafoDe(hecho, hasta);
  const filas = Array.from({ length: FILAS_DE_LA_SECUENCIA + 1 }, (_, i) => i);
  const [desde, a] = hecho?.salta ?? [0, 0];
  /** El destino puede haberse quitado: entonces se llega a la primera que quede de su bloque. */
  const llega = filas.find((i) => i >= a && i < NUEVA && tiras.get(i)?.muerta === false) ?? a;
  const [zDesde, zHasta] = [tiras.get(desde)?.z ?? 0, tiras.get(llega)?.z ?? 0];
  const quedaSalto = tiras.get(desde)?.dice.startsWith('POP_JUMP') === true;
  const conSalto = hay && quedaSalto && !rastro;
  const y = TABLERO + 0.2 + TIRA.alto;
  const borde = GRAFO.x + GRAFO.ancho;
  return [
    caja(
      'grafo-tablero',
      'grafo',
      [CENTRO_DEL_GRAFO, 0, zDeTira((FILAS_DE_LA_SECUENCIA - 1) / 2) + 0.55],
      [GRAFO.ancho, TABLERO, FILAS_DE_LA_SECUENCIA * RENGLON + 1.5],
      'carton',
    ),
    ...PIEZA_DEL_BLOQUE.map((pieza): Solido => {
      const suya = tablillas.find((una) => una.pieza === pieza);
      const { de = 0, a: hastaZ = 1, muerta = false } = suya ?? {};
      return siEsta(
        hay && suya !== undefined && hastaZ > de && !rastro,
        caja(
          pieza,
          pieza,
          [CENTRO_DEL_GRAFO, TABLERO, (de + hastaZ) / 2],
          [GRAFO.ancho - 0.1, 0.2, hastaZ - de + 0.12],
          muerta ? 'carton' : 'resina',
          { tono: muerta ? -0.5 : 0, luz: muerta ? 0 : luz(pieza) * 0.6 },
        ),
        [CENTRO_DEL_GRAFO, 0.05, zDeTira(8)],
      );
    }),
    ...filas.map((i): Solido => {
      const suya = tiras.get(i);
      const { dice = '', oro = false, z = 0, pieza = 'grafo', muerta = false } = suya ?? {};
      const id = i === NUEVA ? 'tira-nueva' : `tira-${String(i)}`;
      // La que se quita se mete debajo de la que se ha quedado con lo suyo.
      const absorbe = filas.find((otra) => otra > i && otra < NUEVA && tiras.has(otra));
      const donde = hay
        ? (tiras.get(i === NUEVA ? desde : (absorbe ?? 0))?.z ?? zDeTira(0))
        : zDeTira(i === NUEVA ? desde : i);
      const k = hecho?.instrucciones.findIndex(([, , , , era]) => era === (i === NUEVA ? null : i)) ?? -1;
      return siEsta(
        hay && suya !== undefined && (oro || !rastro),
        caja(
          id,
          pieza,
          [CENTRO_DEL_GRAFO, TABLERO + 0.2, z],
          [GRAFO.ancho - 0.4, TIRA.alto, TIRA.fondo],
          muerta ? 'oxido' : oro ? 'oro' : 'papel',
          {
            tono: muerta ? GRIS : 0,
            impresos: [letra(dice, 1)],
            luz: muerta ? 0 : luz(id, pieza, `tira-de-${String(k)}`),
            ...SUBE,
          },
        ),
        [hay ? CENTRO_DEL_GRAFO : CENTRO_DE_LA_SECUENCIA, 0.05, donde],
      );
    }),
    ...flechaConCodos(
      'salto-del-grafo',
      'grafo',
      [
        [borde - 0.4, y, zDesde],
        [borde + 0.5, y, zDesde],
        [borde + 0.5, y, zHasta],
        [borde - 0.35, y, zHasta],
      ],
      { tendida: conSalto, radio: 0.12 },
      { luz: conSalto ? 0.15 : 0, ...(conSalto && SUBE) },
    ),
  ];
}

/* ---- El objeto de código ---- */

const INSTRUCCIONES = 15;
const APUNTES = 12;
const PAREJAS = 10;
const CASILLA = 0.44;
/** Las cuatro columnas del bytecode: dónde está cada instrucción, sus dos bytes, sus huecos y su apunte de la tabla. */
const COLUMNAS = {
  sitio: { x: BYTES.x + 0.25, ancho: 1.2 },
  bytes: { x: BYTES.x + 1.55, ancho: 2.6 },
  huecos: { x: BYTES.x + 4.25, ancho: 5 * CASILLA },
  apunte: { x: BYTES.x + 6.6, ancho: 3.85 },
} as const;
const CENTRO_DEL_OBJETO = (BYTES.x + TABLAS.x + TABLAS.ancho) / 2;

const enMedioDe = ({ x, ancho }: { readonly x: number; readonly ancho: number }): number => x + ancho / 2;

/** Una instrucción ya escrita en bytes. */
interface Escrita {
  readonly i: number;
  /** Si está en la mesa. */
  readonly hay: boolean;
  readonly dice: string;
  readonly oro: boolean;
  readonly bytes: string;
  readonly huecos: number;
  readonly sitio: string;
  readonly z: number;
  /** En qué pareja de bytes empieza, contando también las vacías. */
  readonly pareja: number;
}

/** Las instrucciones, cada una a la altura de su tira. */
function lasEscritas({ hecho, esta, rastro = false }: Situacion): readonly Escrita[] {
  const tiras = hecho === null ? null : elGrafoDe(hecho, 'arreglado').tiras;
  let siguiente = 0;
  return Array.from({ length: INSTRUCCIONES }, (_, i) => {
    const suya = hecho?.instrucciones[i];
    const [nombre, bytes, huecos, sitio, era] = suya ?? ['', '', 0, '', null];
    const { dice, oro } = leer(nombre);
    const pareja = siguiente;
    siguiente += 1 + huecos;
    return {
      i,
      hay: esta('objeto') && suya !== undefined && (oro || !rastro),
      dice,
      oro,
      bytes,
      huecos,
      sitio,
      z: tiras?.get(era ?? NUEVA)?.z ?? zDeTira(i),
      pareja,
    };
  });
}

/** De quién es una pareja de bytes, y cuántas de esa instrucción lleva por delante. */
function duenaDe(
  escritas: readonly Escrita[],
  pareja: number,
): { readonly suya?: Escrita; readonly k: number } {
  const suya = escritas.findLast((una) => una.dice !== '' && una.pareja <= pareja);
  return suya === undefined ? { k: 0 } : { suya, k: pareja - suya.pareja };
}

/** En el primer hueco va un contador, menos en el del salto. Es más oscuro y sobresale. */
const conContador = (dice: string, k: number): boolean => k === 0 && !dice.startsWith('POP_JUMP');
const altoDelHueco = (dice: string, k: number): number => (conContador(dice, k) ? 0.34 : 0.18);

const escondido = (z: number): V3 => [CENTRO_DEL_GRAFO, 0.05, z];
const xDelHueco = (k: number): number => COLUMNAS.huecos.x + (k + 0.5) * CASILLA;

function losBytes(
  { luz }: Situacion,
  escritas: readonly Escrita[],
  tapada: (pareja: number) => boolean,
): readonly Solido[] {
  return escritas.flatMap(({ i, hay, dice, oro, bytes, huecos, z, pareja }) => {
    const n = String(i);
    const pieza = oro ? 'seis' : dice.startsWith('POP_JUMP') ? 'salto-contado' : 'bytecode';
    const conCuenta = tapada(pareja);
    const debajo = conCuenta ? luz('cuenta') * 0.4 : 0;
    return [
      siEsta(
        hay,
        caja(
          `sitio-${n}`,
          'bytecode',
          [enMedioDe(COLUMNAS.sitio), TABLERO, z],
          [COLUMNAS.sitio.ancho, 0.12, TIRA.fondo],
          'papel',
          { tono: -0.35, impresos: [letra(String(2 * pareja), 1)], luz: luz(`sitio-${n}`), ...SUBE },
        ),
        escondido(z),
      ),
      siEsta(
        hay,
        caja(
          `bytes-${n}`,
          pieza,
          [enMedioDe(COLUMNAS.bytes), TABLERO, z],
          [COLUMNAS.bytes.ancho, TIRA.alto, TIRA.fondo],
          oro ? 'oro' : 'papel',
          {
            impresos: conCuenta ? [] : [letra(bytes, 1)],
            luz: Math.max(luz(`bytes-${n}`, pieza), debajo),
            ...SUBE,
          },
        ),
        escondido(z),
      ),
      ...Array.from({ length: 5 }, (_, k) =>
        siEsta(
          hay && k < huecos,
          caja(
            `hueco-${n}-${String(k)}`,
            'huecos',
            [xDelHueco(k), TABLERO, z],
            [CASILLA - 0.06, altoDelHueco(dice, k), TIRA.fondo],
            'estaño',
            {
              tono: conContador(dice, k) ? -0.5 : k % 2 === 0 ? 0 : -0.2,
              luz: Math.max(luz('huecos'), debajo),
              ...SUBE,
            },
          ),
          [xDelHueco(k), 0.05, z],
        ),
      ),
    ];
  });
}

/** Las parejas que se salta, contadas: la de los bytes de cada instrucción y las de sus huecos. */
const lasContadas = (
  { luz }: Situacion,
  escritas: readonly Escrita[],
  primera: number,
  cuantas: number,
): readonly Solido[] =>
  Array.from({ length: PAREJAS }, (_, n): Solido => {
    const { suya, k } = duenaDe(escritas, primera + n);
    const [x, z] = [k === 0 ? enMedioDe(COLUMNAS.bytes) : xDelHueco(k - 1), suya?.z ?? zDeTira(n)];
    return siEsta(
      n < cuantas,
      caja(
        `pareja-${String(n + 1)}`,
        'salto-contado',
        [x, TABLERO + (k === 0 ? TIRA.alto : altoDelHueco(suya?.dice ?? '', k - 1)), z],
        [k === 0 ? 1.2 : CASILLA - 0.06, 0.14, TIRA.fondo - 0.1],
        'papel',
        { impresos: [letra(String(n + 1), k === 0 ? 1 : 0.86)], luz: luz('cuenta'), ...SUBE },
      ),
      [x, 0.05, z],
    );
  });

/** La tabla de líneas. Un apunte llega como mucho a ocho parejas, y puede acabarse a mitad de una instrucción. */
function losApuntes(
  { hecho, enBytes = false, luz }: Situacion,
  escritas: readonly Escrita[],
): readonly Solido[] {
  let siguiente = 0;
  return Array.from({ length: APUNTES }, (_, j): Solido => {
    const suyo = hecho?.apuntes[j];
    const [parejas, bytes] = suyo ?? [1, ''];
    const [una, otra] = [duenaDe(escritas, siguiente), duenaDe(escritas, siguiente + parejas - 1)];
    siguiente += parejas;
    /** De 0 a 1, por dónde de una instrucción cae el borde. Si no es el suyo, se deja una raya. */
    const borde = (de: Escrita | undefined, k: number, raya: number): number => {
      const parte = k / (1 + (de?.huecos ?? 0));
      const seParte = parte > 0 && parte < 1;
      return (de?.z ?? 0) + TIRA.fondo * (parte - 0.5) + (seParte ? raya : 0);
    };
    const [atras, delante] = [borde(una.suya, una.k, 0.04), borde(otra.suya, otra.k + 1, -0.04)];
    const z = (atras + delante) / 2;
    const oro = una.suya?.oro === true;
    return siEsta(
      suyo !== undefined && una.suya?.hay === true,
      caja(
        `apunte-${String(j)}`,
        'lineas',
        [enMedioDe(COLUMNAS.apunte), TABLERO, z],
        [COLUMNAS.apunte.ancho, 0.2, Math.max(delante - atras, 0.02)],
        oro ? 'oro' : 'papel',
        {
          tono: j % 2 === 0 ? -0.05 : -0.2,
          impresos: [letra(enBytes ? bytes : (una.suya?.sitio ?? ''), 1)],
          luz: luz(`apunte-${String(j)}`, 'lineas'),
          ...SUBE,
        },
      ),
      escondido(z),
    );
  });
}

function elBytecode(situacion: Situacion, escritas: readonly Escrita[]): readonly Solido[] {
  const { hecho, contando = false } = situacion;
  const salto = escritas.find(({ dice }) => dice.startsWith('POP_JUMP'));
  const destino = hecho?.instrucciones.findIndex(([, , , , era]) => era !== null && era >= hecho.salta[1]);
  const primera = salto === undefined ? 0 : salto.pareja + 1 + salto.huecos;
  const cuantas = contando ? (escritas[destino ?? 0]?.pareja ?? 0) - primera : 0;
  return [
    ...losBytes(situacion, escritas, (pareja) => pareja >= primera && pareja < primera + cuantas),
    ...lasContadas(situacion, escritas, primera, cuantas),
    ...losApuntes(situacion, escritas),
  ];
}

/** Las tablas, de atrás a delante: el rótulo de cada una y, debajo, sus casillas. */
const TABLA = { constantes: 0, variables: 3.35, 'de-fuera': 5.6, pila: 7.85 } as const;
const zDeTabla = (cual: keyof typeof TABLA, casilla: number): number =>
  zDeTira(0) + TABLA[cual] + casilla * 1.08;
const CENTRO_DE_LAS_TABLAS = TABLAS.x + TABLAS.ancho / 2;

function lasTablas(
  { hecho, esta, pila, mira = [], rastro = false, luz }: Situacion,
  escritas: readonly Escrita[],
): readonly Solido[] {
  const hay = esta('objeto') && hecho !== null && !rastro;
  const { constantes = [], deFuera = [], pila: maximo = 0 } = hecho ?? {};
  const sale: V3 = [CENTRO_DEL_GRAFO, 0.05, zDeTira(5)];
  /** La instrucción que se ejecuta. De su tira sale lo que pone en la pila, y en su tira se mete lo que saca. */
  const enMarcha =
    pila === undefined ? undefined : escritas.find(({ i }) => mira.includes(`bytes-${String(i)}`));
  const fueraDeLaPila =
    enMarcha === undefined
      ? ([CENTRO_DE_LAS_TABLAS, 0.05, zDeTabla('pila', 0)] satisfies V3)
      : escondido(enMarcha.z);
  const rotulo = (id: string, pieza: string, dice: string, z: number): Solido =>
    siEsta(
      hay,
      caja(id, pieza, [CENTRO_DE_LAS_TABLAS, TABLERO, z], [TABLAS.ancho - 0.4, 0.1, 1], 'papel', {
        tono: -0.35,
        impresos: [letra(dice, 1)],
        ...SUBE,
      }),
      sale,
    );
  const casilla = (id: string, pieza: string, escrito: string, z: number): Solido => {
    const { dice, oro } = leer(escrito);
    return siEsta(
      hay && dice !== '',
      caja(
        id,
        pieza,
        [CENTRO_DE_LAS_TABLAS, TABLERO, z],
        [TABLAS.ancho - 1.2, TIRA.alto, TIRA.fondo],
        oro ? 'oro' : 'papel',
        { impresos: [letra(dice, 1)], luz: luz(id, pieza), ...SUBE },
      ),
      sale,
    );
  };
  return [
    rotulo('constantes-rotulo', 'constantes', 'constantes', zDeTabla('constantes', 0)),
    ...[0, 1].map((i) =>
      casilla(`constante-${String(i)}`, 'constantes', constantes[i] ?? '', zDeTabla('constantes', i + 1)),
    ),
    rotulo('variables-rotulo', 'variables', 'variables', zDeTabla('variables', 0)),
    casilla('variable-0', 'variables', 'x', zDeTabla('variables', 1)),
    rotulo('de-fuera-rotulo', 'de-fuera', 'de fuera', zDeTabla('de-fuera', 0)),
    casilla('de-fuera-0', 'de-fuera', deFuera[0] ?? '', zDeTabla('de-fuera', 1)),
    rotulo('pila-rotulo', 'tamano-de-pila', `pila ${String(maximo)}`, zDeTabla('pila', 0)),
    // Se llena de delante hacia atrás, como una pila vista de pie.
    ...[0, 1, 2].flatMap((i): readonly Solido[] => {
      const z = zDeTabla('pila', maximo - i);
      const valor = pila?.[i] ?? '';

      return [
        siEsta(
          hay && i < maximo,
          caja(
            `sitio-de-la-pila-${String(i)}`,
            'tamano-de-pila',
            [CENTRO_DE_LAS_TABLAS, TABLERO, z],
            [TABLAS.ancho - 1.2, 0.06, TIRA.fondo],
            'resina',
            { luz: luz('tamano-de-pila') * 0.6, ...SUBE },
          ),
          sale,
        ),
        siEsta(
          hay && valor !== '',
          caja(
            `valor-${String(i)}`,
            'tamano-de-pila',
            [CENTRO_DE_LAS_TABLAS, TABLERO + 0.06, z],
            [TABLAS.ancho - 1.6, 0.4, TIRA.fondo - 0.12],
            'cobre',
            { impresos: [letra(valor, 0.9)], ...SUBE },
          ),
          fueraDeLaPila,
        ),
      ];
    }),
  ];
}

/** Lo que mide de atrás a delante el tablero del objeto, que crece con sus instrucciones. */
const fondoDelObjeto = (hecho: Compilado | null): number => {
  if (hecho === null) return 13.6;
  const tiras = [...elGrafoDe(hecho, 'arreglado').tiras.values()].filter(({ muerta }) => !muerta);
  return Math.max(13.6, Math.max(...tiras.map(({ z }) => z)) - ATRAS + 0.85);
};

function elObjeto(situacion: Situacion): readonly Solido[] {
  const { hecho, esta, luz } = situacion;
  const escritas = lasEscritas(situacion);
  const fondo = fondoDelObjeto(esta('objeto') ? hecho : null);
  return [
    caja(
      'objeto-tablero',
      'objeto',
      [CENTRO_DEL_OBJETO, 0, ATRAS + fondo / 2],
      [BYTES.ancho + TABLAS.ancho, TABLERO, fondo],
      'laca',
      { luz: luz('objeto') * 0.5 },
    ),
    ...elBytecode(situacion, escritas),
    ...lasTablas(situacion, escritas),
  ];
}

/* ---- El archivo guardado ---- */

const Z_DEL_ARCHIVO = 6.35;
const DATOS = [
  { id: 'version', dice: 'versión', ancho: 3.4 },
  { id: 'marcas', dice: 'marcas', ancho: 3 },
  { id: 'hora-guardada', dice: 'hora', ancho: 3.9 },
  { id: 'tamano-guardado', dice: 'bytes', ancho: 2.9 },
] as const;

function elGuardado({ guardado, luz }: Situacion): readonly Solido[] {
  const hay = guardado !== undefined;
  const sale: V3 = [CENTRO_DEL_OBJETO, 0.05, ATRAS + 6];
  const valores: Readonly<Record<(typeof DATOS)[number]['id'], string>> = {
    version: '3627',
    marcas: '0',
    'hora-guardada': guardado ?? '',
    'tamano-guardado': '66',
  };
  let x = CENTRO_DEL_OBJETO - DATOS.reduce((total, { ancho }) => total + ancho + 0.12, -0.12) / 2;
  return [
    siEsta(
      hay,
      caja(
        'funda',
        'guardado',
        [CENTRO_DEL_OBJETO, 0, Z_DEL_ARCHIVO],
        [BYTES.ancho + TABLAS.ancho - 1.6, TABLERO, 3.9],
        'carton',
        { tono: -0.3 },
      ),
      sale,
    ),
    siEsta(
      hay,
      caja(
        'funda-nombre',
        'guardado',
        [CENTRO_DEL_OBJETO, TABLERO, Z_DEL_ARCHIVO - 1.2],
        [largo('mitad.cpython-314.pyc') + 0.8, 0.2, 1.08],
        'papel',
        { impresos: [letra('mitad.cpython-314.pyc', 1)], luz: luz('guardado'), ...SUBE },
      ),
      sale,
    ),
    ...DATOS.flatMap(({ id, dice, ancho }): readonly Solido[] => {
      const enX = x + ancho / 2;
      x += ancho + 0.12;
      return [
        siEsta(
          hay,
          caja(
            `${id}-rotulo`,
            'guardado',
            [enX, TABLERO, Z_DEL_ARCHIVO + 0.05],
            [ancho, 0.1, 1.04],
            'papel',
            {
              tono: -0.35,
              impresos: [letra(dice, 1)],
              ...SUBE,
            },
          ),
          sale,
        ),
        siEsta(
          hay,
          caja(id, 'guardado', [enX, TABLERO, Z_DEL_ARCHIVO + 1.2], [ancho, 0.3, 1.04], 'papel', {
            impresos: [letra(valores[id], 1)],
            luz: luz(id, 'guardado'),
            ...SUBE,
          }),
          sale,
        ),
      ];
    }),
  ];
}

function todo(estado: Estado): readonly Solido[] {
  const situacion = situacionDe(estado);
  const solidos = [
    ...elTexto(situacion),
    ...lasPiezas(situacion),
    ...elArbol(situacion),
    ...losNombres(situacion),
    ...laSecuencia(situacion),
    ...elGrafo(situacion),
    ...elObjeto(situacion),
    ...elGuardado(situacion),
  ];
  const { junto } = estado;
  if (junto === undefined) return solidos;
  return solidos.map((solido) => (junto.que.includes(solido.id) ? { ...solido, pieza: junto.con } : solido));
}

const { pose: POSE } = conCamara(todo(REPOSO), { grados: 0, altura: 60 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
