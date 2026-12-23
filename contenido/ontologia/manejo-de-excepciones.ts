import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'manejo-de-excepciones',
  nombre: 'manejo de excepciones',
  ingles: 'exception handling',
  variantes: ['exception handling', 'gestión de excepciones', 'tratamiento de excepciones'],
  necesidad:
    'Hay que separar el código que hace el trabajo del que se ocupa de los fallos, y que los dos se entiendan aunque los escriba gente distinta.',
  definicion:
    'La parte de un lenguaje que se ocupa de lanzar una excepción, buscar quién la recoge, destruir lo que queda por el camino y seguir desde allí.',
  frontera:
    'Recoger una excepción no arregla nada por sí solo. Lo que haga falta hacer lo escribe quien pone el `catch`.',
  falsosAmigos: [
    {
      palabra: 'gestión de interrupciones',
      idioma: 'es',
      aclaracion:
        'Es del procesador y del sistema operativo. Atiende avisos que llegan de fuera del programa.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se miran los valores devueltos uno a uno.' },
    cpp: {
      como: 'Con `try` y `catch`. Los destructores limpian por el camino.',
      codigo: 'try { leer(); } catch (const std::exception& e) {}',
    },
    java: { como: 'Con `try`, `catch` y `finally`.', codigo: 'try { leer(); } catch (IOException e) {}' },
    python: { como: 'Con `try`, `except` y `finally`.', codigo: 'except OSError: ...' },
    rust: { noExiste: 'Se usan `match` y `?` sobre un `Result`.' },
    cuda: { noExiste: 'No lo hay en el código de la GPU.' },
  },
  vecinos: [
    { termino: 'excepcion', vinculo: 'presupone', explicacion: 'Es lo que se lanza.' },
    {
      termino: 'desenrollado-de-pila',
      vinculo: 'presupone',
      explicacion: 'Es lo que pasa entre el `throw` y el `catch`.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.1 a §14.4' }],
});
