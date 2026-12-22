import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-de-crecimiento',
  nombre: 'orden de crecimiento',
  ingles: 'order of growth',
  variantes: ['órdenes de crecimiento', 'order of growth', 'rate of growth'],
  necesidad:
    'Dos programas que tardan lo mismo con cien datos pueden separarse en horas con un millón. Lo que interesa saber antes de que pase es cómo responde cada uno cuando la entrada crece.',
  definicion:
    'Manera en que aumenta el coste de un algoritmo al aumentar el tamaño de su entrada, sin contar los números que multiplican ni los sumandos que se quedan pequeños. `n`, `n log n` y `n²` son tres órdenes distintos.',
  frontera:
    'No es el tiempo. Un algoritmo de un orden peor puede ser más rápido con entradas pequeñas, y dos del mismo orden pueden tardar uno cien veces más que el otro.',
  falsosAmigos: [
    {
      palabra: 'orden de magnitud',
      idioma: 'es',
      aclaracion:
        'Un orden de magnitud es un factor de diez entre dos números. El orden de crecimiento compara cómo se comportan dos cuentas cuando `n` cambia.',
    },
    {
      palabra: 'orden',
      idioma: 'es',
      aclaracion: 'Tampoco tiene que ver con poner una lista en orden.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'notacion-asintotica',
      vinculo: 'se-distingue-de',
      explicacion:
        'El orden es la manera de crecer. La notación con O, Ω y Θ es cómo se escribe y cómo se demuestra.',
    },
  ],
  citas: [
    {
      recurso: 'shaffer-2013-dsa-cpp-3ed',
      lugar: '§3.3',
    },
    {
      recurso: 'dpv-2006-ch00',
      lugar: 'p. 16 y 17',
    },
  ],
});
