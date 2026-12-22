import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-opaco',
  nombre: 'tipo opaco',
  ingles: 'opaque type',
  variantes: ['tipos opacos', 'opaque type', 'puntero opaco', 'punteros opacos', 'opaque pointer'],
  necesidad:
    'Si quien usa una biblioteca puede leer los miembros de sus estructuras, acabará leyéndolos, y desde ese día cambiar uno estropea programas ajenos. Hace falta poder dar algo que se use sin que se pueda mirar dentro.',
  definicion:
    'Tipo del que se publican el nombre y las funciones que trabajan con él, sin contar cómo está hecho. En C se consigue con una `struct` declarada sin cuerpo en la cabecera, de la que solo se pueden manejar punteros.',
  frontera:
    'Lo opaco es el tipo para quien incluye la cabecera, y no los bytes. Quien tenga la dirección puede leerlos con una conversión, un depurador o un `memcpy`. Tampoco se esconde todo: cuánto tarda cada operación o en qué orden salen las cosas se nota desde fuera, y hay quien acaba dependiendo de ello.',
  falsosAmigos: [
    {
      palabra: 'opaque struct',
      idioma: 'en',
      aclaracion:
        'Nombra lo mismo. Opaca es la `struct` para quien solo ve su nombre; el módulo que la define la ve entera.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una `struct` declarada sin cuerpo en la cabecera y definida en el `.c`. `FILE` se usa así, aunque algunas bibliotecas enseñen su contenido.',
      codigo: 'struct cola;\nstruct cola *cola_crear(void);\nvoid cola_destruir(struct cola *c);',
    },
    cpp: {
      como: 'Los miembros `private` impiden usarlos, pero siguen a la vista en la cabecera, y cambiarlos obliga a recompilar. Para esconderlos también se guarda un puntero a una clase declarada sin cuerpo.',
      codigo: 'class Cola {\n    struct Interior;\n    std::unique_ptr<Interior> dentro;\n};',
    },
    java: {
      como: 'Los campos `private` no se ven desde fuera, y como los tamaños se resuelven al cargar la clase, añadir uno no obliga a recompilar a quien la usa.',
    },
    python: {
      noExiste:
        'No se puede esconder un atributo. Un guion bajo delante del nombre avisa de que no se debe tocar, y nada impide hacerlo.',
    },
    rust: {
      como: 'Los campos son privados para los demás módulos si no se marcan con `pub`. El compilador sí conoce el tamaño, así que se pueden guardar en la pila sin pedir memoria.',
      codigo: 'pub struct Cola {\n    datos: Vec<i32>,\n}',
    },
    cuda: {
      como: 'La API entrega punteros a estructuras sin definir, como `CUstream_st *` para una cola de trabajo de la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'tipo-incompleto',
      vinculo: 'se-implementa-con',
      explicacion:
        'Un tipo incompleto es una regla del lenguaje: todavía no se sabe su tamaño. El tipo opaco la aprovecha y no lo completa nunca para quien está fuera.',
    },
    {
      termino: 'handle',
      vinculo: 'alternativa-a',
      explicacion:
        'Un handle es un número y solo su dueño sabe llegar al objeto. Con un tipo opaco se tiene la dirección, aunque no se sepa qué hay en ella.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 27' },
    { recurso: '04-libro-2024-modern-c', lugar: '§8.4.1, pág. 115 y §11.2, pág. 173' },
  ],
});
