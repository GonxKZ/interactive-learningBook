import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'eliminador',
  nombre: 'eliminador',
  ingles: 'deleter',
  variantes: ['eliminadores', 'eliminador propio', 'deleter', 'custom deleter'],
  necesidad:
    'No todo lo que se consigue se suelta con `delete`. Un archivo de C se cierra con `fclose`, y una biblioteca suele tener su propia función para liberar lo que da.',
  definicion:
    'Lo que ejecuta un puntero inteligente para soltar lo que tiene. Si no se le dice otra cosa, es un `delete`.',
  frontera:
    'En `std::unique_ptr` es parte del tipo y puede no ocupar nada. En `std::shared_ptr` se da al construirlo, se guarda en el bloque de control y no cambia el tipo.',
  falsosAmigos: [
    {
      palabra: 'destructor',
      idioma: 'es',
      aclaracion:
        'El destructor es de la clase del objeto, y destruye uno. El eliminador es de quien lo tiene, y lo normal es que llame al destructor y después devuelva la memoria.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Hay que acordarse de llamar a la función.' },
    cpp: { como: 'El segundo parámetro de `std::unique_ptr`.', codigo: 'std::unique_ptr<FILE, Cerrar> f;' },
    java: { noExiste: 'Se usa `try` con recursos.' },
    python: { noExiste: 'Se usa `with`.' },
    rust: { noExiste: 'Se hace un tipo propio y se le escribe `Drop`.' },
    cuda: { como: 'Con `cudaFree`, en el código de la CPU.' },
  },
  vecinos: [
    { termino: 'puntero-inteligente', vinculo: 'parte-de', explicacion: 'Es lo que hace al final.' },
    { termino: 'raii', vinculo: 'presupone', explicacion: 'Se ejecuta en el destructor.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3.1.1, párr. 2, y §20.3.2.2.3, párr. 1.2' },
  ],
});
