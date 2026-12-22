import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-preservado',
  nombre: 'registro preservado',
  ingles: 'callee-saved register',
  variantes: ['registros preservados'],
  necesidad:
    'Si cada llamada pudiera estropear todos los registros, habría que guardarlos todos antes de llamar.',
  definicion:
    '[[registro|Registro]] que una función tiene que devolver con el mismo valor que tenía al entrar. Puede usarlo si antes lo guarda y después lo recupera.',
  frontera:
    'Cuáles son lo dice la [[convencion-de-llamada|convención de llamada]]. En System V son `rbx`, `rbp`, de `r12` a `r15` y `rsp`. Los demás se pueden estropear, y si a quien llama le importa lo que hay en ellos, tiene que guardarlo él.',
  falsosAmigos: [
    {
      palabra: 'caller-saved',
      idioma: 'en',
      aclaracion: 'Son los otros: los que guarda quien llama, si le hacen falta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'convencion-de-llamada', vinculo: 'parte-de', explicacion: 'Ella dice cuáles son.' },
    {
      termino: 'marco-de-llamada',
      vinculo: 'presupone',
      explicacion: 'Ahí se guardan mientras la función los usa.',
    },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.1' },
    { recurso: 'arm-2026-aapcs64', lugar: '§6.1.1' },
    { recurso: 'riscv-2022-elf-psabi', lugar: '§1.1, tabla 1' },
  ],
});
