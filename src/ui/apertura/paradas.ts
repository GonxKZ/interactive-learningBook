/** Los sitios en los que la película se para. Sin movimiento se va de uno en otro, y a la vuelta de la hoja están grabados. */
export interface Parada {
  /** Segundo de la película. */
  readonly t: number;
  readonly id: string;
  /** Como lo llama el perfil, en una o dos palabras. */
  readonly corto: string;
  /** De qué lado de la línea cabe su nombre: a la derecha si se baja, a la izquierda si se sube, y en el fondo, en medio. */
  readonly tramo: 'baja' | 'fondo' | 'sube';
  readonly titulo: string;
  readonly texto: string;
}

export const PARADAS: readonly Parada[] = [
  {
    t: 6.2,
    id: 'chips',
    corto: 'ocho chips',
    tramo: 'baja',
    titulo: 'Los ocho chips',
    texto:
      'La petición sale del procesador por las pistas de la placa y llega a los ocho chips del módulo a la vez. Cada uno pone un byte de los ocho que viajan juntos. La H está en el quinto.',
  },
  {
    t: 8.65,
    id: 'banco',
    corto: 'un banco',
    tramo: 'baja',
    titulo: 'Una fila de un banco',
    texto:
      'Dentro del chip hay ocho bancos, y en cada banco, 32 768 filas. Para leer un solo byte hay que abrir una fila entera, de lado a lado: es la línea encendida.',
  },
  {
    t: 11,
    id: 'vasos',
    corto: 'ocho vasos',
    tramo: 'baja',
    titulo: 'Ocho condensadores',
    texto:
      'Cada bit es un condensador, un vaso de carga con un transistor debajo. Aquí lleno es 1 y vacío es 0. Estos ocho dicen 0 1 0 0 1 0 0 0, que es la letra H.',
  },
  {
    t: 16.3,
    id: 'cristal',
    corto: 'el cristal',
    tramo: 'fondo',
    titulo: 'El canal del transistor',
    texto:
      'Al abrir la fila, la tensión de la puerta deja un paso por el silicio, justo debajo del óxido, y la carga se va del vaso a la línea de bit. Leer una celda la vacía.',
  },
  {
    t: 20.6,
    id: 'repuesta',
    corto: 'llenos',
    tramo: 'sube',
    titulo: 'La letra, repuesta',
    texto:
      'La línea de bit apenas se ha movido. Un amplificador nota hacia qué lado, la empuja hasta el final y, al hacerlo, vuelve a llenar los vasos que estaban llenos.',
  },
  {
    t: 24.8,
    id: 'vuelta',
    corto: 'dieciséis bytes',
    tramo: 'sube',
    titulo: 'La frase, de vuelta',
    texto:
      'Los ocho chips sueltan sus bytes a la vez: primero 01 00 02 00 y «Hola»; después, el resto de la frase. El procesador ya la tiene, y la pantalla la escribe.',
  },
];
