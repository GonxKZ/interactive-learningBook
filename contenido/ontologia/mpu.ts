import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mpu',
  nombre: 'MPU',
  ingles: 'memory protection unit',
  variantes: ['unidad de protección de memoria'],
  necesidad:
    'Sin sistema operativo, un puntero perdido escribe donde caiga si la dirección existe, y el error aparece mucho después en otra parte. Hacía falta que alguien mirase los accesos sin pagar lo que cuesta traducir direcciones.',
  definicion:
    'Circuito que compara cada acceso del procesador con unas pocas regiones de memoria, cada una con sus permisos, y provoca un fallo del procesador si el acceso no está permitido.',
  frontera:
    'La del Cortex-M4 es opcional y tiene ocho regiones, de 32 bytes a 4 GiB, que empiezan en múltiplos de su tamaño. No ve lo que escribe el DMA, no detecta un salto que pase por encima de una región y no deshace lo que ya se escribió.',
  falsosAmigos: [
    {
      palabra: 'MMU',
      idioma: 'en',
      aclaracion:
        'La MMU traduce la dirección, y al hacerlo puede prohibir el acceso. La MPU deja la dirección como está. Con ella no se puede dar a dos programas la misma dirección con memorias distintas detrás.',
    },
    {
      palabra: 'MPU',
      idioma: 'en',
      aclaracion:
        'Algunos fabricantes usan las mismas letras para *microprocessor unit*, un procesador de aplicaciones, por oposición a MCU.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mmu',
      vinculo: 'se-distingue-de',
      explicacion: 'Las dos miran cada acceso, pero solo la MMU cambia la dirección.',
    },
    {
      termino: 'pila',
      vinculo: 'se-distingue-de',
      explicacion:
        'Uno de sus usos es poner una región sin permisos donde la pila no debería llegar, para enterarse de que ha llegado.',
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§4.5, p. 4-37' },
    { recurso: 'st-2020-pm0214-stm32-cortex-m4', lugar: '§4.2, pp. 193-200' },
  ],
});
