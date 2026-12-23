import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { escenarios } from './escenas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './maquina.ts';
import { motor } from './motor.ts';
import { MISMO_BYTE } from './piezas.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const ficha: FichaDeMesa = {
  id: 'ins-aritmetica-de-punteros',
  titulo: 'Sumar, restar y comparar punteros',
  resumen: 'Unos arrays, unos punteros que los recorren y las cuentas que C define con ellos.',
  representa: [
    'Lo que avanza un puntero al sumarle un entero, según el tamaño de su tipo en x86-64.',
    'Hasta dónde se puede calcular una dirección, desde dónde se puede leer y qué punteros se pueden restar u ordenar.',
    'La igualdad entre un puntero que está uno más allá del final de un array y otro que apunta al principio del array que empieza ahí.',
  ],
  omite: [
    'Dónde pone los arrays un compilador de verdad. Aquí están donde dice la escena, y en un programa pueden quedar separados o en otro orden.',
    'Lo que haría un programa real después de una operación que C no define. El instrumento se detiene, y el programa seguiría de alguna manera que el código no dice.',
    'La procedencia del puntero en los modelos que usan los compiladores, que tienen más casos que «de qué array salió».',
  ],
  fuentes: [
    { recurso: C23, lugar: '§6.5.7, párr. 9 y 10' },
    { recurso: C23, lugar: '§6.5.9, párr. 6' },
    { recurso: C23, lugar: '§6.5.10, párr. 7' },
  ],
  matices: [
    {
      id: MISMO_BYTE,
      verbo: 'equivale',
      directa: 'está en el mismo byte que',
      inversa: 'está en el mismo byte que',
      queSignifica:
        'Las dos posiciones tienen la misma dirección, y por eso los punteros que las guardan son iguales al compararlos. No sirven para lo mismo.',
    },
  ],
};

export const insAritmeticaDePunteros: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios,
};

export default registrar(insAritmeticaDePunteros);
