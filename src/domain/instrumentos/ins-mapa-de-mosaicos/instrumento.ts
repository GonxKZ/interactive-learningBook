import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { HIERBA } from './nivel.ts';

const GUIA = 'commodore-1982-c64-programmers-reference-guide';

const CUANTO_MENOS = [
  'Los dos lo mismo, porque en la pantalla se ve lo mismo',
  'El de los números, la mitad',
  'El de los números, más de veinte veces menos',
  'El de los números, nada',
] as const;

const PARA_EL_VIENTO = ['8 bytes', '1 byte por hierba', '8 bytes por hierba', 'La pantalla entera'] as const;

const hierbas = ({ casillas }: Estado): number => casillas.filter((una) => una === HIERBA).length;

export const mesaDelMapaDeMosaicos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-mapa-de-mosaicos',
    titulo: 'Un nivel hecho de números',
    resumen:
      'Una pantalla que anda por un nivel de casillas. En la memoria hay números que eligen teselas, o los puntos ya dibujados, y se cuentan los bytes que se escriben en cada imagen.',
    representa: [
      'Cada casilla es un byte con el número de una tesela, y una tesela son ocho bytes, a un bit por punto.',
      'Un registro corre la imagen de 0 a 7 puntos. Al acabarse, los números se mueven una casilla y entra una columna.',
      'Con los puntos dibujados, mover la imagen es escribir otra vez todos sus bytes.',
    ],
    omite: [
      'La pantalla tiene 6 × 3 casillas y una columna tapada. La del C64 tiene 40 × 25 y, cuando se corre de lado, enseña 38 columnas.',
      'En el C64 ese registro empuja la imagen hacia la derecha. Para andar en este sentido va de 7 a 0.',
      'Los colores van aparte. En el C64 son otro número por casilla, y también hay que moverlo.',
    ],
    fuentes: [
      { recurso: GUIA, lugar: 'cap. 3, «Programmable Characters»' },
      { recurso: GUIA, lugar: 'cap. 3, «Smooth Scrolling»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'andar',
      titulo: 'Andar por el nivel',
      invitacion:
        'La pantalla avanza dos puntos en cada imagen. Mira los números de abajo mientras pasa, y fíjate en qué momento se mueven.',
      configuracion: { manera: 'numeros', velocidad: 2, sopla: false },
      horizonte: 9,
      fotogramas: [0, 3, 4, 8],
    },
    {
      id: 'numeros-y-puntos',
      titulo: 'El mismo paseo, dibujado entero',
      invitacion:
        'Los dos programas enseñan lo mismo. El segundo no guarda números. Tiene en la memoria los puntos de toda la pantalla.',
      configuracion: { manera: 'numeros', velocidad: 2, sopla: false },
      comparar: {
        rotulos: ['Con números', 'Con todos los puntos'],
        configuracion: { manera: 'puntos', velocidad: 2, sopla: false },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        hastaElHorizonte: true,
        pregunta: '¿Cuánto ha escrito cada uno después de ocho imágenes?',
        opciones: CUANTO_MENOS,
        correcta: ([numeros, puntos]) => {
          const [uno, otro] = [numeros.estado.bytes, puntos.estado.bytes];
          if (uno === 0) return 3;
          return otro > 20 * uno ? 2 : otro > uno ? 1 : 0;
        },
        explicacion: ([numeros, puntos]) =>
          `${numeros.estado.bytes} bytes uno y ${puntos.estado.bytes} el otro. En casi todas las imágenes, al primero le basta con cambiar el registro. El segundo tiene que dibujar la pantalla entera cada vez, porque ningún punto se queda donde estaba.`,
      },
      fotogramas: [0, 1, 4, 8],
    },
    {
      id: 'el-viento',
      titulo: 'Sopla el viento',
      invitacion:
        'La pantalla se queda quieta y la hierba se mueve. El programa le cambia el dibujo a la tesela 3 en cada imagen.',
      configuracion: { manera: 'numeros', velocidad: 0, sopla: true },
      horizonte: 4,
      prediccion: {
        segun: 'esta-historia',
        hastaElHorizonte: true,
        pregunta: '¿Cuánto hay que escribir en cada imagen para que se mueva toda la hierba que se ve?',
        opciones: PARA_EL_VIENTO,
        correcta: ([{ estado }]) => {
          const cuantas = hierbas(estado);
          const cual = [8, cuantas, 8 * cuantas].indexOf(estado.ultimos);
          return cual === -1 ? 3 : cual;
        },
        explicacion: ([{ estado }]) =>
          `${estado.ultimos} bytes, los del dibujo nuevo. Hay ${hierbas(estado)} casillas con un 3, y ninguna se toca. Cuando se manda la imagen, en todas se busca la misma tesela.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'libre',
      titulo: 'A tu manera',
      invitacion:
        'Cambia lo que se guarda, la prisa y el viento. Prueba también a poner un ladrillo o a cambiar un dibujo, y compara lo que cuesta de una manera y de la otra.',
      configuracion: { manera: 'numeros', velocidad: 3, sopla: true },
      horizonte: 24,
      fotogramas: [0, 8, 16],
    },
  ],
};

export default registrar(mesaDelMapaDeMosaicos);
