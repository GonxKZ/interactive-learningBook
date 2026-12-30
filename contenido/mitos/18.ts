import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 18,
  creencia: 'Si las cachés son coherentes, los hilos ven la memoria en orden.',
  porQueConvence:
    'La coherencia consigue que nadie lea un valor viejo de la caché de otro, y en un programa que usa una sola variable compartida eso basta. Además se cuenta con palabras que parecen decir más, como «todos los núcleos ven lo mismo».',
  reto: {
    situacion:
      'Repetimos la prueba de las dos banderas, `x` e `y`, con un cambio. Ahora están pegadas en la misma línea de caché, así que los permisos de las dos van siempre juntos. En cada momento hay un solo núcleo que puede escribir en esa línea, o varios que solo pueden leerla.',
    pregunta: 'Cada hilo escribe un 1 en la suya y lee la otra. ¿Pueden leer los dos un 0?',
    opciones: [
      {
        texto: 'No: con una sola línea, el segundo que escribe tiene que recibirla con el 1 del primero',
        razonamiento:
          'Es verdad que la recibe con el 1 del primero. Pero la recibe para escribir, y para entonces su lectura ya se había hecho.',
        ocurriria: { clase: 'exito', salida: { contiene: 'no ha salido en ninguna' } },
      },
      {
        texto: 'Sí, siguen saliendo dos ceros',
        razonamiento:
          'La escritura espera en el búfer de su núcleo antes de llegar a la caché, y a la coherencia no le ha llegado nada que ordenar.',
        ocurriria: { clase: 'exito', salida: { contiene: 'ha salido en 1 de cada' } },
      },
    ],
  },
  contraejemplo: {
    ejemplo: 'orden-de-la-memoria/dos-ceros',
    paso: 'misma-linea',
    archivo: 'misma-linea.c',
  },
  queHaPasado:
    'Cada núcleo apuntó su escritura en su búfer y pidió permiso para hacerla. Mientras lo esperaba, leyó la otra bandera, que en la línea seguía valiendo 0. Después la línea fue de uno a otro, como manda el protocolo, y cada escritura se hizo sobre el último valor. No hubo dos escritores a la vez ni una lectura de una copia caducada.',
  verdad:
    'La coherencia ordena las escrituras a cada dirección cuando llegan a la caché. En qué orden llegan las de direcciones distintas, y cuándo, lo dice el modelo de consistencia.',
  dondeSeRompe:
    'En el rato que pasa entre que un núcleo ejecuta una escritura y la caché la recibe. Ahí la escritura ya existe para quien la hizo, y ninguna regla de la coherencia habla de ella.',
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§3.3, pp. 21-22' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.3.4' },
  ],
});
