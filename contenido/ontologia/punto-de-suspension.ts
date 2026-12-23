import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'punto-de-suspension',
  nombre: 'punto de suspensión',
  ingles: 'suspend point',
  variantes: ['puntos de suspensión', 'suspend point', 'suspension point'],
  necesidad:
    'Para seguir una función por la mitad hace falta saber en qué sitios concretos se puede quedar parada.',
  definicion:
    'Cada uno de los sitios del cuerpo de una corutina en los que puede pararse y desde los que puede seguir.',
  frontera:
    'Se ven en el código, porque llevan `co_await` o `co_yield`. Hay dos más que no se escriben, antes de la primera línea y después de la última.',
  falsosAmigos: [
    {
      palabra: 'punto de interrupción',
      idioma: 'es',
      aclaracion: 'El que se pone en un depurador. Para el programa entero, y no cambia lo que hace.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'corutina',
      vinculo: 'parte-de',
      explicacion: 'Entre dos seguidos corre como cualquier función.',
    },
    { termino: 'marco-de-corutina', vinculo: 'presupone', explicacion: 'Ahí se apunta en cuál está.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.2.4, párr. 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.5.4, párr. 5' },
  ],
});
