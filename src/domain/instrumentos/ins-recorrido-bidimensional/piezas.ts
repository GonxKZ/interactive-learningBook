import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  caminoDeFila,
  columnasDe,
  cuantas,
  esLaDelDato,
  fisicaDe,
  lineaDelAnfitrion,
  loQueToca,
  marcoDe,
  sinGuardarNada,
} from './estado.ts';
import type { Celda, Estado } from './estado.ts';
import { deQueEsLaFila, idDeFila, idDelHipervisor, idDelInvitado } from './narracion.ts';

const filas = ({ invitado }: Estado): readonly number[] =>
  Array.from({ length: invitado + 1 }, (_, fila) => fila);

export const piezas = (estado: Estado): readonly string[] => [
  'direccion',
  ...filas(estado).map((fila) => idDeFila(fila)),
  'guardado',
  'cuenta',
];

const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

const DE_LA_CELDA: Readonly<Record<Celda, string>> = {
  pendiente: 'sin leer',
  leida: 'leída',
  ahorrada: 'no hace falta',
};

/** ¿Se sabe ya en qué página «física» está lo que busca esta fila? Lo dice la tabla de la fila de antes. */
const seSabeLaFisica = ({ celdas }: Estado, fila: number): boolean =>
  fila === 0 || celdas[fila - 1]?.at(-1) !== 'pendiente';

/** ¿Han acabado ya las tablas del hipervisor en esta fila? */
const seSabeElMarco = ({ celdas, anfitrion }: Estado, fila: number): boolean =>
  celdas[fila]?.slice(0, anfitrion).every((celda) => celda !== 'pendiente') ?? false;

function examinarFila(estado: Estado, id: string, fila: number): PiezaViva {
  const columnas = estado.celdas[fila] ?? [];
  const fisica = fisicaDe(estado, caminoDeFila(estado, fila));
  const nombre = conMayuscula(deQueEsLaFila(estado.invitado, fila));
  const sabida = seSabeLaFisica(estado, fila);
  const valor = ((): string => {
    if (columnas.every((celda) => celda === 'ahorrada') && !esLaDelDato(estado, fila)) return 'no hace falta';
    if (!sabida) return 'todavía no se sabe dónde está';
    if (!seSabeElMarco(estado, fila)) return `página «física» ${fisica}`;
    return estado.anfitrion === 0
      ? `página ${fisica}`
      : `página «física» ${fisica}, marco ${marcoDe(fisica)}`;
  })();
  return {
    id,
    padre: null,
    nombre,
    valor,
    explicacion: esLaDelDato(estado, fila)
      ? 'Lo que se quería leer. Su dirección «física» se traduce como las demás, y por eso esta fila cuesta aunque no tenga tabla del invitado.'
      : 'El invitado dice en qué página «física» está. Para leerla hay que averiguar antes el marco, bajando por las tablas del hipervisor.',
    partes: columnas.map((_, columna) =>
      columna < estado.anfitrion ? idDelHipervisor(fila, columna) : idDelInvitado(fila),
    ),
    relaciones: [],
    termino: 'recorrido-de-tablas',
  };
}

function examinarCelda(estado: Estado, id: string, fila: number, columna: number): PiezaViva | null {
  const celda = estado.celdas[fila]?.[columna];
  if (celda === undefined) return null;
  const padre = idDeFila(fila);
  if (columna < estado.anfitrion) {
    const fisica = fisicaDe(estado, caminoDeFila(estado, fila));
    const linea = lineaDelAnfitrion(fisica, columna, estado.anfitrion);
    const ultima = columna === estado.anfitrion - 1;
    return {
      id,
      padre,
      nombre: `Tabla ${columna + 1} del hipervisor`,
      valor: celda === 'leida' ? `leída, línea ${linea}` : DE_LA_CELDA[celda],
      explicacion: ultima
        ? 'La última. Dice en qué marco de la máquina está la página «física».'
        : 'Dice dónde está la tabla siguiente del hipervisor. Estas direcciones son de máquina y no hay que traducirlas.',
      partes: [],
      relaciones:
        columna + 1 < columnasDe(estado, fila)
          ? [
              {
                tipo: 'alimenta',
                hacia: ultima ? idDelInvitado(fila) : idDelHipervisor(fila, columna + 1),
                explicacion: ultima
                  ? 'Con el marco ya se puede leer la tabla del invitado.'
                  : 'Le dice en qué marco está.',
              },
            ]
          : [],
    };
  }
  const siguiente = caminoDeFila(estado, fila + 1);
  return {
    id,
    padre,
    nombre: 'La entrada del invitado',
    valor:
      celda === 'leida' ? `leída, da la página «física» ${fisicaDe(estado, siguiente)}` : DE_LA_CELDA[celda],
    explicacion: `La lectura que quería hacer el invitado, en la línea ${siguiente.at(-1) ?? 0} de su tabla. Las que hay antes en la fila son para poder hacer esta.`,
    partes: [],
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: idDeFila(fila + 1),
        explicacion: 'Da otra dirección «física», que hay que volver a traducir.',
      },
    ],
  };
}

function examinarGuardado(estado: Estado, id: string): PiezaViva | null {
  const { guarda, fisicas, tablas } = estado;
  switch (id) {
    case 'guardado':
      return {
        id,
        padre: null,
        nombre: 'Lo que recuerda el procesador',
        valor:
          guarda.fisicas || guarda.tablas
            ? `${fisicas.length + tablas.length} cosas guardadas`
            : 'no guarda nada',
        explicacion:
          'Sirve para la página siguiente. La traducción completa no está aquí. Esa va a la TLB, y si acierta no se recorre nada.',
        partes: ['guardado/fisicas', 'guardado/tablas'],
        relaciones: [],
      };
    case 'guardado/fisicas':
      return {
        id,
        padre: 'guardado',
        nombre: 'De «física» a marco',
        valor: guarda.fisicas ? listar(fisicas, (fisica) => `${fisica} en ${marcoDe(fisica)}`) : 'apagado',
        explicacion: 'Cada acierto se salta todas las tablas del hipervisor de una fila.',
        partes: [],
        relaciones: [],
      };
    case 'guardado/tablas':
      return {
        id,
        padre: 'guardado',
        nombre: 'Dónde están las tablas del invitado',
        valor: guarda.tablas
          ? listar(tablas, (camino) => `líneas ${camino.replaceAll('/', ', ')}`)
          : 'apagado',
        explicacion:
          'Cada una dice en qué página «física» está la tabla a la que se llega por esas líneas. Con la de más abajo que coincida se saltan las filas de antes.',
        partes: [],
        relaciones: [],
      };
    default:
      return null;
  }
}

const listar = <Cosa>(cosas: readonly Cosa[], decir: (cosa: Cosa) => string): string =>
  cosas.length === 0 ? 'nada todavía' : cosas.map((cosa) => decir(cosa)).join('; ');

function examinarCuenta(estado: Estado, id: string): PiezaViva | null {
  const esta = estado.lecturas.at(-1) ?? 0;
  const todas = estado.lecturas.reduce((suma, una) => suma + una, 0);
  switch (id) {
    case 'cuenta':
      return {
        id,
        padre: null,
        nombre: 'Lecturas de tablas',
        valor: `${esta} de ${sinGuardarNada(estado)}`,
        explicacion:
          'Las de esta página, y las que harían falta si el procesador no recordara nada. La del propio dato no se cuenta.',
        partes: ['cuenta/esta', 'cuenta/todas'],
        relaciones: [],
      };
    case 'cuenta/esta':
      return {
        id,
        padre: 'cuenta',
        nombre: 'En esta página',
        valor: `${esta} leídas y ${cuantas(estado, 'ahorrada')} ahorradas`,
        explicacion:
          'Las ahorradas son las que no se han tenido que hacer porque el resultado estaba guardado.',
        partes: [],
        relaciones: [],
      };
    case 'cuenta/todas':
      return {
        id,
        padre: 'cuenta',
        nombre: 'En todas las páginas',
        valor: `${todas} en ${estado.lecturas.length === 1 ? '1 página' : `${estado.lecturas.length} páginas`}`,
        explicacion: 'Desde el principio, contando la página que se está traduciendo.',
        partes: [],
        relaciones: [],
      };
    default:
      return null;
  }
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'direccion') {
    const camino = estado.paginas[estado.cual] ?? [];
    return {
      id,
      padre: null,
      nombre: 'La página que se traduce',
      valor: `página ${estado.cual + 1} de ${estado.paginas.length}, líneas ${camino.join(', ')}`,
      explicacion:
        loQueToca(estado) === null
          ? 'Ya está traducida. Su traducción completa iría a la TLB.'
          : 'Las líneas que hay que tomar en cada tabla del invitado, sacadas de la dirección virtual.',
      partes: [],
      relaciones: [
        {
          tipo: 'controla',
          hacia: idDeFila(0),
          explicacion: 'Dice qué línea se lee en cada tabla del invitado.',
        },
      ],
      termino: 'direccion-virtual',
    };
  }
  if (id.startsWith('guardado')) return examinarGuardado(estado, id);
  if (id.startsWith('cuenta')) return examinarCuenta(estado, id);
  for (const fila of filas(estado)) {
    if (id === idDeFila(fila)) return examinarFila(estado, id, fila);
    if (id === idDelInvitado(fila)) return examinarCelda(estado, id, fila, estado.anfitrion);
    for (let nivel = 0; nivel < estado.anfitrion; nivel += 1)
      if (id === idDelHipervisor(fila, nivel)) return examinarCelda(estado, id, fila, nivel);
  }
  return null;
}
