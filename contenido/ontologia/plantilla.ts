import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla',
  nombre: 'plantilla',
  ingles: 'template',
  variantes: ['plantillas', 'template', 'templates'],
  necesidad:
    'Se quiere escribir una sola vez el código que vale para `int`, para `double` y para tipos que aún no existen, y que al ejecutarlo cueste lo mismo que si se hubiera escrito a mano para cada uno.',
  definicion:
    'Una declaración de C++ con huecos que se rellenan al compilar. De ella salen familias de funciones, de clases, de variables o de nombres de tipos, y también conceptos.',
  frontera:
    'Mientras nadie la usa no es ninguna función ni ninguna clase, y no deja código. Con `maximo<int>` ya se está nombrando una función concreta.',
  falsosAmigos: [
    {
      palabra: 'plantilla',
      idioma: 'es',
      aclaracion:
        'En un programa de textos es un documento a medio rellenar que se copia. Aquí nadie copia el texto a mano ni hay un archivo nuevo. Lo hace el compilador, y con las reglas del lenguaje.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Lo más parecido es una macro que escribe una función entera.' },
    cpp: {
      como: 'La palabra `template` y, entre `<` y `>`, los huecos.',
      codigo: 'template <typename T>\nT maximo(T a, T b);',
    },
    java: { noExiste: 'Tiene genéricos, que se comprueban una vez y se compilan una vez.' },
    python: { noExiste: 'Una función ya acepta objetos de cualquier tipo.' },
    rust: {
      noExiste:
        'Sus genéricos también se compilan por separado para cada tipo, pero el cuerpo se comprueba al escribirlo.',
    },
    cuda: { como: 'Las de C++, tanto en el código de la CPU como en el de la GPU.' },
  },
  vecinos: [
    {
      termino: 'generico',
      vinculo: 'es-un',
      explicacion: 'Es la manera que tiene C++ de escribir genéricos.',
    },
    {
      termino: 'macro',
      vinculo: 'se-distingue-de',
      explicacion:
        'La macro cambia unas palabras por otras antes de compilar. La plantilla respeta los tipos y los ámbitos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.1, párr. 1' },
    { recurso: '08-paper-1988-stroustrup-parameterized-types', lugar: '§4, pág. 3' },
  ],
});
