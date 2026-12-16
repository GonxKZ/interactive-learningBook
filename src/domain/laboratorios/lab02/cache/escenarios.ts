/**
 * Escenas de la mesa `lab02/cache` para el volumen 1 (`cache`, `jerarquia-de-caches`, `mover-datos`)
 * y el volumen 6 (`arrays-vectores-y-listas`, `bloques-y-teselas`).
 */
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Nivel, NivelDeAbajo } from '../comun/cache.ts';
import type { AccionDeMesaCache, ConfiguracionDeMesaCache, EstadoDeMesaCache } from './motor.ts';

type EscenaCache = Escenario<ConfiguracionDeMesaCache, EstadoDeMesaCache, AccionDeMesaCache>;

function l1(cambios: Partial<Nivel> = {}): Nivel {
  return {
    nombre: 'L1d',
    bytes: 128,
    vias: 2,
    bytesPorLinea: 16,
    reemplazo: 'lru',
    escritura: 'diferida',
    reservaEnEscritura: true,
    ...cambios,
  };
}

function l2(cambios: Partial<NivelDeAbajo> = {}): NivelDeAbajo {
  return {
    ...l1({ nombre: 'L2', bytes: 256, vias: 4 }),
    inclusion: 'inclusiva',
    ...cambios,
  };
}

const LATENCIA_UN_NIVEL = [4, 100] as const;
const LATENCIA_DOS_NIVELES = [4, 14, 100] as const;

export function compararMenos(primero: number, segundo: number): 0 | 1 | 2 {
  if (primero < segundo) return 0;
  return segundo < primero ? 1 : 2;
}

export function elegirOpcionDeAciertos(aciertos: number): 0 | 1 | 2 | 3 {
  if (aciertos === 0) return 0;
  if (aciertos === 1) return 1;
  return aciertos === 3 ? 2 : 3;
}

const partirUnaDireccion: EscenaCache = {
  id: 'partir-una-direccion',
  titulo: 'Partir una dirección',
  invitacion:
    'Avanza paso a paso y observa qué bits eligen el conjunto, cuáles se comparan como etiqueta y cuándo entra la política LRU.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 128, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
    programa: {
      tipo: 'secuencia',
      nombre: 'cinco lecturas',
      pasos: [
        { acceso: { tipo: 'lectura', direccion: 0x04, bytes: 4 }, etiqueta: 'leer 0x04' },
        { acceso: { tipo: 'lectura', direccion: 0x48, bytes: 4 }, etiqueta: 'leer 0x48' },
        { acceso: { tipo: 'lectura', direccion: 0x0c, bytes: 4 }, etiqueta: 'leer 0x0c' },
        { acceso: { tipo: 'lectura', direccion: 0x80, bytes: 4 }, etiqueta: 'leer 0x80' },
        { acceso: { tipo: 'lectura', direccion: 0x40, bytes: 4 }, etiqueta: 'leer 0x40' },
      ],
    },
    tamanoMemoria: 256,
    latencias: LATENCIA_UN_NIVEL,
  },
  horizonte: 6,
  fotogramas: [0, 1, 3, 5],
  prediccion: {
    pregunta: '¿Cuántos de los cinco accesos aciertan en esta caché de dos vías?',
    opciones: ['Ninguno', 'Solo uno', 'Tres', 'Los cinco'],
    segun: 'esta-historia',
    correcta: ([final]) => elegirOpcionDeAciertos(final.estado.cache.niveles[0].cuentas.aciertos),
    explicacion: ([final]) => {
      const aciertos = final.estado.cache.niveles[0].cuentas.aciertos;
      const fallos = final.estado.cache.niveles[0].cuentas.fallos;
      return `Solo acierta ${aciertos} acceso (0x0c, que comparte línea con 0x04) y fallan ${fallos}, porque las direcciones 0x04, 0x48 y 0x80 caen las tres en el conjunto 0 y 0x80 expulsa la línea de 0x48.`;
    },
  },
};

const porFilasOPorColumnas: EscenaCache = {
  id: 'por-filas-o-por-columnas',
  titulo: 'Por filas o por columnas',
  invitacion:
    'Compara los dos recorridos sobre la misma matriz de 4 por 8 enteros y mira cuántas veces se reaprovecha cada línea traída.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 64, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
    programa: { tipo: 'filas', filas: 4, columnas: 8, bytesPorElemento: 4, base: 0, escritura: false },
    tamanoMemoria: 256,
    latencias: LATENCIA_UN_NIVEL,
  },
  comparar: {
    rotulos: ['Por filas', 'Por columnas'],
    configuracion: {
      cache: { niveles: [l1({ bytes: 64, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
      programa: { tipo: 'columnas', filas: 4, columnas: 8, bytesPorElemento: 4, base: 0, escritura: false },
      tamanoMemoria: 256,
      latencias: LATENCIA_UN_NIVEL,
    },
  },
  horizonte: 32,
  fotogramas: [0, 8, 16, 32],
  prediccion: {
    pregunta: '¿Qué recorrido provoca menos fallos en una caché de 64 bytes con líneas de 16 bytes?',
    opciones: ['El recorrido por filas', 'El recorrido por columnas', 'Los dos fallan las mismas veces'],
    segun: 'las-dos-historias',
    correcta: ([filas, columnas]) =>
      compararMenos(filas.estado.cache.cuentas.fallos, columnas.estado.cache.cuentas.fallos),
    explicacion: ([filas, columnas]) =>
      `Por filas hay ${filas.estado.cache.cuentas.fallos} fallos (cada línea trae cuatro enteros seguidos que se usan enseguida); por columnas hay ${columnas.estado.cache.cuentas.fallos}, porque el salto de fila expulsa la línea antes de volver a leer el resto de sus bytes.`,
  },
};

const cuatroRecorridos: EscenaCache = {
  id: 'cuatro-recorridos',
  titulo: 'Secuencial frente a punteros en dos niveles',
  invitacion:
    'Compara un recorrido seguido por filas frente a una persecución de punteros sobre una jerarquía de dos niveles L1d y L2.',
  configuracion: {
    cache: {
      niveles: [
        l1({ bytes: 64, vias: 2, bytesPorLinea: 16 }),
        l2({ bytes: 256, vias: 4, bytesPorLinea: 16 }),
      ],
      semilla: 3,
    },
    programa: { tipo: 'filas', filas: 4, columnas: 8, bytesPorElemento: 4, base: 0, escritura: false },
    tamanoMemoria: 512,
    latencias: LATENCIA_DOS_NIVELES,
  },
  comparar: {
    rotulos: ['Por filas', 'Persiguiendo punteros'],
    configuracion: {
      cache: {
        niveles: [
          l1({ bytes: 64, vias: 2, bytesPorLinea: 16 }),
          l2({ bytes: 256, vias: 4, bytesPorLinea: 16 }),
        ],
        semilla: 3,
      },
      programa: { tipo: 'punteros', base: 0, nodos: 24, bytesPorNodo: 16, pasos: 32, semilla: 5 },
      tamanoMemoria: 512,
      latencias: LATENCIA_DOS_NIVELES,
    },
  },
  horizonte: 32,
  fotogramas: [0, 8, 16, 32],
  prediccion: {
    pregunta: '¿Qué recorrido termina en menos ciclos totales con el mismo número de lecturas?',
    opciones: ['El recorrido por filas', 'La persecución de punteros', 'Tardan los mismos ciclos'],
    segun: 'las-dos-historias',
    correcta: ([filas, punteros]) => compararMenos(filas.estado.ciclos, punteros.estado.ciclos),
    explicacion: ([filas, punteros]) =>
      `Por filas suma ${filas.estado.ciclos} ciclos (${filas.estado.cache.cuentas.fallos} fallos en L1) y la persecución de punteros suma ${punteros.estado.ciclos} ciclos (${punteros.estado.cache.cuentas.fallos} fallos en L1), porque cada nodo vive en una línea distinta y sin orden espacial.`,
  },
};

const ochoQueSeEstorban: EscenaCache = {
  id: 'ocho-que-se-estorban',
  titulo: 'Ocho líneas que se estorban',
  invitacion:
    'La caché tiene sitio para dieciséis líneas y el programa solo usa cuatro, pero todas comparten índice. Mira qué pasa al subir a cuatro vías.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 256, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
    programa: {
      tipo: 'zancada',
      base: 0,
      paso: 128,
      cantidad: 4,
      rondas: 3,
      bytesPorElemento: 4,
      tipoAcceso: 'lectura',
    },
    tamanoMemoria: 1024,
    latencias: LATENCIA_UN_NIVEL,
  },
  comparar: {
    rotulos: ['2 vías (conflicto)', '4 vías (caben las cuatro)'],
    configuracion: {
      cache: { niveles: [l1({ bytes: 256, vias: 4, bytesPorLinea: 16 })], semilla: 1 },
      programa: {
        tipo: 'zancada',
        base: 0,
        paso: 128,
        cantidad: 4,
        rondas: 3,
        bytesPorElemento: 4,
        tipoAcceso: 'lectura',
      },
      tamanoMemoria: 1024,
      latencias: LATENCIA_UN_NIVEL,
    },
  },
  horizonte: 12,
  fotogramas: [0, 4, 8, 12],
  prediccion: {
    pregunta: '¿Cuántos fallos provoca la caché de 2 vías frente a la de 4 con el mismo tamaño de 256 bytes?',
    opciones: [
      'La de 2 vías falla menos que la de 4',
      'La de 2 vías falla en todos los accesos y la de 4 solo en los cuatro primeros',
      'Fallan igual porque tienen el mismo tamaño',
    ],
    segun: 'las-dos-historias',
    correcta: ([dosVias, cuatroVias]) =>
      compararMenos(dosVias.estado.cache.cuentas.fallos, cuatroVias.estado.cache.cuentas.fallos),
    explicacion: ([dosVias, cuatroVias]) =>
      `Con 2 vías hay ${dosVias.estado.cache.cuentas.fallos} fallos (${dosVias.estado.cache.niveles[0].cuentas.porClase.conflicto} de conflicto) porque el salto de 128 bytes manda las cuatro líneas al conjunto 0; con 4 vías caben todas en el mismo conjunto y solo hay ${cuatroVias.estado.cache.cuentas.fallos} fallos de primera vez.`,
  },
};

const elSaltoDe64: EscenaCache = {
  id: 'el-salto-de-64',
  titulo: 'El salto de 64 bytes',
  invitacion:
    'Compara dieciséis lecturas avanzando de 4 en 4 bytes frente a avanzar de 64 en 64 bytes con líneas de 64 bytes.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 256, vias: 2, bytesPorLinea: 64 })], semilla: 1 },
    programa: {
      tipo: 'zancada',
      base: 0,
      paso: 4,
      cantidad: 16,
      rondas: 1,
      bytesPorElemento: 4,
      tipoAcceso: 'lectura',
    },
    tamanoMemoria: 1024,
    latencias: LATENCIA_UN_NIVEL,
  },
  comparar: {
    rotulos: ['Paso de 4 bytes', 'Paso de 64 bytes'],
    configuracion: {
      cache: { niveles: [l1({ bytes: 256, vias: 2, bytesPorLinea: 64 })], semilla: 1 },
      programa: {
        tipo: 'zancada',
        base: 0,
        paso: 64,
        cantidad: 16,
        rondas: 1,
        bytesPorElemento: 4,
        tipoAcceso: 'lectura',
      },
      tamanoMemoria: 1024,
      latencias: LATENCIA_UN_NIVEL,
    },
  },
  horizonte: 16,
  fotogramas: [0, 1, 8, 16],
  prediccion: {
    pregunta:
      '¿Cuántas líneas trae de memoria el salto de 64 bytes frente al de 4 al leer dieciséis enteros?',
    opciones: [
      'Menos con paso de 4 bytes (una frente a dieciséis)',
      'Menos con paso de 64 bytes',
      'Las mismas, porque los dos leen dieciséis enteros',
    ],
    segun: 'las-dos-historias',
    correcta: ([paso4, paso64]) =>
      compararMenos(paso4.estado.cache.cuentas.lineasDeMemoria, paso64.estado.cache.cuentas.lineasDeMemoria),
    explicacion: ([paso4, paso64]) =>
      `Con paso de 4 bytes los dieciséis enteros caben en ${paso4.estado.cache.cuentas.lineasDeMemoria} línea de 64 bytes; con paso de 64 bytes cada lectura cae en una línea nueva y trae ${paso64.estado.cache.cuentas.lineasDeMemoria} líneas.`,
  },
};

const tresMotivosParaFallar: EscenaCache = {
  id: 'tres-motivos-para-fallar',
  titulo: 'Tres motivos para fallar',
  invitacion:
    'Sigue esta secuencia de nueve lecturas y mira en los contadores cómo se reparten los fallos de primera vez, de conflicto y de capacidad.',
  configuracion: {
    // 64 B, 2 vías, 16 B/línea -> 2 conjuntos (4 líneas en total).
    // Pares (0,2,4,6) van al conjunto 0; impares (1,3) van al conjunto 1.
    cache: { niveles: [l1({ bytes: 64, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
    programa: {
      tipo: 'secuencia',
      nombre: 'las tres C',
      pasos: [
        { acceso: { tipo: 'lectura', direccion: 0x00, bytes: 4 }, etiqueta: 'línea 0 (primera vez)' },
        { acceso: { tipo: 'lectura', direccion: 0x20, bytes: 4 }, etiqueta: 'línea 2 (primera vez)' },
        { acceso: { tipo: 'lectura', direccion: 0x40, bytes: 4 }, etiqueta: 'línea 4 (primera vez, echa 0)' },
        { acceso: { tipo: 'lectura', direccion: 0x00, bytes: 4 }, etiqueta: 'línea 0 (conflicto)' },
        { acceso: { tipo: 'lectura', direccion: 0x10, bytes: 4 }, etiqueta: 'línea 1 (primera vez)' },
        { acceso: { tipo: 'lectura', direccion: 0x30, bytes: 4 }, etiqueta: 'línea 3 (primera vez)' },
        { acceso: { tipo: 'lectura', direccion: 0x60, bytes: 4 }, etiqueta: 'línea 6 (primera vez)' },
        { acceso: { tipo: 'lectura', direccion: 0x20, bytes: 4 }, etiqueta: 'línea 2 (capacidad)' },
      ],
    },
    tamanoMemoria: 256,
    latencias: LATENCIA_UN_NIVEL,
  },
  horizonte: 8,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿De qué clase es el fallo al volver a leer la línea 0 en el cuarto paso?',
    opciones: ['De conflicto', 'De capacidad', 'Solo de primera vez'],
    segun: 'esta-historia',
    correcta: ([final]) => compararMenos(0, final.estado.cache.niveles[0].cuentas.porClase.conflicto),
    explicacion: ([final]) => {
      const clases = final.estado.cache.niveles[0].cuentas.porClase;
      return `En el cuarto paso solo se han tocado tres líneas distintas en una caché donde caben cuatro, así que una caché totalmente asociativa habría acertado: es un fallo de conflicto. Al final hay ${clases['primera-vez']} de primera vez, ${clases.conflicto} de conflicto y ${clases.capacidad} de capacidad.`;
    },
  },
};

const escribirSinPrisa: EscenaCache = {
  id: 'escribir-sin-prisa',
  titulo: 'Escribir sin prisa',
  invitacion:
    'Ocho escrituras sobre la misma línea seguidas de una expulsión. Mira cuántas escrituras bajan a la memoria principal con escritura diferida frente a inmediata.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 16, vias: 1, bytesPorLinea: 16, escritura: 'diferida' })], semilla: 1 },
    programa: {
      tipo: 'secuencia',
      nombre: 'ocho escrituras y expulsión',
      pasos: [
        { acceso: { tipo: 'escritura', direccion: 0x00, bytes: 4 }, etiqueta: 'escribir 0x00 (1)' },
        { acceso: { tipo: 'escritura', direccion: 0x04, bytes: 4 }, etiqueta: 'escribir 0x04 (2)' },
        { acceso: { tipo: 'escritura', direccion: 0x08, bytes: 4 }, etiqueta: 'escribir 0x08 (3)' },
        { acceso: { tipo: 'escritura', direccion: 0x0c, bytes: 4 }, etiqueta: 'escribir 0x0c (4)' },
        { acceso: { tipo: 'escritura', direccion: 0x00, bytes: 4 }, etiqueta: 'escribir 0x00 (5)' },
        { acceso: { tipo: 'escritura', direccion: 0x04, bytes: 4 }, etiqueta: 'escribir 0x04 (6)' },
        { acceso: { tipo: 'escritura', direccion: 0x08, bytes: 4 }, etiqueta: 'escribir 0x08 (7)' },
        { acceso: { tipo: 'escritura', direccion: 0x0c, bytes: 4 }, etiqueta: 'escribir 0x0c (8)' },
        {
          acceso: { tipo: 'lectura', direccion: 0x10, bytes: 4 },
          etiqueta: 'leer 0x10 (expulsa la línea 0)',
        },
      ],
    },
    tamanoMemoria: 64,
    latencias: LATENCIA_UN_NIVEL,
  },
  comparar: {
    rotulos: ['Escritura diferida', 'Escritura inmediata'],
    configuracion: {
      cache: {
        niveles: [l1({ bytes: 16, vias: 1, bytesPorLinea: 16, escritura: 'inmediata' })],
        semilla: 1,
      },
      programa: {
        tipo: 'secuencia',
        nombre: 'ocho escrituras y expulsión',
        pasos: [
          { acceso: { tipo: 'escritura', direccion: 0x00, bytes: 4 }, etiqueta: 'escribir 0x00 (1)' },
          { acceso: { tipo: 'escritura', direccion: 0x04, bytes: 4 }, etiqueta: 'escribir 0x04 (2)' },
          { acceso: { tipo: 'escritura', direccion: 0x08, bytes: 4 }, etiqueta: 'escribir 0x08 (3)' },
          { acceso: { tipo: 'escritura', direccion: 0x0c, bytes: 4 }, etiqueta: 'escribir 0x0c (4)' },
          { acceso: { tipo: 'escritura', direccion: 0x00, bytes: 4 }, etiqueta: 'escribir 0x00 (5)' },
          { acceso: { tipo: 'escritura', direccion: 0x04, bytes: 4 }, etiqueta: 'escribir 0x04 (6)' },
          { acceso: { tipo: 'escritura', direccion: 0x08, bytes: 4 }, etiqueta: 'escribir 0x08 (7)' },
          { acceso: { tipo: 'escritura', direccion: 0x0c, bytes: 4 }, etiqueta: 'escribir 0x0c (8)' },
          {
            acceso: { tipo: 'lectura', direccion: 0x10, bytes: 4 },
            etiqueta: 'leer 0x10 (expulsa la línea 0)',
          },
        ],
      },
      tamanoMemoria: 64,
      latencias: LATENCIA_UN_NIVEL,
    },
  },
  horizonte: 9,
  fotogramas: [0, 1, 8, 9],
  prediccion: {
    pregunta:
      '¿Cuántas escrituras llegan a la memoria principal con escritura diferida frente a escritura inmediata?',
    opciones: ['Menos con diferida (una frente a ocho)', 'Menos con inmediata', 'Las mismas en las dos'],
    segun: 'las-dos-historias',
    correcta: ([diferida, inmediata]) =>
      compararMenos(
        diferida.estado.cache.cuentas.escriturasEnMemoria,
        inmediata.estado.cache.cuentas.escriturasEnMemoria,
      ),
    explicacion: ([diferida, inmediata]) =>
      `La escritura diferida absorbe los ocho cambios en la línea sucia y solo baja ${diferida.estado.cache.cuentas.escriturasEnMemoria} escritura al expulsarla; la inmediata manda ${inmediata.estado.cache.cuentas.escriturasEnMemoria} escrituras a la memoria.`,
  },
};

const porBloques: EscenaCache = {
  id: 'por-bloques',
  titulo: 'Recorrer por bloques',
  invitacion:
    'Compara recorrer una matriz de 8 por 8 enteros por bloques de 4 por 4 frente a recorrerla por columnas en una caché de 128 bytes.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 128, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
    programa: {
      tipo: 'bloques',
      lado: 8,
      bloque: 4,
      bytesPorElemento: 4,
      baseOrigen: 0,
      baseDestino: null,
    },
    tamanoMemoria: 256,
    latencias: LATENCIA_UN_NIVEL,
  },
  comparar: {
    rotulos: ['Por bloques de 4x4', 'Por columnas sin bloques'],
    configuracion: {
      cache: { niveles: [l1({ bytes: 128, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
      programa: { tipo: 'columnas', filas: 8, columnas: 8, bytesPorElemento: 4, base: 0, escritura: false },
      tamanoMemoria: 256,
      latencias: LATENCIA_UN_NIVEL,
    },
  },
  horizonte: 64,
  fotogramas: [0, 16, 32, 64],
  prediccion: {
    pregunta: '¿Qué recorrido sufre menos fallos de caché al tocar los 64 enteros de la matriz?',
    opciones: ['El recorrido por bloques', 'El recorrido por columnas', 'Los dos fallan igual'],
    segun: 'las-dos-historias',
    correcta: ([bloques, columnas]) =>
      compararMenos(bloques.estado.cache.cuentas.fallos, columnas.estado.cache.cuentas.fallos),
    explicacion: ([bloques, columnas]) =>
      `Por bloques de 4 por 4 cada bloque cabe en la caché y produce ${bloques.estado.cache.cuentas.fallos} fallos; por columnas cada salto de fila desperdicia la línea y produce ${columnas.estado.cache.cuentas.fallos} fallos.`,
  },
};

const persecucionDePunteros: EscenaCache = {
  id: 'persecucion-de-punteros',
  titulo: 'Persecución de punteros frente a array',
  invitacion:
    'Compara recorrer dieciséis nodos de 64 bytes enlazados al azar frente a un array seguido de dieciséis enteros de 4 bytes.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 512, vias: 2, bytesPorLinea: 64 })], semilla: 1 },
    programa: { tipo: 'punteros', base: 0, nodos: 16, bytesPorNodo: 64, pasos: 16, semilla: 11 },
    tamanoMemoria: 1024,
    latencias: LATENCIA_UN_NIVEL,
  },
  comparar: {
    rotulos: ['Lista enlazada', 'Array contiguo'],
    configuracion: {
      cache: { niveles: [l1({ bytes: 512, vias: 2, bytesPorLinea: 64 })], semilla: 1 },
      programa: { tipo: 'filas', filas: 1, columnas: 16, bytesPorElemento: 4, base: 0, escritura: false },
      tamanoMemoria: 1024,
      latencias: LATENCIA_UN_NIVEL,
    },
  },
  horizonte: 16,
  fotogramas: [0, 4, 16],
  prediccion: {
    pregunta:
      '¿Cuántos fallos de L1d sufre la lista enlazada frente al array contiguo al leer dieciséis elementos?',
    opciones: [
      'Menos la lista enlazada',
      'Menos el array contiguo (uno frente a dieciséis)',
      'Los dos fallan dieciséis veces',
    ],
    segun: 'las-dos-historias',
    correcta: ([lista, array]) =>
      compararMenos(lista.estado.cache.cuentas.fallos, array.estado.cache.cuentas.fallos),
    explicacion: ([lista, array]) =>
      `La lista enlazada salta entre líneas de 64 bytes distintas y suma ${lista.estado.cache.cuentas.fallos} fallos (${lista.estado.ciclos} ciclos); el array contiguo mete los dieciséis enteros en una sola línea y suma ${array.estado.cache.cuentas.fallos} fallo (${array.estado.ciclos} ciclos).`,
  },
};

const transponerATeselas: EscenaCache = {
  id: 'transponer-a-teselas',
  titulo: 'Transponer por teselas',
  invitacion:
    'Dos matrices de 8 por 8 enteros separadas 256 bytes compiten por los mismos conjuntos. Compara la transposición por teselas de 4 por 4 frente a la ingenua.',
  configuracion: {
    cache: { niveles: [l1({ bytes: 128, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
    programa: {
      tipo: 'bloques',
      lado: 8,
      bloque: 4,
      bytesPorElemento: 4,
      baseOrigen: 0,
      baseDestino: 256,
    },
    tamanoMemoria: 512,
    latencias: LATENCIA_UN_NIVEL,
  },
  comparar: {
    rotulos: ['Transposición por teselas', 'Transposición ingenua'],
    configuracion: {
      cache: { niveles: [l1({ bytes: 128, vias: 2, bytesPorLinea: 16 })], semilla: 1 },
      programa: {
        tipo: 'transponer-ingenuo',
        lado: 8,
        bytesPorElemento: 4,
        baseOrigen: 0,
        baseDestino: 256,
      },
      tamanoMemoria: 512,
      latencias: LATENCIA_UN_NIVEL,
    },
  },
  horizonte: 128,
  fotogramas: [0, 32, 64, 128],
  prediccion: {
    pregunta: '¿Qué versión provoca menos fallos al transponer la matriz de 8 por 8?',
    opciones: ['La transposición por teselas', 'La transposición ingenua', 'Las dos fallan igual'],
    segun: 'las-dos-historias',
    correcta: ([teselas, ingenua]) =>
      compararMenos(teselas.estado.cache.cuentas.fallos, ingenua.estado.cache.cuentas.fallos),
    explicacion: ([teselas, ingenua]) =>
      `Por teselas de 4 por 4 las líneas de destino siguen calientes al escribir cada submatriz y se producen ${teselas.estado.cache.cuentas.fallos} fallos; en la versión ingenua cada escritura salta de fila y provoca ${ingenua.estado.cache.cuentas.fallos} fallos.`,
  },
};

const libre: EscenaCache = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Jerarquía de dos niveles L1d y L2 con acceso manual o por programa: prueba tus propias direcciones, escrituras y vaciados.',
  configuracion: {
    cache: {
      niveles: [
        l1({ bytes: 64, vias: 2, bytesPorLinea: 16 }),
        l2({ bytes: 128, vias: 4, bytesPorLinea: 16 }),
      ],
      semilla: 7,
    },
    programa: {
      tipo: 'azar',
      base: 0,
      lineas: 12,
      bytesPorLinea: 16,
      pasos: 12,
      semilla: 7,
    },
    tamanoMemoria: 256,
    latencias: LATENCIA_DOS_NIVELES,
  },
  horizonte: 12,
  fotogramas: [0, 6, 12],
};

export const escenariosDeCache: readonly [EscenaCache, ...EscenaCache[]] = [
  partirUnaDireccion,
  porFilasOPorColumnas,
  cuatroRecorridos,
  ochoQueSeEstorban,
  elSaltoDe64,
  tresMotivosParaFallar,
  escribirSinPrisa,
  porBloques,
  persecucionDePunteros,
  transponerATeselas,
  libre,
];
