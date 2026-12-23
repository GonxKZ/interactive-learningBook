import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especificacion-noexcept',
  nombre: 'especificación noexcept',
  ingles: 'noexcept specification',
  variantes: ['noexcept', 'especificaciones noexcept'],
  necesidad:
    'Un `std::vector` que crece tiene que pasar sus elementos a otro sitio. Si moverlos puede fallar a la mitad, se quedan unos aquí y otros allí, y necesita saberlo antes de empezar.',
  definicion:
    'Lo que una función dice sobre si puede salir de ella una excepción. Con `noexcept` promete que no, y si alguna intenta salir el programa acaba en `std::terminate`.',
  frontera:
    'El compilador no comprueba la promesa. Desde C++17 es parte del tipo de la función, y no parte de lo que distingue una sobrecarga de otra.',
  falsosAmigos: [
    {
      palabra: 'noexcept',
      idioma: 'en',
      aclaracion:
        'La misma palabra es también un operador. `noexcept(f())` no llama a nada. Contesta si esa expresión ha prometido no lanzar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay excepciones.' },
    cpp: {
      como: 'Detrás de los parámetros. Los destructores lo llevan aunque no se escriba.',
      codigo: 'void vaciar() noexcept;',
    },
    java: {
      como: 'Es al revés. Lo que se escribe es lo que puede salir, con `throws`, y el compilador obliga a tratarlo.',
      codigo: 'void leer() throws IOException {}',
    },
    python: { noExiste: 'Cualquier función puede lanzar y no hay forma de decir que no.' },
    rust: {
      como: 'Un fallo previsto se devuelve en un `Result`, y se ve en el tipo. Que una función no pueda acabar en `panic!` no se puede escribir.',
      codigo: 'fn leer() -> Result<i32, Error>',
    },
    cuda: { como: 'La palabra se acepta. En la tarjeta gráfica no se pueden lanzar excepciones.' },
  },
  vecinos: [
    {
      termino: 'tipo-de-funcion',
      vinculo: 'parte-de',
      explicacion: 'Dos funciones que solo se diferencian en esto son de tipos distintos.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.5, párrs. 1 a 5' }],
});
