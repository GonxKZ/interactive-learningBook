import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paralelismo-de-un-programa',
  nombre: 'paralelismo de un programa',
  ingles: 'parallelism',
  variantes: [],
  necesidad:
    'Hay que decidir si comprar una máquina con el doble de procesadores servirá de algo para un programa concreto.',
  definicion:
    'El trabajo de un programa dividido entre su profundidad. Es la aceleración que tendría con todos los procesadores que quisiera.',
  frontera:
    'Es un tope y no una promesa. Un programa con paralelismo 10 en una máquina de 8 puede quedarse bastante por debajo de 8.',
  falsosAmigos: [
    {
      palabra: 'paralelismo',
      idioma: 'es',
      aclaracion:
        'A secas es que dos cosas avancen en el mismo instante. Esto es un número de cada programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'trabajo-y-profundidad', vinculo: 'presupone', explicacion: 'Es el cociente de los dos.' },
    {
      termino: 'paralelismo',
      vinculo: 'se-distingue-de',
      explicacion: 'Lo otro pasa o no pasa en una máquina. Esto se calcula sin ejecutar nada.',
    },
  ],
  citas: [{ recurso: 'mit-6172-2018-lec07', lugar: 'diap. 26' }],
});
