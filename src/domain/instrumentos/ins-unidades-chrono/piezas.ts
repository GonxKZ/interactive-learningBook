/** Lo que se puede señalar: el tiempo de partida, la regla en la que se pone y cada una de las seis líneas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { MANERAS } from './estado.ts';
import type { Estado, Manera } from './estado.ts';
import { conDecimales, enLaRegla, loQueSale, MILISEGUNDOS } from './reglas.ts';
import { codigoDe, conUnidad, declaracion, enPlural, escribirNumero, idDeManera, TIPO } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const PRIMER_NIVEL: readonly IdPieza[] = ['tiempo', 'regla', ...MANERAS.map(idDeManera)];

const EXPLICACION: Readonly<Record<Manera, string>> = {
  sola: 'Se decide mirando los dos tipos. El número que haya dentro no cuenta.',
  decimales: 'La cuenta es un `double`, y una raya ya no es el único sitio en el que puede caer.',
  cast: 'Divide como las divisiones de enteros, que tiran lo que sobra. Con un tiempo negativo eso es subir.',
  floor: 'Siempre baja, sea el tiempo positivo o negativo.',
  round: 'Si está a la mitad exacta elige la raya par, para no redondear siempre hacia el mismo lado.',
  ceil: 'Siempre sube, sea el tiempo positivo o negativo.',
};

const DONDE: Readonly<Record<Manera, string>> = {
  sola: '§29.5.2, párr. 3',
  decimales: '§29.5.2, párr. 3',
  cast: '§29.5.8, párr. 2',
  floor: '§29.5.8, párr. 5',
  round: '§29.5.8, párr. 9',
  ceil: '§29.5.8, párr. 7',
};

function linea(estado: Estado, manera: Manera): PiezaViva {
  const sale = loQueSale(manera, estado);
  const probada = MANERAS.indexOf(manera) < estado.probadas;
  return {
    id: idDeManera(manera),
    padre: null,
    nombre: `\`${codigoDe(manera, estado)}\``,
    categoria: 'norma',
    valor: !probada ? 'por probar' : sale === null ? 'no compila' : conUnidad(sale, estado.a),
    explicacion: EXPLICACION[manera],
    cita: { recurso: NORMA, lugar: DONDE[manera] },
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { de, a } = estado;
  if (id === 'tiempo') {
    return {
      id,
      padre: null,
      nombre: `\`${declaracion(estado)}\``,
      valor: conUnidad(estado.cuenta, de),
      explicacion: `Dentro solo hay un número. Que son ${enPlural(de)} lo dice el tipo, y no ocupa sitio.`,
      termino: 'tipo-fuerte',
      partes: [],
      relaciones: [
        { tipo: 'equivale', hacia: 'regla', explicacion: `Es el mismo tiempo, medido en ${enPlural(a)}.` },
      ],
    };
  }
  if (id === 'regla') {
    const { abajo, resto } = enLaRegla(estado);
    return {
      id,
      padre: null,
      nombre: `La regla de \`${TIPO[a]}\``,
      valor: conUnidad(conDecimales(estado), a),
      explicacion:
        'Una cuenta entera solo puede quedarse en una raya. Si el tiempo cae entre dos, hay que decir a cuál va.',
      cifras: [
        {
          nombre: 'De raya a raya',
          valor: `${escribirNumero(MILISEGUNDOS[a])} ms`,
          categoria: 'definicion',
        },
        {
          nombre: resto === 0 ? 'Cae en' : 'Cae entre',
          valor:
            resto === 0 ? escribirNumero(abajo) : `${escribirNumero(abajo)} y ${escribirNumero(abajo + 1)}`,
          categoria: 'definicion',
        },
      ],
      partes: [],
      relaciones: [],
    };
  }
  const manera = MANERAS.find((una) => idDeManera(una) === id);
  return manera === undefined ? null : linea(estado, manera);
}
