import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-miembro-const',
  nombre: 'función miembro `const`',
  ingles: 'const member function',
  variantes: ['función miembro const', 'funciones miembro const', 'función const'],
  necesidad:
    'A quien solo puede mirar un marcador hay que dejarle leer los puntos y no sumar. El compilador necesita saber qué funciones son de cada clase.',
  definicion:
    'La que lleva `const` detrás de los parámetros. Promete no cambiar los miembros del objeto, y por eso se puede llamar con uno constante.',
  frontera:
    'La promesa llega a los miembros y no a lo que señalan. Si uno es un `int*`, puede cambiar el `int`. Los miembros con `mutable` también quedan fuera.',
  falsosAmigos: [
    {
      palabra: 'const int f()',
      idioma: 'en',
      aclaracion: 'Con el `const` delante se habla de lo que devuelve la función, y no del objeto.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No hay funciones miembro. Se dice lo mismo en el parámetro que hace de objeto.',
      codigo: 'int puntos(struct marcador const *m);',
    },
    cpp: {
      como: 'El `const` cierra el objeto al que lleva `this`.',
      codigo: 'int puntos() const { return puntos_; }',
    },
    java: {
      noExiste:
        'No se puede decir. Se escribe en la documentación o se da un objeto que no tenga cómo cambiar.',
    },
    python: { noExiste: 'No se puede decir.' },
    rust: {
      como: 'Es lo que hay entre `&self` y `&mut self`.',
      codigo: 'fn puntos(&self) -> i32 { self.puntos }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'calificador-cv', vinculo: 'presupone', explicacion: 'Es un `const` puesto al objeto.' },
    {
      termino: 'miembro-mutable',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la excepción, un miembro que sí se puede cambiar desde ellas.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.2, párr. 3' }],
});
