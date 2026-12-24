import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-etiquetado',
  nombre: 'puntero etiquetado',
  ingles: 'tagged pointer',
  variantes: ['punteros etiquetados', 'tagged pointer', 'tagged pointers'],
  necesidad:
    'Una dirección de 64 bits tiene más sitio del que usa. Si en los bits que sobran cabe un dato, viaja con el puntero a todas partes, sin gastar memoria y sin poder separarse de él.',
  definicion:
    'Puntero que lleva, en bits que la [[direccion|dirección]] no necesita, un dato pequeño que hay que quitar o que el procesador ignora al acceder a la memoria.',
  frontera:
    'El dato no forma parte de la dirección. Dos punteros con etiquetas distintas pueden llevar al mismo sitio, y comparados como números son distintos.',
  falsosAmigos: [
    {
      palabra: 'fat pointer',
      idioma: 'en',
      aclaracion:
        'Un puntero gordo ocupa más que una dirección, porque lleva al lado otro dato entero, como la longitud. El etiquetado mide lo mismo que cualquier otro.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se hace a mano, convirtiendo a `uintptr_t` y poniendo bits, y hay que quitarlos antes de usarlo si el procesador no los ignora.',
      codigo:
        'uintptr_t con_etiqueta = (uintptr_t)p | (uintptr_t)0x2a << 56;\nchar *limpio = (char *)(con_etiqueta & ~(uintptr_t)0 >> 8);',
    },
    cpp: {
      como: 'Igual que en C. Muchas bibliotecas usan los tres bits bajos, que en una dirección múltiplo de ocho valen siempre 0.',
    },
    java: {
      noExiste:
        'El lenguaje no enseña las direcciones. Por dentro, el recolector ZGC guarda en las referencias bits con el estado de cada objeto.',
    },
    python: {
      noExiste: 'No hay punteros a la vista. Un nombre lleva a un objeto, y su dirección no se puede tocar.',
    },
    rust: {
      como: 'Con punteros crudos y `map_addr`, que cambia la dirección sin perder de qué objeto salió el puntero.',
    },
    cuda: {
      noExiste: 'No hay ninguna manera prevista de ponerles una etiqueta.',
    },
  },
  vecinos: [
    {
      termino: 'direccion',
      vinculo: 'presupone',
      explicacion: 'Aprovecha que las direcciones que se usan hoy no llenan los 64 bits.',
    },
    {
      termino: 'memoria-sombra',
      vinculo: 'se-distingue-de',
      explicacion: 'La sombra guarda la etiqueta de la memoria. La del puntero va en el propio puntero.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2025-clang-hwasan', lugar: '«Introduction» y «Algorithm»' },
    { recurso: '09-2018-jep-333-zgc-experimental', lugar: '«Description»' },
  ],
});
