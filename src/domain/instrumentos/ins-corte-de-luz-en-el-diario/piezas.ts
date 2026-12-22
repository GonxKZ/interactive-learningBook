/** Las piezas que el lector puede señalar: el diario, los bloques en su sitio y la nota. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { escriturasDe, pendientesQuePuedenLlegar, SITIOS } from './disco.ts';
import type { Contenido, IdEscritura, Nota, Queja, Repaso, Sitio } from './disco.ts';
import type { Estado } from './historia.ts';

export const NOMBRES: Readonly<Record<IdEscritura, string>> = {
  lista: 'La lista',
  'copia-mapa': 'La copia del mapa',
  'copia-inodo': 'La copia del inodo',
  'copia-datos': 'La copia de los datos',
  confirmacion: 'La confirmación',
  mapa: 'El mapa de libres',
  inodo: 'El inodo de la nota',
  datos: 'El bloque nuevo',
};

const PARA_QUE: Readonly<Record<IdEscritura, string>> = {
  lista: 'Dice a qué bloque del disco va cada una de las copias que siguen.',
  'copia-mapa': 'El mapa como tiene que quedar, con el bloque nuevo ocupado.',
  'copia-inodo': 'El inodo como tiene que quedar, con un bloque más.',
  'copia-datos': 'Lo que se ha escrito en la nota.',
  confirmacion: 'Un bloque que dice que lo anterior está completo. Hasta que no llega, lo apuntado no vale.',
  mapa: 'Un bit por bloque. El del bloque nuevo dice si está ocupado.',
  inodo: 'La ficha de la nota, con su tamaño y los números de sus bloques.',
  datos: 'Estaba libre, y guarda todavía una carta que alguien borró.',
};

const EN_SU_SITIO: Readonly<Record<Sitio, Readonly<Record<Contenido, string>>>> = {
  mapa: {
    viejo: 'El bloque nuevo figura como libre',
    nuevo: 'El bloque nuevo figura como ocupado',
    ceros: 'A ceros',
  },
  inodo: { viejo: 'La nota tiene un bloque', nuevo: 'La nota tiene dos bloques', ceros: 'A ceros' },
  datos: { viejo: 'Una carta borrada', nuevo: 'El texto nuevo', ceros: 'A ceros' },
};

export const LO_QUE_SE_LEE: Readonly<Record<Nota, string>> = {
  antigua: 'La nota de antes, entera',
  nueva: 'La nota nueva, entera',
  'con-la-carta': 'La nota de antes y, detrás, la carta que borró otra persona',
  'con-ceros': 'La nota de antes y, detrás, un bloque de ceros',
  ilegible: 'Nada, porque su inodo está a ceros',
};

export const LO_QUE_DICE_FSCK: Readonly<Record<Queja, string>> = {
  ninguna: 'no encuentra nada raro',
  'bloque-perdido': 'encuentra un bloque ocupado que no es de ningún archivo',
  'bloque-sin-marcar': 'encuentra un bloque en uso que figura como libre',
  'mapa-borrado': 'encuentra el mapa de libres a ceros',
  'inodo-borrado': 'encuentra un nombre que lleva a un inodo a ceros',
};

export const LO_QUE_HACE_EL_REPASO: Readonly<Record<Repaso, string>> = {
  'no-hay': 'Este disco no tiene diario, así que se queda como lo dejó el corte.',
  vacio: 'En el diario no hay ninguna lista. No se toca nada.',
  'sin-confirmar': 'En el diario hay algo apuntado y sin confirmar. Se descarta entero.',
  'no-cuadra': 'La confirmación está, pero la suma no cuadra con las copias. Se descarta entero.',
  repetido: 'El diario tiene un cambio confirmado. Se copia cada bloque a su sitio, haya llegado antes o no.',
};

const esSitio = (id: IdEscritura): id is Sitio => SITIOS.some((sitio) => sitio === id);

function contenidoDe({ llegadas, fase }: Estado, sitio: Sitio): Contenido {
  if (fase.tipo === 'encendido') return fase.disco[sitio];
  return llegadas.includes(sitio) ? 'nuevo' : 'viejo';
}

function escrituraViva(estado: Estado, id: IdEscritura): PiezaViva {
  const { configuracion, llegadas } = estado;
  const llegada = llegadas.includes(id);
  if (esSitio(id)) {
    return {
      id,
      padre: 'en-su-sitio',
      nombre: NOMBRES[id],
      valor: EN_SU_SITIO[id][contenidoDe(estado, id)],
      explicacion: PARA_QUE[id],
      partes: [],
      relaciones:
        id === 'inodo' && contenidoDe(estado, 'inodo') === 'nuevo'
          ? [{ tipo: 'apunta', hacia: 'datos', explicacion: 'Dice que el segundo bloque de la nota es ese.' }]
          : [],
    };
  }
  const sitio = SITIOS.find((uno) => id === `copia-${uno}`);
  return {
    id,
    padre: 'diario',
    nombre: NOMBRES[id],
    valor: llegada ? 'En el disco' : 'Sin llegar',
    explicacion:
      id === 'confirmacion' && configuracion.conSuma
        ? `${PARA_QUE[id]} Lleva también una suma hecha con las copias.`
        : PARA_QUE[id],
    partes: [],
    relaciones:
      sitio === undefined
        ? []
        : [{ tipo: 'copia', hacia: sitio, explicacion: 'Es lo que tiene que acabar ahí.' }],
  };
}

function disco({ configuracion, llegadas, fase }: Estado): PiezaViva {
  const escrituras = escriturasDe(configuracion);
  const faltan = escrituras.length - llegadas.length;
  const pueden = pendientesQuePuedenLlegar(escrituras, llegadas).map((id) => NOMBRES[id].toLowerCase());
  const valor =
    fase.tipo === 'escribiendo'
      ? faltan === 0
        ? 'Todo escrito'
        : `${llegadas.length} de ${escrituras.length} escritas`
      : fase.tipo === 'a-oscuras'
        ? `Sin corriente, con ${llegadas.length} de ${escrituras.length} escritas`
        : 'Encendido otra vez';
  return {
    id: 'disco',
    padre: null,
    nombre: 'El disco',
    valor,
    explicacion:
      fase.tipo === 'escribiendo' && faltan > 0
        ? `Lo siguiente puede ser ${new Intl.ListFormat('es', { type: 'disjunction' }).format(pueden)}. Lo elige él.`
        : 'Lo que no había llegado cuando se fue la luz estaba en su memoria, y se ha perdido.',
    partes: [],
    relaciones: [],
  };
}

function nota({ fase }: Estado): PiezaViva {
  return {
    id: 'nota',
    padre: null,
    nombre: 'Lo que se lee en la nota',
    valor: fase.tipo === 'encendido' ? LO_QUE_SE_LEE[fase.dictamen.nota] : 'Se sabrá al encender',
    explicacion:
      fase.tipo === 'encendido'
        ? `Al revisar el disco, \`fsck\` ${LO_QUE_DICE_FSCK[fase.dictamen.queja]}.`
        : 'Corta la luz, vuelve a encender y mira qué ha quedado.',
    partes: [],
    relaciones: [{ tipo: 'necesita', hacia: 'inodo', explicacion: 'Se llega a ella por su inodo.' }],
  };
}

const partesDelDiario = (estado: Estado): readonly IdPieza[] =>
  escriturasDe(estado.configuracion)
    .map(({ id }) => id)
    .filter((id) => !esSitio(id));

function diario(estado: Estado): PiezaViva | null {
  const partes = partesDelDiario(estado);
  if (partes.length === 0) return null;
  const confirmado = estado.llegadas.includes('confirmacion');
  const algo = estado.llegadas.some((id) => !esSitio(id));
  return {
    id: 'diario',
    padre: null,
    nombre: 'El diario',
    valor: confirmado ? 'Confirmado' : algo ? 'A medias' : 'Vacío',
    explicacion: 'Una zona del disco donde se apunta lo que se va a hacer antes de hacerlo.',
    partes,
    relaciones: [],
  };
}

const enSuSitio: PiezaViva = {
  id: 'en-su-sitio',
  padre: null,
  nombre: 'Cada bloque en su sitio',
  valor: 'Tres bloques',
  explicacion: 'Los tres bloques del disco que cambian al alargar la nota.',
  partes: SITIOS,
  relaciones: [],
};

export function piezas(estado: Estado): readonly IdPieza[] {
  return ['disco', ...(partesDelDiario(estado).length > 0 ? ['diario'] : []), 'en-su-sitio', 'nota'];
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'disco':
      return disco(estado);
    case 'diario':
      return diario(estado);
    case 'en-su-sitio':
      return enSuSitio;
    case 'nota':
      return nota(estado);
    default: {
      const suya =
        SITIOS.find((sitio) => sitio === id) ??
        escriturasDe(estado.configuracion).find((escritura) => escritura.id === id)?.id;
      return suya === undefined ? null : escrituraViva(estado, suya);
    }
  }
}
