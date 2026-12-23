import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-movido',
  nombre: 'objeto movido',
  ingles: 'moved-from object',
  variantes: ['objetos movidos', 'estado movido', 'moved-from', 'moved-from object'],
  necesidad:
    'Después de `b = std::move(a)`, la variable `a` sigue ahí. Tiene nombre, se puede escribir en el programa y su destructor se va a ejecutar.',
  definicion:
    'El que queda después de que otro se haya llevado lo que tenía. En la biblioteca estándar su estado es válido y no está especificado, así que se puede destruir, asignar y preguntar, sin dar por hecho qué contesta.',
  frontera:
    'No está destruido, y tampoco vacío por obligación. Un `std::optional` movido sigue teniendo algo dentro. Lo que se pueda hacer con un objeto de una clase tuya lo decides tú, y hay que escribirlo.',
  falsosAmigos: [
    {
      palabra: 'objeto destruido',
      idioma: 'es',
      aclaracion:
        'Uno destruido ya no se puede usar para nada. El movido todavía tiene que pasar por su destructor.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se pone el puntero a nulo por costumbre.' },
    cpp: { como: 'La norma lo llama *valid but unspecified state*.' },
    java: { noExiste: 'No se mueve.' },
    python: { noExiste: 'No se mueve.' },
    rust: { noExiste: 'El compilador no deja usarlo, y no se destruye.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-movimiento',
      vinculo: 'presupone',
      explicacion: 'Es lo que queda a un lado después de mover.',
    },
    { termino: 'vida-util', vinculo: 'presupone', explicacion: 'La suya no se ha acabado.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§3.67 y §16.4.6.15' }],
});
