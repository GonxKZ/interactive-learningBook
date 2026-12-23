import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'amigo-oculto',
  nombre: 'amigo oculto',
  ingles: 'hidden friend',
  variantes: ['amigos ocultos', 'función amiga oculta', 'hidden friend', 'hidden friends'],
  necesidad:
    'Una función fuera de la clase la ve todo el programa. Cada `<<` mal escrito hace que el compilador repase todos los `operator<<` que conoce y te los cuente uno a uno.',
  definicion:
    'Función que no es miembro de la clase y se escribe entera dentro de ella, con `friend` delante. El compilador solo la encuentra si uno de los argumentos es de esa clase.',
  frontera:
    'Si la función también se declara fuera, deja de estar oculta. Y si ningún argumento es de la clase, no se encuentra, aunque se puedan convertir a ella.',
  falsosAmigos: [
    {
      palabra: 'función miembro',
      idioma: 'es',
      aclaracion:
        'Está escrita en el mismo sitio, pero no tiene `this`. Los dos operandos son parámetros y a los dos se les aplican conversiones.',
    },
    {
      palabra: 'oculto',
      idioma: 'es',
      aclaracion:
        'No quiere decir privado. Lo puede usar cualquiera que tenga un objeto de la clase. Lo que no se puede es encontrarlo sin él.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay clases ni `friend`.' },
    cpp: {
      como: 'Con la definición dentro de la clase.',
      codigo: 'friend bool operator==(const Fraccion& a, const Fraccion& b) { … }',
    },
    java: { noExiste: 'Toda función pertenece a una clase y se llama a través de ella.' },
    python: { noExiste: 'Los operadores son métodos y se buscan en la clase del operando.' },
    rust: { noExiste: 'Los operadores son rasgos, y el compilador los busca por el tipo de los operandos.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'sobrecarga-de-operadores',
      vinculo: 'presupone',
      explicacion: 'Sirve para cualquier función, pero donde más se usa es en los operadores.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.5.4, párr. 3 y 4, y §11.8.4' }],
});
