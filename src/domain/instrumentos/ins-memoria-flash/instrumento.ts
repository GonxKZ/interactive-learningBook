/**
 * Instrumento «Una memoria que no se puede sobrescribir»: un SSD de cuatro bloques y lo que hace su
 * controlador para que el ordenador no se entere de que cada escritura va a otro sitio.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  Escenario,
  FichaDeMesa,
  Finales,
  Invariante,
  PiezaViva,
} from '../../laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '../../texto/numeros.ts';
import { cuenta } from '../comun-discos/numeros.ts';
import {
  enEspera,
  enPeligro,
  iniciar,
  leerPagina,
  paginasDelBloque,
  reducir,
  siguiente,
} from './controlador.ts';
import type { Accion, Configuracion, Estado, Pedido, Sitio, Suceso } from './controlador.ts';

const conDosDecimales = escritor({ maximumFractionDigits: 2 });

const ID = 'ins-memoria-flash';

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'pide':
      return `El ordenador escribe \`${suceso.valor}\` en su página ${suceso.pagina}.`;
    case 'salva':
      return suceso.paginas === 1
        ? `El controlador copia a su memoria la otra página del bloque ${suceso.bloque}.`
        : `El controlador copia a su memoria las otras ${suceso.paginas} páginas del bloque ${suceso.bloque}.`;
    case 'borra':
      return `Borra el bloque ${suceso.bloque} entero. ${suceso.veces === 1 ? 'Es la primera vez' : `Ya van ${numeroEscrito(suceso.veces)} veces`}.`;
    case 'programa':
      return `Programa \`${suceso.valor}\` en la página ${suceso.fisica} de la flash. ${suceso.motivo === 'pedido' ? 'Es lo que había pedido el ordenador' : 'Es una copia que nadie ha pedido'}.`;
    case 'recoge': {
      const viejas = cuenta(suceso.viejas, 'página vieja', 'páginas viejas');
      const vivas =
        suceso.vivas === 0
          ? 'ninguna que sirva'
          : `${suceso.vivas} que ${suceso.vivas === 1 ? 'sirve' : 'sirven'}`;
      return `Solo queda un bloque borrado, así que hay que vaciar otro. El ${suceso.bloque} tiene ${viejas} y ${vivas}.`;
    }
    case 'olvida':
      return `El sistema avisa de que la página ${suceso.pagina} ya no le hace falta. ${suceso.deja === null ? 'No había nada en ella' : 'Se marca como vieja'}.`;
    case 'encola': {
      const { tipo, pagina } = suceso.pedido;
      const cuando =
        suceso.delante === 0
          ? 'Se hará en el paso siguiente'
          : `Tiene ${cuenta(suceso.delante, 'pedido', 'pedidos')} delante`;
      return `Pides ${tipo} la página ${pagina}. ${cuando}.`;
    }
    case 'no-existe':
      return `El SSD enseña al ordenador las páginas de la 0 a la ${suceso.ultima}, y ninguna más.`;
    case 'parado':
      return 'No hay nada pendiente. Pide que escriba una página.';
  }
}

const piezasDe = (sitio: Sitio | null): readonly IdPieza[] =>
  sitio === null ? [] : [`pagina-${sitio.fisica}`, `bloque-${sitio.bloque}`];

function afectadas(suceso: Suceso): readonly IdPieza[] {
  switch (suceso.tipo) {
    case 'pide':
      return ['pedidos', 'memoria', 'cuentas', `mapa/pagina-${suceso.pagina}`];
    case 'programa':
      return [
        'memoria',
        'cuentas',
        `mapa/pagina-${suceso.pagina}`,
        ...piezasDe(suceso),
        ...piezasDe(suceso.deja),
      ];
    case 'borra':
      return ['cuentas', `bloque-${suceso.bloque}`, ...suceso.paginas.map((fisica) => `pagina-${fisica}`)];
    case 'salva':
      return ['memoria', `bloque-${suceso.bloque}`];
    case 'recoge':
      return [`bloque-${suceso.bloque}`];
    case 'olvida':
      return ['pedidos', `mapa/pagina-${suceso.pagina}`, ...piezasDe(suceso.deja)];
    case 'encola':
    case 'parado':
      return ['pedidos'];
    case 'no-existe':
      return ['mapa'];
  }
}

// — Piezas ————————————————————————————————————————————————————————————————————

function mapaVivo(estado: Estado): PiezaViva {
  const { mapa, configuracion } = estado;
  return {
    id: 'mapa',
    padre: null,
    nombre: 'El mapa del controlador',
    valor: `${cuenta(mapa.length, 'página', 'páginas')} para el ordenador`,
    explicacion:
      configuracion.politica === 'por-registro'
        ? 'Dice en qué página de la flash está la última versión de cada página del ordenador.'
        : 'Aquí no hace falta buscar nada, porque cada página del ordenador está en la del mismo número.',
    partes: mapa.map((_, pagina) => `mapa/pagina-${pagina}`),
    relaciones: [],
  };
}

const loQuePide = ({ tipo, pagina }: Pedido): string =>
  tipo === 'escribir' ? `escribir la página ${pagina}` : `olvidar la ${pagina}, que ya no hace falta`;

function pedidosVivos({ pendientes }: Estado): PiezaViva {
  const [primero] = pendientes;
  return {
    id: 'pedidos',
    padre: null,
    nombre: 'Lo que pide el ordenador',
    valor: pendientes.length === 0 ? 'Nada pendiente' : cuenta(pendientes.length, 'pendiente', 'pendientes'),
    explicacion:
      primero === undefined
        ? 'El SSD ha atendido todo lo que le han pedido.'
        : `Lo siguiente es ${loQuePide(primero)}. El SSD los atiende de uno en uno y en orden.`,
    partes: [],
    relaciones:
      primero === undefined
        ? []
        : [
            {
              tipo: 'alimenta',
              hacia: `mapa/pagina-${primero.pagina}`,
              explicacion: 'Es la página que toca ahora.',
            },
          ],
  };
}

const enumerar = new Intl.ListFormat('es', { type: 'conjunction' });

function memoriaViva(estado: Estado): PiezaViva {
  const guardadas = enEspera(estado);
  const expuestas = enPeligro(estado).map(({ valor }) => `\`${valor}\``);
  const deCopia = guardadas.some(({ motivo }) => motivo === 'copia');
  let explicacion = 'Aquí guarda lo que todavía no ha programado. Ahora no hay nada a medias.';
  if (expuestas.length > 0) {
    explicacion = `Su bloque ya está borrado. Si se fuera la luz ahora, ${enumerar.format(expuestas)} ${expuestas.length === 1 ? 'se perdería' : 'se perderían'}.`;
  } else if (deCopia) {
    explicacion = 'Las copias siguen también en la flash hasta que se borre su bloque.';
  } else if (guardadas.length > 0) {
    explicacion = 'Lo ha pedido el ordenador y todavía no está en la flash.';
  }
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria del controlador',
    valor: guardadas.length === 0 ? 'Vacía' : enumerar.format(guardadas.map(({ valor }) => valor)),
    explicacion,
    partes: [],
    relaciones: guardadas.map(({ fisica, valor }) => ({
      tipo: 'alimenta',
      hacia: `pagina-${fisica}`,
      explicacion: `Ahí va a programar \`${valor}\`.`,
    })),
  };
}

function entradaDelMapa({ mapa }: Estado, id: IdPieza): PiezaViva | null {
  const pagina = mapa.findIndex((_, i) => id === `mapa/pagina-${i}`);
  if (pagina === -1) return null;
  const fisica = mapa[pagina] ?? null;
  return {
    id,
    padre: 'mapa',
    nombre: `Página ${pagina} del ordenador`,
    valor: fisica === null ? 'Sin escribir' : `En la página ${fisica} de la flash`,
    explicacion: 'El número lo elige el sistema de archivos y no cambia. Lo que cambia es adónde lleva.',
    partes: [],
    relaciones:
      fisica === null
        ? []
        : [{ tipo: 'apunta', hacia: `pagina-${fisica}`, explicacion: 'Ahí está su última versión.' }],
  };
}

function cuentasVivas({ cuentas: { pedidas, programadas, borradas } }: Estado): PiezaViva {
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Lo pedido y lo hecho',
    valor: `Pedidas ${numeroEscrito(pedidas)}, programadas ${numeroEscrito(programadas)}`,
    explicacion: 'Las páginas que ha escrito el ordenador y las que ha tenido que programar el SSD.',
    cifras: [
      {
        nombre: 'amplificación de la escritura',
        valor: pedidas === 0 ? 'sin escrituras' : conDosDecimales(programadas / pedidas),
        categoria: 'observacion',
        matiz: 'páginas programadas por cada una que se pide',
      },
      { nombre: 'bloques borrados', valor: numeroEscrito(borradas), categoria: 'observacion' },
    ],
    partes: [],
    relaciones: [],
  };
}

function bloqueVivo(estado: Estado, id: IdPieza): PiezaViva | null {
  const bloque = estado.borrados.findIndex((_, i) => id === `bloque-${i}`);
  if (bloque === -1) return null;
  const paginas = paginasDelBloque(estado, bloque);
  const cuantas = (clase: string): number => paginas.filter(({ celda }) => celda.clase === clase).length;
  const [vivas, viejas, borradas] = [cuantas('viva'), cuantas('vieja'), cuantas('borrada')];
  return {
    id,
    padre: null,
    nombre: `Bloque ${bloque}`,
    valor: [
      `${vivas} ${vivas === 1 ? 'sirve' : 'sirven'}`,
      cuenta(viejas, 'vieja', 'viejas'),
      cuenta(borradas, 'borrada', 'borradas'),
    ].join(', '),
    explicacion: 'Se puede programar página a página, pero solo se puede borrar entero.',
    cifras: [
      {
        nombre: 'veces que se ha borrado',
        valor: numeroEscrito(estado.borrados[bloque] ?? 0),
        categoria: 'observacion',
      },
    ],
    partes: paginas.map(({ fisica }) => `pagina-${fisica}`),
    relaciones: [],
  };
}

const EXPLICACION_DE_LA_CELDA = {
  borrada: 'Está lista para programarse, una sola vez.',
  viva: 'Es la última versión de una página del ordenador.',
  vieja:
    'Hay una versión más nueva en otra página, o ya no la quiere nadie. Ocupa sitio hasta que se borre su bloque.',
} as const;

function paginaViva({ celdas, configuracion }: Estado, id: IdPieza): PiezaViva | null {
  const fisica = celdas.findIndex((_, i) => id === `pagina-${i}`);
  const celda = celdas[fisica];
  if (celda === undefined) return null;
  const valor =
    celda.clase === 'borrada' ? 'Borrada' : celda.clase === 'vieja' ? `${celda.valor}, vieja` : celda.valor;
  return {
    id,
    padre: `bloque-${Math.floor(fisica / configuracion.paginasPorBloque)}`,
    nombre: `Página ${fisica} de la flash`,
    valor,
    explicacion: EXPLICACION_DE_LA_CELDA[celda.clase],
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'mapa') return mapaVivo(estado);
  if (id === 'pedidos') return pedidosVivos(estado);
  if (id === 'memoria') return memoriaViva(estado);
  if (id === 'cuentas') return cuentasVivas(estado);
  return entradaDelMapa(estado, id) ?? bloqueVivo(estado, id) ?? paginaViva(estado, id);
}

// — Invariantes ———————————————————————————————————————————————————————————————

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'terminado un pedido, cada página devuelve lo último que se escribió en ella',
    seCumple: (estado) =>
      estado.tareas.length > 0 ||
      estado.mapa.every(
        (fisica, pagina) =>
          fisica === null || leerPagina(estado, pagina)?.slice(1) === String(estado.versiones[pagina]),
      ),
  },
  {
    nombre: 'terminado un pedido, cada página que sirve está en el mapa y ninguna otra',
    seCumple: ({ tareas, celdas, mapa }) =>
      tareas.length > 0 ||
      celdas.every((celda, fisica) => (celda.clase === 'viva') === mapa.includes(fisica)),
  },
  {
    nombre: 'terminados los pedidos, se ha programado al menos lo que se ha pedido',
    seCumple: ({ tareas, cuentas }) => tareas.length > 0 || cuentas.programadas >= cuentas.pedidas,
  },
];

const motor = {
  id: ID,
  iniciar,
  reducir,
  siguiente,
  describir: (accion: Accion, { tareas }: Estado): string => {
    if (accion.tipo === 'avanzar') {
      return tareas.length > 0 ? 'Seguir con el pedido a medias' : 'Atender el siguiente pedido';
    }
    const { tipo, pagina } = accion.pedido;
    return tipo === 'escribir'
      ? `Escribir la página ${pagina}`
      : `Avisar de que la página ${pagina} ya no hace falta`;
  },
  narrar: (suceso: Suceso): { readonly texto: string; readonly piezas: readonly IdPieza[] } => ({
    texto: contar(suceso),
    piezas: afectadas(suceso),
  }),
  piezas: ({ borrados }: Estado): readonly IdPieza[] => [
    'pedidos',
    'mapa',
    'memoria',
    'cuentas',
    ...borrados.map((_, bloque) => `bloque-${bloque}`),
  ],
  examinar,
  invariantes,
} as const;

const OSTEP = '03-libro-2023-ostep-44-file-ssd';

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Una memoria que no se puede sobrescribir',
  resumen: 'Un SSD de cuatro bloques y el trabajo que hace para que parezca un disco corriente.',
  representa: [
    'Las reglas de la flash: se programa por páginas, se borra por bloques y no se programa dos veces una página sin borrar.',
    'La traducción de páginas del ordenador a páginas de la flash, con las escrituras siempre en la siguiente página libre.',
    'La recogida de páginas viejas cuando se acaban los bloques borrados, el aviso de lo que ya no hace falta y el desgaste de cada bloque.',
  ],
  omite: [
    'El tamaño: aquí un bloque tiene 4 páginas y en un chip tiene decenas o cientos, así que rehacer uno cuesta mucho más.',
    'Los tiempos. Borrar un bloque es mucho más lento que leer una página, y un SSD trabaja en varios chips a la vez.',
    'Cómo guarda el controlador su propio mapa para no perderlo si se va la luz, y el traslado de lo que nunca cambia para repartir el desgaste.',
  ],
  fuentes: [
    { recurso: OSTEP, lugar: '§44.3, pp. 3-5' },
    { recurso: OSTEP, lugar: '§44.6-44.8, pp. 7-12' },
  ],
};

const escribir = (...paginas: readonly number[]): readonly Pedido[] =>
  paginas.map((pagina) => ({ tipo: 'escribir', pagina }));

const DISCO = { bloques: 4, paginasPorBloque: 4, logicas: 8, llenas: 8 } as const;
const REPARTIDOS = escribir(0, 4, 1, 5, 0, 4, 2, 6, 0, 4);

const programadas = ([{ estado }]: Finales<Estado>, opciones: readonly string[]): number =>
  opciones.indexOf(String(estado.cuentas.programadas));

const PREGUNTA = '¿Cuántas páginas acaba programando el SSD?';
const TRES = ['3', '6', '12', '48'] as const;
const DIEZ = ['10', '12', '16', '40'] as const;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'en-su-sitio',
    titulo: 'Cada página en su sitio',
    invitacion:
      'El ordenador escribe tres veces seguidas su página 0. Este controlador se empeña en guardarla siempre en la página 0 de la flash.',
    configuracion: { ...DISCO, politica: 'en-su-sitio', pedidos: escribir(0, 0, 0) },
    horizonte: 30,
    fotogramas: [0, 2, 6, 18],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: TRES,
      segun: 'esta-historia',
      correcta: (finales: Finales<Estado>) => programadas(finales, TRES),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Programa ${estado.cuentas.programadas} para guardar ${estado.cuentas.pedidas}. Cada vez borra el bloque 0 entero y vuelve a poner las otras tres páginas, que nadie había tocado. Entre el borrado y la última copia solo están en la memoria del controlador.`,
    },
  },
  {
    id: 'por-registro',
    titulo: 'La versión nueva, en otro sitio',
    invitacion: 'Los mismos tres pedidos con un controlador que nunca escribe encima.',
    configuracion: { ...DISCO, politica: 'por-registro', pedidos: escribir(0, 0, 0) },
    horizonte: 30,
    fotogramas: [0, 1, 3],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: TRES,
      segun: 'esta-historia',
      correcta: (finales: Finales<Estado>) => programadas(finales, TRES),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Programa ${estado.cuentas.programadas} y no borra ningún bloque. A cambio deja tres páginas viejas que ocupan sitio, y algún día habrá que recogerlas.`,
    },
  },
  {
    id: 'sin-sitio',
    titulo: 'Cuando se acaban los bloques borrados',
    invitacion:
      'Diez escrituras repartidas entre páginas de los dos bloques llenos. Fíjate en las copias que nadie ha pedido.',
    configuracion: { ...DISCO, politica: 'por-registro', pedidos: REPARTIDOS },
    horizonte: 40,
    fotogramas: [0, 8, 12],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: DIEZ,
      segun: 'esta-historia',
      correcta: (finales: Finales<Estado>) => programadas(finales, DIEZ),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Programa ${estado.cuentas.programadas}. Para borrar un bloque tiene que salvar antes las páginas que todavía sirven, y esas copias también gastan la flash.`,
    },
  },
  {
    id: 'con-aviso',
    titulo: 'Si le dicen qué ya no hace falta',
    invitacion:
      'Las mismas diez escrituras, pero antes se ha borrado un archivo que ocupaba las páginas 3 y 7 y el sistema ha avisado al SSD.',
    configuracion: {
      ...DISCO,
      politica: 'por-registro',
      pedidos: [{ tipo: 'olvidar', pagina: 3 }, { tipo: 'olvidar', pagina: 7 }, ...REPARTIDOS],
    },
    horizonte: 40,
    fotogramas: [0, 2, 12],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: DIEZ,
      segun: 'esta-historia',
      correcta: (finales: Finales<Estado>) => programadas(finales, DIEZ),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Programa ${estado.cuentas.programadas}. Sin el aviso, el controlador también habría copiado las páginas de un archivo que ya no existe.`,
    },
  },
  {
    id: 'desgaste',
    titulo: 'Unos bloques se gastan y otros no',
    invitacion:
      'El bloque 0 guarda cuatro páginas que nadie cambia. Las otras cuatro se escriben sin parar. Compara cuántas veces se ha borrado cada bloque.',
    configuracion: {
      ...DISCO,
      politica: 'por-registro',
      pedidos: Array.from({ length: 10 }, () => escribir(4, 5, 6, 7)).flat(),
    },
    horizonte: 80,
    fotogramas: [0, 40],
  },
];

export const instrumento = { ficha, motor, escenarios } as const;

export default registrar(instrumento);
