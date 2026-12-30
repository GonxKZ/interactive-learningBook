import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-solo-movible',
  nombre: 'tipo solo movible',
  ingles: 'move-only type',
  variantes: ['tipos solo movibles', 'solo movible', 'solo movibles', 'move-only', 'move-only type'],
  necesidad:
    'Hay cosas de las que no tiene sentido tener dos copias. Un archivo abierto, un hilo en marcha o la obligación de soltar un trozo de memoria son de uno solo.',
  definicion:
    'Tipo que se puede mover y no se puede copiar. El recurso que guarda tiene siempre un único dueño, y pasa de uno a otro cuando alguien lo dice.',
  frontera:
    'No es un tipo que no se pueda devolver ni guardar en un vector. Se puede hacer todo eso, porque para ninguna de las dos cosas hace falta copiar.',
  falsosAmigos: [
    {
      palabra: 'singleton',
      idioma: 'en',
      aclaracion:
        'Ese es un objeto del que solo hay uno en todo el programa. De un tipo solo movible hay los que quieras.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Todo se copia byte a byte.' },
    cpp: {
      como: 'Se declaran los movimientos y se borran las copias. `std::unique_ptr`, `std::thread` y los archivos son así.',
      codigo: 'Archivo(const Archivo&) = delete;',
    },
    java: { noExiste: 'Nada se copia al asignar.' },
    python: { noExiste: 'Nada se copia al asignar.' },
    rust: { como: 'Lo son todos los tipos, menos los que declaran `Copy`.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-movimiento',
      vinculo: 'presupone',
      explicacion: 'Sin ella no podría salir de donde se creó.',
    },
    {
      termino: 'raii',
      vinculo: 'presupone',
      explicacion: 'El dueño único suelta el recurso en su destructor.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3.1.3 y §33.4.3' }],
});
