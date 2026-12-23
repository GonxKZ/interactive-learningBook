import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'interprete',
  nombre: 'intérprete',
  ingles: 'interpreter',
  variantes: ['intérpretes', 'interpretar', 'interpretado', 'interpreter'],
  necesidad:
    'Para ejecutar un programa sin traducirlo al idioma del procesador hace falta otro programa que lo lea y vaya haciendo lo que dice.',
  definicion:
    'Programa que ejecuta otro. Lo lee, o lee una forma ya preparada de él, y hace en el momento lo que pide cada parte.',
  frontera:
    'Lo es una implementación y no un lenguaje. El mismo lenguaje puede tener un intérprete y un compilador, y muchos programas llevan las dos cosas dentro.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Los hay para probar cosas, como el de LLVM. Lo corriente es compilarlo.',
    },
    cpp: {
      como: 'Lo mismo que C.',
    },
    java: {
      como: 'La máquina virtual de Oracle empieza interpretando y compila lo que más se usa.',
    },
    python: {
      como: 'CPython compila a bytecode y lo interpreta.',
    },
    rust: {
      como: 'Miri interpreta un programa para buscar comportamiento indefinido.',
    },
    cuda: {
      noExiste: 'El código de la GPU se compila siempre.',
    },
  },
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El compilador escribe otro programa y no lo ejecuta. El intérprete lo ejecuta y no escribe ninguno.',
    },
    {
      termino: 'bytecode',
      vinculo: 'presupone',
      explicacion:
        'Casi todos los que se usan de verdad leen bytecode. Los que recorren el árbol del programa son más sencillos y más lentos.',
    },
  ],
  citas: [
    {
      recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
      lugar: '§2.3',
    },
  ],
});
