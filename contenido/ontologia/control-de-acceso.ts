import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'control-de-acceso',
  nombre: 'control de acceso',
  ingles: 'access control',
  variantes: [
    'access specifier',
    'access specifiers',
    'especificador de acceso',
    'especificadores de acceso',
  ],
  necesidad:
    'Decir en un comentario «no toques esto» solo sirve con quien lo lee. Hacía falta escribirlo de forma que el compilador lo entendiera y se negara a seguir.',
  definicion:
    'Reglas de C++ que dicen desde qué partes del programa se puede nombrar cada miembro. `public` lo permite desde todas; `private`, desde la propia clase y sus amigas; `protected` añade las clases derivadas.',
  frontera:
    'Se comprueba el nombre al compilar, y después no queda nada. Una función de la clase puede tocar los miembros privados de cualquier objeto de esa clase, no solo los del suyo. El nombre privado se encuentra igual al buscarlo, y por eso el error dice que no hay permiso, y no que no exista.',
  falsosAmigos: [
    {
      palabra: 'access control',
      idioma: 'en',
      aclaracion:
        'En un sistema operativo es quién puede abrir un archivo. Lo comprueba el núcleo mientras el programa se ejecuta, y contra alguien que quizá quiera hacer trampas.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Quien ve la definición de una `struct` puede usar todos sus campos. Lo más parecido es `static` delante de una función o una variable, que la deja sin nombre para los demás archivos.',
    },
    cpp: {
      como: '`public:`, `protected:` y `private:`. Cada uno vale hasta el siguiente.',
      codigo: 'class Fraccion {\npublic:\n    int numerador() const;\n\nprivate:\n    int num_;\n};',
    },
    java: {
      como: 'Se pone delante de cada miembro. Hay cuatro niveles, `public`, `protected`, `private` y el que queda al no poner nada, que lo abre a todo el paquete.',
    },
    python: {
      noExiste:
        'Todo se puede nombrar. Un nombre con dos guiones bajos delante se guarda con el de la clase pegado, para que no choque con el de una derivada.',
    },
    rust: {
      como: '`pub` abre un nombre a todos, `pub(crate)` lo deja en el proyecto, y sin nada se queda en el módulo.',
    },
    cuda: { como: 'Son las palabras de C++, con las mismas reglas.' },
  },
  vecinos: [
    {
      termino: 'encapsulacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Encapsular es una decisión de quien diseña el tipo. El control de acceso es lo que le da el lenguaje para hacerla cumplir.',
    },
    {
      termino: 'funcion-amiga',
      vinculo: 'se-distingue-de',
      explicacion: 'Una amiga es una excepción a estas reglas, escrita con su nombre.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.8.1, párr. 1 a 4' }],
});
