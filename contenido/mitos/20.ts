import { definirMito } from '#dominio/mitos/mito.ts';

const EJEMPLO = 'detectores-de-memoria/alias';

export default definirMito({
  id: 20,
  creencia: 'Si un programa pasa todos los sanitizadores sin un aviso, no tiene comportamiento indefinido.',
  porQueConvence:
    'Cuando avisan, casi siempre tienen razón, y encuentran en un minuto errores que llevaban años ahí. De quien acierta tanto al hablar es fácil fiarse también cuando calla.',
  reto: {
    situacion:
      'La función `poner` recibe un `int *` y un `float *`. Escribe un 1 por el primero, un 0 por el segundo y devuelve lo que haya en el primero. `main` le pasa dos veces la dirección de `x`. Lo compilamos con `-O2` tres veces, una con AddressSanitizer, otra con UndefinedBehaviorSanitizer y otra con ThreadSanitizer.',
    pregunta: '¿Qué pasa al ejecutar los tres?',
    opciones: [
      {
        texto: 'Alguno avisa',
        razonamiento:
          'Hay un `int` escrito por un puntero a `float`, que la norma no permite. Con tres detectores, alguno tendría que verlo.',
        ocurriria: { clase: 'exito', salida: { patron: 'ERROR|WARNING|runtime error' } },
      },
      {
        texto: 'Ninguno avisa, y los tres devuelven 0',
        razonamiento:
          'El 0 es lo último que se escribió en `x`. Si nadie protesta, lo razonable es que salga eso.',
        ocurriria: {
          clase: 'exito',
          salida: { patron: '^(-fsanitize=\\w+\\ndevuelve 0 y x vale 0\\n?){3}$' },
        },
      },
      {
        texto: 'Ninguno avisa, y los tres devuelven 1',
        razonamiento:
          'El compilador supone que un `float *` no lleva a un `int`, así que devuelve el 1 sin volver a mirar. Y ninguno de los tres comprueba eso.',
        ocurriria: {
          clase: 'exito',
          salida: { patron: '^(-fsanitize=\\w+\\ndevuelve 1 y x vale 0\\n?){3}$' },
        },
      },
    ],
  },
  contraejemplo: { ejemplo: EJEMPLO, paso: 'en-verde' },
  queHaPasado:
    'El programa rompe la regla del [[aliasing-estricto|aliasing estricto]], y el compilador se ha apoyado en ella para no leer `x`. La función dice que en `x` hay un 1 y en `x` hay un 0. Los accesos caen dentro de una variable viva, están alineados y los hace un solo hilo, que es todo lo que esos tres saben comprobar.',
  verdad:
    'Que un [[sanitizador]] no avise quiere decir que en esa ejecución, con esos datos y esa compilación, no ha visto ninguno de los errores que busca.',
  dondeSeRompe:
    'Se rompe por tres sitios. Hay comportamientos indefinidos que ningún detector de los corrientes comprueba. Los que sí comprueba se le pueden escapar, como el salto de un bloque válido a otro. Y del código que no se ha ejecutado no sabe nada. Clang 21 trae otro detector, TypeSanitizer, que con `-O0` sí ve este error.',
  citas: [
    { recurso: '04-especificacion-2025-clang-ubsan', lugar: '«Available checks»' },
    { recurso: '04-paper-2012-serebryany-asan-2012', lugar: '§3.5, pág. 5' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, párr. 7' },
  ],
});
