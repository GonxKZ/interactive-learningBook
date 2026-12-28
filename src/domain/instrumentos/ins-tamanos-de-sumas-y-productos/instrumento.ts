import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { rellenoDe, tamanoDe } from './disposicion.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const mide = ({ estado }: Final<Estado>): number => tamanoDe(estado);
const AHORRO = [0, 4, 8, 14] as const;

export const mesaDeTamanos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tamanos-de-sumas-y-productos',
    titulo: 'Lo que miden una suma y un producto',
    resumen:
      'Las mismas partes juntadas de cuatro maneras. Se van poniendo en la memoria una a una, y se ve qué bytes comparten, cuáles se quedan sin usar y cuánto mide todo al final.',
    representa: [
      'Dónde empieza cada parte en una `struct`, y en la tupla de la biblioteca de GCC.',
      'Que en una `variant` todas las alternativas empiezan en el mismo sitio, con un índice detrás.',
      'El relleno, el de en medio y el del final.',
    ],
    omite: [
      'Otras bibliotecas. La norma no dice en qué orden van las partes de una tupla.',
      'Las partes vacías, que pueden no ocupar nada.',
      'Los tipos con alineación mayor que 8, como los de las instrucciones vectoriales.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§6.7.6, §22.5.3.1 y §22.6.3.1' },
      { recurso: '08-paper-2016-naumann-p0088r3-variant', lugar: '«Introduction»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-orden-cuenta',
      titulo: 'Las mismas partes en otro orden',
      invitacion:
        'Dos letras y un número con decimales. En una `struct` van en el orden en que se escriben, y el `double` solo puede empezar en un múltiplo de 8.',
      configuracion: { forma: 'struct', partes: ['char', 'double', 'char'], escala: 24 },
      comparar: {
        rotulos: ['Una letra delante', 'El número delante'],
        configuracion: { forma: 'struct', partes: ['double', 'char', 'char'], escala: 24 },
      },
      horizonte: 4,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos bytes se ahorran con el número delante?',
        opciones: ['Ninguno', '4', '8', '14'],
        correcta: ([letra, numero]) => AHORRO.findIndex((uno) => uno === mide(letra) - mide(numero)),
        explicacion: ([letra, numero]) =>
          `La primera mide ${mide(letra)} y la segunda, ${mide(numero)}. En una hay ${rellenoDe(letra.estado)} bytes que no guardan nada, siete antes del \`double\` y siete al final. En la otra son ${rellenoDe(numero.estado)}, todos al final.`,
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'suma-o-producto',
      titulo: 'Las dos o una de las dos',
      invitacion:
        'Una letra y un texto. En la `variant` hay uno cada vez, y en la `struct` están los dos. Pon los trozos y mira cuáles van uno encima de otro y cuáles uno al lado de otro.',
      configuracion: { forma: 'variant', partes: ['char', 'string'], escala: 40 },
      comparar: {
        rotulos: ['Con una `variant`', 'Con una `struct`'],
        configuracion: { forma: 'struct', partes: ['char', 'string'], escala: 40 },
      },
      horizonte: 4,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de las dos mide más?',
        opciones: ['La `variant`', 'La `struct`', 'Miden lo mismo'],
        correcta: ([suma, producto]) => {
          const [una, otra] = [mide(suma), mide(producto)];
          return una === otra ? 2 : una > otra ? 0 : 1;
        },
        explicacion: ([suma, producto]) =>
          `La \`struct\` mide ${mide(producto)} y la \`variant\`, ${mide(suma)}. En la variante la letra no añade nada, pero el índice pide un byte más, y al redondear a un múltiplo de 8 cuesta lo mismo que la letra.`,
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'elige-las-partes',
      titulo: 'Elige las partes',
      invitacion:
        'Elige hasta tres partes y cómo se juntan. Prueba la tupla y la `struct` con las mismas, y busca el único tipo con el que un `optional` no mide el doble que lo que lleva dentro.',
      configuracion: { forma: 'tuple', partes: ['char', 'int', 'double'], escala: 16 },
      horizonte: 5,
      fotogramas: [0, 1, 2, 3, 4],
    },
  ],
};

export default registrar(mesaDeTamanos);
