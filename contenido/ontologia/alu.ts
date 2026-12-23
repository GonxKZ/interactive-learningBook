import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'alu',
  nombre: 'ALU',
  ingles: 'arithmetic logic unit',
  variantes: ['unidad aritmético-lógica', 'unidades aritmético-lógicas', 'arithmetic logic unit'],
  necesidad:
    'Un procesador tiene que sumar, restar, comparar y combinar bits, y en cada momento le toca una cosa distinta. Hace falta una pieza que haga cualquiera de ellas con los mismos cables de entrada y de salida.',
  definicion:
    'Circuito combinacional que recibe dos números y un código de operación, y entrega el resultado de esa operación junto con unas señales que cuentan algo de él, las banderas.',
  frontera:
    'No decide qué operación toca ni guarda el resultado. Lo primero le llega de fuera, de los bits de la instrucción, y lo segundo es trabajo de los registros. Las cuentas con números de coma flotante las suelen hacer otras unidades.',
  falsosAmigos: [
    {
      palabra: 'CPU',
      idioma: 'en',
      aclaracion:
        'La CPU es el procesador entero. La ALU es una de sus piezas, y un procesador actual tiene varias.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sumador',
      vinculo: 'se-implementa-con',
      explicacion: 'Es su pieza más grande y la que suele fijar cuánto tarda.',
    },
    {
      termino: 'multiplexor',
      vinculo: 'se-implementa-con',
      explicacion: 'Elige cuál de las cuentas hechas sale por la salida.',
    },
    { termino: 'bandera', vinculo: 'presupone', explicacion: 'Las produce con cada resultado.' },
  ],
  citas: [{ recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1' }],
});
