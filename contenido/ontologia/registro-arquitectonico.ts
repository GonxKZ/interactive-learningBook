import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-arquitectonico',
  nombre: 'registro arquitectónico',
  ingles: 'architectural register',
  variantes: ['registros arquitectónicos', 'registro lógico', 'logical register', 'ISA register'],
  necesidad:
    'Mientras un núcleo guardó cada registro siempre en las mismas celdas, bastaba con decir «registro». Al separarse el nombre del sitio, hizo falta una palabra para el nombre.',
  definicion:
    'Nombre que define la [[isa|ISA]] para que las instrucciones se pasen valores: quien lo lee obtiene el último valor que escribió en él una instrucción anterior del programa. En x86-64 hay dieciséis de propósito general; en RISC-V, treinta y dos, uno de ellos siempre a cero.',
  frontera:
    'La ISA promete qué valor se lee y no dónde está guardado. Un núcleo sencillo puede tener unas celdas fijas para cada nombre. Uno que renombra puede tener en marcha varios valores del mismo nombre, cada uno en su registro físico.',
  falsosAmigos: [
    {
      palabra: 'register',
      idioma: 'en',
      aclaracion:
        'La palabra `register` de C era una petición al compilador para que guardara una variable en un registro. No nombra ninguno en concreto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-fisico',
      vinculo: 'se-distingue-de',
      explicacion:
        'El arquitectónico es el nombre que usa el programa; el físico, el sitio donde está el valor.',
    },
    {
      termino: 'isa',
      vinculo: 'parte-de',
      explicacion: 'Cuántos hay y cómo se llaman lo decide la ISA, y no cambia de un chip a otro.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol1', lugar: '§3.4.1' },
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diap. 6' },
  ],
});
