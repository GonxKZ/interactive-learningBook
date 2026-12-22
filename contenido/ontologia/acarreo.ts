import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acarreo',
  nombre: 'acarreo',
  ingles: 'carry',
  variantes: ['carry', 'acarreos'],
  necesidad:
    'Al sumar por columnas, lo que no cabe en una pasa a la siguiente. En la última ya no hay siguiente, y ese 1 es el único rastro de que una suma sin signo se ha salido.',
  definicion:
    'El 1 que una columna de una suma pasa a la de su izquierda. El que sale de la última columna indica que la suma, leída sin signo, no cabe.',
  frontera:
    'Solo habla de números sin signo. 255 + 1 y −1 + 1 son la misma suma de ocho bits y las dos dejan acarreo, pero en la segunda el resultado es correcto.',
  falsosAmigos: [
    {
      palabra: 'desbordamiento',
      idioma: 'es',
      aclaracion:
        'Es la señal para números con signo, y va por separado. Una suma puede dar acarreo sin desbordamiento y al revés.',
    },
    {
      palabra: 'borrow',
      idioma: 'en',
      aclaracion:
        'Lo que se pide prestado al restar. x86 lo guarda en la misma bandera que el acarreo, y Arm guarda ahí lo contrario.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'desbordamiento-aritmetico',
      vinculo: 'se-distingue-de',
      explicacion:
        'El acarreo avisa de lo que no cabe sin signo. El desbordamiento, de lo que no cabe con signo.',
    },
    {
      termino: 'entero-sin-signo',
      vinculo: 'presupone',
      explicacion: 'El acarreo final vale 2ⁿ, justo lo que se pierde en la aritmética módulo 2ⁿ.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol1', lugar: '§3.4.3.1' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: 'pág. 3-19' },
  ],
});
