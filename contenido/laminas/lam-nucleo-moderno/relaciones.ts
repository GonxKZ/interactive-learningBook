import type { Relacion, TipoDeRelacion } from '#dominio/anatomia/relacion.ts';
import { guia } from './guia.ts';

const une =
  (tipo: TipoDeRelacion) =>
  (desde: string, hacia: string, explicacion: string, lugar?: string): Relacion => ({
    tipo,
    desde,
    hacia,
    explicacion,
    ...(lugar !== undefined && { cita: guia(lugar) }),
  });
const alimenta = une('alimenta');
const apunta = une('apunta');
const controla = une('controla');
const copia = une('copia');
const espera = une('espera');
const invalida = une('invalida');
const necesita = une('necesita');
const traduce = une('traduce');

export const relaciones: readonly Relacion[] = [
  // Predicción de saltos
  controla(
    'siguiente-direccion',
    'l1i',
    'Le dice qué bloque de 64 bytes hay que leer en este ciclo.',
    '§2.8.1.1 y figura 4, pp. 16 y 21',
  ),
  controla(
    'siguiente-direccion',
    'cache-de-operaciones',
    'Si ese bloque ya se decodificó, sus operaciones están aquí y no hace falta leer los bytes.',
    '§2.9.1 y figura 4, pp. 16 y 26',
  ),
  alimenta(
    'btb-l1',
    'siguiente-direccion',
    'El destino del salto que hay en el bloque, a tiempo para no perder ningún ciclo.',
    '§2.8.1.2, p. 22',
  ),
  alimenta(
    'btb-l2',
    'siguiente-direccion',
    'El destino, tres ciclos tarde, si el primer nivel no lo tenía o se equivocó.',
    '§2.8.1.2, p. 22',
  ),
  alimenta(
    'pila-de-retornos',
    'siguiente-direccion',
    'Al buscar un `ret`, la dirección que apuntó el último `call`.',
    '§2.8.1.3, p. 22',
  ),
  alimenta(
    'saltos-indirectos',
    'siguiente-direccion',
    'Uno de los destinos que ha tenido el salto, elegido por los saltos que hubo antes.',
    '§2.8.1.4, p. 23',
  ),
  controla(
    'direccion-condicional',
    'siguiente-direccion',
    'Dice si hay que hacer caso al destino o seguir por la instrucción de detrás.',
    '§2.8.1.5, p. 23',
  ),
  alimenta(
    'ventanas',
    'direccion-condicional',
    'Cuando un salto se retira o resulta mal predicho, lo que se predijo para él. Con eso se corrige la tabla.',
    '§2.8.1.6, p. 24',
  ),
  espera(
    'siguiente-direccion',
    'ventanas',
    'Con la fila llena no se busca nada más hasta que se retiren instrucciones y quede un hueco.',
    '§2.8.1.6, p. 24',
  ),
  espera(
    'ventanas',
    'salida',
    'Cada entrada se queda desde que se busca su línea hasta que se retiran sus instrucciones.',
    '§2.8.1.6, p. 24',
  ),

  // Búsqueda y decodificación
  alimenta(
    'ranura',
    'entrada-de-operaciones',
    'Las operaciones de las instrucciones que van seguidas, que se guardan juntas al decodificarlas.',
    '§2.9.1, p. 27',
  ),
  traduce(
    'itlb-l1',
    'l1i',
    'La dirección virtual del código, en la dirección física en la que está.',
    '§2.7, p. 20',
  ),
  alimenta('itlb-l2', 'itlb-l1', 'La traducción que no estaba en el primer nivel.', '§2.7.2, p. 20'),
  necesita('itlb-l2', 'recorredor', 'Todas sus traducciones las trajo un recorredor.', '§2.7, p. 20'),
  alimenta(
    'l1i',
    'cola-de-bytes',
    '32 bytes de programa en cada ciclo, todavía sin separar en instrucciones.',
    '§2.9, p. 26',
  ),
  alimenta(
    'cola-de-bytes',
    'decodificador',
    'Dos entradas de 16 bytes por ciclo, de las que salen cuatro instrucciones como mucho.',
    '§2.9, p. 26',
  ),
  necesita(
    'decodificador',
    'cola-de-bytes',
    'No lee la caché de instrucciones: todos sus bytes pasan por la cola.',
    '§2.9, p. 26',
  ),
  alimenta(
    'decodificador',
    'cola-de-operaciones',
    'Las macrooperaciones de cuatro instrucciones por ciclo, como mucho.',
    'figura 4, p. 16',
  ),
  alimenta(
    'decodificador',
    'cache-de-operaciones',
    'Una copia de lo que decodifica, para la próxima vez.',
    '§2.9.1, p. 27',
  ),
  necesita(
    'cache-de-operaciones',
    'decodificador',
    'Lo que guarda lo ha decodificado él una primera vez.',
    '§2.9.1, p. 27',
  ),
  alimenta(
    'cache-de-operaciones',
    'cola-de-operaciones',
    'Hasta 9 macrooperaciones por ciclo sin decodificar nada.',
    '§2.9.1 y figura 4, pp. 16 y 26',
  ),
  necesita(
    'cola-de-operaciones',
    'decodificador',
    'Todo lo que entra lo decodificó él, ahora mismo o en una vuelta anterior.',
    '§2.9.1, pp. 26-27',
  ),
  alimenta(
    'cola-de-operaciones',
    'despacho',
    'Las siguientes macrooperaciones del programa, seis por ciclo como mucho.',
    'figura 4, p. 16',
  ),
  necesita(
    'despacho',
    'cola-de-operaciones',
    'Es el único sitio del que coge operaciones.',
    'figura 4, p. 16',
  ),
  alimenta(
    'despacho',
    'renombrado-entero',
    'Las cuentas con enteros, los saltos, y el cálculo de dirección de cargas y almacenamientos.',
    'figura 5, p. 32',
  ),
  alimenta(
    'despacho',
    'renombrado-vectorial',
    'Las operaciones de coma flotante y las vectoriales.',
    '§2.11 y figura 4, pp. 16 y 34',
  ),
  alimenta(
    'despacho',
    'cola-de-retiro',
    'Cada macrooperación se apunta aquí en su sitio del programa, antes de que nada la adelante.',
    '§2.10.3, p. 33',
  ),
  alimenta(
    'despacho',
    'cola-de-cargas',
    'Las cargas reservan su entrada al despacharse, sin saber todavía la dirección.',
    '§2.12, p. 39',
  ),
  alimenta(
    'despacho',
    'cola-de-almacenamientos',
    'Los almacenamientos también reservan la suya aquí.',
    '§2.12, p. 39',
  ),
  espera(
    'despacho',
    'cola-de-retiro',
    'Con 320 macrooperaciones sin retirar no cabe ninguna más.',
    '§2.10.3, p. 33',
  ),
  alimenta(
    'l2',
    'l1i',
    'Las líneas de código que faltan, y las que el predictor pide por adelantado.',
    '§2.6.1, p. 17',
  ),
  copia('l1i', 'l2', 'Todas sus líneas están también en la L2.', '§2.6.3, p. 19'),

  // Enteros
  apunta(
    'renombrado-entero',
    'registro-fisico',
    'Sabe en cuál de los 224 está ahora cada registro del programa.',
    '§2.10.3, p. 34',
  ),
  alimenta(
    'multiplicador',
    'registro-fisico',
    'El producto. Si hace falta en dos registros, el segundo se escribe un ciclo después.',
    '§2.10.2, p. 33',
  ),
  alimenta('divisor', 'registro-fisico', 'El cociente en un registro y el resto en otro.'),
  necesita(
    'renombrado-entero',
    'despacho',
    'Si no se despacha nada, no hay registros que cambiar de nombre.',
  ),
  apunta(
    'renombrado-entero',
    'registros-enteros',
    'Para cada nombre del programa, cuál de los 224 registros físicos tiene ahora su valor.',
    '§2.10.3, p. 34',
  ),
  necesita(
    'renombrado-entero',
    'registros-enteros',
    'Cada resultado nuevo pide un registro libre. Si no queda ninguno, hay que esperar.',
    '§2.10.3, p. 34',
  ),
  alimenta(
    'renombrado-entero',
    'planificador',
    'Las operaciones con sus registros físicos ya puestos. Cada planificador coge dos por ciclo como mucho.',
    '§2.10.1 y figura 5, pp. 32-33',
  ),
  necesita(
    'planificador',
    'renombrado-entero',
    'Sigue la pista de los datos por su registro físico. Sin renombrar no sabría a cuál esperar.',
  ),
  espera(
    'planificador',
    'registros-enteros',
    'Una operación no sale hasta que están los valores que va a leer.',
    '§2.10.1, p. 33',
  ),
  controla(
    'planificador',
    'alu',
    'Le manda una cuenta por ciclo, la que esté lista. Puede no ser la más vieja.',
    '§2.10.1, p. 33',
  ),
  controla(
    'planificador',
    'agu',
    'Le manda una dirección por ciclo que calcular.',
    '§2.10.1 y figura 5, pp. 32-33',
  ),
  controla(
    'planificador',
    'bru',
    'Le manda los saltos cuando ya está el dato del que dependen.',
    '§2.10.2, p. 33',
  ),
  necesita('alu', 'planificador', 'Solo calcula lo que él le manda.', 'figura 5, p. 32'),
  necesita('agu', 'planificador', 'Solo calcula las direcciones que él le manda.', 'figura 5, p. 32'),
  necesita(
    'bru',
    'planificador',
    'Los saltos también esperan en un planificador a que esté su condición.',
    'figura 5, p. 32',
  ),
  alimenta('registros-enteros', 'alu', 'Los dos números de la cuenta.', 'figura 5, p. 32'),
  alimenta('alu', 'registros-enteros', 'El resultado, en el registro físico que le tocó al renombrar.'),
  alimenta('registros-enteros', 'agu', 'La base y el índice de la dirección.', 'figura 5, p. 32'),
  alimenta(
    'alu',
    'banderas',
    'Si la cuenta dio cero, si se desbordó y las demás banderas.',
    '§2.10.3, p. 34',
  ),
  alimenta('banderas', 'bru', 'Lo que mira un salto condicional para saber si se toma.'),
  controla(
    'bru',
    'siguiente-direccion',
    'Si la predicción falló, la búsqueda vuelve a empezar desde donde había que ir.',
    '§2.8, p. 21',
  ),
  invalida(
    'bru',
    'cola-de-retiro',
    'Todo lo que entró detrás de un salto mal predicho se tira.',
    '§2.8 y §2.8.1.6, pp. 21 y 24',
  ),
  alimenta('agu', 'cola-de-cargas', 'La dirección de la que hay que leer.', 'figura 7, p. 40'),
  alimenta('agu', 'cola-de-almacenamientos', 'La dirección en la que habrá que escribir.', 'figura 7, p. 40'),

  // Vectores
  alimenta(
    'tubo-multiplicar',
    'tubo-sumar',
    'Un producto que se suma en otra instrucción. Con una sola instrucción que haga las dos cosas se tarda menos.',
    '§2.11.7, p. 39',
  ),
  necesita(
    'renombrado-vectorial',
    'despacho',
    'Si no se despacha nada, no hay registros que cambiar de nombre.',
  ),
  necesita(
    'renombrado-vectorial',
    'registros-vectoriales',
    'Cada resultado nuevo pide un registro libre.',
    '§2.11, p. 34',
  ),
  alimenta(
    'renombrado-vectorial',
    'cola-sin-planificar',
    'Lo que no cabe en los planificadores.',
    '§2.11 y figura 6, pp. 34-35',
  ),
  alimenta(
    'cola-sin-planificar',
    'planificador-vectorial',
    'Las cuentas que esperaban un hueco.',
    'figura 6, p. 35',
  ),
  necesita(
    'planificador-vectorial',
    'renombrado-vectorial',
    'Sigue la pista de los datos por su registro físico.',
  ),
  controla(
    'planificador-vectorial',
    'tubos-vectoriales',
    'Manda una microoperación por ciclo a cada uno de sus tres tubos. Una de 512 bits ocupa el suyo dos ciclos.',
    '§2.11, p. 34',
  ),
  necesita(
    'tubos-vectoriales',
    'planificador-vectorial',
    'Solo calculan lo que él les manda.',
    'figura 6, p. 35',
  ),
  alimenta(
    'registros-vectoriales',
    'tubos-vectoriales',
    'Los dos o tres datos de cada cuenta.',
    '§2.11 y figura 6, p. 35',
  ),
  alimenta(
    'tubo-mover',
    'cola-de-almacenamientos',
    'El dato vectorial que hay que escribir, en trozos de 256 bits.',
    'figura 6, p. 35',
  ),
  alimenta(
    'tubo-mover',
    'registros-enteros',
    'Un valor que pasa de un registro vectorial a uno entero.',
    '§2.11 y figura 6, pp. 34-35',
  ),

  // Memoria
  alimenta(
    'dtlb-l1',
    'cache-de-directorios',
    'Las traducciones de páginas de 1 GB que ya no caben en el primer nivel. El segundo no las guarda.',
    '§2.7.2 y §2.7.3, p. 20',
  ),
  necesita('cola-de-cargas', 'agu', 'Sin dirección, una carga no puede empezar.', 'figura 7, p. 40'),
  necesita(
    'cola-de-almacenamientos',
    'agu',
    'Sin dirección no se sabe dónde escribir, ni si una carga de detrás lee esos bytes.',
    'figura 7, p. 40',
  ),
  traduce(
    'dtlb-l1',
    'l1d',
    'La dirección virtual, en física. Mientras tanto, la L1 va eligiendo la vía con un resumen de la virtual.',
    '§2.6.2.3 y §2.7, pp. 18 y 20',
  ),
  alimenta('dtlb-l2', 'dtlb-l1', 'La traducción que no estaba en el primer nivel.', '§2.7.2, p. 20'),
  alimenta(
    'recorredor',
    'dtlb-l2',
    'La traducción que ha leído de las tablas, para no tener que volver.',
    '§2.7 y §2.7.3, p. 20',
  ),
  necesita('dtlb-l2', 'recorredor', 'Todas sus traducciones las trajo un recorredor.', '§2.7, p. 20'),
  alimenta(
    'recorredor',
    'itlb-l2',
    'La traducción de una página de código, igual que para los datos.',
    '§2.7.3, p. 20',
  ),
  alimenta(
    'cola-de-almacenamientos',
    'cola-de-cargas',
    'El dato que un almacenamiento anterior aún no ha escrito, si una carga lo pide.',
    '§2.12, p. 39',
  ),
  alimenta(
    'cola-de-almacenamientos',
    'l1d',
    'El dato, cuando el almacenamiento ya se ha retirado.',
    '§2.12 y figura 7, pp. 39-40',
  ),
  alimenta(
    'cola-de-almacenamientos',
    'combinacion',
    'Las escrituras que no tienen que pasar por la caché.',
    '§2.13.4 y figura 7, pp. 40 y 43',
  ),
  alimenta('l1d', 'registros-enteros', 'Hasta tres datos de 64 bits por ciclo.', 'figura 5, p. 32'),
  alimenta(
    'l1d',
    'registros-vectoriales',
    'Hasta dos datos de 256 bits por ciclo.',
    '§2.11 y figura 6, pp. 34-35',
  ),
  alimenta('l1d', 'fallos-en-curso', 'La dirección de la línea que no ha encontrado.', 'figura 7, p. 40'),
  controla(
    'fallos-en-curso',
    'l2',
    'Le pide las líneas que faltan, hasta 24 a la vez.',
    '§2.12 y figura 7, p. 40',
  ),
  alimenta('l2', 'l1d', 'La línea pedida, en dos tandas de 32 bytes.', '§2.6.3, p. 19'),
  copia(
    'l1d',
    'l2',
    'Todas sus líneas están también en la L2, aunque aquí pueden tener una escritura más reciente.',
    '§2.6.2 y §2.6.3, pp. 17 y 19',
  ),
  controla(
    'precarga',
    'l2',
    'Pide líneas por adelantado. Las que pide para la L1 se quedan en las dos.',
    '§2.12.1, p. 41',
  ),
  alimenta('combinacion', 'l2', 'Los 64 bytes juntos, camino de la memoria.', 'figura 7, p. 40'),

  // Retiro
  necesita('cola-de-retiro', 'despacho', 'Solo tiene lo que se ha despachado.', '§2.10.3, p. 33'),
  alimenta('cola-de-retiro', 'salida', 'Las ocho entradas más viejas, si han terminado.', '§2.10.3, p. 34'),
  necesita('salida', 'cola-de-retiro', 'Sin ella no sabría cuál es la más vieja.', '§2.10.3, p. 34'),
  controla(
    'salida',
    'cola-de-almacenamientos',
    'Un almacenamiento no escribe en la caché hasta que se retira.',
    'figura 7, p. 40',
  ),
  controla(
    'salida',
    'renombrado-entero',
    'Lleva la cuenta de qué registro físico tiene el valor definitivo de cada nombre.',
    '§2.10.3, p. 34',
  ),
];
