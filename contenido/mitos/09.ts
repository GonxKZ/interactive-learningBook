import { definirMito } from '#dominio/mitos/mito.ts';

const JEP421 = '09-2022-jep-421-deprecate-finalization';

export default definirMito({
  id: 9,
  creencia: 'El recolector de basura evita las fugas y cierra lo que se quede abierto.',
  porQueConvence:
    'Quita de en medio los errores de liberar dos veces y de olvidarse de liberar, que son los que más se ven en C. Y los archivos que se dejan sin cerrar en un programa corto se cierran al acabar, así que parece que alguien se ocupa.',
  reto: {
    situacion:
      'Cada vez que `lee` termina, su objeto se queda sin nadie que lo tenga. El recolector se lo puede llevar cuando quiera, y a Java le sobra memoria. El sistema deja que este proceso tenga abiertos 256 archivos a la vez.',
    pregunta: '¿Llega a abrir los mil?',
    opciones: [
      {
        texto: 'Sí, porque los que ya no se usan se van cerrando',
        razonamiento:
          'Es verdad que se cerrarían cuando pasara el recolector. Falta que alguien le diga que pase, y a él solo lo avisa la falta de memoria.',
        ocurriria: { clase: 'exito', salida: { contiene: 'abiertos los 1000' } },
      },
      {
        texto: 'No, falla antes de llegar a 256',
        razonamiento:
          'Los objetos ocupan muy poco y el recolector no tiene ningún motivo para pasar. Mientras no pase, cada uno sigue con su archivo abierto.',
        ocurriria: { clase: 'exito', salida: { contiene: 'y el siguiente falla' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'limites-del-recolector/archivos', paso: 'java', archivo: 'Abre.java' },
  queHaPasado:
    'La JVM tenía ya cuatro abiertos, que son la entrada, la salida, los errores y el archivo con las clases de la biblioteca. Con otros 252 se llega a 256. El siguiente lo rechaza el sistema, y el recolector no ha pasado ni una vez.',
  verdad:
    'El recolector recupera la memoria a la que ya no se llega, y lo hace cuando falta memoria. De lo demás hay que ocuparse en el programa.',
  dondeSeRompe:
    'En dos sitios. Lo que no es memoria se puede agotar sin que él se entere. Y si queda algún camino hasta un objeto que nadie va a usar, para él ese objeto está en uso.',
  citas: [
    { recurso: JEP421, lugar: '«Resource leaks» y «Unreliable execution»' },
    { recurso: '06-2021-nystrom-crafting-interpreters-26-garbage-collection', lugar: '§26.1' },
  ],
});
