import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'almacenamiento',
  nombre: 'almacenamiento',
  ingles: 'storage',
  variantes: ['storage'],
  necesidad:
    'Entre que `malloc` devuelve unos bytes y el programa guarda algo en ellos, el sitio ya está reservado y todavía no contiene nada con sentido. Después de `free` pasa al revés. Hace falta poder hablar del sitio sin hablar de lo que hay en él.',
  definicion:
    'Bytes de memoria reservados para guardar algo. Un [[objeto]] ocupa almacenamiento, y el mismo almacenamiento puede servir a varios objetos, uno detrás de otro.',
  frontera:
    'Es una idea del lenguaje y no de la máquina. Si nadie pide la dirección de un objeto, el compilador puede tenerlo en un registro o no guardarlo en ninguna parte, mientras el programa haga lo mismo.',
  falsosAmigos: [
    {
      palabra: 'storage',
      idioma: 'en',
      aclaracion:
        'Fuera de los lenguajes, *storage* suele querer decir disco: lo que conserva los datos al apagar. Aquí es la memoria que usa un programa mientras corre.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Cada objeto tiene una duración de almacenamiento, que dice cuándo se le reserva el sitio y hasta cuándo.',
      codigo:
        'void *sitio = malloc(sizeof(int));  /* almacenamiento, todavía sin valor */\nint *n = sitio;\n*n = 3;                             /* ahora guarda un int */',
    },
    cpp: {
      como: 'Se puede tener almacenamiento y crear en él un objeto más tarde, con `new (sitio) T`. Al destruirlo, el sitio sigue ahí y se puede usar otra vez.',
    },
    java: {
      como: 'No se ve. La norma dice que una variable es un lugar de almacenamiento, pero un programa no puede preguntar dónde está ni devolverlo a mano.',
    },
    python: {
      como: 'No aparece en el lenguaje. Lo gestiona el intérprete, que en CPython reserva sitio para cada objeto y lo recupera cuando nadie se refiere a él.',
    },
    rust: {
      como: 'La referencia habla de *lugares* de memoria. Un lugar puede quedarse sin valor, por ejemplo cuando el valor se mueve a otro, y el compilador no deja leerlo hasta que se vuelve a llenar.',
    },
    cuda: {
      como: 'Hay varios espacios distintos: memoria global, compartida, local, constante y registros. En cuál está cada variable lo dice su declaración.',
    },
  },
  vecinos: [
    {
      termino: 'byte',
      vinculo: 'presupone',
      explicacion: 'El byte es la unidad en la que se mide y se reserva.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'se-distingue-de',
      explicacion: 'El almacenamiento son los bytes. Su duración dice cuánto tiempo están reservados.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 1 y 2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.1 a §6.7.3' },
    { recurso: '09-2026-jls27', lugar: '§4.12' },
  ],
});
