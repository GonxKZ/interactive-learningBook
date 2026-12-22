import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'isa',
  nombre: 'arquitectura del repertorio de instrucciones',
  ingles: 'instruction set architecture',
  variantes: ['ISA', 'instruction set architecture'],
  necesidad:
    'Un programa ya compilado tiene que funcionar en procesadores que todavía no existen. Para eso hay que separar lo que un procesador promete, y no puede cambiar, de cómo lo consigue.',
  definicion:
    'Lo que hay que saber de un procesador para predecir qué resultado dará un programa en [[codigo-maquina|código máquina]]: qué instrucciones hay, con qué bytes se codifican y qué hacen, qué registros se pueden nombrar, cómo se forman las direcciones, cómo se ve la memoria y qué pasa cuando algo falla.',
  frontera:
    'No dice cuánto tarda nada. Tampoco basta para que dos programas compilados por separado se entiendan, porque deja sin decidir en qué registro viaja cada argumento. Y casi ninguna es una sola: dos procesadores x86-64 pueden diferir en las extensiones que tienen.',
  falsosAmigos: [
    {
      palabra: 'arquitectura',
      idioma: 'es',
      aclaracion:
        'A secas se usa para la ISA, para el diseño interno de un chip y para la organización de un programa. En este libro, la del procesador se llama ISA y su diseño interno, microarquitectura.',
    },
    {
      palabra: 'ISA',
      idioma: 'en',
      aclaracion:
        'También fue el nombre de un bus de expansión de los PC (*Industry Standard Architecture*), que no tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'microarquitectura',
      vinculo: 'se-distingue-de',
      explicacion:
        'La ISA dice qué resultado sale; la microarquitectura decide cómo se calcula y cuánto tarda.',
    },
    {
      termino: 'codigo-maquina',
      vinculo: 'presupone',
      explicacion: 'Los bytes del código máquina solo significan algo cuando se sabe de qué ISA son.',
    },
    {
      termino: 'abi',
      vinculo: 'se-distingue-de',
      explicacion:
        'La ISA la fija quien diseña el procesador. La ABI es un acuerdo entre compiladores y sistemas operativos sobre cómo usarla.',
    },
  ],
  citas: [
    { recurso: 'cmu-15213-2015-05-machine-basics', lugar: 'diapositiva 11' },
    { recurso: 'riscv-2026-isa-spec', lugar: 'cap. 1, pág. 17' },
  ],
});
