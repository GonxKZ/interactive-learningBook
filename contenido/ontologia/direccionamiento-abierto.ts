import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'direccionamiento-abierto',
  nombre: 'direccionamiento abierto',
  ingles: 'open addressing',
  variantes: ['open addressing', 'tabla abierta', 'tablas abiertas'],
  necesidad:
    'Con una lista por casilla hay que pedir memoria para cada clave y seguir punteros para encontrarla.',
  definicion:
    'Manera de resolver las [[colision|colisiones]] en la que todas las claves están en el propio array. Si la casilla de una clave está ocupada, se prueba otra, siguiendo un orden que solo depende de la clave.',
  frontera:
    'No caben más claves que casillas, y conviene dejar bastantes vacías, porque una búsqueda que falla no acaba hasta encontrar una. Borrar obliga a tener cuidado con las claves que pasaron por esa casilla.',
  falsosAmigos: [
    {
      palabra: 'dirección',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con las direcciones de memoria. «Abierto» quiere decir que la casilla de una clave no está decidida solo por su hash.',
    },
  ],
  lenguajes: {
    c: {
      como: '`hsearch`, de POSIX, da una tabla de tamaño fijo. Cuántas claves cabrán hay que decirlo al crearla.',
    },
    cpp: {
      noExiste: 'La biblioteca estándar no trae ninguna tabla así. Hay muchas en otras bibliotecas.',
    },
    java: { como: '`IdentityHashMap` guarda claves y valores en un solo array, con sondeo lineal.' },
    python: { como: 'Así están hechos `dict` y `set`.' },
    rust: { como: 'Así está hecho `HashMap`, con un byte de control por casilla.' },
    cuda: { noExiste: 'No hay tablas hash en la biblioteca.' },
  },
  vecinos: [
    {
      termino: 'encadenamiento',
      vinculo: 'alternativa-a',
      explicacion: 'Saca las claves del array y las cuelga en listas.',
    },
    {
      termino: 'array',
      vinculo: 'se-implementa-con',
      explicacion: 'Todo está en un solo array, sin punteros.',
    },
  ],
  citas: [
    { recurso: 'mit-6006-2020-lec04', lugar: 'p. 3' },
    { recurso: 'morin-ods-2015', lugar: '§5.2, pp. 114 a 117' },
  ],
});
