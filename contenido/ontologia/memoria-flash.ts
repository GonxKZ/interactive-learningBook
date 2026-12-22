import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-flash',
  nombre: 'memoria flash',
  ingles: 'flash memory',
  variantes: ['flash'],
  necesidad:
    'La SRAM olvida al quedarse sin corriente, y una ROM hecha en la fábrica no se puede corregir. Hacía falta una memoria que conservara el programa apagada y que se pudiera volver a grabar.',
  definicion:
    'Memoria que conserva los bits sin corriente, se graba con la propia electrónica del aparato y se borra por trozos enteros, un número limitado de veces.',
  frontera:
    'Hay dos clases. La NOR se lee byte a byte, y un procesador puede ejecutar instrucciones desde ella. La NAND se lee por bloques de cientos o miles de bits, guarda más por el mismo dinero y es la de los discos SSD y las tarjetas. Las dos son mucho más lentas al escribir que al leer.',
  falsosAmigos: [
    {
      palabra: 'ROM',
      idioma: 'en',
      aclaracion:
        '*Read-only memory* es la que no se escribe durante el uso normal. El nombre se sigue usando para la flash de los microcontroladores, aunque se pueda volver a grabar.',
    },
    {
      palabra: 'flashear',
      idioma: 'es',
      aclaracion:
        'Es grabar un programa en el chip. De ahí viene que en algunos manuales la flash aparezca como si fuera el nombre de la operación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'celda-sram',
      vinculo: 'alternativa-a',
      explicacion:
        'La SRAM se escribe tan deprisa como se lee y no se gasta, pero lo pierde todo al apagar. Por eso un microcontrolador lleva las dos.',
    },
    {
      termino: 'microcontrolador',
      vinculo: 'parte-de',
      explicacion: 'Es donde está grabado el programa, desde antes de encenderlo.',
    },
  ],
  citas: [{ recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§9.1.2, pp. 237-238' }],
});
