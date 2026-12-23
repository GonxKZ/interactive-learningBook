import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'miembro-estatico',
  nombre: 'miembro estático',
  ingles: 'static member',
  variantes: ['miembros estáticos', 'static members', 'función estática', 'funciones estáticas'],
  necesidad:
    'Hay datos que son del conjunto, como cuántas partículas se han creado. No caben en ninguna partícula, y en una variable global los puede tocar cualquiera.',
  definicion:
    'Variable o función declarada dentro de una clase con `static`, que no forma parte de sus objetos. De la variable hay una para todo el programa, y la función se llama sin objeto y no recibe `this`.',
  frontera:
    'Existe aunque no haya ningún objeto de la clase. Si se declara `thread_local`, hay una por hilo en lugar de una por programa. Dos hilos que la cambian a la vez tienen el mismo problema que con cualquier variable global.',
  falsosAmigos: [
    {
      palabra: 'static',
      idioma: 'en',
      aclaracion:
        'Delante de una variable de una función quiere decir que no muere al salir. Delante de una función suelta, que otros archivos no la ven. Dentro de una clase, que no es de ningún objeto.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Se usa una variable global del archivo, casi siempre `static`, y funciones que la leen y la cambian.',
    },
    cpp: {
      como: 'Con `static` y, para darle valor allí mismo, `inline`.',
      codigo: 'static inline int creadas_ = 0;\nstatic int creadas() { return creadas_; }',
    },
    java: { como: 'Con `static`. Se inicializa la primera vez que el programa usa la clase.' },
    python: {
      como: 'Un atributo escrito en el cuerpo de la clase. Si se le asigna a través de un objeto, se crea otro en ese objeto y el de la clase no cambia.',
    },
    rust: {
      como: 'Una función de un `impl` que no recibe `self`, o una constante asociada al tipo. Variables, no; para eso hay `static` en el módulo.',
    },
    cuda: {
      como: 'Las funciones valen, con `__device__`. Una variable estática corriente vive en la memoria de la CPU, y el kernel no trabaja con ella.',
    },
  },
  vecinos: [
    {
      termino: 'puntero-this',
      vinculo: 'se-distingue-de',
      explicacion:
        'Sin objeto no hay a qué apuntar, y la función no puede usar los miembros corrientes por su nombre.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'presupone',
      explicacion: 'La variable dura lo mismo que el programa, como una global.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.9.2 y §11.4.9.3, párr. 1' }],
});
