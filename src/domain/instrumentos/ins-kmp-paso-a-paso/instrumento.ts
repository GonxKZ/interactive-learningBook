import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor, sinMirar, total } from './motor.ts';
import type { Accion, Carril, Configuracion, Estado, Manera, Suceso } from './motor.ts';

const KMP = 'knuth-morris-pratt-1977-kmp';

const carrilDe = ({ carriles }: Estado, manera: Manera): Carril | undefined =>
  carriles.find((carril) => carril.manera === manera);

const cuenta = (estado: Estado, manera: Manera): number => {
  const carril = carrilDe(estado, manera);
  return carril === undefined ? 0 : total(carril);
};

/** Las letras del texto que una ha mirado más de una vez. */
const repetidas = (estado: Estado, manera: Manera): number =>
  carrilDe(estado, manera)?.miradas.filter((veces) => veces > 1).length ?? 0;

const saltadas = (estado: Estado, manera: Manera): number => {
  const carril = carrilDe(estado, manera);
  return carril === undefined ? 0 : sinMirar(carril);
};

const SE_SALTA = ['Ninguna', 'Tres', 'Cuatro'] as const;
const VECES = ['Una', 'Dos', 'Tres', 'Cuatro'] as const;
const MIRA = ['4', '7', '12', '16'] as const;

export const mesaDeBuscar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-kmp-paso-a-paso',
    titulo: 'Quién mira más letras',
    resumen:
      'La búsqueda ingenua, KMP y Horspool buscan lo mismo en el mismo texto, letra a letra. Sobre cada letra del texto se amontonan las veces que se ha mirado.',
    representa: [
      'Qué letra del texto y cuál del patrón compara cada una en cada paso.',
      'Cuánto avanza el patrón después de un fallo, y con KMP, cuántas letras siguen valiendo.',
      'Cuántas veces se ha mirado cada letra del texto.',
    ],
    omite: [
      'El tiempo. Aquí las tres miran una letra por paso, y en un procesador la ingenua puede ir más deprisa que KMP aunque mire más.',
      'Lo que cuesta calcular la tabla de KMP y la de los saltos de Horspool, que se hace una vez y antes de empezar.',
      'La letra que Horspool vuelve a leer para saber cuánto avanza. En la salida del capítulo sí está contada.',
      'Lo que queda del texto cuando el patrón ya no cabe. El programa de KMP del capítulo lo sigue leyendo, y aquí se para.',
    ],
    fuentes: [
      { recurso: KMP, lugar: 'pp. 2-6 y 18-19' },
      { recurso: 'wirth-2012-ad', lugar: '§1.9.3, pp. 45-46' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-c-de-mas',
      titulo: 'Casan siete y llega una c',
      invitacion:
        'La ingenua y KMP buscan «abacabab», y a las dos les falla la octava letra. Debajo de cada letra de KMP está la tabla, cuántas siguen valiendo si falla esa. Mira qué hace cada una después.',
      configuracion: { texto: 'abacabacabab', patron: 'abacabab', conHorspool: false },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas letras del texto se salta KMP sin mirarlas?',
        opciones: SE_SALTA,
        correcta: ([{ estado }]) => (saltadas(estado, 'kmp') === 0 ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `${saltadas(estado, 'kmp') === 0 ? 'Ninguna. Las mira todas y no vuelve atrás' : 'Alguna'}. La c que ha fallado es la única que mira dos veces, y en total son ${String(cuenta(estado, 'kmp'))}. La ingenua mira más de una vez ${String(repetidas(estado, 'ingenua'))} de las 12, y son ${String(cuenta(estado, 'ingenua'))}.`,
      },
      fotogramas: [0, 8, 9],
    },
    {
      id: 'todo-aes',
      titulo: 'Un texto que solo tiene aes',
      invitacion: 'Se busca «aaab», que no está. Fíjate en lo que se va acumulando sobre cada letra.',
      configuracion: { texto: 'aaaaaaaaaaaa', patron: 'aaab', conHorspool: false },
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas veces mira KMP la misma a, como mucho?',
        opciones: VECES,
        correcta: ([{ estado }]) => Math.max(...(carrilDe(estado, 'kmp')?.miradas ?? [1])) - 1,
        explicacion: ([{ estado }]) =>
          `${VECES[Math.max(...(carrilDe(estado, 'kmp')?.miradas ?? [1])) - 1] ?? ''}. La primera vez se esperaba una b. La tabla dice que siguen valiendo dos letras, y ahí la a es buena. KMP acaba con ${String(cuenta(estado, 'kmp'))} miradas, y la ingenua, con ${String(cuenta(estado, 'ingenua'))}.`,
      },
      fotogramas: [0, 6, 20],
    },
    {
      id: 'empezar-por-el-final',
      titulo: 'La última letra primero',
      invitacion:
        'Entra Horspool, que mira el patrón empezando por el final. Las tres buscan «vela» en un texto de 16 letras.',
      configuracion: { texto: 'un barco de vela', patron: 'vela', conHorspool: true },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas de las 16 letras del texto mira Horspool?',
        opciones: MIRA,
        correcta: ([{ estado }]) =>
          MIRA.findIndex((mira) => mira === String(16 - saltadas(estado, 'horspool'))),
        explicacion: ([{ estado }]) =>
          `Mira ${String(16 - saltadas(estado, 'horspool'))}. Una b, una o y un espacio no salen en «vela», y con cada una avanza cuatro sitios. Después mira las cuatro de la palabra, porque hasta que no casan todas no se sabe. Las otras dos miran ${String(cuenta(estado, 'kmp'))}.`,
      },
      fotogramas: [0, 2, 6],
    },
    {
      id: 'una-b-delante',
      titulo: 'Un mal texto para Horspool',
      invitacion:
        'Otra vez un texto de aes, y ahora la b va delante. La ingenua falla a la primera, y Horspool se la encuentra cuando ya ha mirado las otras tres.',
      configuracion: { texto: 'aaaaaaaaaaaa', patron: 'baaa', conHorspool: true },
      horizonte: 60,
      fotogramas: [0, 4, 20],
    },
    {
      id: 'libre',
      titulo: 'Con tu texto y tu patrón',
      invitacion: 'Escribe un texto y un patrón. ¿Con cuáles mira KMP la misma letra cinco veces?',
      configuracion: { texto: 'aaacaaab', patron: 'aaab', conHorspool: true },
      horizonte: 170,
      fotogramas: [0, 4, 8],
    },
  ],
};

export default registrar(mesaDeBuscar);
