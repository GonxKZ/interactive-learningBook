/** Lo que se puede señalar: el monitor, el programa, cada página con sus líneas y las tres cuentas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { haz } from './motor.ts';
import type { Estado, Leida } from './motor.ts';
import { ALTO, ANCHO, FIGURA, MANERAS, columnaDe, encargoDe, esDeLaFigura, usaPaginas } from './pantalla.ts';

/** Con una sola página no hay otra que señalar, y la RAM solo está si se dibuja en ella. */
export const raices = ({ manera }: Pick<Estado, 'manera'>): readonly IdPieza[] => [
  'pantalla',
  'haz',
  'programa',
  'pagina-0',
  ...(usaPaginas(manera) ? ['pagina-1'] : []),
  ...(manera === 'sucios' ? ['ram'] : []),
  'partidas',
  'bytes',
  'parado',
];

const LINEAS = Array.from({ length: ALTO }, (_, linea) => linea);

const SUELTA = { padre: null, partes: [], relaciones: [] } as const;

const veces = (cuantas: number, una: string, varias: string): string =>
  `${cuantas} ${cuantas === 1 ? una : varias}`;

function queHayEn(linea: number, columna: Leida): string {
  if (columna === null) return 'sin leer';
  return esDeLaFigura(linea) ? `figura en la columna ${columna}` : 'solo fondo';
}

function lineaDeLaPantalla({ leyendo }: Estado, linea: number): PiezaViva {
  const columna = leyendo[linea] ?? null;
  const buena = leyendo[FIGURA.primera] ?? null;
  const corrida = esDeLaFigura(linea) && columna !== null && columna !== buena;
  return {
    ...SUELTA,
    id: `pantalla/linea-${linea}`,
    padre: 'pantalla',
    nombre: `Línea ${linea} en el monitor`,
    valor: queHayEn(linea, columna),
    explicacion:
      columna === null
        ? 'La lectura todavía no ha llegado aquí. En el cristal sigue lo de la imagen anterior.'
        : corrida
          ? `La figura empieza en la columna ${buena ?? 0} y aquí está en la ${columna}. Entre una y otra ha cambiado lo que había en la memoria.`
          : 'Es lo que había en la memoria en el momento de leerla.',
  };
}

function lineaDeLaPagina(estado: Estado, pagina: 0 | 1, linea: number): PiezaViva {
  const { paginas, prepara } = estado;
  const columna = paginas[pagina][linea] ?? 0;
  return {
    ...SUELTA,
    id: `pagina-${pagina}/linea-${linea}`,
    padre: `pagina-${pagina}`,
    nombre: `Línea ${linea} de la página ${pagina}`,
    valor: queHayEn(linea, columna),
    explicacion: !esDeLaFigura(linea)
      ? 'La figura no pasa por esta línea. Su fondo es igual en todas las imágenes.'
      : columna === columnaDe(prepara)
        ? 'Ya es de la imagen que se está preparando.'
        : 'Es de una imagen anterior.',
  };
}

function laPagina(estado: Estado, pagina: 0 | 1): PiezaViva {
  const suya = estado.seVe === pagina;
  const id = `pagina-${pagina}`;
  return {
    ...SUELTA,
    id,
    nombre: `Página ${pagina}`,
    ingles: 'page',
    valor: suya ? 'la que se ve' : 'la que no se ve',
    explicacion: suya
      ? 'De aquí lee el monitor. Lo que se escriba saldrá cuando la lectura pase por esa línea.'
      : 'El programa dibuja aquí sin que se note.',
    partes: LINEAS.map((linea) => `${id}/linea-${linea}`),
    relaciones: suya
      ? [{ tipo: 'alimenta', hacia: 'pantalla', explicacion: 'Una línea en cada turno.' }]
      : [],
  };
}

/** La copia de la RAM ya tiene puesta la imagen que se está llevando. */
function laRam({ prepara, tarea }: Estado): PiezaViva {
  const cual = tarea === 'escribe' ? prepara : prepara - 1;
  return {
    ...SUELTA,
    id: 'ram',
    nombre: 'La imagen en la RAM',
    valor: `figura en la columna ${columnaDe(cual)}`,
    explicacion:
      'El monitor no la lee, así que se puede borrar y pintar con calma. A la tarjeta va solo el rectángulo en el que ha cambiado algo.',
    relaciones: [
      {
        tipo: 'copia',
        hacia: 'pagina-0',
        explicacion: 'Solo el trozo que abarca la figura antes y después.',
      },
    ],
  };
}

function elPrograma(estado: Estado): PiezaViva {
  const { manera, tarea, quedan, linea, prepara, seVe } = estado;
  const encargo = encargoDe(manera, prepara);
  const pagina = usaPaginas(manera) && seVe === 0 ? 1 : 0;
  const valor = {
    cuentas: `con las cuentas, ${veces(quedan, 'turno más', 'turnos más')}`,
    escribe: `va a escribir la línea ${linea}`,
    espera: 'parado hasta que se acabe la imagen',
  }[tarea];
  return {
    ...SUELTA,
    id: 'programa',
    nombre: 'El programa',
    valor,
    explicacion: `${MANERAS[manera].comoVa} Para cada imagen lleva a la tarjeta ${
      (encargo.ultima - encargo.primera + 1) * encargo.bytes
    } bytes.`,
    relaciones: [
      {
        tipo: 'transforma',
        hacia: `pagina-${pagina}`,
        explicacion: `Está con la imagen ${prepara}, y la escribe ahí.`,
      },
    ],
  };
}

function elHaz(estado: Estado): PiezaViva {
  const linea = haz(estado);
  return {
    ...SUELTA,
    id: 'haz',
    nombre: 'La lectura',
    valor: linea === null ? 'volviendo arriba' : `le toca la línea ${linea}`,
    explicacion:
      'El monitor lee una línea en cada turno, de arriba abajo, y no espera a nadie. Entre una imagen y otra pasa unos turnos sin leer.',
    relaciones: [
      { tipo: 'precede', hacia: 'pantalla', explicacion: 'Lo que lee es lo que se ve.' },
      { tipo: 'copia', hacia: `pagina-${estado.seVe}`, explicacion: 'Lee de la página que está a la vista.' },
    ],
  };
}

function laPantalla({ leyendo, ultima, imagenes }: Estado): PiezaViva {
  const van = leyendo.filter((columna) => columna !== null).length;
  return {
    ...SUELTA,
    id: 'pantalla',
    nombre: 'El monitor',
    valor: van === ALTO ? `imagen ${imagenes}, acabada` : `imagen ${imagenes + 1}, ${van} de ${ALTO} líneas`,
    explicacion:
      ultima === null
        ? 'Todavía no ha acabado ninguna imagen.'
        : ultima.corridas === 0
          ? 'La última imagen acabada ha salido entera.'
          : `En la última imagen acabada hay ${veces(ultima.corridas, 'línea', 'líneas')} fuera de sitio.`,
    partes: LINEAS.map((linea) => `pantalla/linea-${linea}`),
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const suelta = /^(pantalla|pagina-0|pagina-1)\/linea-(0|[1-9]\d?)$/u.exec(id);
  if (id.startsWith('pagina-1') && !usaPaginas(estado.manera)) return null;
  if (suelta !== null) {
    const linea = Number(suelta[2]);
    if (linea >= ALTO) return null;
    if (suelta[1] === 'pantalla') return lineaDeLaPantalla(estado, linea);
    return lineaDeLaPagina(estado, suelta[1] === 'pagina-0' ? 0 : 1, linea);
  }
  switch (id) {
    case 'pantalla':
      return laPantalla(estado);
    case 'haz':
      return elHaz(estado);
    case 'programa':
      return elPrograma(estado);
    case 'pagina-0':
      return laPagina(estado, 0);
    case 'pagina-1':
      return laPagina(estado, 1);
    case 'ram':
      return estado.manera === 'sucios' ? laRam(estado) : null;
    case 'partidas':
      return {
        ...SUELTA,
        id,
        nombre: 'Imágenes partidas',
        valor: `${estado.partidas} de ${estado.imagenes}`,
        explicacion: `El programa ha dejado puestas ${veces(estado.acabadas, 'imagen', 'imágenes')} en este tiempo.`,
      };
    case 'bytes':
      return {
        ...SUELTA,
        id,
        nombre: 'Escrito en la tarjeta',
        valor: veces(estado.bytes, 'byte', 'bytes'),
        explicacion: `En un turno caben ${estado.rapidez * ANCHO}. Una pantalla entera son ${ALTO * ANCHO}.`,
      };
    case 'parado':
      return {
        ...SUELTA,
        id,
        nombre: 'Tiempo esperando',
        valor: veces(estado.parado, 'turno', 'turnos'),
        explicacion:
          estado.manera === 'paginas'
            ? 'Son los turnos que el programa pasa con la imagen hecha y sin poder empezar la siguiente.'
            : 'De esta manera el programa no espera nunca.',
      };
    default:
      return null;
  }
}

export const todas = (estado: Estado): readonly IdPieza[] =>
  raices(estado).flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
