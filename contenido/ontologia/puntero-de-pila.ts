import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-de-pila',
  nombre: 'puntero de pila',
  ingles: 'stack pointer',
  variantes: ['punteros de pila'],
  necesidad:
    'La pila crece y encoge sin parar. Algo tiene que decir en cada momento dónde está lo último que se guardó.',
  definicion:
    '[[registro|Registro]] con la [[direccion|dirección]] de la cima de la [[pila]], el último dato que se ha apilado. Es `rsp` en x86-64 y `sp` en AArch64 y RISC-V.',
  frontera:
    'Reservar sitio es restarle, y soltarlo es sumarle. Las tres ABI piden que sea múltiplo de 16 en las llamadas. El procesador no comprueba que siga dentro de la pila.',
  falsosAmigos: [
    {
      palabra: 'puntero',
      idioma: 'es',
      aclaracion:
        'En C, un puntero es una variable con una dirección. Este es un registro, y en C no tiene nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro',
      vinculo: 'es-un',
      explicacion: 'En x86-64 es uno de los dieciséis de siempre, con un papel fijo.',
    },
    { termino: 'pila', vinculo: 'presupone', explicacion: 'Marca hasta dónde está ocupada.' },
    { termino: 'alineacion', vinculo: 'presupone', explicacion: 'Tiene que ser múltiplo de 16 al llamar.' },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.2 y figura 3.4' },
    { recurso: 'arm-2026-aapcs64', lugar: '§6.4.5.1' },
  ],
});
