import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-inestable',
  nombre: 'código inestable',
  ingles: 'unstable code',
  variantes: ['optimization-unstable code', 'unstable code'],
  necesidad:
    'Un programa pasa todas las pruebas compilado sin optimizar, y al optimizarlo le falta una comprobación. Quien lo lee la sigue viendo en el código.',
  definicion:
    'El que un compilador puede quitar porque solo sirve cuando el programa ya ha hecho algo indefinido, como una pregunta por un desbordamiento que se hace después de desbordar.',
  frontera:
    'Que se quite depende del compilador, de la versión y del nivel. Lo que lo hace inestable está en el programa, y está ahí aunque hoy no lo quite ninguno.',
  falsosAmigos: [
    {
      palabra: 'código muerto',
      idioma: 'es',
      aclaracion:
        'El que no se ejecuta con ningún dato o no se nota. El inestable sí tenía un caso en el que haría algo, y era justo para el que se escribió.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comportamiento-indefinido',
      vinculo: 'presupone',
      explicacion: 'Se puede quitar porque el caso en el que serviría queda fuera de la norma.',
    },
  ],
  citas: [{ recurso: '06-2013-wang-et-al-optimization-safe-systems-stack', lugar: '§1' }],
});
