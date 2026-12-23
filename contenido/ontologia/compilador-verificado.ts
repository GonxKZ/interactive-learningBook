import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compilador-verificado',
  nombre: 'compilador verificado',
  ingles: 'verified compiler',
  variantes: ['compiladores verificados', 'CompCert'],
  necesidad:
    'De poco sirve demostrar que un programa está bien si después el compilador lo traduce mal. Y las pruebas solo dicen que con esos programas no ha fallado.',
  definicion:
    'Un compilador con una demostración, comprobada por una máquina, de que lo que hace el programa que escribe lo permite la semántica del que ha leído.',
  frontera:
    'La demostración habla de las partes que se han demostrado y de las semánticas que se han escrito. Lo que quede fuera, como la lectura del texto o el enlazador, puede fallar, y si una semántica está mal escrita, también. De un programa con comportamiento indefinido no promete nada.',
  falsosAmigos: [
    {
      palabra: 'certificado',
      idioma: 'es',
      aclaracion:
        'En la industria, un compilador certificado ha pasado los controles que pide una norma de seguridad. Suelen ser pruebas y papeles, no una demostración.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'semantica-operacional',
      vinculo: 'presupone',
      explicacion: 'Hacen falta la del lenguaje de entrada y la del de salida para poder compararlas.',
    },
  ],
  citas: [
    { recurso: '06-2009-leroy-formal-verification-compcert', lugar: '§2.1 y §3.1' },
    { recurso: '06-2011-yang-regehr-finding-bugs-c-compilers-csmith', lugar: '§3.1' },
  ],
});
