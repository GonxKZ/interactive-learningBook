import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optimizacion-de-nicho',
  nombre: 'optimización de nicho',
  ingles: 'niche optimization',
  variantes: ['nicho', 'nichos', 'niche', 'optimización del puntero nulo', 'null pointer optimization'],
  necesidad:
    'Un `Option<&T>` tiene que poder decir «no hay nada». Con una marca aparte ocuparía 16 bytes en lugar de 8.',
  definicion:
    'El compilador guarda qué caso de un `enum` es usando un valor que el dato no puede tener. Una referencia no vale 0, así que el 0 sirve para escribir `None`.',
  frontera:
    'Para `Option` de referencias, de `Box`, de punteros a función y de tipos como `NonZeroU32` está garantizado. Con otros depende de la versión de rustc.',
  falsosAmigos: [
    {
      palabra: 'nicho',
      idioma: 'es',
      aclaracion:
        'También se llama hueco al relleno que queda entre los campos de una estructura. El nicho es un valor que el dato no puede tener.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se hace a mano. Un puntero nulo quiere decir que no hay nada, y acordarse de mirarlo es cosa de quien programa.',
    },
    cpp: { noExiste: '`std::optional<T*>` lleva su marca aparte y ocupa 16 bytes.' },
    java: { como: 'Una referencia puede ser `null` siempre. `Optional` es otro objeto.' },
    python: { noExiste: '`None` es un objeto como los demás.' },
    rust: {
      como: 'La hace el compilador con cualquier `enum` en el que quepa.',
      codigo: 'size_of::<Option<&u8>>(); // 8\nsize_of::<Option<u64>>(); // 16',
    },
    cuda: { noExiste: 'No la hace nadie.' },
  },
  vecinos: [
    {
      termino: 'puntero-ancho',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquel guarda un dato de más junto a la dirección. Aquí se evita guardarlo.',
    },
  ],
  citas: [{ recurso: '10-2026-rustonomicon-print', lugar: '«The “nullable pointer optimization”»' }],
});
