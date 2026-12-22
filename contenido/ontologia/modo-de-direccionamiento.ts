import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modo-de-direccionamiento',
  nombre: 'modo de direccionamiento',
  ingles: 'addressing mode',
  variantes: ['modos de direccionamiento'],
  necesidad:
    'Para leer `v[i]` hay que hacer una cuenta antes. Si la instrucción sabe hacerla, se ahorran otras dos o tres.',
  definicion:
    'Cada una de las maneras que tiene una [[instruccion|instrucción]] de formar la [[direccion|dirección]] de un operando a partir de registros y de números fijos.',
  frontera:
    'x86-64 suma una base, un índice por 1, 2, 4 u 8 y un desplazamiento. RISC-V solo suma un registro y un desplazamiento. Lo que no cabe en el modo se calcula antes, con instrucciones aparte.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'operando',
      vinculo: 'parte-de',
      explicacion: 'Describe los operandos que están en la memoria.',
    },
    {
      termino: 'array',
      vinculo: 'presupone',
      explicacion: 'El índice con escala existe para llegar a un elemento de un array.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol1', lugar: '§3.7.5' },
    { recurso: 'riscv-2026-isa-spec', lugar: '§2.1.6' },
  ],
});
