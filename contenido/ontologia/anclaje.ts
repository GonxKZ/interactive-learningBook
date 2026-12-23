import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'anclaje',
  nombre: 'anclaje',
  ingles: 'pinning',
  variantes: ['anclado', 'anclada', 'anclados', 'ancladas', 'anclar', 'pinning', 'pinned', '`Pin`'],
  necesidad:
    'En Rust, cualquier valor se puede cambiar de sitio copiando sus bytes, y nadie le avisa. A uno que guarda la dirección de una de sus partes, eso lo rompe.',
  definicion:
    'El compromiso de que un valor no se va a mover de su sitio, ni ese sitio se va a usar para otra cosa, hasta que se destruya. En Rust se expresa con un puntero envuelto en `Pin`.',
  frontera:
    '`Pin` no sujeta nada. No le dice nada al procesador ni al sistema, y ocupa lo mismo que el puntero que lleva dentro. Lo que hace es no dar la `&mut` con la que se podría mover.',
  falsosAmigos: [
    {
      palabra: 'pinned memory',
      idioma: 'en',
      aclaracion:
        'En CUDA es memoria de la CPU que el sistema tiene prohibido llevarse al disco, para que la tarjeta la copie directamente. No tiene que ver con mover valores de Rust.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe en la documentación que la estructura no se puede copiar.' },
    cpp: { como: 'Se borran la copia y el movimiento del tipo, y desde ese momento no se mueve nunca.' },
    java: { noExiste: 'El recolector mueve los objetos y corrige todas las referencias.' },
    python: { noExiste: 'En CPython los objetos no cambian de dirección.' },
    rust: {
      como: 'Con `Box::pin` en el montón y con `pin!` en la pila.',
      codigo: 'let mut f = pin!(espera());',
    },
    cuda: { noExiste: 'La memoria que CUDA llama «pinned» es otra cosa.' },
  },
  vecinos: [
    {
      termino: 'estructura-autorreferencial',
      vinculo: 'presupone',
      explicacion: 'Sin valores que se apunten a sí mismos, casi nunca haría falta.',
    },
    {
      termino: 'futuro',
      vinculo: 'presupone',
      explicacion: 'Para preguntarle a un futuro de Rust si ha acabado hay que tenerlo anclado.',
    },
  ],
  citas: [
    { recurso: '10-2018-rfc-2349-pin', lugar: '«Summary» y «Guide-level explanation»' },
    { recurso: '10-2026-rust-std-pin', lugar: '«What is "pinning"?»' },
  ],
});
