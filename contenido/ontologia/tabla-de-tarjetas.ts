import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-tarjetas',
  nombre: 'tabla de tarjetas',
  ingles: 'card table',
  variantes: ['tablas de tarjetas', 'card table', 'card marking'],
  necesidad:
    'Apuntar cada objeto que cambia en una lista obliga a mirar si ya estaba y a pedir sitio, y eso habría que hacerlo en cada escritura.',
  definicion:
    'Un array con un byte por cada trozo del montón, todos del mismo tamaño. Al guardar una referencia se marca el byte del trozo en el que cae, y el recolector repasa los trozos marcados.',
  frontera:
    'Dice que en ese trozo se ha escrito, y no en qué objeto ni si la referencia lleva a algo nuevo. Eso lo averigua el recolector al mirarlo.',
  falsosAmigos: [
    {
      palabra: 'tarjeta',
      idioma: 'es',
      aclaracion: 'Es un trozo de memoria de 512 bytes en HotSpot, y nada que se enchufe.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conjunto-recordado',
      vinculo: 'es-un',
      explicacion: 'Es la manera más corriente de guardarlo, a grandes trazos.',
    },
  ],
  citas: [
    { recurso: '09-1993-holzle-fast-write-barrier-generational-gc', lugar: '«Card Marking», pp. 1 y 2' },
    { recurso: '09-2019-shipilev-quark-13-intergenerational-barriers', lugar: '«Theory» y «Practice»' },
  ],
});
