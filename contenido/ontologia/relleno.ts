import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'relleno',
  nombre: 'relleno',
  ingles: 'padding',
  variantes: ['bytes de relleno', 'padding'],
  necesidad:
    'Detrás de un `char` queda libre el byte siguiente, y un `double` no puede empezar ahí. Entre los dos hay que dejar unos bytes que no guardan nada, y conviene poder nombrarlos: cuentan en `sizeof`, se copian, se comparan y se escriben en los archivos como los demás.',
  definicion:
    'Bytes de una `struct` o de una unión que no pertenecen a ningún miembro. El compilador los pone entre dos miembros, para que el segundo empiece en un múltiplo de su alineación, y al final, para que en un array también quede bien puesto el elemento siguiente.',
  frontera:
    'La norma de C permite que haya relleno, pero no dice cuánto. Lo decide la ABI de cada máquina. Nunca hay delante del primer miembro. Su contenido no está especificado: puede cambiar al escribir en cualquier miembro y llevar restos de lo que hubo antes en esa memoria.',
  falsosAmigos: [
    {
      palabra: 'padding',
      idioma: 'en',
      aclaracion:
        'En CSS es el espacio entre el borde de una caja y su contenido, y en criptografía, lo que se añade a un mensaje para que mida un número entero de bloques.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo pone el compilador. `offsetof` y `sizeof` enseñan dónde está, y `-Wpadded` avisa de cada hueco.',
      codigo: 'struct { char a; double b; };  // 7 bytes entre a y b',
    },
    cpp: {
      como: 'Igual que en C con las mismas `struct`. Con `[[no_unique_address]]`, desde C++20, un miembro sin datos puede compartir sitio con otro.',
    },
    java: {
      noExiste:
        'La máquina virtual coloca los campos de un objeto como le conviene y el lenguaje no da manera de preguntarlo.',
    },
    python: {
      como: 'Los objetos corrientes no lo enseñan. El módulo `struct` rellena entre los campos como lo haría C, salvo que el formato empiece por `=`, `<` o `>`.',
      codigo: "struct.calcsize('bdb')    # 17\nstruct.calcsize('=bdb')   # 10",
    },
    rust: {
      como: 'El compilador ordena los campos para gastar menos, así que declararlos en mal orden no cuesta nada. Con `#[repr(C)]` se quedan en el orden escrito, con el mismo relleno que en C.',
      codigo: '#[repr(C)]\nstruct Ficha { a: u8, b: f64, c: u8 }  // 24 bytes; sin repr(C), 16',
    },
    cuda: {
      como: 'El mismo que en la CPU. `nvcc` da a la `struct` de 24 bytes los mismos 24 en el código de la GPU, y por eso se puede copiar de una a otra tal cual.',
    },
  },
  vecinos: [
    {
      termino: 'alineacion',
      vinculo: 'presupone',
      explicacion: 'Si cualquier tipo pudiera empezar en cualquier dirección, no haría falta ninguno.',
    },
    {
      termino: 'abi',
      vinculo: 'se-implementa-con',
      explicacion: 'Cuántos bytes se dejan y dónde está escrito en la ABI de la plataforma.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.2.6.1, párr. 6, y §6.7.3.2, párr. 17 a 19',
    },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, «Aggregates and Unions», p. 19' },
  ],
});
