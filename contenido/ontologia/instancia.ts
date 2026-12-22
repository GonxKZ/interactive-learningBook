import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'instancia',
  nombre: 'instancia',
  ingles: 'instance',
  variantes: ['instance', 'instancias'],
  necesidad:
    'Un programa describe una sola vez cómo es una partícula y después crea dos mil. Hace falta distinguir la descripción de cada una de las que se han creado con ella.',
  definicion:
    'Un [[objeto]] visto como un ejemplar de su [[tipo]]. Decir «una instancia de `Particula`» es decir «un objeto cuyo tipo es `Particula`».',
  frontera:
    'La palabra no añade nada al objeto, solo el punto de vista. Se usa sobre todo con clases, pero un `int` de C es tan objeto como la instancia de cualquier clase.',
  falsosAmigos: [
    {
      palabra: 'instancia',
      idioma: 'es',
      aclaracion:
        'En el lenguaje corriente es una solicitud por escrito. Aquí viene del inglés *instance*, que quiere decir ejemplo o caso concreto.',
    },
    {
      palabra: 'template instance',
      idioma: 'en',
      aclaracion:
        'En C++, lo que sale de una plantilla al darle sus argumentos, como `vector<int>`. Es un tipo o una función, y los objetos vienen después.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Apenas se usa: lo normal es decir «un objeto de tipo `struct punto`». La norma la emplea al hablar de la recursión, porque cada vez que se vuelve a entrar en un bloque se crea una instancia nueva de sus variables locales.',
    },
    cpp: {
      como: 'Se dice de los objetos de una clase. También se habla de instancias de una plantilla, que son otra cosa.',
    },
    java: {
      como: 'Un objeto es una instancia de una clase o un array. Se crean con `new` y a veces sin escribirlo, como con un texto entre comillas.',
      codigo: 'Point p = new Point();   // una instancia de Point; p guarda una referencia a ella',
    },
    python: {
      como: 'Se obtiene llamando a la clase. `isinstance(x, C)` pregunta si `x` lo es de `C` o de una clase derivada de ella.',
    },
    rust: {
      como: 'Se habla más bien de valores de un tipo. *Instance* aparece al hablar de una `struct` ya rellena.',
    },
    cuda: {
      como: 'La guía usa la palabra para lo que se ejecuta: una rejilla de hilos es la instancia de un lanzamiento de *kernel*.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'es-un',
      explicacion: 'Toda instancia es un objeto; la palabra subraya de qué tipo es.',
    },
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Siempre se es instancia de algo.',
    },
  ],
  citas: [
    { recurso: '09-2026-jls27', lugar: '§4.3.1 y §12.5' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.2, párr. 1' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.21.2' },
  ],
});
