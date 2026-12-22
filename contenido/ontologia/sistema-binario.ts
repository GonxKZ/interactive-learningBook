import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sistema-binario',
  nombre: 'sistema binario',
  ingles: 'binary numeral system',
  variantes: ['binario', 'base dos', 'en binario'],
  necesidad:
    'Las piezas de las que está hecho un ordenador tienen dos posiciones. Para escribir números con ellas hace falta una forma de numerar que se arregle con dos cifras.',
  definicion:
    'Forma de escribir números con las cifras 0 y 1, en la que cada lugar pesa el doble que el de su derecha. El de más a la derecha pesa 1.',
  frontera:
    'Es una manera de escribir, y el número es el mismo en cualquier base. Un 77 y un `0b1001101` en el mismo programa producen los mismos bits.',
  falsosAmigos: [
    {
      palabra: 'binario',
      idioma: 'es',
      aclaracion:
        'Un «archivo binario» es el que no está pensado para leerse como texto. Los de texto también son bits.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hexadecimal',
      vinculo: 'alternativa-a',
      explicacion: 'Cuatro cifras binarias caben en una hexadecimal, y se pasa de uno a otro sin calcular.',
    },
    {
      termino: 'potencia-de-dos',
      vinculo: 'presupone',
      explicacion: 'Los pesos de los lugares son las potencias de dos.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.4.4.2, párr. 4 y 5' }],
});
