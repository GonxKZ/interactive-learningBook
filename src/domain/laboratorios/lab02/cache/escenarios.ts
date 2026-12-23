/**
 * Escenas de la mesa `lab02/cache`. Las usan `cache`, `jerarquia-de-caches` y `mover-datos` en el
 * volumen 1, y `arrays-vectores-y-listas`, `datos-y-cache` y `bloques-y-teselas` en el 6.
 *
 * Casi todas comparten una caché de juguete: cuatro líneas de 64 bytes en dos conjuntos de dos vías. Una
 * fila de una matriz de ocho por ocho `long` ocupa justo una línea, y así las cuentas se siguen a ojo.
 */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { NIVELES_ZEN4, lineasDe } from '../comun/cache.ts';
import type { ConfiguracionDeCache, Nivel, NivelDeAbajo } from '../comun/cache.ts';
import { contar } from '../comun/palabras.ts';
import { DREPPER, OSTROVSKY } from './publicado.ts';
import { prepararPrograma } from './programas.ts';
import type { Programa } from './programas.ts';
import { NOMBRE_DE_MARCA } from './textos.ts';
import type { AccionDeMesa, CarrilConfigurado, ConfiguracionDeMesa, EstadoDeMesa, Marca } from './tipos.ts';

type Escena = Escenario<ConfiguracionDeMesa, EstadoDeMesa, AccionDeMesa>;

/** Ciclos hasta tener el dato en un Pentium M (ver `publicado.ts`). */
const { l1: L1, l2: L2, memoria: MEMORIA } = DREPPER.latencias;

const JUGUETE: Nivel = {
  nombre: 'L1d',
  bytes: 256,
  vias: 2,
  bytesPorLinea: 64,
  reemplazo: 'lru',
  escritura: 'diferida',
  reservaEnEscritura: true,
};

const JUGUETE_L2: NivelDeAbajo = { ...JUGUETE, nombre: 'L2', bytes: 512, vias: 4, inclusion: 'inclusiva' };

const unaCache = (cambios: Partial<Nivel> = {}): ConfiguracionDeCache => ({
  niveles: [{ ...JUGUETE, ...cambios }],
  semilla: 1,
});

const uno = (
  programa: Programa,
  {
    cache = unaCache(),
    ...resto
  }: Partial<Omit<ConfiguracionDeMesa, 'carriles'>> & { readonly cache?: ConfiguracionDeCache } = {},
): ConfiguracionDeMesa => ({
  carriles: [{ nombre: 'Programa', cache, programa }],
  ritmo: 'acceso',
  latencias: [L1, MEMORIA],
  gemela: false,
  ...resto,
});

const accesosDe = (programa: Programa): number => prepararPrograma(programa).pasos.length;

/** Lo que interesa del final de un programa, para contestar y para explicar la respuesta. */
function balance({ carriles }: EstadoDeMesa, indice = 0) {
  const carril = carriles[indice];
  const marcas = carril?.marcas ?? [];
  const cuantas = (buscada: Marca): number => marcas.filter((marca) => marca === buscada).length;
  return {
    marcas,
    cuantas,
    aciertos: cuantas('acierto'),
    fallos: marcas.length - cuantas('acierto'),
    ultima: marcas.at(-1) ?? 'acierto',
    ciclos: carril?.ciclos ?? 0,
    deMemoria: carril?.cache.cuentas.lineasDeMemoria ?? 0,
    escrituras: carril?.cache.cuentas.escriturasEnMemoria ?? 0,
  };
}

/** Qué intervalo contiene a `valor`: 0 si no llega al primer tope, 1 si no llega al segundo… */
export const tramo = (valor: number, topes: readonly number[]): number =>
  topes.filter((tope) => valor >= tope).length;

const SEIS_LECTURAS: Programa = { tipo: 'leer-estos', elementos: 96, indices: [3, 5, 35, 10, 66, 5] };

const partirUnaDireccion: Escena = {
  id: 'partir-una-direccion',
  titulo: 'Una dirección partida en tres',
  invitacion:
    'Para buscar un dato, la caché corta su dirección por los bits. Sigue los tres trozos hasta el conjunto, la vía y el byte.',
  configuracion: uno(SEIS_LECTURAS, { cache: unaCache({ bytes: 512 }), ritmo: 'movimiento' }),
  horizonte: 40,
  fotogramas: [1, 2, 4, 5],
  prediccion: {
    pregunta: '¿Cuántas de las seis lecturas encuentran su dato en la caché, si `a[5]` se pide dos veces?',
    opciones: ['Ninguna', 'Una', 'Dos', 'Tres o más'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => Math.min(3, balance(estado).aciertos),
    explicacion: ([{ estado }]) => {
      const { aciertos, marcas, ultima } = balance(estado);
      return `En ${numeroEscrito(marcas.length)} lecturas hay ${contar(aciertos, 'acierto')}. La primera vez, \`a[5]\` está porque vino con \`a[3]\`, en la misma línea. La segunda ya no: \`a[35]\` y \`a[66]\` van al mismo conjunto que \`a[5]\`, que solo tiene dos vías, y la echaron. Es un ${NOMBRE_DE_MARCA[ultima]}, con sitio libre en otros conjuntos.`;
    },
  },
};

const LADO = 8;
const matriz = (orden: 'filas' | 'columnas'): Programa => ({
  tipo: 'sumar-matriz',
  orden,
  filas: LADO,
  columnas: LADO,
});

const porFilasOPorColumnas: Escena = {
  id: 'por-filas-o-por-columnas',
  titulo: 'Los mismos números, en otro orden',
  invitacion:
    'Los dos programas suman la misma matriz. Fíjate en cuántos números de cada línea se usan antes de que salga.',
  configuracion: uno(matriz('filas')),
  comparar: { rotulos: ['Por filas', 'Por columnas'], configuracion: uno(matriz('columnas')) },
  horizonte: LADO * LADO,
  fotogramas: [0, 1, 8, 9, 64],
  prediccion: {
    pregunta: '¿Cuántas veces más falla el que va por columnas, si los dos leen los mismos 64 números?',
    opciones: ['Las mismas', 'El doble', 'Cuatro veces más', 'Ocho veces más'],
    segun: 'las-dos-historias',
    correcta: ([filas, columnas]) =>
      tramo(balance(columnas.estado).fallos / balance(filas.estado).fallos, [2, 4, 8]),
    explicacion: ([filas, columnas]) => {
      const [bien, mal] = [balance(filas.estado), balance(columnas.estado)];
      return `Por filas hay ${contar(bien.fallos, 'fallo')}, uno por línea, y los otros siete números de cada línea ya están dentro cuando hacen falta. Por columnas hay ${numeroEscrito(mal.fallos)}: cada número está en otra línea que el anterior, y al volver a la primera ya ha salido. En el modelo son ${numeroEscrito(bien.ciclos)} ciclos contra ${numeroEscrito(mal.ciclos)}. Ulrich Drepper lo midió en 2007 rellenando una matriz mucho mayor que la caché: ${DREPPER.matriz.filas} segundos por filas y ${DREPPER.matriz.columnas} por columnas.`;
    },
  },
};

const conDosNiveles = (nombre: string, programa: Programa): CarrilConfigurado => ({
  nombre,
  cache: { niveles: [JUGUETE, JUGUETE_L2], semilla: 1 },
  programa,
});

/** La mitad de cada una, para que ocho líneas de datos no quepan en ninguna de las dos. */
const enPequeno = (nombre: string, programa: Programa): CarrilConfigurado => ({
  nombre,
  cache: {
    niveles: [
      { ...JUGUETE, bytes: 128 },
      { ...JUGUETE_L2, bytes: 256 },
    ],
    semilla: 1,
  },
  programa,
});

const ELEMENTOS = LADO * LADO;

const cuatroRecorridos: Escena = {
  id: 'cuatro-recorridos',
  titulo: 'Cuatro maneras de recorrer lo mismo',
  invitacion:
    'Cuatro núcleos leen los mismos 512 bytes, cada uno en su orden, y el reloj corre igual para todos. Mira hasta dónde llega cada uno.',
  configuracion: {
    carriles: [
      enPequeno('Por filas', matriz('filas')),
      enPequeno('De cuatro en cuatro', { tipo: 'sumar-a-saltos', elementos: ELEMENTOS, salto: 4 }),
      enPequeno('Por columnas', matriz('columnas')),
      enPequeno('Siguiendo punteros', {
        tipo: 'seguir-punteros',
        nodos: ELEMENTOS,
        bytesPorNodo: 8,
        semilla: 5,
      }),
    ],
    ritmo: 'acceso',
    latencias: [L1, L2, MEMORIA],
    gemela: false,
  },
  horizonte: 4 * ELEMENTOS,
  fotogramas: [0, 4, 40, 200],
  prediccion: {
    pregunta:
      '¿Cuántas líneas pide a la memoria el peor por cada una que pide el mejor, si los cuatro leen una vez los mismos 64 datos?',
    opciones: ['Una, porque los datos son los mismos', 'Dos', 'Cuatro', 'Ocho'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const pedidas = estado.carriles.map((_, indice) => balance(estado, indice).deMemoria);
      return tramo(Math.max(...pedidas) / Math.min(...pedidas), [2, 4, 8]);
    },
    explicacion: ([{ estado }]) => {
      const lineas = (indice: number): string => numeroEscrito(balance(estado, indice).deMemoria);
      return `Por filas se traen ${lineas(0)} líneas; de cuatro en cuatro, ${lineas(1)}; siguiendo punteros, ${lineas(3)}; por columnas, ${lineas(2)}, una por cada número. El modelo cobra lo mismo por cada línea que trae. Un núcleo de verdad se adelanta y pide las que puede prever, y con punteros barajados no hay nada que prever. En un Pentium 4, Drepper midió unos ${DREPPER.lista.enOrden} ciclos por nodo con la lista en orden y más de ${DREPPER.lista.barajada} con ella barajada.`;
    },
  },
};

const [L1D_REAL] = NIVELES_ZEN4;
/** La de verdad mide 1 MiB. Aquí basta con esta, porque las nueve líneas caben igual y se ve entera. */
const L2_RECORTADA: NivelDeAbajo = { ...L1D_REAL, nombre: 'L2', bytes: 64 * 1024, inclusion: 'inclusiva' };
const DIRECCIONES = 9;
const dandoVueltas = (cuantas: number): ConfiguracionDeMesa =>
  uno(
    { tipo: 'dar-vueltas', cuantas, separacion: 4096, vueltas: 3 },
    {
      cache: { niveles: [L1D_REAL, L2_RECORTADA], semilla: 1 },
      latencias: [L1, L2, MEMORIA],
    },
  );

const ochoQueSeEstorban: Escena = {
  id: 'ocho-que-se-estorban',
  titulo: 'Nueve que no caben donde caben quinientas',
  invitacion:
    'La L1d es la de un Ryzen 9 8945HS a tamaño real, con 512 huecos. El programa da vueltas por nueve direcciones separadas 4096 bytes.',
  configuracion: dandoVueltas(DIRECCIONES),
  comparar: {
    rotulos: ['Nueve direcciones', 'Ocho direcciones'],
    configuracion: dandoVueltas(DIRECCIONES - 1),
  },
  horizonte: 3 * DIRECCIONES,
  fotogramas: [0, 8, 9, 18],
  prediccion: {
    pregunta:
      '¿Cuántas lecturas fallan en la L1d a partir de la segunda vuelta, si caben 512 líneas y el programa usa nueve?',
    opciones: ['Ninguna', 'Una por vuelta', 'La mitad', 'Todas'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const repetidas = balance(estado).marcas.slice(DIRECCIONES);
      const fallan = repetidas.filter((marca) => marca !== 'acierto').length;
      return tramo(fallan / repetidas.length, [1 / DIRECCIONES, 1 / 2, 1]);
    },
    explicacion: ([{ estado }]) => {
      const { cuantas } = balance(estado);
      return `Las nueve direcciones tienen iguales los bits que eligen el conjunto, así que van todas al mismo, que tiene ${numeroEscrito(L1D_REAL.vias)} vías. Cada una echa justo a la que hará falta después, y salen ${numeroEscrito(cuantas('conflicto'))} fallos de conflicto con ${numeroEscrito(lineasDe(L1D_REAL) - L1D_REAL.vias)} huecos libres. Lo que evita un desastre es la L2, que conserva las nueve.`;
    },
  },
};

const saltando = (cada: number): ConfiguracionDeMesa =>
  uno({ tipo: 'sumar-uno-de-cada', elementos: 256, cada }, { ritmo: 'vuelta' });

const elSaltoDe64: Escena = {
  id: 'el-salto-de-64',
  titulo: 'Leer dieciséis veces menos y traer lo mismo',
  invitacion:
    'Un programa lee los 256 números de una lista y el otro solo uno de cada 16. Cuenta las líneas que trae cada uno.',
  configuracion: saltando(1),
  comparar: { rotulos: ['Todos los números', 'Uno de cada 16'], configuracion: saltando(16) },
  horizonte: 16,
  fotogramas: [0, 1, 2, 16],
  prediccion: {
    pregunta: '¿Cuántas líneas trae el que lee los 256 números por cada una que trae el que solo lee 16?',
    opciones: ['Una', 'Cuatro', 'Dieciséis'],
    segun: 'las-dos-historias',
    correcta: ([todos, pocos]) =>
      tramo(balance(todos.estado).deMemoria / balance(pocos.estado).deMemoria, [4, 16]),
    explicacion: ([todos, pocos]) => {
      const [muchos, menos] = [balance(todos.estado), balance(pocos.estado)];
      return `Los dos traen ${contar(muchos.deMemoria, 'línea')}, porque en 64 bytes caben 16 números de 4 y traer uno es traerlos todos. El primero espera ${numeroEscrito(muchos.ciclos)} ciclos y el segundo ${numeroEscrito(menos.ciclos)}. Igor Ostrovsky lo probó en 2010 multiplicando por 3 los números de una lista de 256 MiB: ${OSTROVSKY.todos} milisegundos si los multiplicaba todos y ${OSTROVSKY.unoDeCada16} si solo uno de cada 16.`;
    },
  },
};

const OCHO_LECTURAS: Programa = {
  tipo: 'leer-estos',
  elementos: 48,
  indices: [0, 16, 32, 0, 8, 24, 40, 16],
};

const MOTIVOS: readonly Marca[] = ['primera-vez', 'capacidad', 'conflicto', 'acierto'];

const tresMotivosParaFallar: Escena = {
  id: 'tres-motivos-para-fallar',
  titulo: 'Tres motivos para fallar',
  invitacion:
    'Al lado de la caché hay otra igual de grande y sin conjuntos, que recibe las mismas peticiones. Comparándolas se sabe por qué falla cada lectura.',
  configuracion: uno(OCHO_LECTURAS, { gemela: true }),
  horizonte: accesosDe(OCHO_LECTURAS),
  fotogramas: [0, 3, 4, 8],
  prediccion: {
    pregunta: '¿Por qué falla la última lectura, la de `a[16]`, si ya estuvo en la caché?',
    opciones: [
      'Es la primera vez que se pide su línea',
      'Han pasado más líneas de las que caben',
      'La echó otra de su conjunto, y en otro hueco habría seguido',
      'No falla',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => MOTIVOS.indexOf(balance(estado).ultima),
    explicacion: ([{ estado }]) => {
      const { cuantas, ultima } = balance(estado);
      return `La caché sin conjuntos tampoco la tiene: desde que se leyó \`a[16]\` se han pedido otras cinco líneas, y solo caben cuatro. Es un ${NOMBRE_DE_MARCA[ultima]}. Cuando se repitió \`a[0]\`, en cambio, la caché sin conjuntos sí la tenía, y ese fue de conflicto. En total hay ${contar(cuantas('primera-vez'), 'fallo obligatorio', 'fallos obligatorios')}, ${numeroEscrito(cuantas('conflicto'))} de conflicto y ${numeroEscrito(cuantas('capacidad'))} de capacidad.`;
    },
  },
};

const ACUMULAR: Programa = { tipo: 'acumular', elementos: 8 };

const escribirSinPrisa: Escena = {
  id: 'escribir-sin-prisa',
  titulo: 'Escribir sin prisa',
  invitacion:
    'El programa guarda el total en cada vuelta. Compara lo que vale `total` en la caché con lo que vale en la memoria.',
  configuracion: uno(ACUMULAR),
  comparar: {
    rotulos: ['Escritura diferida', 'Escritura directa'],
    configuracion: uno(ACUMULAR, { cache: unaCache({ escritura: 'inmediata' }) }),
  },
  horizonte: accesosDe(ACUMULAR),
  fotogramas: [0, 3, 24, 26],
  prediccion: {
    pregunta: '¿Cuántas de las ocho escrituras de `total` llegan a la memoria con escritura diferida?',
    opciones: ['Ninguna', 'Una', 'Ocho'],
    segun: 'las-dos-historias',
    correcta: ([diferida]) => tramo(balance(diferida.estado).escrituras, [1, 2]),
    explicacion: ([diferida, directa]) => {
      const [una, otra] = [balance(diferida.estado).escrituras, balance(directa.estado).escrituras];
      return `Llega ${una === 1 ? 'una sola' : numeroEscrito(una)}, al final, porque \`c\` necesitaba el sitio de \`total\`. Hasta ese momento la memoria decía que el total era 0. Con escritura directa llegan ${numeroEscrito(otra)}, una por vuelta: la memoria está siempre al día y, a cambio, cada escritura ocupa el camino hasta ella. Este reloj no lo cobra, y por eso los dos acaban a la vez.`;
    },
  },
};

/** Ocho líneas que pueden ir a cualquier hueco: aquí no hay conflictos, solo falta de sitio. */
const OCHO_VIAS = unaCache({ bytes: 512, vias: 8 });

const multiplicando = (bloque: number | null): ConfiguracionDeMesa =>
  uno({ tipo: 'multiplicar', lado: LADO, bloque }, { cache: OCHO_VIAS, ritmo: 'vuelta' });

const porBloques: Escena = {
  id: 'por-bloques',
  titulo: 'Multiplicar matrices por bloques',
  invitacion:
    'Los dos programas hacen las mismas 512 multiplicaciones. Mira cuántas veces se usa cada línea de `b` antes de que salga de la caché.',
  configuracion: multiplicando(null),
  comparar: { rotulos: ['Fila por columna', 'Por bloques de 4'], configuracion: multiplicando(4) },
  horizonte: 128,
  fotogramas: [0, 1, 8, 64],
  prediccion: {
    pregunta:
      '¿Quién trae más líneas de la memoria, si por bloques hay más accesos porque cada suma se deja a medias y se retoma?',
    opciones: [
      'El de los bloques',
      'Los dos igual',
      'El otro, unas dos veces más',
      'El otro, unas ocho veces más',
    ],
    segun: 'las-dos-historias',
    correcta: ([entero, bloques]) => {
      const razon = balance(entero.estado).deMemoria / balance(bloques.estado).deMemoria;
      if (razon < 1) return 0;
      return razon === 1 ? 1 : 2 + tramo(razon, [4]);
    },
    explicacion: ([entero, bloques]) => {
      const [sin, con] = [balance(entero.estado), balance(bloques.estado)];
      return `Fila por columna trae ${numeroEscrito(sin.deMemoria)} líneas con ${numeroEscrito(sin.marcas.length)} accesos, y por bloques ${numeroEscrito(con.deMemoria)} con ${numeroEscrito(con.marcas.length)}. Una columna de \`b\` toca ocho líneas y en la caché caben ocho en total, contando las de \`a\` y \`c\`, así que al empezar la columna siguiente ya no están. Un bloque de 4 por 4 toca cuatro, y ahí siguen hasta que se han usado con las ocho filas de \`a\`. Drepper multiplicó en 2007 dos matrices de ${DREPPER.producto.lado} por ${DREPPER.producto.lado}, y por bloques tardó el ${DREPPER.producto.porBloques} % de lo que tardaba sin ellos.`;
    },
  },
};

const NODOS = 32;

const persecucionDePunteros: Escena = {
  id: 'persecucion-de-punteros',
  titulo: 'Una lista enlazada y un array',
  invitacion:
    'Los dos visitan 32 elementos. En la lista, cada nodo dice dónde está el siguiente, y puede ser en cualquier sitio.',
  configuracion: uno({ tipo: 'seguir-punteros', nodos: NODOS, bytesPorNodo: 64, semilla: 3 }),
  comparar: {
    rotulos: ['Lista enlazada', 'Array'],
    configuracion: uno({ tipo: 'sumar-uno-de-cada', elementos: NODOS, cada: 1 }),
  },
  horizonte: NODOS,
  fotogramas: [0, 1, 2, 32],
  prediccion: {
    pregunta: '¿Cuántos fallos tiene la lista por cada uno que tiene el array?',
    opciones: ['Uno', 'Cuatro', 'Dieciséis'],
    segun: 'las-dos-historias',
    correcta: ([cadena, array]) =>
      tramo(balance(cadena.estado).fallos / balance(array.estado).fallos, [4, 16]),
    explicacion: ([cadena, array]) =>
      `La lista falla ${numeroEscrito(balance(cadena.estado).fallos)} veces, una por nodo, y el array ${numeroEscrito(balance(array.estado).fallos)}: cada nodo ocupa una línea entera, y del array caben 16 números en una. Además, con la lista el núcleo no puede adelantar trabajo, porque hasta que no llega un nodo no sabe dónde está el siguiente.`,
  },
};

const transponiendo = (bloque: number | null): ConfiguracionDeMesa =>
  uno({ tipo: 'transponer', lado: LADO, bloque }, { cache: OCHO_VIAS });

/** Cada número se lee de `a` y se escribe en `b`. */
const ACCESOS_POR_TESELA = 2 * 4 * 4;

const transponerATeselas: Escena = {
  id: 'transponer-a-teselas',
  titulo: 'Transponer a teselas',
  invitacion:
    'Si `a` se lee por filas, `b` se escribe por columnas, y al revés. Mira qué cambia al ir a trozos de 4 por 4.',
  configuracion: transponiendo(null),
  comparar: { rotulos: ['Fila a fila', 'En teselas de 4'], configuracion: transponiendo(4) },
  horizonte: 2 * LADO * LADO,
  fotogramas: [0, 16, 32, 128],
  prediccion: {
    pregunta:
      '¿Cuántos fallos tiene ir fila a fila por cada uno que hay con teselas, si los dos hacen los mismos 128 accesos?',
    opciones: ['Uno', 'Dos y pico', 'Cuatro o más'],
    segun: 'las-dos-historias',
    correcta: ([entero, teselas]) =>
      tramo(balance(entero.estado).fallos / balance(teselas.estado).fallos, [2, 4]),
    explicacion: ([entero, teselas]) => {
      const { fallos, marcas } = balance(teselas.estado);
      const enLa = (tesela: number): string =>
        numeroEscrito(
          marcas
            .slice(tesela * ACCESOS_POR_TESELA, (tesela + 1) * ACCESOS_POR_TESELA)
            .filter((marca) => marca !== 'acierto').length,
        );
      return `Fila a fila hay ${contar(balance(entero.estado).fallos, 'fallo')} y con teselas ${numeroEscrito(fallos)}. Una tesela de 4 por 4 toca cuatro líneas de \`a\` y cuatro de \`b\`, que son las ocho que caben. La primera falla ${enLa(0)} veces. La segunda usa las mismas filas de \`a\`, pero al entrar las de \`b\` salen tres antes de que les toque, y falla ${enLa(1)} en vez de 4.`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tu propia caché',
  invitacion:
    'Cambia los tamaños, las vías, el reemplazo, la manera de escribir y el programa. También puedes leer y escribir en la dirección que quieras.',
  configuracion: {
    carriles: [conDosNiveles('Programa', matriz('columnas'))],
    ritmo: 'movimiento',
    latencias: [L1, L2, MEMORIA],
    gemela: true,
  },
  horizonte: 800,
  fotogramas: [0, 6, 60],
};

export const escenariosDeCache = [
  partirUnaDireccion,
  porFilasOPorColumnas,
  elSaltoDe64,
  tresMotivosParaFallar,
  ochoQueSeEstorban,
  escribirSinPrisa,
  cuatroRecorridos,
  porBloques,
  persecucionDePunteros,
  transponerATeselas,
  libre,
] as const;
