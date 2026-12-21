import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hexadecimal',
  nombre: 'hexadecimal',
  ingles: 'hexadecimal',
  variantes: ['base dieciséis', 'hex', 'cifras hexadecimales'],
  necesidad:
    'Una dirección de memoria tiene 64 bits. Escrita con ceros y unos no la lee nadie, y en decimal no se ve qué bits la componen.',
  definicion:
    'Forma de escribir números en base dieciséis, con las cifras del 0 al 9 y las letras de la `a` a la `f`. Cada cifra vale por cuatro [[bit|bits]] exactos. En C lleva delante `0x`.',
  frontera:
    'Es solo una forma de escribir. En la memoria no hay números hexadecimales ni decimales, hay bits, y son los mismos se escriban como se escriban en el programa.',
  falsosAmigos: [
    {
      palabra: 'octal',
      idioma: 'en',
      aclaracion:
        'La base ocho hace lo mismo con grupos de tres bits. En C basta un cero delante para pedirla, y por eso `010` vale ocho.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sistema-binario',
      vinculo: 'alternativa-a',
      explicacion: 'Dice lo mismo en la cuarta parte de cifras.',
    },
    {
      termino: 'byte',
      vinculo: 'se-distingue-de',
      explicacion: 'Un byte de ocho bits se escribe con dos cifras hexadecimales, de `00` a `ff`.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.4.4.2, párr. 4 y 5' }],
});
