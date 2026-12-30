import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'deduccion-de-argumentos-de-plantilla',
  nombre: 'deducción de argumentos de plantilla',
  ingles: 'template argument deduction',
  variantes: ['deducción de los argumentos', 'deducir los argumentos', 'deducción de argumentos'],
  necesidad:
    'Escribir `maximo<int>(a, b)` en cada llamada cansa, y no dice nada que no se vea en `a` y en `b`.',
  definicion:
    'Sacar los argumentos de una [[plantilla]] del tipo de lo que se le pasa en la llamada, comparando cada parámetro con su argumento.',
  frontera:
    'Mira los tipos de los argumentos y nada más. No cuentan el valor, ni lo que se hace después con el resultado, ni el cuerpo de la función.',
  falsosAmigos: [
    {
      palabra: 'deducir',
      idioma: 'es',
      aclaracion: 'No hay ningún razonamiento. Es una comparación entre dos tipos, con unas reglas fijas.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'En cada llamada a la que le falten argumentos entre los ángulos.',
      codigo: 'maximo(3, 7);  // T es int',
    },
    java: { como: 'Al llamar a un método genérico, y mira también el tipo que se espera recibir.' },
    python: { noExiste: 'Los tipos no se comprueban al llamar. Los deducen herramientas aparte.' },
    rust: { como: 'Con el resto de la función a la vista, y no solo con la llamada.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'argumento-de-plantilla', vinculo: 'presupone', explicacion: 'Es lo que se averigua.' },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-temp-deduct-call', lugar: 'párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.10.3' },
  ],
});
