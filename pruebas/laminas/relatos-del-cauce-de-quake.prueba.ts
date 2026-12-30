/** Los números que se leen al tocar cada pieza salen del mismo nivel que se dibuja, o de la cuenta que el texto invita a hacer. */
import { describe, expect, it } from 'vitest';
import {
  CASOS,
  DE_LA_PUERTA,
  LA_DEL_FONDO,
  NIVEL,
  REPOSO,
  cortesDe,
  enMiles,
  estaMarcada,
} from '#contenido/laminas/lam-cauce-de-quake/casos.ts';
import type { Estado } from '#contenido/laminas/lam-cauce-de-quake/casos.ts';
import {
  CABEN,
  ESTALLA,
  PANTALLA,
  aLaVista,
  aristasDe,
  bordesDe,
  bytesDe,
  cercaEn,
  desdeElOjo,
  figuraDe,
  pasanLaPrueba,
  sinRepartir,
} from '#contenido/laminas/lam-cauce-de-quake/imagen.ts';
import type { Poligono } from '#contenido/laminas/lam-cauce-de-quake/imagen.ts';
import {
  ALTO,
  LAMPARAS,
  OJOS,
  TEXELES,
  TOPE,
  bajaHasta,
  hojasDe,
  medir,
} from '#contenido/laminas/lam-cauce-de-quake/nivel.ts';
import type { Cara, Punto } from '#contenido/laminas/lam-cauce-de-quake/nivel.ts';
import { tablasEn } from '#contenido/laminas/lam-cauce-de-quake/pantallas.ts';
import { RELATOS } from '#contenido/laminas/lam-cauce-de-quake/relatos.ts';

/* — Con qué se comparan ———————————————————————————————————————————————————————————————————————————— */

/** Lo que se lee en un apartado, sin las marcas de los enlaces ni de las citas. El primero no tiene título. */
const seLee = (pieza: string, titulo?: string): string =>
  (RELATOS[pieza]?.apartados.find((uno) => uno.titulo === titulo)?.parrafos ?? [])
    .join(' ')
    .replaceAll(/\{[^}]*\}/gu, '')
    .replaceAll(/\[([^\]]*)\]\([^)]*\)/gu, '$1');

const EN_LETRA =
  'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince'.split(' ');
const enLetra = (n: number): string => EN_LETRA[n] ?? String(n);
const conMayuscula = (texto: string): string => texto.slice(0, 1).toUpperCase() + texto.slice(1);
const conComa = (n: number, decimales: number): string => n.toFixed(decimales).replace('.', ',');
const redondo = (n: number): string => enMiles(Math.round(n));

const estadoDe = (cual: string, paso: number): Estado => {
  const suyo = CASOS[cual]?.[paso - 1];
  if (suyo === undefined) throw new Error(`no hay paso ${String(paso)} en ${cual}`);
  return suyo;
};
const caraDe = (id: string): Cara => {
  const suya = NIVEL.caras.find((cara) => cara.id === id);
  if (suya === undefined) throw new Error(`no hay ninguna pared ${id}`);
  return suya;
};
const poligonoDe = ({ imagen }: Estado, id: string): Poligono => {
  const suyo = imagen.poligonos.find((uno) => uno.id === id);
  if (suyo === undefined) throw new Error(`no ha llegado a la pantalla ${id}`);
  return suyo;
};
const hojaEn = (punto: Punto): number => {
  const { fin } = bajaHasta(NIVEL.arbol, punto);
  return fin.clase === 'hoja' ? fin.numero : 0;
};
const conTramo = ({ imagen }: Estado): ReadonlySet<string> => new Set(imagen.tramos.map(({ de }) => de));
const sinTramo = (estado: Estado): readonly string[] =>
  estado.imagen.poligonos.map(({ id }) => id).filter((id) => !conTramo(estado).has(id));
const marcadas = ({ nivel, marcas }: Estado): readonly number[] =>
  nivel.hojas.filter(({ numero }) => estaMarcada(marcas, numero)).map(({ numero }) => numero);
const filaDe = (hoja: number): readonly number[] => [...(NIVEL.listas.get(hoja)?.keys() ?? [])];

/** El suelo y el techo son dos polígonos más que las paredes. */
const TODOS = NIVEL.caras.length + 2;
const PIXELES = PANTALLA.ancho * PANTALLA.alto;
const [OJO_X, OJO_Y] = REPOSO.ojo.en;
const AL_PILAR = caraDe('pilar-sur').en - OJO_Y;
const AL_FONDO_DEL_SALON = caraDe(LA_DEL_FONDO).en - OJO_Y;
const AL_FONDO = caraDe('fondo-norte').en - OJO_Y;
/** El mapa de luz de la pared del fondo del salón: siete filas de once medidas, de abajo arriba. */
const LUZ = medir(caraDe(LA_DEL_FONDO), NIVEL.caras);
const luzEn = (s: number, fila: number): number => LUZ[fila * 11 + s]?.valor ?? -1;
const BYTES = REPOSO.imagen.superficies.reduce((suma, { bytes }) => suma + bytes, 0);

/** Los planos por los que se podría cortar primero, y las paredes que partiría cada uno. */
const CORTES_POSIBLES: ReadonlyMap<string, number> = new Map(
  NIVEL.caras.map(({ eje, en }) => [
    `${eje === 0 ? 'x' : 'y'} = ${String(en)}`,
    NIVEL.caras.filter((otra) => otra.eje !== eje && otra.desde < en && otra.hasta > en).length,
  ]),
);
/** Las paredes de las hojas a las que se llega con la lista del ojo, y las que siguen después de recorrer el árbol. */
const DE_LA_LISTA = new Set(
  NIVEL.hojas.filter(({ numero }) => filaDe(6).includes(numero)).flatMap(({ caras }) => caras),
);
const EN_EL_RECORRIDO = new Set(REPOSO.imagen.recorrido.lista.map(({ id }) => id));
const SE_QUITAN = [...DE_LA_LISTA].filter((id) => !EN_EL_RECORRIDO.has(id));
const DE_LA_ENTRADA = NIVEL.hojas.find(({ numero }) => numero === 9)?.caras ?? [];

/** Lo que da una lámpara sola a lo ancho de la pared del fondo, en la fila que queda más cerca de su altura. */
const DE_UNA_EN_UNA = [0, 1].map((cual) => {
  const suyas = medir(caraDe(LA_DEL_FONDO), NIVEL.caras, LAMPARAS.slice(cual, cual + 1));
  return Array.from({ length: 11 }, (_, s) => suyas[4 * 11 + s]?.valor ?? -1);
});
const [LA_DEL_OESTE = { en: [0, 0], alto: 0 }] = LAMPARAS;
const LEJOS_DE_LA_PARED = (caraDe(LA_DEL_FONDO).en - LA_DEL_OESTE.en[1]) * TEXELES;

/** Lo que cuesta un téxel de mezclar y uno de pintar, en ciclos de un Pentium: Abrash, capítulo 68. */
const [MEZCLAR, PINTAR] = [2.25, 7.5];

/** La pared del oeste mirando al noroeste, con la profundidad y el téxel que hay en una columna. */
const EN_DIAGONAL = estadoDe('de-16-en-16', 1);
const enLaColumna = (u: number): { readonly z: number; readonly texel: number } => {
  const pared = poligonoDe(EN_DIAGONAL, 'salon-oeste');
  const z = 1 / cercaEn(pared, [u, PANTALLA.alto / 2]);
  // La pared está a la izquierda del ojo, en x = 0. Con lo lejos que está el punto en línea recta sale dónde cae.
  const alLado = (u - PANTALLA.ancho / 2) / (PANTALLA.ancho / 2);
  const enLinea = Math.hypot(z, z * alLado);
  return { z, texel: (OJO_Y + Math.sqrt(enLinea ** 2 - OJO_X ** 2) - caraDe('salon-oeste').desde) * TEXELES };
};

type Cuenta = readonly [pieza: string, titulo: string | undefined, dice: () => readonly string[]];
const LO_QUE_CUENTAN: readonly Cuenta[] = [
  [
    'nivel',
    undefined,
    () => [
      // Una unidad son dos pies, y un pie, 0,3048 metros.
      `mide ${conComa(24 * 2 * 0.3048, 1)} metros por ${String(Math.round(28 * 2 * 0.3048))}.`,
      `la entrada, con un ${String(hojaEn([3, 4]))}, y el almacén, con un ${String(hojaEn([15, 4]))}.`,
      `la sala del fondo, con un ${String(hojaEn([8, 25]))}, y la capilla, con un ${String(hojaEn([20, 25]))}.`,
      `A la derecha, con un ${String(hojaEn([19, 14]))}, hay un pasillo.`,
    ],
  ],
  [
    'nivel',
    'Once de cuarenta',
    () => [
      `${enLetra(conTramo(REPOSO).size)} polígonos, de ${TODOS === 40 ? 'cuarenta' : String(TODOS)} que hay`,
      `los ${TODOS - conTramo(REPOSO).size === 29 ? 'veintinueve' : '?'} que faltan`,
      `${conMayuscula(enLetra(NIVEL.caras.length - DE_LA_LISTA.size))} están en sitios que no se ven`,
      `Los ${enLetra(DE_LA_ENTRADA.length)} de la entrada`,
      `otros ${enLetra(SE_QUITAN.filter((id) => !DE_LA_ENTRADA.includes(id)).length)} miran hacia el otro lado`,
      `Quedan ${enLetra(EN_EL_RECORRIDO.size)}`,
      `${enLetra(EN_EL_RECORRIDO.size - REPOSO.imagen.poligonos.length)} caen detrás del ojo`,
      `a otros ${enLetra(sinTramo(REPOSO).length)} los tapan`,
    ],
  ],
  [
    'arbol',
    undefined,
    () => [
      `de las seis salas han salido ${enLetra(NIVEL.hojas.length)}`,
      `hay que dejarlo en ${enLetra(
        new Set(
          [
            [6, 12],
            [8, 12],
            [2, 12],
            [6, 19],
          ].map(([x = 0, y = 0]) => hojaEn([x, y])),
        ).size,
      )}`,
    ],
  ],
  [
    'arbol',
    'Por dónde se corta',
    () => [
      `salen ${enLetra(CORTES_POSIBLES.size)} líneas distintas`,
      `la de x = 7 partiría ${enLetra(CORTES_POSIBLES.get('x = 7') ?? -1)} paredes`,
      `hay ${enLetra([...CORTES_POSIBLES.values()].filter((parte) => parte === 0).length)} que no partirían ninguna`,
      `va por y = ${String(cortesDe(NIVEL.arbol)[0]?.en)}, que está a ${String(28 / 2 - 8)} del centro`,
      `La de y = 21 está a ${String(21 - 28 / 2)}.`,
    ],
  ],
  [
    'arbol',
    'En qué hoja está un punto',
    () => [
      `El ojo está en (${String(OJO_X)}, ${conComa(OJO_Y, 1)})`,
      `Ya es la hoja ${String(hojaEn(REPOSO.ojo.en))}, con ${enLetra(bajaHasta(NIVEL.arbol, REPOSO.ojo.en).por.length)} comparaciones`,
    ],
  ],
  [
    'listas',
    undefined,
    () => {
      const [a, b, c] = NIVEL.hojas
        .map(({ numero }) => numero)
        .filter((una) => !filaDe(6).includes(una))
        .toSorted();
      return [`faltan la ${String(a)}, la ${String(b)} y la ${String(c)}`];
    },
  ],
  [
    'listas',
    'Igual del derecho y del revés',
    () => {
      const llenos = NIVEL.hojas.reduce((suma, { numero }) => suma + filaDe(numero).length, 0);
      const cuantasVen = (hoja: number): number =>
        NIVEL.hojas.filter(({ numero }) => filaDe(numero).includes(hoja)).length;
      return [
        `De los ${String(llenos)} sitios llenos, ${enLetra(NIVEL.hojas.length)} son`,
        `los otros ${String(llenos - NIVEL.hojas.length)} van por parejas`,
        `la 1, está en las ${enLetra(cuantasVen(1))} filas`,
        `el almacén solo está en ${enLetra(cuantasVen(8))}.`,
      ];
    },
  ],
  [
    'listas',
    'Le sobra, pero no le falta',
    () => [
      `las ${enLetra(filaDe(6).length)} hojas de la lista suman ${String(DE_LA_LISTA.size + 2)} polígonos`,
      `a la vista hay ${String(conTramo(REPOSO).size)}`,
    ],
  ],
  [
    'lamparas',
    'Una lámpara y un punto de la pared',
    () => {
      const enLinea = LEJOS_DE_LA_PARED;
      const deLado = Math.hypot(enLinea, 3 * TEXELES);
      const queda = 0.5 + (0.5 * enLinea) / deLado;
      return [
        `son ${String(enLinea)} téxeles, así que llegan 300 − ${String(enLinea)} = ${String(300 - enLinea)}`,
        `Se apunta la mitad, ${String(Math.round(DE_UNA_EN_UNA[0]?.[2] ?? -1))}`,
        `la distancia es de ${String(Math.round(deLado))} téxeles`,
        `pierde un ${String(Math.round(100 * (1 - queda)))} %`,
        `(300 − 167) × 0,98 ÷ 2 = ${String(Math.round(DE_UNA_EN_UNA[0]?.[5] ?? -1))}`,
      ];
    },
  ],
  [
    'lamparas',
    'Dónde empieza la sombra',
    () => {
      const ciegas = (DE_UNA_EN_UNA[0] ?? []).flatMap((valor, s) => (valor === 0 ? [s] : []));
      const [pilar, pared] = [caraDe('pilar-oeste'), caraDe(LA_DEL_FONDO)];
      const [ancho, largo] = [pilar.en - LA_DEL_OESTE.en[0], pilar.hasta - LA_DEL_OESTE.en[1]];
      const queda = pared.en - pilar.hasta;
      const sombra = pilar.en + (queda * ancho) / largo;
      const medidas = NIVEL.caras.reduce(
        (suma, { desde, hasta }) => suma + (hasta - desde + 1) * (ALTO + 1),
        0,
      );
      // La primera medida a oscuras es la siguiente a la raya.
      expect(ciegas).toEqual([sombra + 1, sombra + 2, sombra + 3]);
      return [
        `en (${LA_DEL_OESTE.en.join(', ')}), a la esquina del pilar, en (${String(pilar.en)}, ${String(pilar.hasta)})`,
        `se avanzan ${String(ancho)} a lo ancho y ${String(largo)} a lo largo`,
        `quedan ${String(queda)} a lo largo, que son ${String(sombra - pilar.en)} a lo ancho, y la sombra empieza en x = ${String(sombra)}.`,
        `hay ${String(medidas)} medidas y ${enLetra(LAMPARAS.length)} lámparas, son ${enMiles(medidas * LAMPARAS.length)} rectas`,
      ];
    },
  ],
  [
    'luz',
    'De izquierda a derecha, a la altura de los ojos',
    () => {
      const fila = Array.from({ length: 11 }, (_, s) => String(Math.round(luzEn(s, 3))));
      return [`Pone ${fila.slice(0, 10).join(', ')} y ${fila[10] ?? ''}.`];
    },
  ],
  [
    'luz',
    'Con las cuatro esquinas no basta',
    () => [
      `tienen ${[luzEn(0, 0), luzEn(10, 0), luzEn(0, 6)].map((uno) => String(Math.round(uno))).join(', ')} y ${String(Math.round(luzEn(10, 6)))}`,
      `el ${String(Math.round(Math.max(...LUZ.map(({ valor }) => valor))))} que hay en medio`,
    ],
  ],
  [
    'luz',
    'Ninguna sombra acaba en una raya',
    () => [
      `se ilumina con ${conComa((Math.round(luzEn(2, 3)) + Math.round(luzEn(3, 3))) / 2, 1)}, que es la media`,
    ],
  ],
  [
    'luz',
    'Estalla algo',
    () => {
      const medidas = estadoDe('una-explosion', 1).medidas ?? [];
      return [
        `alcanza ${String(ESTALLA)} téxeles`,
        `${String(medidas.filter((uno) => uno >= TOPE).length)} de las ${String(medidas.length)} llegan a ${String(TOPE)}`,
      ];
    },
  ],
  [
    'ojo',
    'Dónde cae el pilar en la pantalla',
    () => {
      const us = poligonoDe(REPOSO, 'pilar-sur').contorno.map(([u]) => u);
      return [
        `está ${conComa(AL_PILAR, 1)} por delante`,
        `160 × 1 ÷ ${conComa(AL_PILAR, 1)} = ${String(Math.round(160 / AL_PILAR))} columnas`,
        `ocupa de la ${String(Math.round(Math.min(...us)))} a la ${String(Math.round(Math.max(...us)))}.`,
      ];
    },
  ],
  [
    'ojo',
    'Pegado al pilar',
    () => {
      const cerca = estadoDe('andar', 1);
      const falta = caraDe('pilar-sur').en - cerca.ojo.en[1];
      return [
        `hasta ${conComa(falta, 1)}, la misma cuenta da ${String(Math.round(160 / falta))} columnas a cada lado`,
        `lleva ${enLetra(cerca.imagen.poligonos.length)} polígonos hasta la pantalla para que se vea ${enLetra(conTramo(cerca).size)}.`,
      ];
    },
  ],
  [
    'marcas',
    undefined,
    () => {
      const puestas = [...new Set(REPOSO.marcas.de.values())].toSorted((a, b) => b - a).slice(0, 4);
      return [`pone ${puestas.slice(0, 3).join(', ')} o ${String(puestas[3])}.`];
    },
  ],
  ['marcas', 'Se olvidan las viejas sin tocarlas', () => [`se ahorra borrar ${enLetra(NIVEL.hojas.length)}`]],
  [
    'marcas',
    'De la hoja hacia arriba',
    () => {
      const cortes = cortesDe(NIVEL.arbol);
      const conMarca = cortes.filter((corte) =>
        hojasDe(corte).some((hoja) => marcadas(REPOSO).includes(hoja.numero)),
      );
      const [suelto] = cortes.filter((corte) => !conMarca.includes(corte));
      return [
        `${conMayuscula(enLetra(conMarca.length))} de los ${enLetra(cortes.length)} cortes acaban con el ${String(REPOSO.marcas.vuelta)}`,
        `El que falta es ${suelto?.eje === 0 ? 'x' : 'y'}${String(suelto?.en)}, del que solo cuelgan la hoja ${(suelto === undefined ? [] : hojasDe(suelto)).map(({ numero }) => numero).join(' y ')} y el pilar`,
      ];
    },
  ],
  [
    'marcas',
    'Cuándo se vuelve a escribir',
    () => [
      `escribe un ${String(estadoDe('andar', 2).marcas.vuelta)} en ${enLetra(marcadas(estadoDe('andar', 2)).length)} hojas`,
      `un ${String(estadoDe('andar', 3).marcas.vuelta)} en las ${enLetra(marcadas(estadoDe('andar', 3)).length)}.`,
    ],
  ],
  [
    'marcas',
    '¿Y cuando se acabe el contador?',
    () => [`tardaría ${String(Math.floor(2 ** 31 / 60 / (24 * 60 * 60)))} días`],
  ],
  [
    'piramide',
    'Se pregunta por la caja',
    () => {
      const este = estadoDe('girar', 1);
      const sala = NIVEL.hojas.find(({ numero }) => numero === 3);
      const [x0, y0, x1, y1] = sala?.marco ?? [0, 0, 0, 0];
      const [alLado, , delante] = desdeElOjo(este.ojo, [x1, y0], OJOS);
      expect(este.imagen.recorrido.hojas.has(3)).toBe(false);
      return [
        `la de la hoja 3 va de (${String(x0)}, ${String(y0)}) a (${String(x1)}, ${String(y1)})`,
        `es (${String(x1)}, ${String(y0)}), que queda ${redondo(delante)} por delante del ojo y ${conComa(-alLado, 1)} a su izquierda`,
        `se descartan las ${enLetra(sala?.caras.length ?? -1)} paredes de la sala`,
      ];
    },
  ],
  [
    'piramide',
    'La hoja que se cuela',
    () => {
      const este = estadoDe('girar', 1);
      const [alLado, , delante] = desdeElOjo(este.ojo, [5, 8], OJOS);
      const [x0, y0, x1, y1] = NIVEL.hojas.find(({ numero }) => numero === 7)?.marco ?? [0, 0, 0, 0];
      // Está entera a la espalda, y aun así se mira.
      expect(x1).toBeLessThan(OJO_X);
      expect(este.imagen.recorrido.hojas.has(7)).toBe(true);
      expect(x0).toBe(0);
      return [
        `la esquina (${String(x1)}, ${String(y0)}), que está ${redondo(-delante)} por detrás y ${conComa(alLado, 1)} a la derecha`,
        `la (${String(x1)}, ${String(y1)}) tampoco`,
      ];
    },
  ],
  [
    'piramide',
    'Una pared a medias',
    () => {
      const { en, desde, hasta } = caraDe('salon-oeste');
      const entra = OJO_Y + (OJO_X - en);
      const z = 1 / poligonoDe(REPOSO, 'salon-oeste').masCerca;
      expect(OJO_Y + z).toBeCloseTo(entra, 9);
      return [
        `queda ${String(OJO_X - en)} a la izquierda`,
        `en y = ${conComa(entra, 1)}.`,
        `de las ${String(hasta - desde)} unidades que mide quedan ${conComa(hasta - entra, 1)}.`,
      ];
    },
  ],
  [
    'aristas',
    undefined,
    () => [`${conMayuscula(enLetra(REPOSO.imagen.poligonos.length))} polígonos proyectados`],
  ],
  [
    'aristas',
    'Un borde es una suma por línea',
    () => {
      const arriba = poligonoDe(REPOSO, 'salon-oeste')
        .contorno.filter(([, v]) => v < PANTALLA.alto / 2)
        .toSorted(([a], [b]) => a - b);
      const [[u0, v0], [u1, v1]] = [arriba.at(0) ?? [0, 0], arriba.at(-1) ?? [0, 0]];
      const avanza = (u1 - u0) / (v1 - v0);
      return [
        `entra por la línea ${redondo(v0)} en la columna ${redondo(u0)} y avanza ${redondo(avanza)} columnas en cada línea`,
        `En la ${redondo(v0 + 1)} va por la ${redondo(u0 + avanza)}, en la ${redondo(v0 + 2)} por la ${redondo(u0 + 2 * avanza)}, y así hasta la ${String(Math.floor(u1))}.`,
      ];
    },
  ],
  [
    'aristas',
    'De 56 lados a 32',
    () => {
      const { poligonos } = REPOSO.imagen;
      const lados = poligonos.reduce((suma, { contorno }) => suma + contorno.length, 0);
      const tumbados = poligonos.reduce(
        (suma, { contorno }) =>
          suma +
          contorno.filter(([, v], i) => Math.abs(v - (contorno[(i + 1) % contorno.length]?.[1] ?? v)) < 0.5)
            .length,
        0,
      );
      expect([lados, aristasDe(poligonos)]).toEqual([56, 32]);
      return [
        `${conMayuscula(enLetra(tumbados))} están tumbados`,
        `Otros ${enLetra(lados - tumbados - aristasDe(poligonos))} ya los había apuntado`,
      ];
    },
  ],
  [
    'aristas',
    'Dos con el mismo turno',
    () => {
      const [uno, otro] = [poligonoDe(REPOSO, LA_DEL_FONDO), poligonoDe(REPOSO, 'salon-norte-2')];
      expect(uno.turno).toBe(otro.turno);
      return [
        `El pilar lleva el ${String(poligonoDe(REPOSO, 'pilar-sur').turno)}, y los dos trozos de la pared del fondo llevan los dos el ${String(uno.turno)}.`,
      ];
    },
  ],
  [
    'aristas',
    'Si la lista se llena',
    () => {
      const { sitio } = estadoDe('no-caben', 1);
      expect(REPOSO.imagen.poligonos.slice(sitio).map(({ id }) => id)).toEqual(['techo', 'suelo']);
      return [`Con sitio para ${enLetra(sitio)} se pierden el techo y el suelo`];
    },
  ],
  ['tramos', undefined, () => [`repartidas en ${String(REPOSO.imagen.tramos.length)} trozos`]],
  [
    'tramos',
    'Solo se decide en los bordes',
    () => {
      const cuantos = bordesDe(REPOSO.imagen.poligonos, PANTALLA.alto / 2).length;
      return [
        `tiene ${String(PANTALLA.ancho)} píxeles y ${String(cuantos)} bordes, así que basta con decidir ${String(cuantos)} veces`,
      ];
    },
  ],
  [
    'tramos',
    'Los que se quedan sin nada',
    () => {
      expect(sinTramo(REPOSO)).toEqual(['fondo-oeste', 'capilla-este']);
      return [
        `De los ${enLetra(REPOSO.imagen.poligonos.length)} que estaban en la pantalla, ${enLetra(sinTramo(REPOSO).length)} no consiguen`,
        `la puerta cerrada son ${enLetra(sinTramo(estadoDe('cerrar-la-puerta', 2)).length)} los que se quedan`,
      ];
    },
  ],
  [
    'tramos',
    'Lo que se habría pintado dos veces',
    () => {
      const enteros = sinRepartir(REPOSO.imagen.poligonos);
      return [
        `serían ${enMiles(enteros)} píxeles en una pantalla de ${enMiles(PIXELES)}, un ${String(Math.round((100 * enteros) / PIXELES - 100))} % de más`,
      ];
    },
  ],
  [
    'cache',
    undefined,
    () => {
      const pared = caraDe('salon-oeste');
      return [
        `mide ${String((pared.hasta - pared.desde) * TEXELES)} téxeles por ${String(ALTO * TEXELES)} y ocupa aquí ${enMiles(bytesDe(pared, 0))} bytes`,
      ];
    },
  ],
  [
    'cache',
    'Se paga la primera vez',
    () => {
      const [mezclar, pintar] = [BYTES * MEZCLAR, PIXELES * PINTAR];
      expect(estadoDe('se-llena-la-cache', 1).hechas).toEqual([]);
      return [
        `Las ${enLetra(REPOSO.imagen.superficies.length)} paredes que se ven suman ${enMiles(BYTES)} téxeles`,
        `son unos ${redondo(mezclar / 10_000)}0\u202F000 en total`,
        `Pintar los ${enMiles(PIXELES)} píxeles de la pantalla, a 7,5 cada uno, son ${enMiles(pintar)}.`,
        `costaría un ${String(Math.round((100 * mezclar) / pintar))} % más`,
      ];
    },
  ],
  [
    'cache',
    'La misma pared en dos tamaños',
    () => {
      const pared = caraDe(LA_DEL_FONDO);
      const suya = REPOSO.imagen.superficies.find(({ id }) => id === LA_DEL_FONDO);
      expect(suya?.tamano).toBe(1);
      expect(estadoDe('se-llena-la-cache', 2).hechas.map(({ id, tamano }) => [id, tamano])).toContainEqual([
        LA_DEL_FONDO,
        0,
      ]);
      return [
        `está a ${conComa(AL_FONDO_DEL_SALON, 1)}, y un téxel suyo mide en la pantalla 160 ÷ ${conComa(AL_FONDO_DEL_SALON, 1)} ÷ 16 = ${conComa(160 / AL_FONDO_DEL_SALON / 16, 2)} píxeles`,
        `${String(((pared.hasta - pared.desde) * TEXELES) / 2)} × ${String((ALTO * TEXELES) / 2)}, que son ${String(suya?.bytes)} bytes en lugar de ${enMiles(bytesDe(pared, 0))}.`,
      ];
    },
  ],
  [
    'cache',
    'Una aguja que da vueltas',
    () => {
      expect((600 * 1024) / CABEN).toBe(7.5);
      const { cache } = estadoDe('se-llena-la-cache', 4);
      expect(cache.bloques.some(({ de }) => de?.id === LA_DEL_FONDO && de.tamano === 1)).toBe(false);
      return [
        'Aquí hay siete veces y media menos, y a la cuarta imagen la aguja se lleva la pared del fondo',
      ];
    },
  ],
  [
    'imagen',
    undefined,
    () => {
      const { desde, hasta } = caraDe('pilar-sur');
      const [, tramo] = aLaVista(REPOSO.imagen).flatMap(({ poligono, u }) =>
        poligono.id === 'pilar-sur' ? u : [],
      );
      const [empieza] = aLaVista(REPOSO.imagen).flatMap(({ poligono, u }) =>
        poligono.id === 'pilar-sur' ? u : [],
      );
      return [
        `tiene ${String((hasta - desde) * TEXELES)} de ancho y en la pantalla ocupa ${String((tramo ?? 0) - (empieza ?? 0))} columnas`,
      ];
    },
  ],
  [
    'imagen',
    'La mitad de la pared no está en la mitad',
    () => {
      const [una, medio, otra] = [enLaColumna(0), enLaColumna(105), enLaColumna(210)];
      const [z0, z1] = [conComa(una.z, 2), conComa(otra.z, 2)];
      const [t0, t1] = [Math.round(una.texel), Math.round(otra.texel)];
      // Con los números tal como se leen, para que salga lo mismo con lápiz.
      const [a, b] = [Number(z0.replace(',', '.')), Number(z1.replace(',', '.'))];
      const [arriba, abajo] = [(t0 / a + t1 / b) / 2, (1 / a + 1 / b) / 2];
      expect(Math.round(Number(arriba.toFixed(2)) / Number(abajo.toFixed(4)))).toBe(Math.round(medio.texel));
      return [
        `En la columna 0 está a ${z0} y le toca el téxel ${String(t0)}.`,
        `En la 210 está a ${z1} y le toca el ${String(t1)}.`,
        `la media de los dos sería el ${String(Math.round((t0 + t1) / 2))}`,
        `es ${conComa(arriba, 2)}, la de 1 ÷ ${z0} y 1 ÷ ${z1} es ${conComa(abajo, 4)}`,
        `sale el ${String(Math.round(medio.texel))}, que es el bueno`,
      ];
    },
  ],
  [
    'imagen',
    'Quince divisiones en vez de 210',
    () => {
      const pared = caraDe('salon-oeste');
      const [juntas, conDos, conQuince] = (['uno a uno', 'a pasos iguales', 'cada 16'] as const).map(
        (reparto) =>
          tablasEn(EN_DIAGONAL.ojo, pared, [0, 210], reparto)
            .slice(1)
            .map(({ desde }) => desde),
      );
      const seAparta = (cuales: readonly number[] = []): number =>
        Math.max(...(juntas ?? []).map((u, i) => Math.abs(u - (cuales[i] ?? Infinity))));
      expect(aLaVista(EN_DIAGONAL.imagen)[0]?.u).toEqual([0, 210]);
      return [
        `En esta pared son ${enLetra(Math.ceil(210 / 16) + 1)}, y la junta que peor queda se aparta ${conComa(seAparta(conQuince), 2)} píxeles`,
        `hay una junta que se va ${redondo(seAparta(conDos))} píxeles`,
      ];
    },
  ],
  [
    'imagen',
    'Cuántas imágenes por segundo',
    () => [
      `salen unos ${String(Math.round(MEZCLAR + PINTAR))} ciclos por píxel. A 640 × 400 son ${enMiles(640 * 400)} píxeles, o sea ${conComa((640 * 400 * 10) / 1e6, 2)} millones de ciclos`,
      `Caben ${String(Math.floor(100e6 / (640 * 400 * 10)))} imágenes`,
    ],
  ],
  [
    'profundidad',
    undefined,
    () => {
      expect(AL_FONDO / AL_PILAR).toBeGreaterThan(3);
      return [
        `El pilar, a ${conComa(AL_PILAR, 1)}, queda más del triple de alto`,
        `que está a ${conComa(AL_FONDO, 1)}.`,
      ];
    },
  ],
  [
    'profundidad',
    'Restar siempre lo mismo',
    () => {
      const pared = poligonoDe(REPOSO, 'salon-oeste');
      const [una, dos, tres] = [0, 1, 2].map((u) => `${redondo(960 * cercaEn(pared, [u, 100]))}/960`);
      const ultima = Math.floor(Math.max(...pared.contorno.map(([u]) => u)));
      return [
        `vale ${String(una)} en la columna 0, ${String(dos)} en la 1 y ${String(tres)} en la 2, y hasta la ${String(ultima)} se quita 1/960`,
        `iría de ${redondo(1 / pared.masCerca)} a ${conComa(AL_FONDO_DEL_SALON, 1)} cada vez más deprisa`,
      ];
    },
  ],
  [
    'profundidad',
    'De lejos se confunde',
    () => {
      const [a, b, c, d] = [100, 101, 1000, 1020].map((lejos) => String(Math.floor(32_768 / lejos)));
      return [
        `Lo que está a 100 téxeles lleva un ${String(a)} y lo que está a 101, un ${String(b)}`,
        `A 1000 sale ${String(c)}, y a 1020 sale otra vez ${String(d)}.`,
      ];
    },
  ],
  [
    'monstruo',
    'Asoma por un lado',
    () => {
      const figura = figuraDe(REPOSO.ojo, REPOSO.monstruo);
      const { todos, pasan } = pasanLaPrueba(figura, REPOSO.imagen);
      const escondido = estadoDe('detras-del-pilar', 2);
      const suyos = pasanLaPrueba(figuraDe(escondido.ojo, escondido.monstruo), escondido.imagen);
      expect(suyos.pasan).toBe(0);
      expect(estadoDe('detras-del-pilar', 3).imagen.recorrido.hojas.has(5)).toBe(false);
      return [
        `Está a ${conComa(1 / figura.cerca, 1)}, y en todos sus píxeles lleva 1 ÷ ${conComa(1 / figura.cerca, 1)} = ${conComa(figura.cerca, 3)}.`,
        `en el búfer pone ${conComa(1 / AL_PILAR, 3)}, que es más`,
        `la pared del fondo pone ${conComa(1 / AL_FONDO_DEL_SALON, 3)}, y se pinta encima`,
        `De sus ${String(todos)} píxeles salen ${String(pasan)}.`,
        `se comparan ${String(suyos.todos)} para no pintar ninguno`,
      ];
    },
  ],
  [
    'puerta',
    'Qué turno le toca',
    () => {
      const cerrada = estadoDe('cerrar-la-puerta', 2);
      const turno = (id: string): string => String(poligonoDe(cerrada, id).turno);
      const delFondo = cerrada.imagen.poligonos
        .filter(({ id }) => id.startsWith('fondo-'))
        .map((uno) => uno.turno);
      return [
        `Esta cae entera en la ${String(DE_LA_PUERTA.hoja)} y lleva el ${turno('puerta')}.`,
        `con el ${turno('pilar-sur')} y el ${turno('salon-oeste')}, van delante`,
        `del ${String(Math.min(...delFondo))} al ${String(Math.max(...delFondo))}, van detrás`,
      ];
    },
  ],
  [
    'puerta',
    'Lo que ahorra al cerrarse',
    () => {
      const cerrada = estadoDe('cerrar-la-puerta', 2);
      return [
        `de ${enLetra(conTramo(REPOSO).size)} polígonos a la vista se pasa a ${enLetra(conTramo(cerrada).size)}`,
        `a la pantalla han llegado ${enLetra(cerrada.imagen.poligonos.length)}. Los ${enLetra(sinTramo(cerrada).length)} que tapa`,
      ];
    },
  ],
  [
    'puerta',
    'La luz la atraviesa',
    () => {
      const cual = LAMPARAS.findIndex(({ en }) => hojaEn(en) === 3);
      const suyas = medir(caraDe('salon-este'), NIVEL.caras, LAMPARAS.slice(cual, cual + 1));
      return [`llega a poner ${redondo(Math.max(...suyas.map(({ valor }) => valor)))} en la pared del este`];
    },
  ],
];

describe('los números que se leen al tocar cada pieza', () => {
  it.each(LO_QUE_CUENTAN)('%s, %s', (pieza, titulo, dice) => {
    const texto = seLee(pieza, titulo);
    for (const trozo of dice()) expect(texto).toContain(trozo);
  });
});
