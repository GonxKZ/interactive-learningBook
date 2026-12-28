/** Todo lo que se puede señalar en el instrumento, y qué contesta cada cosa. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Acceso, Estado } from './estado.ts';
import { enQueCae, idDeHueco, idDeTabla, idDeZona, idEnLaTabla } from './identificadores.ts';
import {
  KIB,
  LINEAS,
  MEMORIA,
  PAGINA,
  SISTEMA,
  TRAMOS,
  cabe,
  cuentas,
  huecos,
  tramosDe,
  trozosDe,
} from './reparto.ts';
import type { Esquema, NombreDeTramo, Programa, Tramo, Zona } from './reparto.ts';
import { cuantos, deTramo, enMayuscula, kib, libres, permisos, tramo } from './textos.ts';

const deHasta = (base: number, tamano: number): string =>
  `de ${numeroEscrito(base / KIB)} a ${kib(base + tamano)}`;

const zonasDe = ({ zonas }: Estado, programa: string): readonly Zona[] =>
  zonas.filter((zona) => zona.programa === programa);

type Pieza = Omit<PiezaViva, 'partes' | 'relaciones'> & Partial<Pick<PiezaViva, 'partes' | 'relaciones'>>;

const pieza = ({ partes = [], relaciones = [], ...resto }: Pieza): PiezaViva => ({
  ...resto,
  partes,
  relaciones,
});

// — Los programas y lo que ven ————————————————————————————————————————————————

function comoEsta(estado: Estado, programa: Programa): string {
  const { esquema, tarea, rechazados, zonas } = estado;
  const { id } = programa;
  if (tarea?.tipo === 'cargar' && tarea.programa === id) return 'Cargándose';
  if (zonasDe(estado, id).length > 0) return 'En la memoria';
  const sigueFuera = rechazados.includes(id) && !cabe(zonas, trozosDe(esquema, programa));
  return sigueFuera ? 'No cabe' : 'Sin cargar';
}

const loQueUsa = ({ codigo, monton, pila }: Programa): number => (codigo + monton + pila) * KIB;

function examinarPrograma(estado: Estado, programa: Programa): PiezaViva {
  const { id } = programa;
  const cargado = zonasDe(estado, id).length > 0;
  return pieza({
    id,
    padre: null,
    nombre: `El ${id}`,
    valor: comoEsta(estado, programa),
    explicacion:
      'Está escrito como si la memoria fuera suya y empezara en cero. No sabe en qué parte de la RAM lo han puesto, ni tiene manera de preguntarlo.',
    cifras: [{ nombre: 'Lo que usa', valor: kib(loQueUsa(programa)), categoria: 'ilustracion' }],
    partes: TRAMOS.map((nombre) => `${id}/ve-${nombre}`),
    relaciones: cargado
      ? [
          {
            tipo: 'necesita',
            hacia: idDeTabla(id),
            explicacion:
              'Sin esos números, el procesador no sabría adónde llevar ninguna de sus direcciones.',
          },
        ]
      : [],
  });
}

const PARA_QUE: Readonly<Record<NombreDeTramo, string>> = {
  codigo: 'Las instrucciones del programa. Empiezan en la dirección 0 y no cambian de tamaño.',
  monton: 'La memoria que el programa pide mientras corre. Crece hacia arriba.',
  pila: 'Los marcos de llamada de las funciones. Cuelga del final del espacio y crece hacia abajo.',
};

function examinarLoQueVe(programa: Programa, { nombre, desde, tamano }: Tramo): PiezaViva {
  return pieza({
    id: `${programa.id}/ve-${nombre}`,
    padre: programa.id,
    nombre: `${enMayuscula(tramo(nombre))} que ve el ${programa.id}`,
    valor: `de ${numeroEscrito(desde)} a ${numeroEscrito(desde + tamano - 1)}`,
    explicacion: PARA_QUE[nombre],
    cifras: [{ nombre: 'Tamaño', valor: kib(tamano), categoria: 'ilustracion' }],
  });
}

// — Lo que guarda el sistema operativo de cada uno ——————————————————————————————

const TABLA = {
  entero: (id: string) => ({
    nombre: `La base y el límite del ${id}`,
    explicacion:
      'Dos números por programa. El sistema operativo los carga en el procesador cada vez que le da el turno, y el programa no puede cambiarlos.',
  }),
  segmentos: (id: string) => ({
    nombre: `Los segmentos del ${id}`,
    explicacion:
      'Una base, un límite y unos permisos por cada trozo. Lo que queda entre el montón y la pila no aparece, así que no gasta RAM.',
  }),
  paginas: (id: string) => ({
    nombre: `La tabla de páginas del ${id}`,
    explicacion:
      'Una línea por cada página del espacio, esté o no en la RAM. La posición en la tabla es el número de página, y por eso no hace falta apuntarlo.',
  }),
} as const;

function partesDeLaTabla({ esquema }: Estado, id: string): readonly string[] {
  switch (esquema) {
    case 'entero':
      return [idEnLaTabla(id, 'base'), idEnLaTabla(id, 'limite')];
    case 'segmentos':
      return TRAMOS.map((nombre) => idEnLaTabla(id, nombre));
    case 'paginas':
      return Array.from({ length: LINEAS }, (_, pagina) => idEnLaTabla(id, pagina));
  }
}

function examinarTabla(estado: Estado, id: string): PiezaViva | null {
  const zonas = zonasDe(estado, id);
  if (zonas.length === 0) return null;
  const { nombre, explicacion } = TABLA[estado.esquema](id);
  const valor =
    estado.esquema === 'paginas'
      ? `${cuantos(zonas.length, 'línea ocupada', 'líneas ocupadas')} de ${LINEAS}`
      : cuantos(zonas.length, 'pareja de números', 'parejas de números');
  return pieza({
    id: idDeTabla(id),
    padre: null,
    nombre,
    valor,
    explicacion,
    partes: partesDeLaTabla(estado, id),
    relaciones: [
      {
        tipo: 'describe',
        hacia: id,
        explicacion: 'Dice dónde está en la RAM cada parte de lo que el programa ve.',
      },
    ],
  });
}

const apuntaA = (zona: Zona, explicacion: string): RelacionViva => ({
  tipo: 'apunta',
  hacia: idDeZona(zona),
  explicacion,
});

function examinarParteDeLaTabla(estado: Estado, id: string, parte: string): PiezaViva | null {
  const zonas = zonasDe(estado, id);
  const [primera] = zonas;
  if (primera === undefined || !partesDeLaTabla(estado, id).includes(idEnLaTabla(id, parte))) return null;
  const comun = { id: idEnLaTabla(id, parte), padre: idDeTabla(id) };
  if (parte === 'base') {
    return pieza({
      ...comun,
      nombre: `Base del ${id}`,
      valor: numeroEscrito(primera.base),
      explicacion:
        'Lo que se suma a cada dirección del programa. Si el programa se muda, solo cambia este número.',
      relaciones: [apuntaA(primera, 'Es la dirección física de su primer byte.')],
    });
  }
  if (parte === 'limite') {
    return pieza({
      ...comun,
      nombre: `Límite del ${id}`,
      valor: estado.conLimite ? numeroEscrito(primera.tamano) : 'Sin comprobar',
      explicacion: estado.conLimite
        ? 'La primera dirección que ya no es suya. Se compara antes de sumar.'
        : 'En esta máquina nadie lo mira, así que una dirección demasiado grande también se suma.',
      relaciones: [
        { tipo: 'protege', hacia: 'ram', explicacion: 'Es lo que separa a este programa del siguiente.' },
      ],
    });
  }
  const pagina = Number(/^linea-(\d+)$/u.exec(parte)?.[1]);
  const zona = zonas.find((otra) => otra.tramo === parte || otra.pagina === pagina);
  if (Number.isNaN(pagina)) {
    return pieza({
      ...comun,
      nombre: `Segmento ${parte === 'pila' ? 'de la pila' : parte === 'monton' ? 'del montón' : 'del código'} del ${id}`,
      valor:
        zona === undefined
          ? 'Aún sin sitio'
          : `base ${numeroEscrito(zona.base)}, límite ${numeroEscrito(zona.tamano)}`,
      explicacion:
        parte === 'pila'
          ? 'La pila crece hacia abajo, así que el límite se mide desde su final.'
          : 'Su base, su límite y sus permisos no dependen de los otros segmentos.',
      relaciones: zona === undefined ? [] : [apuntaA(zona, 'Dice dónde empieza este segmento en la RAM.')],
    });
  }
  const principio = pagina * PAGINA;
  return pieza({
    ...comun,
    nombre: `Línea ${pagina} de la tabla del ${id}`,
    valor:
      zona === undefined || zona.tramo === 'espacio'
        ? 'Vacía'
        : `marco ${numeroEscrito(zona.base / PAGINA)}, ${permisos(zona.tramo)}`,
    explicacion:
      zona === undefined
        ? `El programa no usa las direcciones de ${numeroEscrito(principio)} a ${numeroEscrito(principio + PAGINA - 1)}. Si toca una, el procesador lanza una excepción.`
        : `Las direcciones de ${numeroEscrito(principio)} a ${numeroEscrito(principio + PAGINA - 1)} están en ese marco, en el mismo orden.`,
    relaciones:
      zona === undefined ? [] : [apuntaA(zona, 'Guarda el número del marco en el que está la página.')],
  });
}

// — La RAM —————————————————————————————————————————————————————————————————

function examinarRam(estado: Estado): PiezaViva {
  const { zonas } = estado;
  const { libre, mayorHueco, huecos: cuantosHuecos, sinUsar } = cuentas(zonas);
  const partes = [
    { base: 0, id: 'sistema' },
    ...zonas.map((zona) => ({ base: zona.base, id: idDeZona(zona) })),
    ...huecos(zonas).map((hueco) => ({ base: hueco.base, id: idDeHueco(hueco) })),
  ];
  return pieza({
    id: 'ram',
    padre: null,
    nombre: 'La RAM',
    valor: libres(libre),
    explicacion: 'Hay una sola para todos. Sus direcciones son las físicas, las que llegan a los chips.',
    cifras: [
      { nombre: 'Memoria entera', valor: kib(MEMORIA), categoria: 'ilustracion' },
      { nombre: 'Huecos', valor: numeroEscrito(cuantosHuecos), categoria: 'ilustracion' },
      { nombre: 'Hueco más grande', valor: kib(mayorHueco), categoria: 'ilustracion' },
      { nombre: 'Reservado y sin usar', valor: kib(sinUsar), categoria: 'ilustracion' },
      { nombre: 'Copiado para mover cosas', valor: kib(estado.copiados), categoria: 'ilustracion' },
    ],
    partes: partes.toSorted((una, otra) => una.base - otra.base).map(({ id }) => id),
  });
}

function examinarZona(zona: Zona): PiezaViva {
  const { programa, tramo: nombre, pagina, base, tamano, usados } = zona;
  const sobra = tamano - usados;
  const comun = { id: idDeZona(zona), padre: 'ram' };
  const cifras = [{ nombre: 'Sin usar', valor: kib(sobra), categoria: 'ilustracion' }] as const;
  const relaciones: readonly RelacionViva[] = [
    { tipo: 'alimenta', hacia: programa, explicacion: 'Sus bytes son los que lee y escribe el programa.' },
  ];
  if (pagina !== null) {
    return pieza({
      ...comun,
      nombre: `Página ${pagina} del ${programa}`,
      valor: `marco ${numeroEscrito(base / PAGINA)}`,
      explicacion:
        sobra === 0
          ? `Es una parte ${deTramo(nombre)} y llena su marco.`
          : `Es una parte ${deTramo(nombre)} y no llena su marco, porque el tramo se acaba antes.`,
      cifras,
      relaciones,
    });
  }
  return pieza({
    ...comun,
    nombre: nombre === 'espacio' ? `Sitio del ${programa}` : `${enMayuscula(tramo(nombre))} del ${programa}`,
    valor: deHasta(base, tamano),
    explicacion:
      nombre === 'espacio'
        ? 'Lleva dentro el código, el montón y la pila, y también el hueco que hay entre ellos.'
        : 'Va seguido en la RAM, así que necesita un hueco en el que quepa de una pieza.',
    cifras,
    relaciones,
  });
}

function examinarHueco(estado: Estado, id: string): PiezaViva | null {
  const hueco = huecos(estado.zonas).find((uno) => idDeHueco(uno) === id);
  if (hueco === undefined) return null;
  return pieza({
    id,
    padre: 'ram',
    nombre: `Hueco en ${kib(hueco.base)}`,
    valor: kib(hueco.tamano),
    explicacion:
      estado.esquema === 'paginas'
        ? 'Son marcos libres. Da igual que no estén juntos, porque cada página se conforma con uno.'
        : 'No es de nadie. Solo sirve para algo que quepa entero.',
  });
}

// — El procesador ——————————————————————————————————————————————————————————————

function examinarMmu({ esquema, conLimite, acceso }: Estado): PiezaViva {
  const trabajo = {
    entero: conLimite ? 'Compara con el límite y suma la base' : 'Suma la base y no pregunta',
    segmentos: 'Elige un segmento, compara y suma',
    paginas: 'Busca la página en la tabla y cambia su número por el del marco',
  } as const;
  return pieza({
    id: 'mmu',
    padre: null,
    nombre: 'La MMU',
    ingles: 'memory management unit',
    valor: acceso === null ? 'Sin trabajo' : `Con una dirección del ${acceso.programa}`,
    explicacion: `${trabajo[esquema]}. Lo hace el procesador en cada acceso, sin que el programa lo pida ni lo note.`,
    relaciones: [
      ...(acceso === null
        ? []
        : ([
            {
              tipo: 'necesita',
              hacia: idDeTabla(acceso.programa),
              explicacion: 'Trabaja con los números del programa que tiene el turno.',
            },
          ] as const)),
      { tipo: 'traduce', hacia: 'ram', explicacion: 'Lo que sale de ella ya es una dirección física.' },
    ],
  });
}

function porDondeVa({ fase, fisica, fallo }: Acceso, esquema: Esquema): string {
  switch (fase) {
    case 'elegir':
      return 'Por traducir';
    case 'comprobar':
      return 'Por comprobar';
    case 'sumar':
      return esquema === 'paginas' ? 'Falta poner el marco' : 'Falta la suma';
    case 'hecho':
      return `Dirección física ${numeroEscrito(fisica ?? 0)}`;
    case 'excepcion':
      return fallo === 'fuera-de-la-ram' ? 'Sin respuesta' : 'Excepción';
  }
}

function examinarAcceso({ esquema, acceso, zonas }: Estado): PiezaViva | null {
  if (acceso === null) return null;
  const { programa, direccion, operacion, fisica, cae } = acceso;
  const llega = fisica === null ? null : enQueCae(zonas, fisica);
  return pieza({
    id: 'acceso',
    padre: null,
    nombre: 'El acceso',
    valor: porDondeVa(acceso, esquema),
    explicacion: `El ${programa} ha pedido ${operacion} en la dirección virtual ${numeroEscrito(direccion)}.`,
    cifras: [
      { nombre: 'Dirección virtual', valor: numeroEscrito(direccion), categoria: 'ilustracion' },
      ...(fisica === null
        ? []
        : ([
            { nombre: 'Dirección física', valor: numeroEscrito(fisica), categoria: 'ilustracion' },
          ] as const)),
    ],
    relaciones: [
      { tipo: 'necesita', hacia: 'mmu', explicacion: 'Ninguna dirección llega a la RAM sin pasar por ella.' },
      ...(llega === null
        ? []
        : ([
            {
              tipo: 'apunta',
              hacia: llega,
              explicacion:
                cae === programa
                  ? 'El byte pedido está ahí.'
                  : cae === null
                    ? 'La suma ha caído donde no hay nada de nadie.'
                    : 'La suma ha caído en memoria de otro programa.',
            },
          ] as const)),
    ],
  });
}

export function piezas(estado: Estado): readonly string[] {
  return [
    ...estado.programas.flatMap(({ id }) => (zonasDe(estado, id).length > 0 ? [id, idDeTabla(id)] : [id])),
    ...(estado.acceso === null ? [] : ['acceso']),
    'mmu',
    'ram',
  ];
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'ram') return examinarRam(estado);
  if (id === 'mmu') return examinarMmu(estado);
  if (id === 'acceso') return examinarAcceso(estado);
  if (id === 'sistema') {
    return pieza({
      id,
      padre: 'ram',
      nombre: 'El sistema operativo',
      valor: deHasta(0, SISTEMA),
      explicacion: 'Decide quién va dónde y apunta los números que usa la MMU. No se mueve ni se comparte.',
      relaciones: estado.programas
        .filter((programa) => zonasDe(estado, programa.id).length > 0)
        .map((programa) => ({
          tipo: 'controla',
          hacia: idDeTabla(programa.id),
          explicacion: 'Solo él puede cambiarla.',
        })),
    });
  }
  const zona = estado.zonas.find((otra) => idDeZona(otra) === id);
  if (zona !== undefined) return examinarZona(zona);
  if (id.startsWith('hueco-')) return examinarHueco(estado, id);
  for (const programa of estado.programas) {
    if (id === programa.id) return examinarPrograma(estado, programa);
    if (id === idDeTabla(programa.id)) return examinarTabla(estado, programa.id);
    const deSuTabla = `${idDeTabla(programa.id)}/`;
    if (id.startsWith(deSuTabla)) {
      return examinarParteDeLaTabla(estado, programa.id, id.slice(deSuTabla.length));
    }
    const visto = tramosDe(programa).find(({ nombre }) => id === `${programa.id}/ve-${nombre}`);
    if (visto !== undefined) return examinarLoQueVe(programa, visto);
  }
  return null;
}
