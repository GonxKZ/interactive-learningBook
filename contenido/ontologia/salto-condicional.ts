import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'salto-condicional',
  nombre: 'salto condicional',
  ingles: 'conditional branch',
  variantes: ['saltos condicionales'],
  necesidad: 'Un programa que solo avanza no puede decidir nada ni repetir nada.',
  definicion:
    '[[instruccion|Instrucción]] que cambia el [[contador-de-programa|contador de programa]] si se cumple una condición y, si no, deja que se siga por la instrucción siguiente.',
  frontera:
    'En x86-64, y casi siempre en AArch64, la condición se lee de unas [[bandera|banderas]] que puso otra instrucción. En RISC-V el propio salto compara dos registros. La condición suele ser la contraria de la que hay en el `if`, porque dice cuándo saltarse el bloque.',
  falsosAmigos: [
    {
      palabra: 'jump',
      idioma: 'en',
      aclaracion: 'Intel llama *jump* a todos sus saltos. Arm y RISC-V llaman *branch* a los condicionales.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'salto', vinculo: 'es-un', explicacion: 'Es un salto que solo se da a veces.' },
    {
      termino: 'bandera',
      vinculo: 'presupone',
      explicacion: 'De ahí sale la condición en x86-64 y casi siempre en AArch64.',
    },
    {
      termino: 'movimiento-condicional',
      vinculo: 'se-distingue-de',
      explicacion: 'El salto elige por dónde sigue el programa. El movimiento condicional elige un valor.',
    },
  ],
  citas: [
    { recurso: 'intel-2025-sdm-vol2a', lugar: 'Jcc, pág. 3-491' },
    { recurso: 'riscv-2026-isa-spec', lugar: '§2.1.5.2' },
  ],
});
