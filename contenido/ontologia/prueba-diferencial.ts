import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prueba-diferencial',
  nombre: 'prueba diferencial',
  ingles: 'differential testing',
  variantes: ['pruebas diferenciales', 'differential testing'],
  necesidad: 'No hay manera cómoda de saber qué tiene que salir. Pero hay dos programas que hacen lo mismo.',
  definicion: 'Dar la misma entrada a dos o más implementaciones y mirar si coinciden.',
  frontera:
    'Si no coinciden, alguna está mal o la entrada permitía las dos respuestas. Si coinciden pueden estar mal todas, sobre todo cuando comparten código o autor.',
  falsosAmigos: [
    {
      palabra: 'comparar versiones',
      idioma: 'es',
      aclaracion:
        'Comparar el texto de dos versiones con `diff` es otra cosa. Aquí se comparan los resultados.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'oraculo-de-prueba',
      vinculo: 'es-un',
      explicacion: 'Cada implementación hace de oráculo de las otras.',
    },
    {
      termino: 'comportamiento-indefinido',
      vinculo: 'se-distingue-de',
      explicacion: 'Con él, dos compiladores correctos pueden no coincidir.',
    },
  ],
  citas: [
    {
      recurso: '06-2011-yang-regehr-finding-bugs-c-compilers-csmith',
      lugar: '§2.1, p. 2',
    },
  ],
});
