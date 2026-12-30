import type { Relacion, TipoDeRelacion } from '#dominio/anatomia/relacion.ts';
import { amd } from './fuentes.ts';

const une =
  (tipo: TipoDeRelacion) =>
  (desde: string, hacia: string, explicacion: string, lugar?: string): Relacion => ({
    tipo,
    desde,
    hacia,
    explicacion,
    ...(lugar !== undefined && { cita: amd(lugar) }),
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
  // Entre los bloques
  controla('predictor', 'cache-de-instrucciones', 'Le dice qué dirección tiene que leer ahora.'),
  copia(
    'cache-de-operaciones',
    'decodificador',
    'Se queda con lo que él traduce, para no pedírselo la próxima vez.',
  ),
  alimenta(
    'despacho',
    'coma-flotante',
    'Las de coma flotante y las vectoriales van a la otra mitad del núcleo.',
  ),
  alimenta(
    'alu-0',
    'registros',
    'Si divide, el cociente tarda en llegar 9 ciclos o más, según lo largo que sea.',
  ),
  alimenta('alu-1', 'registros', 'Si multiplica, el producto llega tres ciclos después de empezar.'),
  alimenta('alu-2-y-3', 'registros', 'El resultado está listo en el ciclo siguiente.'),
  alimenta(
    'direcciones',
    'memoria',
    'Con la dirección ya se puede buscar si alguna escritura pendiente va al mismo sitio.',
  ),
  alimenta(
    'memoria',
    'cache-de-datos',
    'Las escrituras retiradas salen de la cola y se guardan en la caché.',
  ),
  alimenta(
    'unidades',
    'bufer',
    'Al terminar una operación se apunta en su entrada, y también si ha fallado.',
  ),
  controla('retiro', 'memoria', 'Una escritura no puede salir hacia la caché hasta que se retira.'),
  controla(
    'saltos',
    'predictor',
    'Le dice cómo ha acabado el salto, y desde dónde hay que volver a leer si se equivocó.',
  ),

  // El predictor
  controla(
    'siguiente-direccion',
    'cache-de-instrucciones',
    'Le dice qué bloque de 64 bytes hay que leer en este ciclo.',
    '§2.8.1.1 y figura 4, pp. 16 y 21',
  ),
  controla(
    'siguiente-direccion',
    'cache-de-operaciones',
    'Si ese bloque ya se decodificó, puede que sus operaciones estén aquí. Entonces no hace falta leer los bytes.',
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
    'retiro',
    'Cada entrada se queda desde que se busca su línea hasta que se retiran sus instrucciones.',
    '§2.8.1.6, p. 24',
  ),

  // El resto de la entrada
  alimenta(
    'ranura',
    'entrada-de-operaciones',
    'Las operaciones de las instrucciones que van seguidas, que se guardan juntas al decodificarlas.',
    '§2.9.1, p. 27',
  ),
  traduce(
    'itlb-l1',
    'cache-de-instrucciones',
    'La dirección virtual del código, en la dirección física en la que está.',
    '§2.7, p. 20',
  ),
  alimenta('itlb-l2', 'itlb-l1', 'La traducción que no estaba en el primer nivel.', '§2.7.2, p. 20'),
  necesita('itlb-l2', 'recorredor', 'Todas sus traducciones las trajo un recorredor.', '§2.7, p. 20'),
  alimenta(
    'cache-de-instrucciones',
    'cola-de-bytes',
    '32 bytes de programa en cada ciclo, en los que hay varias instrucciones pegadas.',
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
    'Hasta cuatro instrucciones por ciclo, cuando el código no está en la caché de operaciones.',
    'figura 4, p. 16',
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
    'Hasta nueve macro ops por ciclo, más de las que el despacho puede repartir.',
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
    'Las siguientes macro ops del programa, seis por ciclo como mucho.',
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
    'renombrado',
    'Las cuentas con enteros, los saltos y el cálculo de direcciones, en el orden del programa.',
    'figura 5, p. 32',
  ),
  alimenta(
    'despacho',
    'renombrado-vectorial',
    'Las operaciones de coma flotante y las vectoriales, a las que da nombre aparte.',
    '§2.11 y figura 4, pp. 16 y 34',
  ),
  alimenta(
    'despacho',
    'bufer',
    'Cada operación recibe una entrada, y las entradas guardan el orden.',
    '§2.10.3, p. 33',
  ),
  alimenta(
    'despacho',
    'cola-de-lecturas',
    'Las lecturas reservan su entrada al despacharse, sin saber todavía la dirección.',
    '§2.12, p. 39',
  ),
  alimenta('despacho', 'cola-de-escrituras', 'Las escrituras también reservan la suya aquí.', '§2.12, p. 39'),
  espera(
    'despacho',
    'bufer',
    'Si no queda ninguna de las 320 entradas libre, no entra nada más, aunque haya unidades sin trabajo.',
    '§2.10.3, p. 33',
  ),
  alimenta(
    'l2',
    'cache-de-instrucciones',
    'Las líneas de código que faltan, y las que el predictor pide por adelantado.',
    '§2.6.1, p. 17',
  ),
  copia('cache-de-instrucciones', 'l2', 'Todas sus líneas están también en la L2.', '§2.6.3, p. 19'),

  // Renombrado, planificadores y unidades de enteros
  alimenta(
    'multiplicador',
    'registro-fisico',
    'El producto. Si hace falta en dos registros, el segundo se escribe un ciclo después.',
    '§2.10.2, p. 33',
  ),
  alimenta('divisor', 'registro-fisico', 'El cociente en un registro y el resto en otro.'),
  necesita('renombrado', 'despacho', 'Si no se despacha nada, no hay registros que cambiar de nombre.'),
  apunta(
    'renombrado',
    'registros',
    'Cada nombre lleva al registro físico, de los 224 que hay, que tiene su último valor.',
    '§2.10.3, p. 34',
  ),
  necesita(
    'renombrado',
    'registros',
    'Cada resultado nuevo pide un registro libre. Si no queda ninguno, hay que esperar.',
    '§2.10.3, p. 34',
  ),
  alimenta(
    'renombrado',
    'planificadores',
    'Las operaciones llegan ya con números de registros físicos en lugar de nombres. Cada cola coge dos por ciclo como mucho.',
    '§2.10.1 y figura 5, pp. 32-33',
  ),
  necesita(
    'planificadores',
    'renombrado',
    'Siguen la pista de los datos por su registro físico. Sin renombrar no sabrían a cuál esperar.',
  ),
  espera(
    'planificadores',
    'registros',
    'Una operación se queda en la cola hasta que estén los valores que lee.',
    '§2.10.1, p. 33',
  ),
  controla(
    'planificadores',
    'unidades',
    'Envían a cada unidad una operación por ciclo, y procuran que las más antiguas no esperen de más.',
    '§2.10.1, p. 33',
  ),
  controla(
    'planificadores',
    'direcciones',
    'Les mandan una dirección por ciclo que calcular.',
    '§2.10.1 y figura 5, pp. 32-33',
  ),
  controla(
    'planificadores',
    'saltos',
    'Le mandan los saltos cuando ya está el dato del que dependen.',
    '§2.10.2, p. 33',
  ),
  necesita('unidades', 'planificadores', 'Solo calculan lo que ellos les mandan.', 'figura 5, p. 32'),
  necesita(
    'direcciones',
    'planificadores',
    'Solo calculan las direcciones que ellos les mandan.',
    'figura 5, p. 32',
  ),
  necesita(
    'saltos',
    'planificadores',
    'Los saltos también esperan en un planificador a que esté su condición.',
    'figura 5, p. 32',
  ),
  alimenta('registros', 'unidades', 'Los dos números de la cuenta.', 'figura 5, p. 32'),
  alimenta('unidades', 'registros', 'Dejan el resultado, y con él despiertan a las que lo esperaban.'),
  alimenta('registros', 'direcciones', 'La base y el índice de la dirección.', 'figura 5, p. 32'),
  alimenta(
    'unidades',
    'banderas',
    'Si la cuenta dio cero, si se desbordó y las demás banderas.',
    '§2.10.3, p. 34',
  ),
  alimenta('banderas', 'saltos', 'Lo que mira un salto condicional para saber si se toma.'),
  controla(
    'saltos',
    'siguiente-direccion',
    'Si la predicción falló, la búsqueda vuelve a empezar desde donde había que ir.',
    '§2.8, p. 21',
  ),
  invalida(
    'saltos',
    'bufer',
    'Si el salto no iba adonde se dijo, sobran todas las entradas que hay detrás de él.',
    '§2.8 y §2.8.1.6, pp. 21 y 24',
  ),
  alimenta(
    'direcciones',
    'cola-de-lecturas',
    'La dirección de la que hay que leer. Con ella ya se puede buscar si alguna escritura pendiente va al mismo sitio.',
    'figura 7, p. 40',
  ),
  alimenta(
    'direcciones',
    'cola-de-escrituras',
    'La dirección en la que habrá que escribir.',
    'figura 7, p. 40',
  ),

  // Coma flotante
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
    'cola-de-escrituras',
    'El dato vectorial que hay que escribir, en trozos de 256 bits.',
    'figura 6, p. 35',
  ),
  alimenta(
    'tubo-mover',
    'registros',
    'Un valor que pasa de un registro vectorial a uno entero.',
    '§2.11 y figura 6, pp. 34-35',
  ),

  // Lecturas y escrituras
  alimenta(
    'dtlb-l1',
    'cache-de-directorios',
    'Las traducciones de páginas de 1 GiB que ya no caben en el primer nivel. El segundo no las guarda.',
    '§2.7.2 y §2.7.3, p. 20',
  ),
  necesita(
    'cola-de-lecturas',
    'direcciones',
    'Sin dirección, una lectura no puede empezar.',
    'figura 7, p. 40',
  ),
  necesita(
    'cola-de-escrituras',
    'direcciones',
    'Sin dirección no se sabe dónde escribir, ni si una lectura de detrás pide esos bytes.',
    'figura 7, p. 40',
  ),
  traduce(
    'dtlb-l1',
    'cache-de-datos',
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
    'cola-de-escrituras',
    'cola-de-lecturas',
    'El dato que una escritura anterior aún no ha llevado a la caché, si una lectura lo pide.',
    '§2.12, p. 39',
  ),
  alimenta(
    'cola-de-escrituras',
    'cache-de-datos',
    'El dato, cuando la escritura ya se ha retirado.',
    '§2.12 y figura 7, pp. 39-40',
  ),
  alimenta(
    'cola-de-escrituras',
    'combinacion',
    'Las escrituras que no tienen que pasar por la caché.',
    '§2.13.4 y figura 7, pp. 40 y 43',
  ),
  alimenta(
    'cache-de-datos',
    'registros',
    'El dato leído llega a su registro físico. Son hasta tres de 64 bits por ciclo.',
    'figura 5, p. 32',
  ),
  alimenta(
    'cache-de-datos',
    'registros-vectoriales',
    'Hasta dos datos de 256 bits por ciclo.',
    '§2.11 y figura 6, pp. 34-35',
  ),
  alimenta(
    'cache-de-datos',
    'fallos-en-curso',
    'La dirección de la línea que no ha encontrado.',
    'figura 7, p. 40',
  ),
  controla(
    'fallos-en-curso',
    'l2',
    'Le pide las líneas que faltan, hasta 24 a la vez.',
    '§2.12 y figura 7, p. 40',
  ),
  alimenta('l2', 'cache-de-datos', 'La línea pedida, en dos tandas de 32 bytes.', '§2.6.3, p. 19'),
  copia(
    'cache-de-datos',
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
  necesita('bufer', 'despacho', 'Solo tiene lo que se ha despachado.', '§2.10.3, p. 33'),
  alimenta('bufer', 'retiro', 'Las ocho entradas más viejas, si han terminado.', '§2.10.3, p. 34'),
  necesita('retiro', 'bufer', 'Sin ella no sabría cuál es la más vieja.', '§2.10.3, p. 34'),
  controla(
    'retiro',
    'cola-de-escrituras',
    'Una escritura no llega a la caché hasta que se retira.',
    'figura 7, p. 40',
  ),
  controla(
    'retiro',
    'renombrado',
    'Al retirar una operación devuelve el registro físico que había sustituido.',
    '§2.10.3, p. 34',
  ),
];
