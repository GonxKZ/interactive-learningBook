import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hashing-perfecto',
  nombre: 'hashing perfecto',
  ingles: 'perfect hashing',
  variantes: ['perfect hashing', 'función hash perfecta', 'FKS'],
  necesidad:
    'Las palabras clave de un lenguaje o los nombres de los puertos se fijan una vez y se consultan siempre. Merece la pena trabajar más al construir la tabla si después no hay ninguna colisión.',
  definicion:
    'Tabla hash construida para un conjunto fijo de claves de manera que no choque ninguna pareja. La de Fredman, Komlós y Szemerédi lo consigue con dos pisos y un número de casillas proporcional al de claves.',
  frontera:
    'Vale para las claves con las que se construyó. Si se busca otra, hay que comparar igualmente, porque también le toca una casilla.',
  falsosAmigos: [
    {
      palabra: 'función hash perfecta mínima',
      idioma: 'es',
      aclaracion: 'Es la que además no deja ninguna casilla vacía. La de dos pisos deja unas cuantas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hashing-universal',
      vinculo: 'se-implementa-con',
      explicacion:
        'Las funciones de los dos pisos se sacan de una familia universal, y se repite hasta que salen buenas.',
    },
  ],
  citas: [
    { recurso: 'mit-6046j-2015-lec08', lugar: 'pp. 5 a 7' },
    { recurso: 'mit-6851-lec10', lugar: '§4, pp. 4 y 5' },
  ],
});
