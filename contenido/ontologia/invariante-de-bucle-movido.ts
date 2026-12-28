import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invariante-de-bucle-movido',
  nombre: 'mover los invariantes de un bucle',
  ingles: 'loop-invariant code motion',
  variantes: ['invariante de un bucle', 'loop-invariant code motion', 'LICM', 'hoisting'],
  necesidad:
    'Lo que está dentro de un bucle se hace en cada vuelta. Si da siempre lo mismo, se paga mil veces una cuenta que hacía falta una.',
  definicion:
    'Sacar de un bucle las cuentas cuyos operandos no cambian mientras el bucle corre, y hacerlas una vez antes de entrar.',
  frontera:
    'Una cuenta que puede fallar no se puede sacar sin más, porque el bucle podría no dar ninguna vuelta. Una lectura de memoria tampoco, si dentro hay una escritura que podría caer en el mismo sitio.',
  falsosAmigos: [
    {
      palabra: 'invariante',
      idioma: 'es',
      aclaracion:
        'El [[invariante]] de un bucle es una frase que es verdad en todas las vueltas y sirve para demostrar algo. Aquí es una cuenta que da siempre lo mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bucle',
      vinculo: 'presupone',
      explicacion: 'Primero hay que encontrar los bucles en el grafo.',
    },
    {
      termino: 'analisis-de-alias',
      vinculo: 'se-implementa-con',
      explicacion: 'Hace falta para sacar una lectura de memoria.',
    },
  ],
  citas: [
    {
      recurso: '06-2020-cornell-cs6120-lesson-07-llvm-hands-on',
      lugar: '«Loop-Invariant Code Motion»',
    },
    { recurso: '06-2026-llvm-analysis-and-transform-passes', lugar: '«licm»' },
  ],
});
