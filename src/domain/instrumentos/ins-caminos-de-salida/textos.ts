/** Lo que se lee en cada llamada, en cada limpieza y al salir. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Llamada, Recurso, Suceso, Version } from './estado.ts';
import { consigue, llamadaDe, porDevolver } from './programa.ts';

export const NOMBRE_DE_VERSION: Readonly<Record<Version, string>> = {
  goto: 'Con etiquetas',
  returns: 'Con un `return` en cada sitio',
  objetos: 'Con objetos',
};

export const idDeRenglon = (id: string): IdPieza => `funcion/${id}`;

const VA_BIEN: Readonly<Record<Llamada, string>> = {
  cerrojo: 'El cerrojo está echado.',
  bufer: 'Ya hay búfer.',
  archivo: 'El archivo está abierto.',
  avisar: '`avisar` vuelve sin problemas.',
  escribir: 'Se han escrito todos los bytes.',
  sincronizar: 'Los datos están en el disco.',
};

const VA_MAL: Readonly<Record<Llamada, string>> = {
  cerrojo: 'No se ha podido echar el cerrojo.',
  bufer: 'No hay memoria para el búfer.',
  archivo: 'El archivo no se abre.',
  avisar: '`avisar` lanza una excepción.',
  escribir: 'No se han escrito todos los bytes.',
  sincronizar: '`fsync` falla, y los datos quizá no estén en el disco.',
};

const DEVOLVER: Readonly<Record<Recurso, string>> = {
  archivo: 'Se cierra el archivo.',
  bufer: 'Se devuelve la memoria del búfer.',
  cerrojo: 'Se abre el cerrojo.',
};

const QUEDA: Readonly<Record<Recurso, string>> = {
  cerrojo: 'el cerrojo echado',
  bufer: 'el búfer sin devolver',
  archivo: 'el archivo abierto',
};

const ETIQUETA: Readonly<Partial<Record<Llamada, string>>> = {
  bufer: 'abrir',
  archivo: 'liberar',
  escribir: 'cerrar',
  sincronizar: 'cerrar',
};

export const enLista = (textos: readonly string[]): string =>
  textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join(', ')} y ${textos.at(-1) ?? ''}`;

export const queQueda = (cuales: readonly Recurso[]): string => enLista(cuales.map((cual) => QUEDA[cual]));

function porDondeSale(cual: Llamada, version: Version, tiene: readonly Recurso[]): string {
  const nada = tiene.length === 0;
  switch (version) {
    case 'objetos':
      return nada
        ? ' No hay nada que devolver.'
        : ' Al salir se destruyen los objetos que ya existían, el último el primero.';
    case 'goto':
      if (cual === 'avisar') return ' La función se abandona ahí mismo, sin pasar por ninguna etiqueta.';
      return nada ? ' Sale sin nada que devolver.' : ` Salta a \`${ETIQUETA[cual] ?? ''}\`.`;
    case 'returns':
      return cual === 'avisar' ? ' La función se abandona ahí mismo.' : ' Sale con un `return`.';
  }
}

export function describirAccion(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'llamar') {
    const cual = llamadaDe(estado);
    if (cual === null) return 'No queda nada que llamar';
    const texto = (accion.va === 'bien' ? VA_BIEN : VA_MAL)[cual];
    // «No hay memoria», «El cerrojo está echado»: sin el punto y sin lo que venga detrás de la coma.
    return texto.replace(/[,.].*$/u, '');
  }
  if (accion.tipo === 'devolver') {
    const [cual] = porDevolver(estado);
    return cual === undefined ? 'No queda nada que devolver' : DEVOLVER[cual].slice(0, -1);
  }
  return 'Se vuelve a quien llamó';
}

const DESTRUCTOR: Readonly<Record<Recurso, string>> = {
  archivo: 'El destructor de `fd` cierra el archivo.',
  bufer: 'El destructor de `bufer` devuelve la memoria.',
  cerrojo: 'El destructor de `g` abre el cerrojo.',
};

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'llamada': {
      const { cual, version, va, tiene, ultima } = suceso;
      const suyo = consigue(cual);
      return {
        texto:
          va === 'mal'
            ? `${VA_MAL[cual]}${porDondeSale(cual, version, tiene)}`
            : `${VA_BIEN[cual]}${ultima ? ' Queda devolverlo todo.' : ''}`,
        ...(cual === 'avisar' && va === 'mal' ? { categoria: 'norma' as const } : {}),
        piezas: ['funcion', idDeRenglon(cual), ...(va === 'bien' && suyo !== null ? [suyo] : [])],
      };
    }
    case 'devuelto':
      return {
        texto: suceso.version === 'objetos' ? DESTRUCTOR[suceso.cual] : DEVOLVER[suceso.cual],
        piezas: ['funcion', idDeRenglon(`devolver-${suceso.cual}`), suceso.cual],
      };
    case 'salida':
      return {
        texto:
          suceso.quedan.length === 0
            ? 'La función ha acabado, y no queda nada por devolver.'
            : `La función ha acabado y se deja ${queQueda(suceso.quedan)}.`,
        piezas: ['funcion', ...suceso.quedan],
      };
    case 'no-procede':
      return { texto: suceso.motivo };
  }
}
