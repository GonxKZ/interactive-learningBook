/** Lo que se puede señalar: el guion y sus nombres, las dos memorias con sus secciones, y las variables. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { enFlash, enSram, FLASH, seGraba, simboloDe, SRAM, variables } from './arranque.ts';
import type { Particula } from './arranque.ts';
import type { SeccionColocada, Simbolo } from './enlace.ts';
import type { Estado } from './estado.ts';

export const enHexadecimal = (numero: number): string =>
  `0x${numero.toString(16).toUpperCase().padStart(8, '0')}`;

/** «1 byte», «32 bytes». */
export const bytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);

/** Un nombre del guion como id de pieza. Dos nombres pueden quedar iguales, y entonces se numeran. */
function idsDe(prefijo: string, nombres: readonly string[]): readonly IdPieza[] {
  const vistos = new Map<string, number>();
  return nombres.map((nombre) => {
    const base =
      nombre
        .toLowerCase()
        .replaceAll(/[^a-z\d]+/gu, '-')
        .replaceAll(/^-|-$/gu, '') || 'sin-letras';
    const veces = (vistos.get(base) ?? 0) + 1;
    vistos.set(base, veces);
    return `${prefijo}/${veces === 1 ? base : `${base}-${veces}`}`;
  });
}

interface ConId {
  readonly id: IdPieza;
  readonly seccion: SeccionColocada;
}

/** Las secciones que ya ha colocado el enlazador. Las vacías no llegan al ejecutable. */
function colocadas({ enlace, fase }: Estado): readonly SeccionColocada[] {
  const todas = (enlace?.secciones ?? []).filter(({ tamano }) => tamano > 0);
  return fase.tipo === 'colocando' ? todas.slice(0, fase.hechas) : todas;
}

const con = (prefijo: string, secciones: readonly SeccionColocada[]): readonly ConId[] => {
  const ids = idsDe(
    prefijo,
    secciones.map(({ nombre }) => nombre),
  );
  return secciones.flatMap((seccion, i) => {
    const id = ids[i];
    return id === undefined ? [] : [{ id, seccion }];
  });
};
const deLaFlash = (estado: Estado): readonly ConId[] => con('flash', colocadas(estado).filter(seGraba));
const deLaSram = (estado: Estado): readonly ConId[] =>
  con(
    'sram',
    colocadas(estado).filter(({ vma }) => enSram(vma)),
  );
const enOtroSitio = (estado: Estado): readonly ConId[] =>
  con(
    'fuera',
    colocadas(estado).filter((una) => !seGraba(una) && !enSram(una.vma)),
  );

const QUE_ES: Readonly<Record<string, string>> = {
  '.vectores': 'La tabla de vectores. El procesador lee sus dos primeras palabras al salir del reinicio.',
  '.text': 'Las instrucciones de todas las funciones.',
  '.rodata': 'Los datos que no cambian nunca, como las tablas con `const`.',
  '.data': 'Las variables que empiezan con un valor distinto de cero.',
  '.bss': 'Las variables que empiezan en cero. En la flash no hay nada suyo.',
};
const OTRA = 'Una sección con un nombre que has elegido tú. Lleva lo que diga su línea del guion.';

const medida = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'con este guion',
});

function seccionViva(
  { id, seccion }: ConId,
  padre: IdPieza,
  direccion: number,
  relaciones: readonly RelacionViva[],
): PiezaViva {
  const { nombre, vma, lma, tamano, entradas } = seccion;
  const archivos = [...new Set(entradas.map(({ entrada }) => entrada.archivo))];
  return {
    id,
    padre,
    nombre: `Sección \`${nombre}\``,
    categoria: 'observacion',
    termino: 'seccion',
    valor: `${bytes(tamano)} en ${enHexadecimal(direccion)}`,
    explicacion: QUE_ES[nombre] ?? OTRA,
    cifras: [
      medida('VMA', enHexadecimal(vma)),
      medida('LMA', enHexadecimal(lma)),
      medida('Viene de', archivos.length === 0 ? 'ningún archivo' : archivos.join(', ')),
    ],
    partes: [],
    relaciones,
  };
}

/** La copia que viaja en la flash apunta a la sección que vive en la SRAM. */
function seCopiaEn(estado: Estado, seccion: SeccionColocada): readonly RelacionViva[] {
  const destino = deLaSram(estado).find((otra) => otra.seccion === seccion);
  if (destino === undefined) return [];
  const explicacion = 'Estos bytes viajan aquí, y el arranque los tiene que llevar a la SRAM.';
  return [{ tipo: 'alimenta', hacia: destino.id, explicacion }];
}

const numero = (valor: number | null): string => (valor === null ? 'ruido' : `${valor}`);
const particula = ({ x, v }: Particula): string =>
  x === null && v === null ? 'ruido' : `casilla ${numero(x)}, sentido ${numero(v)}`;

const CON_CORRIENTE: readonly Estado['fase']['tipo'][] = [
  'grabado',
  'leida',
  'copiada',
  'borrada',
  'en-marcha',
  'perdido',
];

const VARIABLES = ['caja', 'pasos', 'huella'] as const;
const PARTICULAS = [0, 1, 2, 3].map((i): IdPieza => `caja/${i}`);

/** Las variables, desde que hay corriente. Antes de eso, la SRAM no tiene nada que enseñar. */
function variablesVivas(estado: Estado): readonly PiezaViva[] {
  const { enlace, fase, escrito, final } = estado;
  if (enlace === null || !CON_CORRIENTE.includes(fase.tipo)) return [];
  const { caja, pasos } = final ?? variables(enlace, escrito);
  const donde = (nombre: string): readonly Cifra[] => [
    medida('Está en', enHexadecimal(simboloDe(enlace, nombre) ?? 0)),
  ];
  const conocidas = caja.filter(({ x, v }) => x !== null && v !== null).length;
  return [
    {
      id: 'caja',
      padre: 'sram',
      nombre: 'La variable `caja`',
      valor: conocidas === caja.length ? caja.map(({ x }) => numero(x)).join(', ') : 'ruido',
      explicacion: 'Las cuatro partículas. `main` espera encontrarlas en las casillas 0, 3, 7 y 9.',
      cifras: donde('caja'),
      partes: PARTICULAS,
      relaciones: [],
    },
    ...caja.map((una, i): PiezaViva => ({
      id: `caja/${i}`,
      padre: 'caja',
      nombre: `Partícula ${i}`,
      valor: particula(una),
      explicacion: 'Dos números de cuatro bytes: la casilla, de la 0 a la 9, y el sentido, que es 1 o −1.',
      partes: [],
      relaciones: [],
    })),
    {
      id: 'pasos',
      padre: 'sram',
      nombre: 'La variable `pasos`',
      valor: numero(pasos),
      explicacion: 'Cuántos pasos lleva dados `main`. Tiene que empezar en 0.',
      cifras: donde('pasos'),
      partes: [],
      relaciones: [],
    },
    {
      id: 'huella',
      padre: 'sram',
      nombre: 'La variable `huella`',
      valor: huella(estado),
      explicacion: 'Lo que deja el programa al acabar. Con la caja bien puesta y diez pasos, 0x3bd5f.',
      cifras: donde('huella'),
      partes: [],
      relaciones: [],
    },
  ];
}

function huella({ enlace, escrito, final }: Estado): string {
  if (final !== null) return final.huella === null ? 'no se puede saber' : `0x${final.huella.toString(16)}`;
  const en = enlace === null ? null : simboloDe(enlace, 'huella');
  const { ceros } = escrito;
  return en !== null && ceros !== null && en >= ceros.desde && en < ceros.hasta ? '0' : 'ruido';
}

const EN_QUE_ESTA: Readonly<Record<Estado['fase']['tipo'], string>> = {
  escrito: 'sin enlazar',
  colocando: 'enlazando',
  enlazado: 'enlaza',
  'no-enlaza': 'no enlaza',
  grabado: 'enlaza',
  leida: 'enlaza',
  copiada: 'enlaza',
  borrada: 'enlaza',
  'en-marcha': 'enlaza',
  perdido: 'enlaza',
};

const ordenados = ({ enlace, fase }: Estado): readonly Simbolo[] =>
  enlace === null || fase.tipo === 'colocando'
    ? []
    : enlace.simbolos.toSorted((uno, otro) => uno.valor - otro.valor || (uno.nombre < otro.nombre ? -1 : 1));

function guionYNombres(estado: Estado): readonly PiezaViva[] {
  const nombres = ordenados(estado);
  const ids = idsDe(
    'nombre',
    nombres.map(({ nombre }) => nombre),
  );
  const lineas = estado.configuracion.guion.split('\n').length;
  return [
    {
      id: 'guion',
      padre: null,
      nombre: 'Guion de enlazado',
      ingles: 'linker script',
      categoria: 'implementacion',
      termino: 'guion-de-enlazado',
      valor: EN_QUE_ESTA[estado.fase.tipo],
      explicacion:
        'Dice qué memorias tiene el chip y en cuál va cada sección. Los nombres los usa el arranque.',
      cifras: [medida('Ocupa', lineas === 1 ? '1 línea' : `${lineas} líneas`)],
      cita: { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1, p. 61' },
      partes: ids,
      relaciones: [],
    },
    ...nombres.flatMap(({ nombre, valor }, i): readonly PiezaViva[] => {
      const id = ids[i];
      if (id === undefined) return [];
      const explicacion = 'Un nombre y una dirección. No ocupa memoria en el chip.';
      return [
        {
          id,
          padre: 'guion',
          nombre: `Nombre \`${nombre}\``,
          valor: enHexadecimal(valor),
          explicacion,
          partes: [],
          relaciones: [],
        },
      ];
    }),
  ];
}

const llenas = (secciones: readonly ConId[]): number =>
  secciones.reduce((suma, { seccion }) => suma + seccion.tamano, 0);

function memorias(estado: Estado): readonly PiezaViva[] {
  const flash = deLaFlash(estado);
  const sram = deLaSram(estado);
  const fuera = enOtroSitio(estado);
  const vivas = variablesVivas(estado);
  const deSram = VARIABLES.filter((id) => vivas.some((pieza) => pieza.id === id));
  const otroSitio: PiezaViva = {
    id: 'fuera',
    padre: null,
    nombre: 'Donde el chip no tiene memoria',
    valor: bytes(llenas(fuera)),
    explicacion:
      'El guion manda estas secciones a direcciones en las que este chip no tiene nada, y el enlazador se lo cree.',
    partes: fuera.map(({ id }) => id),
    relaciones: [],
  };
  return [
    {
      id: 'flash',
      padre: null,
      nombre: 'Flash',
      categoria: 'implementacion',
      termino: 'memoria-flash',
      valor: flash.length === 0 ? 'vacía' : `ocupados ${bytes(llenas(flash))} de ${FLASH.cuantos}`,
      explicacion: 'Lo que se graba en el chip. Sigue ahí al apagarlo.',
      cifras: [
        { nombre: 'Empieza en', valor: enHexadecimal(FLASH.desde), categoria: 'implementacion' },
        { nombre: 'Mide', valor: '128 KiB', categoria: 'implementacion' },
      ],
      cita: { recurso: 'brown-2016-discovering-stm32', lugar: 'cap. 2, p. 36' },
      partes: flash.map(({ id }) => id),
      relaciones: [],
    },
    ...flash.map((una) => seccionViva(una, 'flash', una.seccion.lma, seCopiaEn(estado, una.seccion))),
    {
      id: 'sram',
      padre: null,
      nombre: 'SRAM',
      categoria: 'implementacion',
      valor: sram.length === 0 ? 'vacía' : `ocupados ${bytes(llenas(sram))} de ${SRAM.cuantos}`,
      explicacion: 'Las variables y la pila. Al encender el chip trae ruido.',
      cifras: [
        { nombre: 'Empieza en', valor: enHexadecimal(SRAM.desde), categoria: 'implementacion' },
        { nombre: 'Mide', valor: '8 KiB', categoria: 'implementacion' },
      ],
      cita: { recurso: 'brown-2016-discovering-stm32', lugar: 'cap. 2, p. 36' },
      partes: [...sram.map(({ id }) => id), ...deSram],
      relaciones: [],
    },
    ...sram.map((una) => seccionViva(una, 'sram', una.seccion.vma, [])),
    ...vivas,
    ...(fuera.length === 0 ? [] : [otroSitio]),
    ...fuera.map((una) =>
      seccionViva(una, 'fuera', enFlash(una.seccion.vma) ? una.seccion.lma : una.seccion.vma, []),
    ),
  ];
}

function procesador({ fase, registros }: Estado): PiezaViva {
  const encendido = CON_CORRIENTE.includes(fase.tipo);
  return {
    id: 'procesador',
    padre: null,
    nombre: 'Procesador',
    valor:
      fase.tipo === 'perdido'
        ? 'parado en un fallo'
        : fase.tipo === 'en-marcha'
          ? 'dando vueltas en `main`'
          : registros !== null
            ? 'ejecuta `arrancar`'
            : encendido
              ? 'recién encendido'
              : 'apagado',
    explicacion:
      'Al salir del reinicio lee dos palabras de la flash. No sabe nada del guion ni de las secciones.',
    cifras:
      registros === null
        ? []
        : [
            medida('Puntero de pila', enHexadecimal(registros.pila)),
            medida('Salta a', enHexadecimal(registros.entra)),
          ],
    cita: { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.1.3, p. 2-4' },
    partes: [],
    relaciones: [],
  };
}

/** Un estado no cambia nunca, así que sus piezas se calculan una sola vez. */
const anatomias = new WeakMap<Estado, ReadonlyMap<IdPieza, PiezaViva>>();

function anatomiaDe(estado: Estado): ReadonlyMap<IdPieza, PiezaViva> {
  const hecha = anatomias.get(estado);
  if (hecha !== undefined) return hecha;
  const piezas = [...guionYNombres(estado), ...memorias(estado), procesador(estado)];
  const nueva = new Map(piezas.map((pieza) => [pieza.id, pieza]));
  anatomias.set(estado, nueva);
  return nueva;
}

export const primerNivel = (estado: Estado): readonly IdPieza[] =>
  [...anatomiaDe(estado).values()].flatMap(({ id, padre }) => (padre === null ? [id] : []));

export const examinar = (estado: Estado, id: IdPieza): PiezaViva | null => anatomiaDe(estado).get(id) ?? null;

/** Las piezas que se ven distintas después de un paso. */
export function cambiadas(antes: Estado, despues: Estado): readonly IdPieza[] {
  if (antes === despues) return [];
  const viejas = anatomiaDe(antes);
  const nuevas = anatomiaDe(despues);
  return [...new Set([...nuevas.keys(), ...viejas.keys()])].filter((id) =>
    haCambiado(viejas.get(id) ?? null, nuevas.get(id) ?? null),
  );
}
