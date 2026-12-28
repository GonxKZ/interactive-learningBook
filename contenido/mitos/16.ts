import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 16,
  creencia: 'Más hilos, más ocupación, más núcleos o más gigahercios dan siempre menos tiempo.',
  porQueConvence:
    'Casi siempre se empieza con un hilo, y al poner el segundo se nota. Además, el monitor del sistema pinta más barras llenas, y una máquina ocupada parece una máquina que avanza.',
  reto: {
    situacion:
      'Un programa atiende pedidos y con cada uno hace una cuenta y suma el resultado a ocho totales que comparten todos los hilos. Con dos hilos atiende 1,7 veces lo que con uno, y con cuatro, 2,4 veces. Los ocho núcleos del portátil están para él.',
    pregunta: '¿Cuánto atiende con ocho hilos?',
    opciones: [
      {
        texto: 'Más de tres veces lo de uno',
        razonamiento: 'Cada vez se gana algo menos, pero con el doble de núcleos algo se tiene que notar.',
        ocurriria: { clase: 'exito', salida: { patron: '\\n8 [3-9]' } },
      },
      {
        texto: 'Unas 2,4 veces, como con cuatro',
        razonamiento: 'Los totales no dan para más, y los hilos que sobran se quedan esperando sin molestar.',
        ocurriria: { clase: 'exito', salida: { patron: '\\n8 2\\.[4-9]' } },
      },
      {
        texto: 'Menos que con cuatro',
        razonamiento: 'Los que sobran también quieren los totales, y hacen que los demás esperen más.',
        ocurriria: { clase: 'exito', salida: { patron: '\\n8 (1|2\\.[0-3])' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'leyes-del-rendimiento/hilos', paso: 'totales', archivo: 'totales.cpp' },
  queHaPasado:
    'Para sumar en un total hay que tener su [[linea-de-cache|línea de caché]], y solo la puede tener un núcleo para escribir. Con ocho hilos hay más núcleos pidiendo la misma, y a cada uno le tarda más en volver. Mientras espera, el monitor dice que el núcleo está ocupado.',
  verdad:
    'El tiempo baja si se quita algo de lo que hace falta para acabar. Un hilo más sirve mientras quede trabajo que pueda hacer sin esperar a nadie. Más gigahercios sirven mientras el núcleo no esté esperando a la memoria, que no va más deprisa por eso. Y que un procesador esté al 100 % solo dice que no está parado.',
  dondeSeRompe:
    'Con datos que comparten todos, con dos hilos en un mismo núcleo cuando uno ya lo llena, y con bucles que esperan a la memoria. En la otra dirección también falla: si cada hilo suma en sus propios totales y se juntan al final, ocho hilos rinden más del triple que con los compartidos.',
  citas: [
    { recurso: 'gunther-2008-usl', lugar: '§2.3, p. 3' },
    { recurso: 'williams-waterman-patterson-2008-roofline', lugar: '§3, p. 4 del PDF' },
  ],
});
