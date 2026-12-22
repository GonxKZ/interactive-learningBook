/** Lo que se puede señalar en la mesa: los hilos, los nodos, los punteros compartidos y lo que espera. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { codigoDelPaso, llamada } from './codigo.ts';
import { ponerEnFila, ponerEnFilaLoGuardado } from './historia.ts';
import { contenido, nodoEn, operacionDe, pasoDe, pasosDe, quienImpide } from './maquina.ts';
import { conMayuscula, enumerar, idDeNodo, losHilos, nombrar } from './textos.ts';
import type { Direccion, Estado, EstadoDeNodo, Hilo, NombreDeRegistro, Nodo, Puntero } from './tipos.ts';

const esperaParaLiberar = ({ recuperacion }: Estado): boolean =>
  recuperacion === 'peligro' || recuperacion === 'epocas' || recuperacion === 'rcu';

export function piezas(estado: Estado): readonly string[] {
  const { marcha, nodos, estructura, recuperacion } = estado;
  return [
    ...marcha.map((_, orden) => `hilo-${orden + 1}`),
    'cabeza',
    ...(estructura === 'cola' ? ['final'] : []),
    ...nodos.map(({ direccion }) => idDeNodo(direccion)),
    ...(esperaParaLiberar(estado) ? ['retirados'] : []),
    ...(recuperacion === 'epocas' ? ['epoca'] : []),
    'fila',
  ];
}

const hacia = ({ a }: Puntero, tipo: RelacionViva['tipo'], explicacion: string): readonly RelacionViva[] =>
  a === null ? [] : [{ tipo, hacia: idDeNodo(a), explicacion }];

const estaLibre = ({ nodos }: Estado, direccion: Direccion | null): boolean =>
  nodoEn(nodos, direccion)?.estado === 'libre';

/** Lo que protege un hilo. Los dos punteros de peligro pueden señalar el mismo nodo. */
const protege = (estado: Estado, { peligros }: Hilo, porque: string): readonly RelacionViva[] =>
  [...new Set(peligros)].map((direccion) => ({
    tipo: 'protege',
    hacia: idDeNodo(direccion),
    explicacion: estaLibre(estado, direccion)
      ? 'Lo ha anotado tarde: ya estaba liberado. Se enterará al volver a mirar.'
      : porque,
  }));

// ------------------------------------------------------------------------------------- Los hilos

const REGISTROS: readonly NombreDeRegistro[] = ['nuevo', 'viejo', 'final', 'siguiente'];
const EN_CODIGO: Readonly<Record<NombreDeRegistro, string>> = {
  nuevo: 'nuevo',
  viejo: 'viejo',
  final: 'ultimo',
  siguiente: 'sig',
};
const QUE_ES: Readonly<Record<NombreDeRegistro, string>> = {
  nuevo: 'El nodo que ha pedido. Hasta que lo enlace, no lo conoce nadie más.',
  viejo: 'Lo que había en la cabeza cuando la leyó. Puede haber cambiado desde entonces.',
  final: 'Lo que había en el final cuando lo leyó. Puede haber cambiado desde entonces.',
  siguiente: 'Lo que había detrás de ese nodo cuando lo miró.',
};

function examinarHilo(estado: Estado, hilo: number, suyo: Hilo): PiezaViva {
  const id = `hilo-${hilo}`;
  const operacion = operacionDe(estado, hilo);
  const paso = pasoDe(estado, hilo);
  const haRoto = estado.rotura?.hilo === hilo;
  return {
    id,
    padre: null,
    nombre: `Hilo ${hilo}`,
    ingles: 'thread',
    valor: (() => {
      if (haRoto) return 'Ha leído memoria liberada';
      if (operacion === undefined) return 'Ha acabado';
      return suyo.paso === null
        ? `Va a hacer \`${llamada(operacion)}\``
        : `Haciendo \`${llamada(operacion)}\``;
    })(),
    explicacion:
      operacion === undefined || paso === null || haRoto
        ? 'No va a hacer nada más.'
        : `Lo siguiente: \`${codigoDelPaso(estado, operacion, paso)}\`.`,
    partes: [
      ...(estado.hilos[hilo - 1] ?? []).map((_, orden) => `${id}/operacion-${orden + 1}`),
      ...REGISTROS.filter((registro) => suyo.registros[registro] !== undefined).map(
        (registro) => `${id}/registro-${registro}`,
      ),
      ...(estado.recuperacion === 'peligro' ? [`${id}/peligro`] : []),
      `${id}/cajon`,
    ],
    relaciones: protege(estado, suyo, 'Lo tiene anotado, y mientras no lo borre nadie puede liberarlo.'),
  };
}

function examinarOperacion(estado: Estado, hilo: number, numero: number): PiezaViva | null {
  const operacion = estado.hilos[hilo - 1]?.[numero - 1];
  const suyo = estado.marcha[hilo - 1];
  if (operacion === undefined || suyo === undefined) return null;
  const anotada = suyo.historia[numero - 1];
  const devuelve = operacion.tipo === 'sacar' || operacion.tipo === 'leer';
  return {
    id: `hilo-${hilo}/operacion-${numero}`,
    padre: `hilo-${hilo}`,
    nombre: `\`${llamada(operacion)}\`, del hilo ${hilo}`,
    valor: (() => {
      if (anotada === undefined) return 'Por hacer';
      if (anotada.resultado === undefined) return 'A medias';
      if (!devuelve) return 'Hecha';
      return anotada.resultado === null ? 'No había nada' : `Ha devuelto ${anotada.resultado}`;
    })(),
    explicacion: `Tiene ${pasosDe(estado, operacion).length} pasos, y entre dos de ellos puede colarse cualquier otro hilo.`,
    partes: [],
    relaciones: [],
  };
}

function examinarRegistro({ nodos }: Estado, hilo: number, suyo: Hilo, cual: string): PiezaViva | null {
  const registro = REGISTROS.find((uno) => uno === cual);
  const puntero = registro === undefined ? undefined : suyo.registros[registro];
  if (registro === undefined || puntero === undefined) return null;
  const nodo = nodoEn(nodos, puntero.a);
  const aviso = (() => {
    if (nodo === undefined) return '';
    if (nodo.vida !== puntero.vida) return ` En ${nodo.direccion} hay ahora otro nodo.`;
    return nodo.estado === 'libre' ? ` ${nodo.direccion} ya se ha liberado.` : '';
  })();
  return {
    id: `hilo-${hilo}/registro-${registro}`,
    padre: `hilo-${hilo}`,
    nombre: `\`${EN_CODIGO[registro]}\`, del hilo ${hilo}`,
    valor: conMayuscula(nombrar(puntero)),
    explicacion: `${QUE_ES[registro]}${aviso}`,
    partes: [],
    relaciones: hacia(puntero, 'apunta', 'Es la dirección que se guardó.'),
  };
}

// ------------------------------------------------------------------------------------- Los nodos

const COMO_ESTA: Readonly<Record<EstadoDeNodo, string>> = {
  'en-uso': 'En uso',
  retirado: 'Retirado, sin liberar',
  libre: 'Liberado',
};
const QUE_SIGNIFICA: Readonly<Record<EstadoDeNodo, string>> = {
  'en-uso': 'Un trozo de memoria con un valor y la dirección del que va detrás.',
  retirado: 'Ya no se llega a él desde la estructura, pero algún hilo puede tener todavía su dirección.',
  libre: 'Su memoria está en un cajón, a la espera de que alguien pida un nodo.',
};

function examinarNodo(estado: Estado, nodo: Nodo): PiezaViva {
  const { direccion, valor, siguiente, vida } = nodo;
  const miran = estado.marcha.flatMap(({ registros }, orden) =>
    Object.values(registros).some(({ a }) => a === direccion) ? [orden + 1] : [],
  );
  const cifras: readonly Cifra[] = [
    { nombre: 'Valor', valor: String(valor), categoria: 'ilustracion' },
    { nombre: 'Veces que se ha pedido esta dirección', valor: String(vida), categoria: 'ilustracion' },
    {
      nombre: 'Hilos con un puntero a él',
      valor: miran.length === 0 ? 'Ninguno' : enumerar(miran.map(String)),
      categoria: 'ilustracion',
    },
  ];
  return {
    id: idDeNodo(direccion),
    padre: null,
    nombre: `Nodo ${direccion}`,
    ingles: 'node',
    valor: COMO_ESTA[nodo.estado],
    explicacion: QUE_SIGNIFICA[nodo.estado],
    cifras,
    partes: [],
    relaciones: hacia(siguiente, 'apunta', 'Es lo que dice su `sig`.'),
  };
}

function examinarExtremo(estado: Estado, id: 'cabeza' | 'final'): PiezaViva | null {
  const { estructura } = estado;
  if (id === 'final' && estructura !== 'cola') return null;
  const puntero = estado[id];
  const publicado = estructura === 'publicado';
  const valores = contenido(estado);
  return {
    id,
    padre: null,
    nombre: publicado ? 'El puntero publicado' : id === 'cabeza' ? 'La cabeza' : 'El final',
    ingles: publicado ? 'published pointer' : id === 'cabeza' ? 'head' : 'tail',
    valor: conMayuscula(nombrar(puntero)),
    explicacion: (() => {
      if (publicado) return 'Los lectores llegan por aquí. Cambiarlo es un solo paso.';
      if (estaLibre(estado, puntero.a)) {
        const quien = `${puntero.a ?? ''} ya está liberado. Quien entre por aquí leerá memoria liberada`;
        return id === 'final' ? `${quien}.` : `${quien}, y lo que hubiera detrás se ha perdido.`;
      }
      if (id === 'final') return 'Puede quedarse un nodo atrás. Quien lo vea lo pone en su sitio.';
      const [unico, ...otros] = valores;
      if (unico === undefined) return 'No hay nada guardado.';
      return otros.length === 0
        ? `Desde aquí se llega al ${unico}, y detrás no hay nada.`
        : `Desde aquí se llega a ${enumerar(valores.map(String))}, por ese orden.`;
    })(),
    partes: [],
    relaciones: hacia(puntero, 'apunta', 'Es la dirección que hay ahora.'),
  };
}

// ----------------------------------------------------------------------------- Lo que espera y la fila

const POR_QUE_ESPERA: Readonly<Record<'peligro' | 'epocas' | 'rcu', string>> = {
  peligro: 'Cada nodo espera a que ningún hilo lo tenga anotado. Los demás se liberan.',
  epocas:
    'Un nodo se libera cuando la época ha avanzado dos veces desde que se retiró. Un hilo que no sale la detiene para todos.',
  rcu: 'Cada nodo espera a los que estaban dentro cuando se retiró. Los que entran después no lo pueden ver.',
};

function examinarRetirados(estado: Estado): PiezaViva | null {
  const { retirados, recuperacion } = estado;
  if (recuperacion !== 'peligro' && recuperacion !== 'epocas' && recuperacion !== 'rcu') return null;
  return {
    id: 'retirados',
    padre: null,
    nombre: 'Los que esperan para liberarse',
    valor: retirados.length === 0 ? 'Ninguno' : enumerar(retirados.map(({ direccion }) => direccion)),
    explicacion: POR_QUE_ESPERA[recuperacion],
    cifras: retirados.map((retirado) => {
      const impiden = quienImpide(estado, retirado);
      return {
        nombre: `Quién impide liberar ${retirado.direccion}`,
        valor: impiden.length === 0 ? 'Nadie' : conMayuscula(losHilos(impiden)),
        categoria: 'ilustracion',
      };
    }),
    partes: [],
    relaciones: retirados.map(({ direccion }) => ({
      tipo: 'espera',
      hacia: idDeNodo(direccion),
      explicacion: 'Está retirado y sin liberar.',
    })),
  };
}

function examinarFila(estado: Estado): PiezaViva {
  const comun = {
    id: 'fila',
    padre: null,
    nombre: 'Las operaciones, de una en una',
    partes: [],
    relaciones: [],
  };
  if (estado.rotura !== null) {
    return {
      ...comun,
      valor: 'Ya no se sabe',
      explicacion: 'Se ha leído memoria liberada, y lo que devuelva el programa no significa nada.',
    };
  }
  if (ponerEnFila(estado) === null) {
    return {
      ...comun,
      valor: 'No hay manera',
      explicacion:
        'Ningún orden de las operaciones, hechas una detrás de otra, da lo que ha devuelto cada una. Eso es que la estructura se ha roto.',
    };
  }
  const fila = ponerEnFilaLoGuardado(estado);
  if (fila === null) {
    return {
      ...comun,
      valor: 'Lo devuelto cuadra, lo guardado no',
      explicacion:
        'Hay un orden que explica lo que ha devuelto cada operación, pero con ninguno quedaría guardado lo que hay ahora. Algo se ha roto, aunque en lo devuelto todavía no se note.',
    };
  }
  return {
    ...comun,
    valor:
      fila.length === 0
        ? 'Ninguna todavía'
        : fila.map(({ hilo, operacion }) => `\`${llamada(operacion)}\` del ${hilo}`).join(', '),
    explicacion:
      'Un orden en el que, haciéndolas de una en una, cada operación devuelve lo mismo. Mientras exista, quien usa la estructura no nota que nadie la cierra.',
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'cabeza' || id === 'final') return examinarExtremo(estado, id);
  if (id === 'retirados') return examinarRetirados(estado);
  if (id === 'fila') return examinarFila(estado);
  if (id === 'epoca') {
    if (estado.recuperacion !== 'epocas') return null;
    return {
      id,
      padre: null,
      nombre: 'La época',
      ingles: 'epoch',
      valor: String(estado.epoca),
      explicacion:
        'Un número que ven todos. Solo avanza cuando los que están dentro han entrado en la actual.',
      partes: [],
      relaciones: [],
    };
  }
  const nodo = estado.nodos.find(({ direccion }) => idDeNodo(direccion) === id);
  if (nodo !== undefined) return examinarNodo(estado, nodo);
  const [, numero, parte] = /^hilo-([1-9]\d*)(?:\/([a-z0-9-]+))?$/u.exec(id) ?? [];
  const hilo = Number(numero ?? 0);
  const suyo = estado.marcha[hilo - 1];
  if (suyo === undefined) return null;
  if (parte === undefined) return examinarHilo(estado, hilo, suyo);
  const comun = { id, padre: `hilo-${hilo}`, partes: [] };
  if (parte === 'cajon') {
    return {
      ...comun,
      nombre: `El cajón del hilo ${hilo}`,
      valor: suyo.cajon.length === 0 ? 'Vacío' : suyo.cajon.join(', '),
      explicacion:
        'Las direcciones que ha liberado. Cuando pide un nodo, le dan la última que guardó. `malloc` hace lo mismo en glibc, con una caché por hilo.',
      relaciones: suyo.cajon.map((direccion) => ({
        tipo: 'posee',
        hacia: idDeNodo(direccion),
        explicacion: 'La usará para el próximo nodo que pida.',
      })),
    };
  }
  if (parte === 'peligro') {
    if (estado.recuperacion !== 'peligro') return null;
    return {
      ...comun,
      nombre: `Los punteros de peligro del hilo ${hilo}`,
      ingles: 'hazard pointers',
      valor: suyo.peligros.length === 0 ? 'Sin anotar' : enumerar([...new Set(suyo.peligros)]),
      explicacion: 'Los escribe él y los leen todos. Dicen: esto lo estoy mirando, no lo liberéis.',
      relaciones: protege(estado, suyo, 'Mientras esté anotado, nadie lo libera.'),
    };
  }
  const [, clase, cual = ''] = /^(operacion|registro)-([a-z0-9]+)$/u.exec(parte) ?? [];
  if (clase === undefined) return null;
  return clase === 'operacion'
    ? examinarOperacion(estado, hilo, /^[1-9]\d*$/u.test(cual) ? Number(cual) : 0)
    : examinarRegistro(estado, hilo, suyo, cual);
}
