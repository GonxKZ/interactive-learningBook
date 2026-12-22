/** Todo lo que se puede señalar en la mesa: el montón celda a celda, las raíces, el programa y el recolector. */
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import {
  apuntado,
  celdaDelCampo,
  escondidos,
  estaEn,
  finDe,
  huecosDe,
  largo,
  mitad,
  objetoDe,
  superviviente,
  zona,
  zonaDe,
  zonasDe,
} from './monton.ts';
import type { Dueno, NombreDeZona, Tramo, Zona } from './monton.ts';
import {
  celdasTocadas,
  enCeldas,
  enObjetos,
  escribirInstruccion,
  explicarMotivo,
  nombreDeCampo,
  nombreDeFase,
} from './textos.ts';
import type { Barrera, Color, Estado, Liberado, Objeto, Pausa, Raiz, Reenvio, TipoDeRaiz } from './tipos.ts';

type Resto = Omit<PiezaViva, 'id' | 'padre'>;

const celdasDe = ({ desde, hasta }: Tramo): string =>
  hasta - desde === 1 ? `La ${desde}` : `De la ${desde} a la ${hasta - 1}`;

const codigo = (texto: string): string => `\`${texto}\``;

// ------------------------------------------------------------------------------------ El montón

const TITULO_DE_ZONA: Readonly<Record<NombreDeZona, { readonly nombre: string; readonly ingles: string }>> = {
  monton: { nombre: 'Montón', ingles: 'heap' },
  'mitad-baja': { nombre: 'Mitad baja', ingles: 'semispace' },
  'mitad-alta': { nombre: 'Mitad alta', ingles: 'semispace' },
  eden: { nombre: 'Edén', ingles: 'eden' },
  'superviviente-1': { nombre: 'Primer espacio de supervivientes', ingles: 'survivor space' },
  'superviviente-2': { nombre: 'Segundo espacio de supervivientes', ingles: 'survivor space' },
  vieja: { nombre: 'Generación vieja', ingles: 'old generation' },
};

function explicarZona(estado: Estado, { nombre }: Zona): string {
  switch (nombre) {
    case 'monton':
      return 'Las celdas donde viven los objetos. Cada una guarda una palabra: una cabecera, un puntero o un dato.';
    case 'mitad-baja':
    case 'mitad-alta':
      return mitad(estado).nombre === nombre
        ? 'Aquí viven los objetos. Cuando haya que recolectar, lo vivo se copiará a la otra mitad.'
        : 'Está vacía a propósito: es el sitio al que irán las copias.';
    case 'eden':
      return 'Aquí nacen los objetos, uno detrás de otro. Se vacía entero en cada recolección joven.';
    case 'superviviente-1':
    case 'superviviente-2':
      return superviviente(estado).nombre === nombre
        ? 'Guarda lo que ha sobrevivido a alguna recolección y todavía es joven.'
        : 'Está vacío a propósito: la próxima recolección joven copiará aquí a los supervivientes.';
    case 'vieja':
      return 'Aquí acaban los objetos que han sobrevivido a varias recolecciones. Una recolección joven no la recorre.';
  }
}

/** Las piezas que ocupan un tramo del montón, de abajo arriba y sin dejar ninguna celda sin dueño. */
function piezasDeTramo(
  estado: Estado,
  tramo: Tramo,
): readonly { readonly id: string; readonly tramo: Tramo }[] {
  const ocupado = (cosa: Pick<Objeto, 'id' | 'dir' | 'tamano'>, prefijo: string) => ({
    id: `${prefijo}-${cosa.id}`,
    tramo: { desde: cosa.dir, hasta: finDe(cosa) },
  });
  return [
    ...estado.objetos.map((objeto) => ocupado(objeto, 'objeto')),
    ...estado.reenvios.map((reenvio) => ocupado(reenvio, 'reenvio')),
    ...huecosDe(estado, tramo).map((hueco) => ({ id: `hueco-${hueco.desde}`, tramo: hueco })),
  ]
    .filter(({ tramo: { desde } }) => estaEn(tramo, desde))
    .sort((uno, otro) => uno.tramo.desde - otro.tramo.desde);
}

const padreEnElMonton = (estado: Estado, celda: number): string => zonaDe(estado.ajustes, celda).nombre;

function verZona(estado: Estado, suya: Zona): PiezaViva {
  const huecos = huecosDe(estado, suya).map(largo);
  const libres = huecos.reduce((suma, hueco) => suma + hueco, 0);
  return {
    id: suya.nombre,
    padre: null,
    ...TITULO_DE_ZONA[suya.nombre],
    valor: `${enCeldas(libres)} libres de ${largo(suya)}`,
    explicacion: explicarZona(estado, suya),
    cifras: [
      { nombre: 'Celdas', valor: celdasDe(suya), categoria: 'ilustracion' },
      { nombre: 'Hueco más grande', valor: enCeldas(Math.max(0, ...huecos)), categoria: 'ilustracion' },
    ],
    partes: piezasDeTramo(estado, suya).map(({ id }) => id),
    relaciones: [],
  };
}

/** A dónde lleva un puntero: a un objeto o, si cuelga, a lo que haya ahora en esa celda. */
function seguirPuntero(
  estado: Estado,
  dueno: Dueno,
  dir: number | null,
): Pick<PiezaViva, 'valor' | 'relaciones'> {
  if (dir === null) return { valor: '`null`', relaciones: [] };
  const objeto = apuntado(estado, dueno, dir);
  if (objeto !== undefined) {
    return {
      valor: `Celda ${dir}, ${codigo(objeto.id)}`,
      relaciones: [
        {
          tipo: 'apunta',
          hacia: `objeto-${objeto.id}`,
          explicacion: `Guarda la dirección de ${codigo(objeto.id)}.`,
        },
      ],
    };
  }
  const encima = zonasDe(estado.ajustes)
    .flatMap((una) => piezasDeTramo(estado, una))
    .find(({ tramo }) => estaEn(tramo, dir));
  return {
    valor: `Celda ${dir}, donde ya no hay nada suyo`,
    relaciones:
      encima === undefined
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: encima.id,
              explicacion: 'Guarda la dirección de un objeto que ya se liberó o se mudó.',
            },
          ],
  };
}

const NOMBRE_DE_COLOR: Readonly<Record<Color, string>> = { blanco: 'Blanco', gris: 'Gris', negro: 'Negro' };

function significado(estado: Estado, { id, color }: Objeto): string {
  if (estado.recolector.fase === 'reposo') return 'Ahora mismo nadie está marcando.';
  switch (color) {
    case 'gris':
      return 'El recolector sabe que está vivo y todavía no ha mirado a dónde apunta.';
    case 'negro':
      return 'El recolector sabe que está vivo y ya ha terminado con él.';
    case 'blanco':
      if (estado.recolector.escondidos.includes(id)) {
        return 'El programa todavía llega hasta él, pero el recolector ya no lo va a encontrar.';
      }
      return escondidos(estado).includes(id)
        ? 'El programa todavía llega hasta él, pero ningún objeto gris lo hace. Si nadie guarda otro puntero donde el recolector vaya a mirar, lo borrará.'
        : 'El recolector no ha llegado hasta él. Si sigue blanco al acabar, lo liberará.';
  }
}

function verObjeto(estado: Estado, objeto: Objeto): PiezaViva {
  const { id, dir, tamano, campos, color, edad, destino } = objeto;
  const escondido = escondidos(estado).includes(id) || estado.recolector.escondidos.includes(id);
  const datos = tamano - 1 - campos.length;
  return {
    id: `objeto-${id}`,
    padre: padreEnElMonton(estado, dir),
    nombre: `Objeto ${codigo(id)}`,
    valor: `${NOMBRE_DE_COLOR[color]}${escondido ? ' y escondido' : ''}, en la celda ${dir}`,
    explicacion: significado(estado, objeto),
    cifras: [
      { nombre: 'Tamaño', valor: enCeldas(tamano), categoria: 'ilustracion' },
      ...(estado.ajustes.algoritmo === 'generacional'
        ? [{ nombre: 'Recolecciones sobrevividas', valor: String(edad), categoria: 'ilustracion' } as const]
        : []),
      ...(destino === null
        ? []
        : [{ nombre: 'Celda a la que irá', valor: String(destino), categoria: 'ilustracion' } as const]),
    ],
    partes: [
      `objeto-${id}/cabecera`,
      ...campos.map((_, campo) => `objeto-${id}/${nombreDeCampo(campo)}`),
      ...(datos > 0 ? [`objeto-${id}/datos`] : []),
    ],
    relaciones: [],
  };
}

function verParteDeObjeto(estado: Estado, objeto: Objeto, parte: string): PiezaViva | null {
  const { id, dir, tamano, campos, color } = objeto;
  const comun = { id: `objeto-${id}/${parte}`, padre: `objeto-${id}` };
  if (parte === 'cabecera') {
    return {
      ...comun,
      nombre: `Cabecera de ${codigo(id)}`,
      ingles: 'header',
      valor: NOMBRE_DE_COLOR[color],
      explicacion: `Está en la celda ${dir}. Dice cuánto ocupa el objeto y cuáles de sus celdas son punteros, y guarda su color.`,
      partes: [],
      relaciones: [],
    };
  }
  if (parte === 'datos') {
    const desde = dir + 1 + campos.length;
    if (finDe(objeto) <= desde) return null;
    return {
      ...comun,
      nombre: `Datos de ${codigo(id)}`,
      valor: enCeldas(tamano - 1 - campos.length),
      explicacion: 'Aquí no hay punteros, así que el recolector no lo mira.',
      cifras: [
        { nombre: 'Celdas', valor: celdasDe({ desde, hasta: finDe(objeto) }), categoria: 'ilustracion' },
      ],
      partes: [],
      relaciones: [],
    };
  }
  const campo = campos.findIndex((_, lugar) => nombreDeCampo(lugar) === parte);
  const puntero = campos[campo];
  if (puntero === undefined) return null;
  return {
    ...comun,
    nombre: `Campo ${codigo(`${id}.${parte}`)}`,
    explicacion: `Un puntero, en la celda ${celdaDelCampo(objeto, campo)}. El recolector lo sigue cuando escanea ${codigo(id)}.`,
    partes: [],
    ...seguirPuntero(estado, dir, puntero),
  };
}

const verLiberado = ({ id, dir, tamano, ciclo, enUso }: Liberado): PiezaViva => ({
  id: `objeto-${id}`,
  padre: 'liberados',
  nombre: `Objeto ${codigo(id)}`,
  valor: `Liberado en la recolección ${ciclo}`,
  explicacion: enUso
    ? `Ocupaba ${enCeldas(tamano)} desde la ${dir}. El programa todavía llegaba hasta él cuando se liberó.`
    : `Ocupaba ${enCeldas(tamano)} desde la ${dir}. El programa ya no tenía ningún camino hasta él.`,
  partes: [],
  relaciones: [],
});

const verReenvio = (estado: Estado, { id, dir, tamano, hacia }: Reenvio): PiezaViva => ({
  id: `reenvio-${id}`,
  padre: padreEnElMonton(estado, dir),
  nombre: `Reenvío de ${codigo(id)}`,
  ingles: 'forwarding pointer',
  valor: `Celda ${hacia}`,
  explicacion: `Aquí estaba ${codigo(id)}. Quien llegue con la dirección vieja encuentra la nueva. Su sitio, de ${enCeldas(tamano)}, se recupera al vaciar este espacio.`,
  partes: [],
  relaciones: [{ tipo: 'apunta', hacia: `objeto-${id}`, explicacion: 'Guarda la dirección de la copia.' }],
});

const verHueco = (estado: Estado, hueco: Tramo): PiezaViva => ({
  id: `hueco-${hueco.desde}`,
  padre: padreEnElMonton(estado, hueco.desde),
  nombre: `Hueco de la celda ${hueco.desde}`,
  valor: `${enCeldas(largo(hueco))} libres`,
  explicacion: 'Celdas seguidas en las que puede nacer un objeto que no sea más grande.',
  partes: [],
  relaciones: [],
});

// ------------------------------------------------------------------------- Las raíces y el programa

const NOMBRE_DE_RAIZ: Readonly<Record<TipoDeRaiz, string>> = {
  pila: 'variable local',
  estatica: 'variable global',
  registro: 'registro',
};

const EXPLICACION_DE_RAIZ: Readonly<Record<TipoDeRaiz, string>> = {
  pila: 'Vive en la pila mientras su función no devuelva. El recolector empieza a buscar por aquí.',
  estatica: 'Vive tanto como el programa. El recolector empieza a buscar por aquí.',
  registro: 'Está en el procesador, no en la memoria. El recolector tiene que leerlo también.',
};

const verRaiz = (estado: Estado, { nombre, tipo, dir }: Raiz): PiezaViva => ({
  id: `raiz-${nombre}`,
  padre: 'raices',
  nombre: `Raíz ${codigo(nombre)}, ${NOMBRE_DE_RAIZ[tipo]}`,
  explicacion: EXPLICACION_DE_RAIZ[tipo],
  partes: [],
  ...seguirPuntero(estado, 'raiz', dir),
});

function valorDelPrograma({ programa: { siguiente, espera, fallo }, ajustes: { programa } }: Estado): string {
  if (fallo !== null) {
    switch (fallo.tipo) {
      case 'sin-memoria':
        return 'Detenido: sin memoria';
      case 'memoria-liberada':
        return `Detenido: ha usado ${codigo(fallo.objeto)} después de liberado`;
      case 'imposible':
        return `Detenido en la instrucción ${fallo.instruccion + 1}`;
    }
  }
  if (espera !== null) return 'Esperando sitio';
  if (programa.length === 0) return 'Lo escribes tú';
  return siguiente >= programa.length
    ? 'Ha terminado'
    : `Va por la instrucción ${siguiente + 1} de ${programa.length}`;
}

const verPrograma = (estado: Estado): Resto => {
  const { fallo } = estado.programa;
  return {
    nombre: 'Programa',
    ingles: 'mutator',
    valor: valorDelPrograma(estado),
    explicacion:
      fallo?.tipo === 'imposible'
        ? explicarMotivo(fallo.motivo)
        : 'Crea objetos y cambia punteros. Para el recolector es quien le mueve las flechas mientras trabaja.',
    partes: estado.ajustes.programa.map((_, lugar) => `programa/${lugar + 1}`),
    relaciones: [
      {
        tipo: 'controla',
        hacia: 'raices',
        explicacion: 'Solo puede nombrar los objetos a los que llega desde ellas.',
      },
    ],
  };
};

function verInstruccion(estado: Estado, numero: number): PiezaViva | null {
  const instruccion = estado.ajustes.programa[numero - 1];
  if (instruccion === undefined) return null;
  const { siguiente } = estado.programa;
  const lugar = numero - 1;
  return {
    id: `programa/${numero}`,
    padre: 'programa',
    nombre: `Instrucción ${numero}: ${codigo(escribirInstruccion(instruccion))}`,
    valor: lugar < siguiente ? 'Hecha' : lugar === siguiente ? 'La siguiente' : 'Pendiente',
    explicacion: EXPLICACION_DE_INSTRUCCION[instruccion.tipo],
    partes: [],
    relaciones: [],
  };
}

const EXPLICACION_DE_INSTRUCCION = {
  crear: 'Reserva un objeto y guarda su dirección en una raíz.',
  enlazar: 'Escribe un puntero dentro de un objeto. Es la escritura que vigilan las barreras.',
  apuntar: 'Cambia una raíz. Las barreras no miran las raíces.',
  usar: 'Lee un objeto. Si el recolector se lo ha llevado, aquí se nota.',
  recolectar: 'Pide al recolector que pase ahora.',
} as const;

// --------------------------------------------------------------------------------- El recolector

const NOMBRE_DE_BARRERA: Readonly<Record<Barrera, string>> = {
  ninguna: 'Ninguna',
  insercion: 'De inserción (Dijkstra)',
  borrado: 'De borrado (Yuasa)',
};

const EXPLICACION_DE_BARRERA: Readonly<Record<Barrera, string>> = {
  ninguna: 'El programa cambia punteros sin avisar a nadie, ni siquiera mientras se marca.',
  insercion: 'Mientras se marca, guardar un puntero pinta de gris el objeto al que apunta.',
  borrado: 'Mientras se marca, pisar un puntero pinta de gris el objeto al que apuntaba.',
};

function verBarrera({ ajustes: { algoritmo, barrera, generaciones } }: Estado): Resto {
  const comun = { nombre: 'Barrera de escritura', ingles: 'write barrier', partes: [], relaciones: [] };
  if (algoritmo !== 'generacional') {
    return { ...comun, valor: NOMBRE_DE_BARRERA[barrera], explicacion: EXPLICACION_DE_BARRERA[barrera] };
  }
  return generaciones?.barreraDeTarjetas === true
    ? {
        ...comun,
        valor: 'De tarjetas (Wilson)',
        explicacion: 'Escribir un puntero en un objeto viejo ensucia la tarjeta de la celda escrita.',
      }
    : { ...comun, valor: 'Ninguna', explicacion: 'Nadie apunta qué objetos viejos se escriben.' };
}

/** Las dos marcas de Cheney, que solo existen mientras se copia a la otra mitad. */
const estaCopiando = ({ recolector: { fase } }: Estado): boolean =>
  fase === 'copiar-raices' || fase === 'copiar-escaneo';

function verMarca(estado: Estado, cual: 'escaneo' | 'libre'): Resto | null {
  if (!estaCopiando(estado)) return null;
  const celda = estado.recolector[cual];
  return cual === 'escaneo'
    ? {
        nombre: 'Marca de escaneo',
        ingles: 'scan',
        valor: `Celda ${celda}`,
        explicacion:
          'Las copias que quedan por debajo ya están escaneadas. Las que hay entre esta marca y la de sitio libre están pendientes.',
        partes: [],
        relaciones: [
          {
            tipo: 'precede',
            hacia: 'recolector/libre',
            explicacion: 'Cuando la alcanza, no queda nada por copiar.',
          },
        ],
      }
    : {
        nombre: 'Marca de sitio libre',
        ingles: 'free',
        valor: `Celda ${celda}`,
        explicacion: 'Aquí irá la próxima copia.',
        partes: [],
        relaciones: [],
      };
}

function verCola({ recolector: { grises } }: Estado): Resto {
  return {
    nombre: 'Cola de grises',
    valor: grises.length === 0 ? 'Vacía' : grises.map(codigo).join(', '),
    explicacion:
      'Los objetos que se sabe que están vivos y cuyos punteros faltan por mirar, en el orden en que se mirarán.',
    partes: [],
    relaciones: grises.map((id): RelacionViva => ({
      tipo: 'espera',
      hacia: `objeto-${id}`,
      explicacion: `Falta mirar a dónde apunta ${codigo(id)}.`,
    })),
  };
}

function verRecolector(estado: Estado): Resto {
  const { fase, ciclos } = estado.recolector;
  return {
    nombre: 'Recolector',
    ingles: 'collector',
    valor: nombreDeFase(fase),
    explicacion: 'Busca desde las raíces lo que el programa todavía puede alcanzar y recupera el resto.',
    cifras: [{ nombre: 'Recolecciones terminadas', valor: String(ciclos), categoria: 'ilustracion' }],
    partes: [
      'recolector/cola',
      'recolector/barrera',
      ...(estaCopiando(estado) ? ['recolector/escaneo', 'recolector/libre'] : []),
    ],
    relaciones: [
      { tipo: 'necesita', hacia: 'raices', explicacion: 'Todo lo que no se alcance desde ellas es basura.' },
    ],
  };
}

function verParteDelRecolector(estado: Estado, parte: string): Resto | null {
  switch (parte) {
    case 'cola':
      return verCola(estado);
    case 'barrera':
      return verBarrera(estado);
    case 'escaneo':
    case 'libre':
      return verMarca(estado, parte);
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------- Tarjetas y pausas

function verTarjeta(estado: Estado, numero: number): PiezaViva | null {
  const sucia = estado.tarjetas[numero - 1];
  const tamano = estado.ajustes.generaciones?.tarjeta;
  if (sucia === undefined || tamano === undefined) return null;
  const vieja = zona(estado.ajustes, 'vieja');
  const desde = vieja.desde + (numero - 1) * tamano;
  return {
    id: `tarjeta-${numero}`,
    padre: 'tarjetas',
    nombre: `Tarjeta ${numero}`,
    valor: sucia ? 'Sucia' : 'Limpia',
    explicacion: sucia
      ? 'En alguna de sus celdas puede haber un puntero a un objeto joven. La próxima recolección joven la mirará.'
      : 'La próxima recolección joven no la mirará.',
    cifras: [
      {
        nombre: 'Cubre',
        valor: celdasDe({ desde, hasta: Math.min(desde + tamano, vieja.hasta) }),
        categoria: 'ilustracion',
      },
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'describe',
        hacia: 'vieja',
        explicacion: 'Resume en una sola marca lo que se ha escrito en esas celdas.',
      },
    ],
  };
}

const verPausa = ({ desde, hasta }: Pausa, numero: number): PiezaViva => ({
  id: `pausa-${numero}`,
  padre: 'tiempo',
  nombre: `Pausa ${numero}`,
  valor: enCeldas(hasta - desde),
  explicacion: `El programa estuvo parado mientras el recolector tocaba ${enCeldas(hasta - desde)}.`,
  cifras: [{ nombre: 'Empezó en el momento', valor: String(desde), categoria: 'ilustracion' }],
  partes: [],
  relaciones: [],
});

function verTiempo({ trabajo, pausas, pausaDesde }: Estado): Resto {
  const mayor = Math.max(0, ...pausas.map(({ desde, hasta }) => hasta - desde));
  return {
    nombre: 'Línea de tiempo',
    valor: `${celdasTocadas(trabajo.programa + trabajo.recolector)}${pausaDesde === null ? '' : ', con el programa parado'}`,
    explicacion:
      'El tiempo se mide en trabajo: cada celda que se lee cuenta uno, y cada celda que se escribe, otro. Copiar una celda son dos.',
    cifras: [
      { nombre: 'Trabajo del programa', valor: enCeldas(trabajo.programa), categoria: 'ilustracion' },
      { nombre: 'Trabajo del recolector', valor: enCeldas(trabajo.recolector), categoria: 'ilustracion' },
      { nombre: 'Pausa más larga', valor: enCeldas(mayor), categoria: 'ilustracion' },
    ],
    partes: pausas.map((_, lugar) => `pausa-${lugar + 1}`),
    relaciones: [],
  };
}

// ----------------------------------------------------------------------------------- Examinar

const hayTarjetas = ({ ajustes }: Estado): boolean => ajustes.algoritmo === 'generacional';

export function piezas(estado: Estado): readonly string[] {
  return [
    'programa',
    'raices',
    ...zonasDe(estado.ajustes).map(({ nombre }) => nombre),
    ...(hayTarjetas(estado) ? ['tarjetas'] : []),
    'recolector',
    'tiempo',
    'liberados',
  ];
}

function examinarDePrimerNivel(estado: Estado, id: string): Resto | null {
  switch (id) {
    case 'programa':
      return verPrograma(estado);
    case 'raices':
      return {
        nombre: 'Raíces',
        ingles: 'roots',
        valor: `${estado.raices.filter(({ dir }) => dir !== null).length} de ${estado.raices.length} con un puntero`,
        explicacion: 'Las variables del programa. Desde aquí se llega a todo lo que aún puede usar.',
        partes: estado.raices.map(({ nombre }) => `raiz-${nombre}`),
        relaciones: [],
      };
    case 'recolector':
      return verRecolector(estado);
    case 'tiempo':
      return verTiempo(estado);
    case 'tarjetas':
      return hayTarjetas(estado)
        ? {
            nombre: 'Tabla de tarjetas',
            ingles: 'card table',
            valor: `${estado.tarjetas.filter((sucia) => sucia).length} sucias de ${estado.tarjetas.length}`,
            explicacion:
              'Una marca por cada trozo de la generación vieja. Evita recorrerla entera para buscar punteros a objetos jóvenes. Wilson usaba un bit; con un byte la barrera es más corta, porque no tiene que leer antes de escribir.',
            partes: estado.tarjetas.map((_, lugar) => `tarjeta-${lugar + 1}`),
            relaciones: [],
          }
        : null;
    case 'liberados': {
      const celdas = estado.liberados.reduce((suma, { tamano }) => suma + tamano, 0);
      return {
        nombre: 'Lo que se ha liberado',
        valor: `${enObjetos(estado.liberados.length)}, ${enCeldas(celdas)}`,
        explicacion: 'Los objetos que han desaparecido. Sus celdas ya se pueden volver a usar.',
        partes: estado.liberados.map((liberado) => `objeto-${liberado.id}`),
        relaciones: [],
      };
    }
    default:
      return null;
  }
}

function examinarObjeto(estado: Estado, id: string, parte: string | undefined): PiezaViva | null {
  const objeto = objetoDe(estado, id);
  if (objeto !== undefined) {
    return parte === undefined ? verObjeto(estado, objeto) : verParteDeObjeto(estado, objeto, parte);
  }
  const liberado = estado.liberados.find((uno) => uno.id === id);
  return liberado === undefined || parte !== undefined ? null : verLiberado(liberado);
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const propia = examinarDePrimerNivel(estado, id);
  if (propia !== null) return { id, padre: null, ...propia };
  const suya = zonasDe(estado.ajustes).find(({ nombre }) => nombre === id);
  if (suya !== undefined) return verZona(estado, suya);
  const [, clase = '', nombre = '', parte] = /^([a-z]+)[-/]([a-z0-9]+)(?:\/([a-z0-9]+))?$/u.exec(id) ?? [];
  if (parte !== undefined && clase !== 'objeto') return null;
  const numero = Number(nombre);
  switch (clase) {
    case 'objeto':
      return id.startsWith('objeto-') ? examinarObjeto(estado, nombre, parte) : null;
    case 'raiz': {
      const raiz = estado.raices.find((una) => una.nombre === nombre);
      return raiz === undefined ? null : verRaiz(estado, raiz);
    }
    case 'reenvio': {
      const reenvio = estado.reenvios.find((uno) => uno.id === nombre);
      return reenvio === undefined ? null : verReenvio(estado, reenvio);
    }
    case 'hueco': {
      const hueco = zonasDe(estado.ajustes)
        .flatMap((una) => huecosDe(estado, una))
        .find(({ desde }) => desde === numero);
      return hueco === undefined ? null : verHueco(estado, hueco);
    }
    case 'tarjeta':
      return hayTarjetas(estado) ? verTarjeta(estado, numero) : null;
    case 'pausa': {
      const pausa = estado.pausas[numero - 1];
      return pausa === undefined ? null : verPausa(pausa, numero);
    }
    case 'programa':
      return verInstruccion(estado, numero);
    case 'recolector': {
      const suyo = verParteDelRecolector(estado, nombre);
      return suyo === null ? null : { id, padre: 'recolector', ...suyo };
    }
    default:
      return null;
  }
}
