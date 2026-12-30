import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'trabajo-y-profundidad',
  nombre: 'trabajo y profundidad',
  ingles: 'work and span',
  variantes: ['trabajo y la profundidad'],
  necesidad:
    'Dos programas que hacen lo mismo se pueden repartir de maneras muy distintas entre varios procesadores. Con un solo número, lo que tardan en uno, no se sabe cuál aprovechará más.',
  definicion:
    'Los dos números con los que se mide un programa paralelo. El trabajo es la suma de todos sus pasos, y la profundidad, los que tiene la cadena más larga de pasos que se esperan unos a otros.',
  frontera:
    'Son del programa y no de la máquina. No cuentan lo que cuesta repartir ni lo que se tarda en llegar a la memoria.',
  falsosAmigos: [
    {
      palabra: 'profundidad de la recursión',
      idioma: 'es',
      aclaracion:
        'Es cuántas llamadas hay abiertas a la vez. Aquí se cuentan pasos, y los de cada llamada suman.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'camino-critico',
      vinculo: 'se-distingue-de',
      explicacion: 'En un circuito se mide igual, la cadena que más tarda, pero con puertas en vez de pasos.',
    },
  ],
  citas: [{ recurso: 'mit-6172-2018-lec07', lugar: 'diap. 20 a 24' }],
});
