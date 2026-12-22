import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desensamblador',
  nombre: 'desensamblador',
  ingles: 'disassembler',
  variantes: ['disassembler'],
  necesidad:
    'Tienes un ejecutable y no su código fuente, o tienes las dos cosas y quieres saber qué ha hecho el compilador.',
  definicion:
    'Programa que lee [[codigo-maquina|código máquina]] y lo escribe en [[ensamblador]]. `objdump -d` es uno.',
  frontera:
    'No recupera lo que se perdió al compilar: nombres de variables, tipos y comentarios. En x86-64 ni siquiera es seguro que acierte dónde empieza cada instrucción, porque si se cuelan datos entre el código los lee como si fueran instrucciones.',
  falsosAmigos: [
    {
      palabra: 'descompilador',
      idioma: 'es',
      aclaracion:
        'Va más lejos: intenta reconstruir un programa en C o parecido. Lo que escribe es una suposición razonable, mientras que un desensamblador traduce una tabla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ensamblador',
      vinculo: 'presupone',
      explicacion: 'Escribe en ese lenguaje, y necesita saber de qué ISA son los bytes.',
    },
  ],
  citas: [{ recurso: 'cmu-15213-2015-05-machine-basics', lugar: 'diapositivas 19 y 20' }],
});
