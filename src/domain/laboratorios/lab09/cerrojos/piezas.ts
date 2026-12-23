/** Lo que se puede señalar en la mesa: los hilos y sus líneas, la memoria, los cerrojos y lo que se busca. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { buscar, pasoHacia } from './busqueda.ts';
import { dentro, frenoDe, giraEscribiendo, hayDosDentro, lineaDe, losQueGiran } from './maquina.ts';
import {
  cerrojosDe,
  escribirLinea,
  esDeUnoEnUno,
  leerRegistro,
  lugaresDe,
  ordenDe,
  registrosDe,
  type Linea,
  type TipoDeOperacion,
} from './programa.ts';
import {
  conMayuscula,
  contarFreno,
  contarLecturas,
  cuantos,
  describir,
  enumerar,
  idDeCerrojo,
  idDeLugar,
  losHilos,
  NOMBRES_DE_MEMORIA,
} from './textos.ts';
import type { Estado, Freno, Hilo, Meta } from './tipos.ts';

const METAS: Readonly<Record<string, Meta>> = { 'meta-dos-dentro': 'dos-dentro', 'meta-atasco': 'atasco' };

const seDuerme = ({ algoritmo }: Estado): boolean =>
  algoritmo.hilos.flat().some(({ tipo }) => tipo === 'dormir');

/**
 * Con `exchange` no se cuentan relecturas. Quien espera escribe en cada vuelta, y cuántas veces molesta a los
 * demás depende de lo que dure la espera.
 */
const cuentaRelecturas = ({ algoritmo, cuenta }: Estado): boolean =>
  cuenta && !algoritmo.hilos.flat().some(giraEscribiendo);

export function piezas(estado: Estado): readonly string[] {
  const { algoritmo, cuenta } = estado;
  return [
    ...algoritmo.hilos.map((_, orden) => `hilo-${orden + 1}`),
    ...(lugaresDe(algoritmo).length === 0 ? [] : ['memoria']),
    ...cerrojosDe(algoritmo).map(idDeCerrojo),
    ...(algoritmo.hilos.flat().some(({ tipo }) => tipo === 'dentro') ? ['dentro'] : []),
    ...(seDuerme(estado) ? ['dormidos'] : []),
    ...(!cuenta && esDeUnoEnUno(algoritmo) ? ['meta-dos-dentro'] : []),
    ...(cuenta ? ['entradas'] : ['meta-atasco']),
    ...(cuentaRelecturas(estado) ? ['relecturas'] : []),
    ...(cuenta ? ['llamadas'] : []),
  ];
}

// ------------------------------------------------------------------------------------- Los hilos

const COMO_VA: Readonly<Record<Freno['tipo'], string>> = {
  terminado: 'Ha acabado',
  girando: 'Dando vueltas',
  dormido: 'Dormido',
  'cerrojo-ocupado': 'Esperando un cerrojo',
  'bufer-lleno': 'Esperando a su búfer',
};

function examinarHilo(estado: Estado, hilo: number): PiezaViva | null {
  const { algoritmo, maquina, memoria } = estado;
  const suyo = maquina.hilos[hilo - 1];
  const lineas = algoritmo.hilos[hilo - 1];
  if (suyo === undefined || lineas === undefined) return null;
  const freno = frenoDe(algoritmo, maquina, hilo);
  const estaDentro = lineaDe(algoritmo, maquina, hilo)?.tipo === 'dentro';
  const id = `hilo-${hilo}`;
  const relaciones: RelacionViva[] = Object.entries(maquina.cerrojos)
    .filter(([, dueno]) => dueno === hilo)
    .map(([cerrojo]) => ({
      tipo: 'posee',
      hacia: idDeCerrojo(cerrojo),
      explicacion: 'Lo ha cogido, y solo él puede soltarlo.',
    }));
  if (freno?.tipo === 'cerrojo-ocupado') {
    relaciones.push({
      tipo: 'espera',
      hacia: `hilo-${freno.dueno}`,
      explicacion: `Tiene \`${freno.cerrojo}\` y todavía no lo ha soltado.`,
    });
  }
  return {
    id,
    padre: null,
    nombre: `Hilo ${hilo}`,
    ingles: 'thread',
    valor: (() => {
      if (estaDentro) return 'Dentro';
      if (freno === null) return `En la línea ${suyo.linea}`;
      const comoVa = COMO_VA[freno.tipo];
      return freno.tipo === 'girando' ? `${comoVa}, lee ${contarLecturas(freno.lecturas)}` : comoVa;
    })(),
    explicacion: (() => {
      if (estaDentro) return 'Está en la sección crítica, y sigue ahí hasta que dé el paso siguiente.';
      return freno === null ? 'Puede avanzar en cuanto le toque.' : `${conMayuscula(contarFreno(freno))}.`;
    })(),
    partes: [
      ...lineas.map((_, orden) => `${id}/linea-${orden + 1}`),
      ...registrosDe(lineas).map((registro) => `${id}/registro-${registro}`),
      ...(memoria === 'x86' ? [`${id}/bufer`] : []),
    ],
    relaciones,
  };
}

const POR_QUE: Readonly<Record<TipoDeOperacion, string>> = {
  escribir: 'Escribe en la memoria compartida.',
  leer: 'Lee la memoria compartida y se queda con el valor.',
  girar:
    'Lee una y otra vez hasta que se cumple lo que espera. Mientras no se cumple, una vuelta más no cambia nada, y por eso solo cuenta como paso la que sale.',
  cambiar: 'Deja un valor y se lleva el que había en una sola operación. Ningún otro hilo cabe en medio.',
  sumar: 'Lee, suma y escribe en una sola operación. Dos hilos no pueden llevarse el mismo número.',
  comparar:
    '`cas` es `compare_exchange_strong`: escribe solo si encuentra lo que esperaba, y devuelve lo que ha encontrado.',
  valla: 'No deja que la lectura siguiente se adelante a las escrituras que siguen en el búfer.',
  dentro: 'La sección crítica: lo que solo debe hacer un hilo a la vez.',
  tomar: 'Coge el cerrojo. Si lo tiene otro, espera aquí.',
  soltar: 'Suelta el cerrojo, y cualquiera de los que esperan puede cogerlo.',
  dormir: 'Pide al sistema que lo duerma hasta que otro lo despierte. Dormido no gasta procesador.',
  avisar: 'Despierta a uno de los que duermen ahí. Si no duerme nadie, no queda ni rastro del aviso.',
};

function explicarLinea(linea: Linea): string {
  if (linea.tipo === 'dormir' && linea.si !== undefined) {
    return `Entra en el núcleo y pide dormirse solo si \`${linea.en}\` sigue valiendo ${linea.si}. El núcleo lo mira y lo duerme en un solo paso, así que ningún aviso puede caer en medio.`;
  }
  if (linea.tipo === 'dormir' && linea.suelta !== undefined) {
    return `Suelta \`${linea.suelta}\` y se duerme en un solo paso. Al despertar tiene que volver a cogerlo.`;
  }
  if (linea.tipo === 'girar' && linea.dejando !== undefined) {
    return `En cada vuelta deja un ${linea.dejando} y mira qué había. Si ya estaba cerrado, el valor queda igual, pero cada vuelta es una escritura y les quita la variable a los demás núcleos. Por eso muchos cerrojos leen primero y solo prueban con \`exchange\` cuando lo ven libre.`;
  }
  return POR_QUE[linea.tipo];
}

/** Lo que cuesta en x86 el orden de una escritura. */
function cifrasDeLinea({ memoria }: Estado, linea: Linea): readonly Cifra[] {
  const orden = ordenDe(linea);
  if (orden === null) return [];
  const conOrden: Cifra = { nombre: 'Orden', valor: orden, categoria: 'norma' };
  if (linea.tipo !== 'escribir' || memoria !== 'x86') return [conOrden];
  return [
    conOrden,
    {
      nombre: 'En x86-64',
      valor: orden === 'seq_cst' ? '`xchg`, que vacía el búfer' : '`mov`, que se queda en el búfer',
      categoria: 'implementacion',
    },
  ];
}

function examinarLinea(estado: Estado, hilo: number, numero: number): PiezaViva | null {
  const linea = estado.algoritmo.hilos[hilo - 1]?.[numero - 1];
  const suyo = estado.maquina.hilos[hilo - 1];
  if (linea === undefined || suyo === undefined) return null;
  const cifras = cifrasDeLinea(estado, linea);
  return {
    id: `hilo-${hilo}/linea-${numero}`,
    padre: `hilo-${hilo}`,
    nombre: `Línea ${numero} del hilo ${hilo}: \`${escribirLinea(linea)}\``,
    valor: numero === suyo.linea ? 'Le toca' : numero < suyo.linea ? 'Ya ha pasado' : 'Por llegar',
    explicacion: explicarLinea(linea),
    ...(cifras.length === 0 ? {} : { cifras }),
    partes: [],
    relaciones: [],
  };
}

function examinarRegistro(estado: Estado, hilo: number, registro: string): PiezaViva | null {
  const suyo = estado.maquina.hilos[hilo - 1];
  const nombre = registrosDe(estado.algoritmo.hilos[hilo - 1] ?? []).find((uno) => uno === registro);
  if (suyo === undefined || nombre === undefined) return null;
  return {
    id: `hilo-${hilo}/registro-${registro}`,
    padre: `hilo-${hilo}`,
    nombre: `\`${registro}\` del hilo ${hilo}`,
    valor: suyo.registros[registro] === undefined ? 'Sin usar' : String(leerRegistro(suyo.registros, nombre)),
    explicacion:
      'Es suyo y nadie más lo ve. Guarda lo que leyó en su momento, aunque la variable haya cambiado.',
    partes: [],
    relaciones: [],
  };
}

function examinarBufer({ memoria }: Estado, hilo: number, { bufer }: Hilo): PiezaViva | null {
  if (memoria !== 'x86') return null;
  return {
    id: `hilo-${hilo}/bufer`,
    padre: `hilo-${hilo}`,
    nombre: `Búfer de escrituras del hilo ${hilo}`,
    ingles: 'store buffer',
    valor:
      bufer.length === 0 ? 'Vacío' : bufer.map(({ lugar, valor }) => `\`${lugar} = ${valor}\``).join(', '),
    explicacion:
      bufer.length === 0
        ? 'Aquí esperan las escrituras antes de llegar a la memoria. Ahora no hay ninguna.'
        : 'Ya están hechas para este hilo, que las lee de aquí. Para los demás todavía no existen. Salen por orden, la más antigua primero.',
    categoria: 'implementacion',
    partes: [],
    relaciones: [...new Set(bufer.map(({ lugar }) => lugar))].map((lugar) => ({
      tipo: 'alimenta',
      hacia: idDeLugar(lugar),
      explicacion: `Lo que hay aquí de \`${lugar}\` todavía tiene que llegar.`,
    })),
  };
}

// ----------------------------------------------------------------------------- Lo que se comparte

function examinarLugar(estado: Estado, id: string): PiezaViva | null {
  const { algoritmo, maquina } = estado;
  const lugar = lugaresDe(algoritmo).find((uno) => idDeLugar(uno) === id);
  if (lugar === undefined) return null;
  const { releen, prueban } = losQueGiran(algoritmo, maquina, lugar);
  const valor = maquina.memoria[lugar] ?? 0;
  const pendientes = maquina.hilos.flatMap(({ bufer }, orden) => {
    const suya = bufer.findLast((una) => una.lugar === lugar);
    return suya === undefined ? [] : [`el hilo ${orden + 1} lee ${suya.valor}, de su búfer`];
  });
  return {
    id,
    padre: 'memoria',
    nombre: `\`${lugar}\``,
    valor: String(valor),
    explicacion:
      pendientes.length === 0
        ? 'Todos los hilos leen aquí este valor.'
        : `Es lo que hay en la memoria. Pero ${enumerar(pendientes)}.`,
    cifras: [
      {
        nombre: 'Hilos que dan vueltas con ella',
        valor: String(releen.length + prueban.length),
        categoria: 'ilustracion',
      },
    ],
    partes: [],
    relaciones: [
      ...releen.map((hilo): RelacionViva => ({
        tipo: 'alimenta',
        hacia: `hilo-${hilo}`,
        explicacion: `El hilo ${hilo} la lee en cada vuelta. Si alguien la escribe, tiene que traerla otra vez.`,
      })),
      ...prueban.map((hilo): RelacionViva => ({
        tipo: 'alimenta',
        hacia: `hilo-${hilo}`,
        explicacion: `El hilo ${hilo} la escribe en cada vuelta para ver qué había, y así se la quita a los demás.`,
      })),
    ],
  };
}

function examinarCerrojo({ algoritmo, maquina }: Estado, id: string): PiezaViva | null {
  const cerrojo = cerrojosDe(algoritmo).find((uno) => idDeCerrojo(uno) === id);
  if (cerrojo === undefined) return null;
  const dueno = maquina.cerrojos[cerrojo] ?? 0;
  const esperan = maquina.hilos.flatMap((_, orden) => {
    const freno = frenoDe(algoritmo, maquina, orden + 1);
    return freno?.tipo === 'cerrojo-ocupado' && freno.cerrojo === cerrojo ? [orden + 1] : [];
  });
  return {
    id,
    padre: null,
    nombre: `Cerrojo \`${cerrojo}\``,
    ingles: 'mutex',
    valor: dueno === 0 ? 'Libre' : `Lo tiene el hilo ${dueno}`,
    explicacion:
      esperan.length === 0
        ? 'Lo tiene un solo hilo cada vez, y nadie lo está esperando.'
        : `${conMayuscula(losHilos(esperan))} ${esperan.length === 1 ? 'espera' : 'esperan'} a que quede libre.`,
    partes: [],
    relaciones: [],
  };
}

function examinarDentro({ algoritmo, maquina }: Estado): PiezaViva | null {
  if (!algoritmo.hilos.flat().some(({ tipo }) => tipo === 'dentro')) return null;
  const hilos = dentro(algoritmo, maquina);
  return {
    id: 'dentro',
    padre: null,
    nombre: 'La sección crítica',
    ingles: 'critical section',
    valor: hilos.length === 0 ? 'Nadie' : conMayuscula(losHilos(hilos)),
    explicacion: hayDosDentro(algoritmo, maquina)
      ? 'Hay más de uno, y es justo lo que el algoritmo tenía que impedir.'
      : esDeUnoEnUno(algoritmo)
        ? 'Aquí solo puede haber un hilo a la vez.'
        : 'Pueden coincidir los que no comparten ningún cerrojo.',
    partes: [],
    relaciones: [],
  };
}

function examinarDormidos(estado: Estado): PiezaViva | null {
  if (!seDuerme(estado)) return null;
  const { dormidos } = estado.maquina;
  return {
    id: 'dormidos',
    padre: null,
    nombre: 'Los que duermen en el núcleo',
    valor: dormidos.length === 0 ? 'Nadie' : conMayuscula(losHilos(dormidos.map(({ hilo }) => hilo))),
    explicacion:
      'El sistema no les da procesador hasta que alguien los despierte. Aquí se despiertan por orden de llegada.',
    partes: [],
    relaciones: [],
  };
}

// ------------------------------------------------------------------------------- Lo que se busca

const TITULO_DE_META: Readonly<Record<Meta, string>> = {
  'dos-dentro': 'Que haya dos dentro a la vez',
  atasco: 'Que todos se queden esperando para siempre',
};

function examinarMeta(estado: Estado, id: string, meta: Meta): PiezaViva | null {
  const { algoritmo, memoria, maquina, cuenta } = estado;
  if (cuenta) return null;
  if (meta === 'dos-dentro' && !esDeUnoEnUno(algoritmo)) return null;
  const tabla = buscar(algoritmo, memoria);
  const comun = { id, padre: null, nombre: TITULO_DE_META[meta], partes: [], relaciones: [] };
  if (tabla === null) {
    return {
      ...comun,
      valor: 'Sin saber',
      explicacion: 'Este programa tiene demasiados estados para mirarlos todos.',
    };
  }
  const miradas = `Se han mirado los ${cuantos(tabla.estados, 'estado', 'estados')} a los que puede llegar este programa`;
  const cifras: readonly Cifra[] = [
    { nombre: 'Estados mirados', valor: String(tabla.estados), categoria: 'ilustracion' },
    { nombre: 'Memoria', valor: NOMBRES_DE_MEMORIA[memoria], categoria: 'ilustracion' },
  ];
  const quedan = tabla.faltan(maquina, meta);
  if (quedan === 0) return { ...comun, cifras, valor: 'Está pasando', explicacion: `${miradas}.` };
  if (quedan !== null) {
    const paso = pasoHacia(algoritmo, memoria, maquina, meta);
    const primero = paso === null ? '' : ` El primero: ${describir(paso, estado)}.`;
    return {
      ...comun,
      cifras,
      valor: `A ${cuantos(quedan, 'paso', 'pasos')}`,
      explicacion: `Es el camino más corto desde aquí.${primero}`,
    };
  }
  return {
    ...comun,
    cifras,
    valor: 'No puede pasar',
    explicacion: `${miradas}, y desde aquí no se llega a ninguno en el que pase.`,
  };
}

function examinarCuentas(estado: Estado, id: string): PiezaViva | null {
  const { cuenta, cuentas } = estado;
  if (!cuenta || (id === 'relecturas' && !cuentaRelecturas(estado))) return null;
  if (id === 'entradas') {
    return {
      id,
      padre: null,
      nombre: 'Quién ha entrado',
      valor: cuentas.entradas.length === 0 ? 'Nadie todavía' : enumerar(cuentas.entradas.map(String)),
      explicacion: 'Los hilos que han entrado, en el orden en que lo han hecho.',
      partes: [],
      relaciones: [],
    };
  }
  const deRelecturas = id === 'relecturas';
  return {
    id,
    padre: null,
    nombre: deRelecturas ? 'Relecturas' : 'Llamadas al núcleo',
    valor: String(deRelecturas ? cuentas.relecturas : cuentas.llamadas),
    explicacion: deRelecturas
      ? 'Cada vez que se escribe una variable, los núcleos que la leían en un bucle pierden su copia y tienen que traerla otra vez.'
      : 'Veces que un hilo ha pedido al sistema que lo duerma o que despierte a otro. Entrar en el núcleo y volver cuesta mucho más que una operación atómica que nadie disputa.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const meta = METAS[id];
  if (meta !== undefined) return examinarMeta(estado, id, meta);
  switch (id) {
    case 'memoria': {
      const lugares = lugaresDe(estado.algoritmo);
      if (lugares.length === 0) return null;
      return {
        id,
        padre: null,
        nombre: 'La memoria compartida',
        valor: cuantos(lugares.length, 'variable', 'variables'),
        explicacion: `${NOMBRES_DE_MEMORIA[estado.memoria]}.`,
        partes: lugares.map(idDeLugar),
        relaciones: [],
      };
    }
    case 'dentro':
      return examinarDentro(estado);
    case 'dormidos':
      return examinarDormidos(estado);
    case 'entradas':
    case 'relecturas':
    case 'llamadas':
      return examinarCuentas(estado, id);
    default:
      break;
  }
  if (id.startsWith('lugar-')) return examinarLugar(estado, id);
  if (id.startsWith('cerrojo-')) return examinarCerrojo(estado, id);
  const [, numero, parte] = /^hilo-([1-9]\d*)(?:\/([a-z0-9-]+))?$/u.exec(id) ?? [];
  if (numero === undefined) return null;
  const hilo = Number(numero);
  if (parte === undefined) return examinarHilo(estado, hilo);
  const suyo = estado.maquina.hilos[hilo - 1];
  if (parte === 'bufer') return suyo === undefined ? null : examinarBufer(estado, hilo, suyo);
  const [, clase, cual = ''] = /^(linea|registro)-([a-z0-9]+)$/u.exec(parte) ?? [];
  if (clase === undefined) return null;
  return clase === 'linea'
    ? examinarLinea(estado, hilo, /^[1-9]\d*$/u.test(cual) ? Number(cual) : 0)
    : examinarRegistro(estado, hilo, cual);
}
