/** Los sitios en los que la película se para. Sin movimiento se va de uno en otro, y a la vuelta de la hoja está cada uno en su lámina. */
export interface Parada {
  /** Segundo de la película. */
  readonly t: number;
  readonly id: string;
  /** Como lo llama el perfil, en una o dos palabras. */
  readonly corto: string;
  /** De qué lado de la línea cabe su nombre: a la derecha si se baja, a la izquierda si se sube, y en el fondo, en medio. */
  readonly tramo: 'baja' | 'fondo' | 'sube';
  readonly titulo: string;
  /** Lo que hay en la imagen, para quien no la ve. */
  readonly seVe: string;
  readonly texto: string;
  /** Cuánto tarda, y qué pasaría si algo fuera de otra manera. */
  readonly ademas: string;
}

export const PARADAS: readonly Parada[] = [
  {
    t: 6.2,
    id: 'chips',
    corto: 'ocho chips',
    tramo: 'baja',
    titulo: 'Los ocho chips',
    seVe: 'El módulo de memoria, de pie en su ranura. A cada uno de sus ocho chips le llega la luz por un manojo de pistas.',
    texto:
      'El procesador no tiene la frase en ninguna de sus cachés y pide a la memoria los 64 bytes en los que está. La orden llega a la vez a los ocho chips. Cada uno guarda un byte de cada ocho, y la H está en el quinto.',
    ademas:
      'El reloj de la memoria da un golpe cada 1,25 nanosegundos, y la orden cabe en uno. Si un chip no respondiera, a esos 64 bytes les faltarían ocho.',
  },
  {
    t: 8.65,
    id: 'banco',
    corto: 'un banco',
    tramo: 'baja',
    titulo: 'Una fila de un banco',
    seVe: 'La superficie de un banco, una cuadrícula que tornasola como el nácar. Una línea encendida la cruza de lado a lado.',
    texto:
      'Cada chip tiene ocho bancos, y cada banco, 32 768 filas. No se puede leer un byte suelto: se abre la fila entera, la línea que cruza el dibujo. Son 8192 celdas en cada chip y 65 536 entre los ocho.',
    ademas:
      'Hasta que se puede leer pasan 13,75 nanosegundos. Abrirla muchas veces seguidas descarga las filas de al lado: en uno de los módulos que se estudiaron en 2014 bastaron 139 000 para estropear un bit.',
  },
  {
    t: 11,
    id: 'vasos',
    corto: 'ocho vasos',
    tramo: 'baja',
    titulo: 'Ocho condensadores',
    seVe: 'Cientos de vasos altos y finos, puestos en filas. A los de delante se les ve el interior: unos están llenos de luz y otros, vacíos. Ocho seguidos llevan al pie su cifra: 0 1 0 0 1 0 0 0.',
    texto:
      'Cada bit es un condensador, un vaso de carga con un transistor debajo. Aquí lleno es 1 y vacío es 0, y los ocho que llevan su cifra al pie dicen 0 1 0 0 1 0 0 0, la letra H. En uno lleno hay unas decenas de miles de electrones.',
    ademas:
      'El vaso se vacía aunque nadie lo toque. Tiene que aguantar 64 milésimas de segundo, y antes de que pasen el chip lo rellena. Si no lo hiciera, lleno y vacío acabarían pareciéndose y la letra se perdería.',
  },
  {
    t: 16.3,
    id: 'cristal',
    corto: 'silicio',
    tramo: 'fondo',
    titulo: 'El canal del transistor',
    seVe: 'Los átomos del silicio, en filas que se repiten, y encima el óxido, liso. Entre los de arriba pasan electrones.',
    texto:
      'Al subir la tensión de la fila, la puerta del transistor abre un paso por el silicio, justo debajo del óxido. Por ahí la celda reparte su carga con la línea de bit, que es mucho más grande. Leerla la estropea: se queda cerca de la mitad.',
    ademas:
      'En el chip dura unos nanosegundos, y en la película, más de seis segundos. Cerrado, el transistor tampoco aísla del todo: parte de la carga se escapa por él, y por eso hay que rellenar los vasos.',
  },
  {
    t: 21.5,
    id: 'repuesta',
    corto: 'se llenan',
    tramo: 'sube',
    titulo: 'La letra vuelve',
    seVe: 'Los mismos vasos. Los que estaban llenos lo están casi del todo otra vez, y en el fondo de los demás queda un poco de luz.',
    texto:
      'Un amplificador nota hacia qué lado se ha movido la línea de bit y la empuja hasta el final. El vaso sigue unido a ella y vuelve a llenarse, o a vaciarse si guardaba un 0. Lo hacen a la vez los 8192 amplificadores de la fila.',
    ademas:
      'A los 13,75 nanosegundos va por el 90 % y ya se puede leer. La fila no se cierra hasta los 35. Sin amplificador no habría manera de leer la diferencia, y el vaso se quedaría a medias.',
  },
  {
    t: 24.8,
    id: 'vuelta',
    corto: 'dieciséis bytes',
    tramo: 'sube',
    titulo: 'La frase, de vuelta',
    seVe: 'El módulo, con algo escrito en cada chip: 01, 00, 02 y 00 en los cuatro primeros, y las letras de «Hola» en los otros.',
    texto:
      'Los ocho chips ponen sus datos en las patas a la vez, ocho veces seguidas. En la primera van 01 00 02 00 y «Hola»; en la segunda, el resto de la frase. En cuanto le llega, el procesador sigue, y la pantalla la escribe.',
    ademas:
      'El primer dato sale a los 27,5 nanosegundos y el último, a los 32,5. Si en ese banco hubiera habido otra fila abierta, el primero habría tardado 41,25.',
  },
];
