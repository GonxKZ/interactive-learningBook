/** Lo que se puede señalar: cada píxel con su número, cada casilla con su color, el programa y las cuentas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { comoHaSalido, lectura } from './motor.ts';
import type { Estado } from './motor.ts';
import { CASILLAS, COLUMNAS, DEL_RIO, LINEAS, PIXELES, casillasDe, colorDe, nombreDe } from './paisaje.ts';
import type { Color } from './paisaje.ts';

export const RAICES: readonly IdPieza[] = [
  'imagen',
  'lectura',
  'paleta',
  'programa',
  'outs',
  'nevadas',
  'mezcladas',
];

const SUELTA = { padre: null, partes: [], relaciones: [] } as const;

const veces = (cuantas: number, una: string, varias: string): string =>
  `${cuantas} ${cuantas === 1 ? una : varias}`;

/** El color con el que se vio un píxel, o `null` si la lectura no ha llegado. */
export function colorVisto({ cambio, leido }: Estado, pixel: number): Color | null {
  const cuantas = leido[pixel] ?? null;
  return cuantas === null ? null : colorDe(cambio, PIXELES[pixel] ?? 0, cuantas);
}

function elPixel(estado: Estado, linea: number, columna: number): PiezaViva {
  const pixel = linea * COLUMNAS + columna;
  const casilla = PIXELES[pixel] ?? 0;
  const color = colorVisto(estado, pixel);
  const nieve = estado.nieve.includes(pixel);
  return {
    ...SUELTA,
    id: `imagen/${linea}-${columna}`,
    padre: 'imagen',
    nombre: `Píxel ${columna} de la línea ${linea}`,
    valor: `guarda un ${casilla}${color === null ? '' : `, ${nieve ? 'ha salido nieve' : nombreDe(color)}`}`,
    explicacion:
      color === null
        ? 'Todavía no se ha mandado en esta imagen.'
        : nieve
          ? 'Alguien estaba escribiendo en la tabla cuando la tarjeta fue a mirar su color.'
          : `Al mandarlo se ha mirado la casilla ${casilla}. El número no lo ha tocado nadie desde el principio.`,
    relaciones: [
      { tipo: 'apunta', hacia: `paleta/${casilla}`, explicacion: 'Su byte es el número de esa casilla.' },
    ],
  };
}

function laCasilla({ cambio, veces: cambios, toca }: Estado, casilla: number): PiezaViva {
  const suyas = cambios[casilla] ?? 0;
  const cuantos = PIXELES.filter((una) => una === casilla).length;
  return {
    ...SUELTA,
    id: `paleta/${casilla}`,
    padre: 'paleta',
    nombre: `Casilla ${casilla}`,
    valor: nombreDe(colorDe(cambio, casilla, suyas)),
    explicacion: `La usan ${veces(cuantos, 'píxel', 'píxeles')}. ${
      casilla >= casillasDe(cambio)
        ? 'Este cambio no la toca.'
        : toca === null || casilla < toca
          ? `Se ha cambiado ${veces(suyas, 'vez', 'veces')}.`
          : 'Todavía tiene el color de antes, y le va a tocar.'
    }`,
    relaciones: [
      { tipo: 'traduce', hacia: 'imagen', explicacion: `Da color a los píxeles que guardan un ${casilla}.` },
    ],
  };
}

function elPrograma({ cambio, cuando, toca, cual, porTurno }: Estado): PiezaViva {
  return {
    ...SUELTA,
    id: 'programa',
    nombre: 'El programa',
    valor:
      toca !== null
        ? `va por la casilla ${toca} de ${casillasDe(cambio)}`
        : cual === 0
          ? 'sin empezar'
          : `cambio ${cual} hecho`,
    explicacion: `${
      cambio === 'rio'
        ? `En cada imagen corre un puesto los ${DEL_RIO} tonos del agua.`
        : `En cada imagen cambia las ${CASILLAS} casillas, para teñirlo todo de rojo o quitarle un poco.`
    } ${
      cuando === 'en-la-vuelta'
        ? 'Solo escribe mientras el monitor vuelve arriba.'
        : 'Escribe en cuanto empieza la imagen, sin mirar por dónde va la lectura.'
    } Le caben ${veces(porTurno, 'casilla', 'casillas')} por turno.`,
    relaciones: [
      { tipo: 'transforma', hacia: 'paleta', explicacion: 'Cambia los colores y no toca los píxeles.' },
    ],
  };
}

function laImagen({ leido, ultima, imagenes }: Estado): PiezaViva {
  const lineas = leido.filter((una) => una !== null).length / COLUMNAS;
  return {
    ...SUELTA,
    id: 'imagen',
    nombre: 'La imagen',
    valor:
      lineas === LINEAS ? `la ${imagenes}, acabada` : `la ${imagenes + 1}, ${lineas} de ${LINEAS} líneas`,
    explicacion:
      ultima === null
        ? `Son ${PIXELES.length} bytes con números del 0 al 15. El programa los pintó al empezar y ya no los toca.`
        : `La última acabó ${comoHaSalido(ultima)}. Sus ${PIXELES.length} bytes son los mismos que al empezar.`,
    partes: PIXELES.map((_, pixel) => `imagen/${Math.floor(pixel / COLUMNAS)}-${pixel % COLUMNAS}`),
  };
}

function laLectura(estado: Estado): PiezaViva {
  const linea = lectura(estado);
  return {
    ...SUELTA,
    id: 'lectura',
    nombre: 'La lectura',
    valor: linea === null ? 'volviendo arriba' : `le toca la línea ${linea}`,
    explicacion:
      'La tarjeta coge el número de cada píxel, mira en la tabla qué color le toca y lo manda. Lo hace otra vez en cada imagen.',
    relaciones: [
      { tipo: 'necesita', hacia: 'paleta', explicacion: 'La consulta con cada píxel.' },
      { tipo: 'alimenta', hacia: 'imagen', explicacion: 'Lo que manda es lo que se ve.' },
    ],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const pixel = /^imagen\/([0-6])-([0-8])$/u.exec(id);
  if (pixel !== null) return elPixel(estado, Number(pixel[1]), Number(pixel[2]));
  const casilla = /^paleta\/(\d|1[0-5])$/u.exec(id)?.[1];
  if (casilla !== undefined) return laCasilla(estado, Number(casilla));
  switch (id) {
    case 'imagen':
      return laImagen(estado);
    case 'lectura':
      return laLectura(estado);
    case 'programa':
      return elPrograma(estado);
    case 'paleta':
      return {
        ...SUELTA,
        id,
        nombre: 'La paleta',
        ingles: 'palette',
        valor: `${CASILLAS} colores`,
        explicacion: 'En un VGA son 256, y están en un chip aparte de la memoria de la imagen.',
        partes: Array.from({ length: CASILLAS }, (_, una) => `paleta/${una}`),
      };
    case 'outs':
      return {
        ...SUELTA,
        id,
        nombre: 'Escrito en la tabla',
        valor: `${estado.outs} \`OUT\``,
        explicacion:
          'Uno para decir por qué casilla se empieza y tres por cada color. En la memoria de la imagen no se ha escrito nada.',
      };
    case 'nevadas':
      return {
        ...SUELTA,
        id,
        nombre: 'Imágenes con nieve',
        valor: `${estado.nevadas} de ${estado.imagenes}`,
        explicacion:
          'La tarjeta y el programa no pueden usar la tabla a la vez, y el que pierde es un píxel.',
      };
    case 'mezcladas':
      return {
        ...SUELTA,
        id,
        nombre: 'Imágenes con el cambio a medias',
        valor: `${estado.mezcladas} de ${estado.imagenes}`,
        explicacion: 'Unas casillas tenían ya el color nuevo y otras seguían con el viejo.',
      };
    default:
      return null;
  }
}

export const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
