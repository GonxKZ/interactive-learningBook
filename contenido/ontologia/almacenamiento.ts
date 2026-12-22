import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'almacenamiento',
  nombre: 'almacenamiento',
  ingles: 'storage',
  variantes: ['storage'],
  necesidad:
    'Un vector reserva sitio para mil partículas y de momento guarda tres. El sitio de las otras 997 ya está pedido y tiene dirección, pero no hay ninguna partícula en él. Hace falta una palabra para el sitio, distinta de la que nombra lo que se pone ahí.',
  definicion:
    'Una fila de bytes con dirección, reservada durante un tiempo, en la que se puede guardar algo. Un [[objeto|objeto]] ocupa almacenamiento, y el mismo almacenamiento puede servir para varios objetos, uno detrás de otro.',
  frontera:
    'Es una idea del lenguaje, y el compilador puede no gastar memoria en ella. Una variable que solo pasa por registros no ocupa ni un byte, y en C un objeto declarado con `register` no tiene dirección que se pueda pedir.',
  falsosAmigos: [
    {
      palabra: 'storage',
      idioma: 'en',
      aclaracion:
        'En una tienda, en un servidor o en la nube es el disco, lo que conserva los datos al apagar. En las normas de C y C++ es la memoria del programa en marcha.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Está reservado mientras dura la vida del objeto. Lo reserva una declaración, o el programa con `malloc`, que da sitio para un objeto sin nada útil escrito en él.',
      codigo: 'struct particula *p = malloc(sizeof *p);   /* sitio para una */',
    },
    cpp: {
      como: 'Se puede tener antes de crear el objeto y conservar después de destruirlo. `new (sitio) T` construye en un almacenamiento que ya existe.',
      codigo: 'alignas(T) unsigned char sitio[sizeof(T)];\nT* p = new (sitio) T{};\np->~T();',
    },
    java: {
      como: 'Una variable es un sitio donde se guarda un valor. El de los objetos lo gestiona la máquina virtual, y el programa no puede pedirlo ni verlo por separado.',
    },
    python: {
      noExiste:
        'El lenguaje solo habla de objetos. De dónde sale el sitio de cada uno y cuándo se recupera es asunto de la implementación.',
    },
    rust: {
      como: 'Habla de lugares de memoria. Un lugar puede estar sin inicializar, por ejemplo después de mover lo que tenía, y el compilador no deja leerlo.',
    },
    cuda: {
      como: 'Hay varios espacios. La memoria global la ve toda la GPU, la compartida, un bloque de hilos, y la local, un solo hilo.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'Puede haber almacenamiento sin objeto, como el sitio que un vector tiene reservado y sin usar.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'presupone',
      explicacion:
        'Todo almacenamiento está reservado durante un tiempo, y hay cuatro maneras de decidir cuánto.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.18, §6.2.4 y §7.24.3.6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.1, §6.7.2, párr. 1, y §6.7.5' },
    { recurso: '09-2026-jls27', lugar: '§4.12' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Place expressions and value expressions»' },
  ],
});
