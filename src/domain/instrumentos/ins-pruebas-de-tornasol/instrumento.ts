/**
 * El lector ordena en una sola fila los accesos de varios hilos y busca un resultado que parecía imposible.
 *
 * El modelo elegido decide qué accesos se pueden poner en cada momento. Las reglas están en `tornasol.ts`; aquí se
 * cuenta lo que pasa y se preparan las escenas. Si nadie toca nada, la fila va hacia el resultado que se busca, y si
 * el modelo lo prohíbe, sigue el orden de los programas.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Escenario,
  Final,
  Finales,
  Mesa,
  Motor,
  PiezaViva,
  RelacionViva,
} from '#dominio/laboratorios/nucleo/motor.ts';
import { PRUEBAS, atadosA, colocables, conBarreras, haciaLoBuscado, resultadoDe } from './tornasol.ts';
import type { Acceso, Barrera, IdAcceso, IdPrueba, Leido, Modelo, Prueba } from './tornasol.ts';

export interface Configuracion {
  readonly prueba: IdPrueba;
  readonly modelo: Modelo;
  /** Una por hilo, entre su primer acceso y el segundo. */
  readonly barreras: readonly (Barrera | null)[];
}

export interface Estado {
  readonly prueba: Prueba;
  readonly modelo: Modelo;
  readonly fila: readonly IdAcceso[];
}

export interface Accion {
  readonly pon: IdAcceso;
}

export type Suceso =
  | {
      readonly tipo: 'puesto';
      readonly id: IdAcceso;
      readonly texto: string;
      readonly lugar: number;
      /** Los de su hilo que van antes en el programa y siguen sin ponerse. */
      readonly adelanta: readonly string[];
      readonly lee: { readonly valor: number; readonly propia: boolean } | null;
    }
  | { readonly tipo: 'atado'; readonly texto: string; readonly a: readonly string[] }
  | { readonly tipo: 'ya-puesto'; readonly texto: string }
  | { readonly tipo: 'no-existe'; readonly id: string };

const MODELO: Readonly<Record<Modelo, string>> = {
  sc: 'consistencia secuencial',
  tso: 'x86',
  debil: 'RISC-V',
};

const BARRERA: Readonly<Record<Barrera, string>> = {
  completa: 'Ata todos los accesos de antes con todos los de después.',
  lecturas: 'Ata las lecturas de antes con todos los accesos de después.',
  escrituras: 'Ata las escrituras de antes con las escrituras de después.',
};

const enLista = (nombres: readonly string[]): string =>
  nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1) ?? ''}`;

const texto = (acceso: Acceso): string =>
  acceso.clase === 'escribe' ? `\`${acceso.en} = 1\`` : `\`${acceso.registro} = ${acceso.en}\``;

const accesoDe = ({ hilos }: Prueba, id: IdAcceso): Acceso | undefined => {
  const [, hilo, lugar] = /^(\d)\.(\d)$/u.exec(id) ?? [];
  return hilos[Number(hilo)]?.accesos[Number(lugar)];
};

const textoDe = (prueba: Prueba, id: IdAcceso): string => {
  const acceso = accesoDe(prueba, id);
  return acceso === undefined ? id : texto(acceso);
};

const idsDe = ({ hilos }: Prueba): readonly IdAcceso[] =>
  hilos.flatMap(({ accesos }, h) => accesos.map((_, i) => `${h}.${i}`));

const pieza = (id: IdAcceso): string => {
  const [hilo, lugar] = id.split('.');
  return `hilo-${hilo ?? ''}/acceso-${lugar ?? ''}`;
};

/** Los que van antes que él en el programa de su hilo. */
const previosDe = (prueba: Prueba, id: IdAcceso): readonly IdAcceso[] => {
  const ids = idsDe(prueba).filter((otro) => otro.split('.')[0] === id.split('.')[0]);
  return ids.slice(0, ids.indexOf(id));
};

const leidoEn = ({ prueba, modelo, fila }: Estado): Leido => resultadoDe(prueba, modelo, fila);

const escribeEn = (prueba: Prueba, id: IdAcceso, en: string): boolean => {
  const acceso = accesoDe(prueba, id);
  return acceso?.clase === 'escribe' && acceso.en === en;
};

const alternativas = ({ prueba, modelo, fila }: Estado): readonly Accion[] =>
  colocables(prueba, modelo, fila).map((id) => ({ pon: id }));

function reducir(estado: Estado, { pon }: Accion): { estado: Estado; sucesos: readonly Suceso[] } {
  const { prueba, modelo, fila } = estado;
  const acceso = accesoDe(prueba, pon);
  if (acceso === undefined) return { estado, sucesos: [{ tipo: 'no-existe', id: pon }] };
  if (fila.includes(pon)) return { estado, sucesos: [{ tipo: 'ya-puesto', texto: texto(acceso) }] };
  const faltan = atadosA(prueba, modelo, pon).filter((otro) => !fila.includes(otro));
  if (faltan.length > 0)
    return {
      estado,
      sucesos: [{ tipo: 'atado', texto: texto(acceso), a: faltan.map((otro) => textoDe(prueba, otro)) }],
    };
  const nuevo = { ...estado, fila: [...fila, pon] };
  const pendientes = previosDe(prueba, pon).filter((otro) => !fila.includes(otro));
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'puesto',
        id: pon,
        texto: texto(acceso),
        lugar: nuevo.fila.length,
        adelanta: pendientes.map((otro) => textoDe(prueba, otro)),
        lee:
          acceso.clase === 'escribe'
            ? null
            : {
                valor: leidoEn(nuevo)[acceso.registro] ?? 0,
                propia: pendientes.some((otro) => escribeEn(prueba, otro, acceso.en)),
              },
      },
    ],
  };
}

const DE_DONDE = (valor: number, propia: boolean): string => {
  if (propia) return 'Lee 1, que es su propia escritura, aunque los demás todavía no la ven.';
  return valor === 0
    ? 'Lee 0, porque en la fila no hay todavía ninguna escritura a esa variable.'
    : 'Lee 1, de la escritura que ya está en la fila.';
};

function examinarAcceso(estado: Estado, id: IdAcceso, acceso: Acceso): PiezaViva {
  const { prueba, modelo, fila } = estado;
  const lugar = fila.indexOf(id) + 1;
  const faltan = atadosA(prueba, modelo, id).filter((otro) => !fila.includes(otro));
  const espera = faltan.map((otro): RelacionViva => ({
    tipo: 'espera',
    hacia: pieza(otro),
    explicacion: `Con el modelo elegido, ${texto(acceso)} no puede ir en la fila delante de ${textoDe(prueba, otro)}.`,
  }));
  const leido = acceso.clase === 'lee' && lugar > 0 ? `, lee ${leidoEn(estado)[acceso.registro] ?? 0}` : '';
  const sinPoner = faltan.length > 0 ? 'atado' : 'se puede poner';
  return {
    id: pieza(id),
    padre: lugar > 0 ? 'fila' : `hilo-${id.split('.')[0] ?? ''}`,
    nombre: `Acceso ${id}`,
    valor: `${texto(acceso)}, ${lugar > 0 ? `lugar ${lugar}${leido}` : sinPoner}`,
    explicacion:
      acceso.clase === 'escribe'
        ? 'Deja un 1 en la variable. Entra en la fila cuando la escritura sale del búfer y la pueden ver todos.'
        : 'Lee la variable. Entra en la fila en el momento en que toma el valor.',
    partes: [],
    relaciones: espera,
  };
}

function examinarHilo({ prueba, fila }: Estado, numero: number): PiezaViva | null {
  const hilo = prueba.hilos[numero];
  if (hilo === undefined) return null;
  const suyos = hilo.accesos.map((_, i) => `${numero}.${i}`);
  const pendientes = suyos.filter((id) => !fila.includes(id));
  return {
    id: `hilo-${numero}`,
    padre: null,
    nombre: `Hilo ${numero}`,
    valor: pendientes.length === 0 ? 'todo puesto' : `le quedan ${pendientes.length}`,
    explicacion: `Su programa es ${enLista(hilo.accesos.map(texto))}, por ese orden.`,
    partes: [...(hilo.barrera === null ? [] : [`hilo-${numero}/barrera`]), ...pendientes.map(pieza)],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { prueba, modelo, fila } = estado;
  if (id === 'fila')
    return {
      id,
      padre: null,
      nombre: 'La fila',
      valor: fila.length === 0 ? 'vacía' : fila.map((uno) => textoDe(prueba, uno)).join(', '),
      explicacion: `El orden en que los accesos llegan a la memoria. El modelo es ${MODELO[modelo]}.`,
      termino: 'consistencia-de-memoria',
      partes: fila.map(pieza),
      relaciones: [],
    };
  if (id === 'resultado') {
    const leido = leidoEn(estado);
    const buscado = Object.entries(prueba.busca).map(([registro, valor]) => `${registro} = ${valor}`);
    return {
      id,
      padre: null,
      nombre: 'El resultado',
      valor: Object.keys(prueba.busca)
        .map((registro) => `${registro} = ${leido[registro] ?? '?'}`)
        .join(', '),
      explicacion: `Lo que ha leído cada hilo. Se busca ${enLista(buscado)}.`,
      partes: [],
      relaciones: [
        { tipo: 'necesita', hacia: 'fila', explicacion: 'Cada valor sale del lugar que ocupa la lectura.' },
      ],
    };
  }
  const [, numero, resto] = /^hilo-(\d)(?:\/(.+))?$/u.exec(id) ?? [];
  if (numero === undefined) return null;
  if (resto === undefined) return examinarHilo(estado, Number(numero));
  const barrera = prueba.hilos[Number(numero)]?.barrera ?? null;
  if (resto === 'barrera' && barrera !== null)
    return {
      id,
      padre: `hilo-${numero}`,
      nombre: `Barrera del hilo ${numero}`,
      valor: barrera,
      explicacion: BARRERA[barrera],
      termino: 'barrera-de-memoria',
      partes: [],
      relaciones: [],
    };
  const deAcceso = `${numero}.${/^acceso-(\d)$/u.exec(resto)?.[1] ?? ''}`;
  const acceso = accesoDe(prueba, deAcceso);
  return acceso === undefined ? null : examinarAcceso(estado, deAcceso, acceso);
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-pruebas-de-tornasol',
  iniciar: ({ prueba, modelo, barreras }) => ({
    prueba: conBarreras(PRUEBAS[prueba], barreras),
    modelo,
    fila: [],
  }),
  reducir,
  siguiente: (estado) => {
    const { prueba, modelo, fila } = estado;
    const buscado = haciaLoBuscado(prueba, modelo, fila)?.[fila.length];
    return buscado === undefined ? (alternativas(estado)[0] ?? null) : { pon: buscado };
  },
  alternativas,
  describir: ({ pon }, { prueba }) => {
    const acceso = accesoDe(prueba, pon);
    if (acceso === undefined) return 'Poner un acceso que no existe';
    return `Poner ${texto(acceso)}, del hilo ${pon.split('.')[0] ?? ''}`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'puesto': {
        const adelanto =
          suceso.adelanta.length === 0
            ? ''
            : ` Se adelanta a ${enLista(suceso.adelanta)}, que va antes en su programa.`;
        const lectura = suceso.lee === null ? '' : ` ${DE_DONDE(suceso.lee.valor, suceso.lee.propia)}`;
        return {
          texto: `${suceso.texto} ocupa el lugar ${suceso.lugar} de la fila.${adelanto}${lectura}`,
          categoria: 'ilustracion',
          piezas: [pieza(suceso.id), 'fila', ...(suceso.lee === null ? [] : ['resultado'])],
        };
      }
      case 'atado':
        return {
          texto: `${suceso.texto} no se puede poner todavía: tiene que ir detrás de ${enLista(suceso.a)}.`,
        };
      case 'ya-puesto':
        return { texto: `${suceso.texto} ya está en la fila.` };
      case 'no-existe':
        return {
          texto: `Ningún hilo tiene un acceso ${suceso.id === '' ? 'sin número' : `\`${suceso.id}\``}.`,
        };
    }
  },
  piezas: ({ prueba }) => [...prueba.hilos.map((_, h) => `hilo-${h}`), 'fila', 'resultado'],
  examinar,
  invariantes: [
    {
      nombre: 'cada acceso va en la fila detrás de todos aquellos a los que está atado',
      seCumple: ({ prueba, modelo, fila }) =>
        fila.every((id, lugar) =>
          atadosA(prueba, modelo, id).every((otro) => fila.slice(0, lugar).includes(otro)),
        ),
    },
    {
      nombre: 'en x86 las escrituras de un hilo entran en la fila en el orden de su programa',
      seCumple: ({ prueba, modelo, fila }) =>
        modelo === 'debil' ||
        prueba.hilos.every((_, h) => {
          const suyas = fila.filter(
            (id) => id.startsWith(`${h}.`) && accesoDe(prueba, id)?.clase === 'escribe',
          );
          return suyas.every((id, i) => i === 0 || id > (suyas[i - 1] ?? ''));
        }),
    },
  ],
};

const haSalido = ({ estado }: Final<Estado>): boolean =>
  Object.entries(leidoEn(estado)).every(([registro, valor]) => estado.prueba.busca[registro] === valor);
const enCuantas = (finales: Finales<Estado>): number => finales.filter(haSalido).length;

type Prediccion = NonNullable<Escenario<Configuracion, Estado, Accion>['prediccion']>;

/** La misma pregunta para todas las pruebas: si el resultado puede salir. La contestan todas las filas posibles. */
const puedeSalir = (pregunta: string, porQue: string): Prediccion => ({
  pregunta,
  opciones: ['No, en ninguna fila', 'Sí, en alguna'],
  segun: 'todas-las-historias',
  correcta: (finales) => (enCuantas(finales) > 0 ? 1 : 0),
  explicacion: (finales) =>
    `El resultado sale en ${enCuantas(finales)} de las ${finales.length} filas que deja formar el modelo. ${porQue}`,
});

const SIN = [null, null, null, null] as const;

export const mesaDeTornasol: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-pruebas-de-tornasol',
    titulo: 'Seis pruebas de tornasol y tres modelos',
    resumen: 'Coloca en una fila los accesos de cada hilo y mira qué lee cada uno.',
    representa: [
      'Una ejecución como una sola fila con los accesos de todos los hilos.',
      'Qué parejas de un hilo respeta cada modelo: todas en consistencia secuencial, todas menos escritura y lectura en x86, y solo las de la misma dirección o atadas por una barrera en RISC-V.',
      'Cada lectura da la última escritura a su variable entre las que van delante en la fila y las que su propio hilo ya había hecho.',
    ],
    omite: [
      'Las dependencias, que en RISC-V y en Arm también atan. Aquí ninguna dirección ni ningún valor sale de una lectura anterior.',
      'Las máquinas en las que una escritura llega a unos núcleos antes que a otros, como las Power de IBM. En ellas no hay una sola fila.',
      'Cuántas veces sale cada resultado. El instrumento dice si puede salir.',
    ],
    fuentes: [
      {
        recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed',
        lugar: '§3.5, tabla 3.4; §4.3, tabla 4.4; §5.2',
      },
      { recurso: 'riscv-2026-isa-spec', lugar: '§3.1.1, pp. 48-52' },
      { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.2 y §11.2.3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-ceros',
      titulo: 'Las dos banderas',
      invitacion:
        'Busca una fila en la que los dos hilos lean 0. Después inténtalo con consistencia secuencial.',
      configuracion: { prueba: 'dos-ceros', modelo: 'tso', barreras: SIN },
      comparar: {
        rotulos: ['x86', 'Consistencia secuencial'],
        configuracion: { prueba: 'dos-ceros', modelo: 'sc', barreras: SIN },
      },
      horizonte: 4,
      fotogramas: [0, 1, 2, 4],
    },
    {
      id: 'dos-ceros-con-barreras',
      titulo: 'Las dos banderas, con barreras',
      invitacion:
        'Cada hilo tiene ahora una barrera completa entre su escritura y su lectura. Busca otra vez los dos ceros.',
      configuracion: { prueba: 'dos-ceros', modelo: 'debil', barreras: ['completa', 'completa'] },
      horizonte: 4,
      fotogramas: [0, 2, 4],
      prediccion: puedeSalir(
        '¿Pueden leer los dos un 0 en RISC-V con una barrera completa en cada hilo?',
        'La barrera ata la lectura a la escritura que va antes, así que las filas son las mismas que con consistencia secuencial.',
      ),
    },
    {
      id: 'una-sola-barrera',
      titulo: 'Una barrera en un hilo y nada en el otro',
      invitacion: 'El hilo 0 tiene barrera y el 1 no. Busca los dos ceros.',
      configuracion: { prueba: 'dos-ceros', modelo: 'tso', barreras: ['completa', null] },
      horizonte: 4,
      fotogramas: [0, 1, 4],
      prediccion: puedeSalir(
        '¿Pueden salir en x86 los dos ceros si solo tiene barrera uno de los hilos?',
        'La lectura del hilo que no tiene barrera se puede adelantar a todo lo demás.',
      ),
    },
    {
      id: 'aviso',
      titulo: 'Un dato y su aviso',
      invitacion:
        'El hilo 0 deja un dato en `x` y avisa en `y`. Busca una fila en la que el hilo 1 vea el aviso y no el dato.',
      configuracion: { prueba: 'aviso', modelo: 'debil', barreras: SIN },
      comparar: {
        rotulos: ['RISC-V', 'x86'],
        configuracion: { prueba: 'aviso', modelo: 'tso', barreras: SIN },
      },
      horizonte: 4,
      fotogramas: [0, 1, 2, 4],
      prediccion: {
        pregunta:
          'RISC-V deja poner estos cuatro accesos en cualquier orden. ¿En cuántas de las filas ve el hilo 1 el aviso y no el dato?',
        opciones: ['En una', 'En una de cada cuatro', 'En la mitad', 'En casi todas'],
        segun: 'todas-las-historias',
        correcta: (finales) => {
          const parte = enCuantas(finales) / finales.length;
          if (enCuantas(finales) === 1) return 0;
          return parte < 0.4 ? 1 : parte < 0.6 ? 2 : 3;
        },
        explicacion: (finales) =>
          `En ${enCuantas(finales)} de ${finales.length}. Hacen falta dos cosas a la vez: que \`y = 1\` vaya delante de \`r1 = y\` y que \`r2 = x\` vaya delante de \`x = 1\`. Cada una se cumple en la mitad de las filas.`,
      },
    },
    {
      id: 'aviso-con-barreras',
      titulo: 'El aviso, con las barreras justas',
      invitacion:
        'El que avisa ata sus escrituras y el que mira ata sus lecturas. Comprueba que ya no se puede ver el aviso sin el dato.',
      configuracion: { prueba: 'aviso', modelo: 'debil', barreras: ['escrituras', 'lecturas'] },
      comparar: {
        rotulos: ['Barrera en los dos', 'Solo en quien avisa'],
        configuracion: { prueba: 'aviso', modelo: 'debil', barreras: ['escrituras', null] },
      },
      horizonte: 4,
      fotogramas: [0, 2, 4],
    },
    {
      id: 'cada-uno-la-suya',
      titulo: 'Cada hilo ve antes la suya',
      invitacion:
        'Cada hilo lee lo que acaba de escribir y luego la variable del otro. Busca que los dos vean la suya y ninguno la del otro.',
      configuracion: { prueba: 'cada-uno-la-suya', modelo: 'tso', barreras: SIN },
      horizonte: 6,
      fotogramas: [0, 1, 2, 4, 6],
      prediccion: puedeSalir(
        '¿Puede cada hilo ver su propia escritura y no la del otro?',
        'La lectura propia toma el valor del búfer, así que no espera a que la escritura entre en la fila.',
      ),
    },
    {
      id: 'del-futuro',
      titulo: 'Leer lo que aún no se ha escrito',
      invitacion:
        'Cada hilo lee primero y escribe después. Busca que los dos lean el 1 que el otro escribe al final.',
      configuracion: { prueba: 'del-futuro', modelo: 'debil', barreras: SIN },
      comparar: {
        rotulos: ['RISC-V', 'x86'],
        configuracion: { prueba: 'del-futuro', modelo: 'tso', barreras: SIN },
      },
      horizonte: 4,
      fotogramas: [0, 1, 2, 4],
    },
    {
      id: 'cuatro',
      titulo: 'Dos que escriben y dos que miran',
      invitacion:
        'Los hilos 2 y 3 miran las dos variables en distinto orden. Busca que cada uno crea que una escritura distinta fue la primera.',
      configuracion: { prueba: 'cuatro', modelo: 'tso', barreras: SIN },
      comparar: {
        rotulos: ['x86', 'RISC-V'],
        configuracion: { prueba: 'cuatro', modelo: 'debil', barreras: SIN },
      },
      horizonte: 6,
      fotogramas: [0, 3, 6],
      prediccion: puedeSalir(
        '¿Pueden no ponerse de acuerdo en x86 los dos que miran?',
        'Las escrituras entran en una sola fila, y en x86 cada hilo hace sus lecturas por orden.',
      ),
    },
    {
      id: 'misma-direccion',
      titulo: 'Dos lecturas de la misma variable',
      invitacion:
        'El hilo 1 lee `x` dos veces. Busca que la primera dé 1 y la segunda 0, con el modelo que más cosas permite.',
      configuracion: { prueba: 'misma-direccion', modelo: 'debil', barreras: SIN },
      horizonte: 3,
      fotogramas: [0, 1, 3],
      prediccion: puedeSalir(
        '¿Puede una variable volver a su valor anterior a ojos de un hilo?',
        'Eso es lo que asegura la coherencia, y ningún modelo de los tres la deja a un lado.',
      ),
    },
  ],
};

export default registrar(mesaDeTornasol);
