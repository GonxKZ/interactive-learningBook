/**
 * Todo lo que se puede señalar en el plano, y lo que contesta cada cosa. Cada pieza responde a una de las cuatro
 * preguntas del capítulo: dónde se puede escribir el nombre, si dos nombres son el mismo, cuánto dura el sitio y desde
 * cuándo hasta cuándo vive lo que hay dentro.
 *
 * Quién contiene a quién sigue al programa: las líneas y los nombres son del texto; las variables automáticas, de su
 * llamada; un faro, del almacén en el que está construido.
 */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import type { DeclaracionAnalizada, Duracion, Enlace, Lugar } from './analisis.ts';
import {
  esDelMonton,
  objetoDe,
  valorActual,
  type DuracionDeObjeto,
  type Intervalo,
  type Llamada,
  type Maquina,
  type Objeto,
} from './maquina.ts';
import { DIAGNOSTICOS } from './diagnosticos.ts';
import { repartir, type Reparto } from './reparto.ts';
import {
  conMayuscula,
  contraer,
  nombreDeLlamada,
  nombreDeObjeto,
  ordinal,
  piezaDeLinea,
  piezaDeLlamada,
  piezaDeNombre,
  piezaDeObjeto,
  piezaDeSalida,
  piezaDeUso,
  valorEnRotulo,
} from './rotulos.ts';
import { lineasVivas, type Ocurrencia } from './texto.ts';

export interface Mirada {
  readonly maquina: Maquina;
  /** Si la escena enseña el sitio que ocupa cada bloque. */
  readonly conMemoria: boolean;
}

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const DURACIONES: Readonly<Record<DuracionDeObjeto, string>> = {
  automatica: 'automática',
  estatica: 'estática',
  hilo: 'de hilo',
  dinamica: 'dinámica',
};

const QUE_DURA: Readonly<Record<Duracion, string>> = {
  automatica: 'Su sitio se reserva al entrar en su bloque y se devuelve al salir.',
  estatica: 'Su sitio existe desde antes de `main` hasta que el programa termina.',
  hilo: 'Cada hilo tiene la suya, y dura lo que dura el hilo.',
};

const ENLACES: Readonly<Record<Enlace, string>> = {
  externo: 'externo: desde otro archivo se llega a la misma',
  interno: 'interno: solo se llega desde este archivo',
  ninguno: 'ninguno: nadie más puede nombrarla',
};

const norma = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'norma' });

/** Dónde dice la norma de C++ hasta dónde llega un nombre, según dónde se declara. */
const AMBITOS: Readonly<Record<Lugar, string>> = {
  archivo: '§6.4.2, párr. 1, y §6.4.6',
  bloque: '§6.4.2, párr. 1, y §6.4.3',
  parametro: '§6.4.2, párr. 1, y §6.4.4',
};

const enPasos = ({ desde, hasta }: Intervalo): string =>
  hasta === null ? `desde el paso ${desde}` : `del paso ${desde} al ${hasta}`;

/** La línea en la que está ahora la ejecución. */
export const lineaActual = (maquina: Maquina): number | null => maquina.columnas.at(-1)?.linea ?? null;

/** Las líneas en las que hay una llamada esperando a que vuelva otra. */
const lineasEnEspera = (maquina: Maquina): readonly number[] =>
  maquina.marcos.flatMap(({ lineaDeLlamada }) => (lineaDeLlamada === null ? [] : [lineaDeLlamada]));

const llamadaQueLlamo = (maquina: Maquina, llamada: Llamada): Llamada | undefined =>
  maquina.llamadas.findLast(
    (otra) => otra.id < llamada.id && (otra.hasta === null || otra.hasta >= llamada.desde),
  );

function padreDeObjeto(objeto: Objeto): IdPieza | null {
  if (objeto.dentroDe !== null) return piezaDeObjeto(objeto.dentroDe);
  return objeto.llamada === null ? null : piezaDeLlamada(objeto.llamada);
}

const usosDe = (maquina: Maquina, linea: number): readonly Ocurrencia[] =>
  maquina.analisis.texto.ocurrencias.filter((uso) => uso.linea === linea);

function texto(maquina: Maquina): PiezaViva {
  const { texto: suyo, declaraciones } = maquina.analisis;
  const vivas = lineasVivas(suyo);
  return {
    id: 'texto',
    padre: null,
    nombre: 'El texto del programa',
    valor: `${suyo.lineas.length} líneas`,
    explicacion:
      'No cambia mientras el programa corre. Por eso lo que depende solo del texto, como dónde se ve cada nombre, está dibujado entero desde el principio.',
    partes: [
      ...suyo.lineas.filter(({ numero }) => vivas.has(numero)).map(({ numero }) => piezaDeLinea(numero)),
      ...declaraciones.map(({ id }) => piezaDeNombre(id)),
    ],
    relaciones: [],
  };
}

function linea(maquina: Maquina, numero: number): PiezaViva | null {
  if (!lineasVivas(maquina.analisis.texto).has(numero)) return null;
  const escrito = maquina.analisis.texto.lineas
    .filter((una) => una.numero === numero)
    .flatMap(({ fragmentos }) => fragmentos.map(({ texto }) => texto))
    .join('')
    .trim();
  const veces = maquina.columnas.filter((columna) => columna.linea === numero).length;
  const espera = lineasEnEspera(maquina).includes(numero);
  const error = maquina.analisis.errores.find((uno) => uno.linea === numero);
  const actual = lineaActual(maquina) === numero;
  const diagnostico = error === undefined ? undefined : DIAGNOSTICOS[error.regla];
  return {
    id: piezaDeLinea(numero),
    padre: 'texto',
    nombre: `La línea ${numero}`,
    // Lo escrito va delante: para quien no ve el dibujo, el nombre de la pieza es todo lo que hay de la línea.
    valor: `\`${escrito}\` · ${
      error !== undefined
        ? 'no compila'
        : actual
          ? 'la ejecución está aquí'
          : espera
            ? 'espera a que vuelva una llamada'
            : 'nadie la ejecuta ahora'
    }`,
    explicacion:
      diagnostico !== undefined
        ? `${diagnostico.enClaro} GCC lo dice así: \`${diagnostico.gcc}\`. Y Clang, así: \`${diagnostico.clang}\`.`
        : espera
          ? 'Aquí se ha hecho una llamada. Cuando vuelva, la ejecución sigue en esta misma línea.'
          : 'Una fila del dibujo. La ejecución pasa por ella tantas veces como haga falta, o ninguna.',
    cifras: [{ nombre: 'Pasos que se han dado en ella', valor: String(veces), categoria: 'ilustracion' }],
    partes: usosDe(maquina, numero)
      .filter(({ clave }) => clave in maquina.analisis.resoluciones)
      .map(({ clave }) => piezaDeUso(clave)),
    relaciones: [],
  };
}

/** Una aparición de un nombre en el texto. A qué objeto lleva depende del momento. */
function uso(maquina: Maquina, id: IdPieza): PiezaViva | null {
  const suyo = maquina.analisis.texto.ocurrencias.find(({ clave }) => piezaDeUso(clave) === id);
  const declaracion = suyo === undefined ? undefined : maquina.analisis.resoluciones[suyo.clave];
  if (suyo === undefined || declaracion === undefined) return null;
  const objeto = objetoDe(maquina, declaracion);
  const relaciones: RelacionViva[] = [
    {
      tipo: 'describe',
      hacia: piezaDeNombre(declaracion),
      explicacion: 'Es una de las veces que se escribe ese nombre dentro de su ámbito.',
    },
  ];
  if (objeto !== undefined)
    relaciones.push({
      tipo: 'apunta',
      matiz: 'designa',
      hacia: piezaDeObjeto(objeto.id),
      explicacion: 'Es el objeto al que se refiere en este instante. En otro puede ser otro.',
    });
  return {
    id,
    padre: piezaDeLinea(suyo.linea),
    nombre: `El nombre \`${suyo.nombre}\` en la línea ${suyo.linea}`,
    valor:
      objeto === undefined ? 'ahora no se refiere a nada' : `se refiere a ${nombreDeObjeto(maquina, objeto)}`,
    explicacion: suyo.declara
      ? 'Aquí se declara. El ámbito del nombre empieza justo detrás, antes incluso de su valor inicial.'
      : 'Quien lee el texto sabe a qué declaración lleva. A qué objeto lleva solo se sabe al ejecutar.',
    partes: [],
    relaciones,
  };
}

const enLineas = (desde: number, hasta: number): string =>
  desde === hasta ? `línea ${desde}` : `líneas ${desde} a ${hasta}`;

function nombre(maquina: Maquina, declaracion: DeclaracionAnalizada): PiezaViva {
  const { id, ambito, duracion, enlace, linea: enLaLinea } = declaracion;
  const objeto = objetoDe(maquina, id);
  return {
    id: piezaDeNombre(id),
    padre: 'texto',
    nombre: `El ámbito de \`${declaracion.nombre}\``,
    ingles: 'scope',
    valor: enLineas(ambito.desde.linea, ambito.hasta),
    explicacion:
      '¿Dónde se puede escribir este nombre? En estas líneas, y no cambian mientras el programa corre: empiezan justo detrás de la declaración y acaban con su bloque o con el archivo.',
    cifras: [
      norma('Se declara en', `línea ${enLaLinea}`),
      norma('Enlace', ENLACES[enlace]),
      norma('Duración del almacenamiento', DURACIONES[duracion]),
    ],
    cita:
      maquina.programa.lenguaje === 'c'
        ? { recurso: C23, lugar: '§6.2.1, párr. 4 y 7' }
        : { recurso: CPP23, lugar: AMBITOS[declaracion.lugar] },
    partes: ambito.huecos.map((_, cual) => `${piezaDeNombre(id)}/hueco-${cual + 1}`),
    relaciones:
      objeto === undefined
        ? []
        : [
            {
              tipo: 'apunta',
              matiz: 'designa',
              hacia: piezaDeObjeto(objeto.id),
              explicacion: QUE_DURA[duracion],
            },
          ],
  };
}

function hueco(maquina: Maquina, declaracion: DeclaracionAnalizada, cual: number): PiezaViva | null {
  const suyo = declaracion.ambito.huecos[cual - 1];
  if (suyo === undefined) return null;
  return {
    id: `${piezaDeNombre(declaracion.id)}/hueco-${cual}`,
    padre: piezaDeNombre(declaracion.id),
    nombre: `Donde otra \`${declaracion.nombre}\` oculta a esta`,
    valor: enLineas(suyo.desde.linea, suyo.hasta),
    explicacion: 'En estas líneas el nombre se refiere a la de dentro. La de fuera sigue donde estaba.',
    cita:
      maquina.programa.lenguaje === 'c'
        ? { recurso: C23, lugar: '§6.2.1, párr. 4' }
        : { recurso: CPP23, lugar: '§6.4.2, párr. 2' },
    partes: [],
    relaciones: [
      { tipo: 'apunta', hacia: piezaDeNombre(suyo.por), explicacion: 'La declaración que la oculta.' },
    ],
  };
}

function explicacionDeObjeto(maquina: Maquina, objeto: Objeto): string {
  if (objeto.tipo === 'Faro')
    return 'Un objeto construido a mano en un sitio que ya estaba reservado. Vive desde que acaba su constructor hasta que empieza su destructor, y el sitio dura más que él.';
  if (objeto.tipo === 'almacen')
    return 'Bytes reservados para que quepa un faro. Puede haber sitio sin que haya ningún faro dentro.';
  if (esDelMonton(objeto))
    return objeto.inalcanzableDesde === null
      ? 'No tiene nombre: solo se llega a él con un puntero. Dura hasta que alguien lo libera.'
      : 'Sigue reservado y nadie guarda su dirección, así que nadie podrá liberarlo. Es una fuga.';
  const declaracion = maquina.analisis.declaraciones.find(({ id }) => id === objeto.declaracion);
  const dura = declaracion === undefined ? '' : QUE_DURA[declaracion.duracion];
  if (objeto.sitio.hasta !== null)
    return objeto.duracion === 'automatica'
      ? `${dura} Este ya acabó. Si se vuelve a entrar en su bloque, habrá otro, sin nada de lo que tuvo este.`
      : dura;
  if (objeto.vida === null)
    return `${dura} El sitio ya está, y en C++ el objeto no vive hasta que se inicializa.`;
  return dura;
}

const flechaDe = (id: number): IdPieza => `${piezaDeObjeto(id)}/flecha`;

/** El puntero que guarda un objeto, si guarda alguno que no sea nulo. */
function destinoDe(maquina: Maquina, objeto: Objeto): Objeto | null {
  const valor = objeto.sitio.hasta === null ? valorActual(objeto) : null;
  return valor?.clase === 'puntero' && valor.a !== null ? (maquina.objetos[valor.a - 1] ?? null) : null;
}

function objeto(maquina: Maquina, suyo: Objeto): PiezaViva {
  const { id, sitio, vida, duracion, bytes, inalcanzableDesde } = suyo;
  const destino = destinoDe(maquina, suyo);
  const relaciones: RelacionViva[] =
    suyo.declaracion === null
      ? []
      : [
          {
            tipo: 'describe',
            hacia: piezaDeNombre(suyo.declaracion),
            explicacion: 'Con este nombre se llega a él, en las líneas en las que se ve.',
          },
        ];
  return {
    id: piezaDeObjeto(id),
    padre: padreDeObjeto(suyo),
    nombre: conMayuscula(nombreDeObjeto(maquina, suyo)),
    valor: valorEnRotulo(suyo),
    explicacion: explicacionDeObjeto(maquina, suyo),
    cifras: [
      norma('Duración del almacenamiento', DURACIONES[duracion]),
      norma('Tiene sitio', enPasos(sitio)),
      norma('Vive', vida === null ? 'todavía no' : enPasos(vida)),
      { nombre: 'Ocupa', valor: `${bytes} bytes`, categoria: 'abi', matiz: 'en x86-64 con Linux' },
      ...(inalcanzableDesde === null
        ? []
        : // Ninguna de las dos normas habla de llegar a un bloque: lo ha buscado el modelo.
          [
            {
              nombre: 'Nadie llega a él',
              valor: `desde el paso ${inalcanzableDesde}`,
              categoria: 'ilustracion',
            },
          ]),
    ],
    cita:
      maquina.programa.lenguaje === 'c'
        ? { recurso: C23, lugar: esDelMonton(suyo) ? '§6.2.4 y §7.24.3' : '§6.2.4' }
        : {
            recurso: CPP23,
            // El cero que tiene una variable estática antes de inicializarse se lo pone §6.9.3.2.
            lugar:
              duracion === 'estatica' || duracion === 'hilo'
                ? '§6.7.3, §6.7.5 y §6.9.3.2, párr. 2'
                : '§6.7.3 y §6.7.5',
          },
    partes: [
      ...maquina.objetos.filter(({ dentroDe }) => dentroDe === id).map((otro) => piezaDeObjeto(otro.id)),
      ...(destino === null ? [] : [flechaDe(id)]),
    ],
    relaciones,
  };
}

function flecha(maquina: Maquina, suyo: Objeto): PiezaViva | null {
  const destino = destinoDe(maquina, suyo);
  if (destino === null) return null;
  const donde = nombreDeObjeto(maquina, destino);
  const [haySitio, hayVida] = [destino.sitio.hasta === null, destino.vida?.hasta === null];
  return {
    id: flechaDe(suyo.id),
    padre: piezaDeObjeto(suyo.id),
    nombre: `La dirección que guarda ${nombreDeObjeto(maquina, suyo)}`,
    valor: haySitio
      ? hayVida
        ? `lleva a ${donde}`
        : `lleva a ${donde}, que no vive`
      : `lleva a donde estuvo ${donde}`,
    explicacion: haySitio
      ? 'Guardar una dirección no alarga la vida de lo que hay en ella.'
      : 'El puntero no se entera de que lo que había al otro lado ha acabado. Sigue guardando la misma dirección, y usarla ya no tiene sentido: es un puntero colgante.',
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: piezaDeObjeto(destino.id),
        explicacion: haySitio
          ? 'Siguiéndola se llega a este objeto.'
          : 'Aquí llevaba, y aquí ya no hay nada.',
      },
    ],
  };
}

function llamada(maquina: Maquina, suya: Llamada): PiezaViva {
  const quien = llamadaQueLlamo(maquina, suya);
  const marco = maquina.marcos.find((uno) => uno.llamada === suya.id);
  const ha = suya.hasta === null ? (marco?.fase === 'esperando' ? 'esperando' : 'en marcha') : 'ha vuelto';
  return {
    id: piezaDeLlamada(suya.id),
    padre: quien === undefined ? null : piezaDeLlamada(quien.id),
    nombre: conMayuscula(nombreDeLlamada(maquina, suya)),
    valor: ha,
    explicacion:
      'Entre que empieza y vuelve, la línea quebrada baja por el texto de su función. Cada llamada tiene sus propias variables automáticas, y se acaban con ella.',
    cifras: [
      norma('Está en marcha', enPasos(suya)),
      ...(suya.lineaDeLlamada === null ? [] : [norma('Se la llama desde', `línea ${suya.lineaDeLlamada}`)]),
    ],
    partes: [
      ...maquina.llamadas
        .filter((otra) => llamadaQueLlamo(maquina, otra)?.id === suya.id)
        .map(({ id }) => piezaDeLlamada(id)),
      ...maquina.objetos.filter((uno) => uno.llamada === suya.id).map(({ id }) => piezaDeObjeto(id)),
    ],
    relaciones:
      quien === undefined
        ? []
        : [
            {
              tipo: 'precede',
              hacia: piezaDeLlamada(quien.id),
              explicacion: 'Tiene que volver antes de que quien la llamó pueda seguir.',
            },
          ],
  };
}

function salida({ salida: lineas }: Maquina, id: IdPieza): PiezaViva | null {
  const cual = lineas.findIndex((_, lugar) => piezaDeSalida(lugar + 1) === id);
  if (cual !== -1)
    return {
      id,
      padre: 'salida',
      nombre: `Lo que se imprime en ${ordinal(cual + 1)} lugar`,
      valor: lineas[cual] ?? '',
      explicacion:
        'Una copia que sale del programa. Aunque la variable cambie después, esto se queda como está.',
      partes: [],
      relaciones: [],
    };
  if (id !== 'salida') return null;
  return {
    id,
    padre: null,
    nombre: 'Lo que imprime el programa',
    valor: lineas.length === 0 ? 'nada todavía' : lineas.join(' · '),
    explicacion: 'Lo que se vería en la terminal. Un punto separa cada línea de la siguiente.',
    partes: lineas.map((_, lugar) => piezaDeSalida(lugar + 1)),
    relaciones: [],
  };
}

// El sitio que ocupa cada bloque, en la escena de los paréntesis.

/** Los bloques que se reparten: los arrays de la pila o lo que se ha pedido a `malloc`. */
export const repartoDe = (maquina: Maquina, paso = maquina.paso): Reparto =>
  repartir(
    maquina.objetos.filter(({ tipo }) => tipo === 'bytes'),
    paso,
  );

function memoria(maquina: Maquina, id: IdPieza): PiezaViva | null {
  const { trozos, marca, huecos } = repartoDe(maquina);
  const ocupados = trozos.reduce((total, { bytes }) => total + bytes, 0);
  if (id === 'memoria')
    return {
      id,
      padre: null,
      nombre: 'El sitio en la memoria',
      valor: `${ocupados} bytes ocupados`,
      explicacion: 'Dónde ha caído cada bloque, contando desde abajo. Un bloque no se mueve mientras existe.',
      categoria: 'ilustracion',
      partes: [
        'memoria/marca',
        ...huecos.map(({ desde }) => `memoria/hueco-${desde}`),
        ...trozos.map((trozo) => `memoria/trozo-${trozo.objeto}`),
      ],
      relaciones: [],
    };
  if (id === 'memoria/marca')
    return {
      id,
      padre: 'memoria',
      nombre: 'La marca',
      valor: `${marca} bytes`,
      explicacion:
        'Hasta dónde llega lo reservado. Baja cuando se devuelve lo que está arriba del todo, y no puede bajar si lo que se devuelve tiene algo encima.',
      categoria: 'ilustracion',
      partes: [],
      relaciones: [],
    };
  const trozo = trozos.find((uno) => id === `memoria/trozo-${uno.objeto}`);
  const bloque = trozo === undefined ? undefined : maquina.objetos[trozo.objeto - 1];
  if (trozo !== undefined && bloque !== undefined)
    return {
      id,
      padre: 'memoria',
      nombre: `Donde está ${nombreDeObjeto(maquina, bloque)}`,
      valor: `del ${trozo.desde} al ${trozo.desde + trozo.bytes - 1}`,
      explicacion: `Ocupa ${trozo.bytes} bytes, y no se mueve de ahí hasta que se devuelve.`,
      categoria: 'ilustracion',
      partes: [],
      relaciones: [
        { tipo: 'posee', hacia: piezaDeObjeto(trozo.objeto), explicacion: 'Es el sitio de este bloque.' },
      ],
    };
  const suyo = huecos.find(({ desde }) => id === `memoria/hueco-${desde}`);
  if (suyo === undefined) return null;
  return {
    id,
    padre: 'memoria',
    nombre: `El hueco del byte ${suyo.desde}`,
    valor: `${suyo.bytes} bytes libres`,
    explicacion:
      'Se devolvió, y encima quedó algo que no se puede mover. Alguien tiene que apuntar que está libre para volver a usarlo.',
    categoria: 'ilustracion',
    partes: [],
    relaciones: [],
  };
}

export function piezas({ maquina, conMemoria }: Mirada): readonly IdPieza[] {
  return [
    'texto',
    ...maquina.llamadas
      .filter((una) => llamadaQueLlamo(maquina, una) === undefined)
      .map(({ id }) => piezaDeLlamada(id)),
    ...maquina.objetos.filter((uno) => padreDeObjeto(uno) === null).map(({ id }) => piezaDeObjeto(id)),
    ...(conMemoria ? ['memoria'] : ['salida']),
  ];
}

function examinarSinContraer({ maquina, conMemoria }: Mirada, id: IdPieza): PiezaViva | null {
  if (id === 'texto') return texto(maquina);
  if (id.startsWith('salida')) return conMemoria ? null : salida(maquina, id);
  if (id.startsWith('memoria')) return conMemoria ? memoria(maquina, id) : null;
  if (id.startsWith('uso/')) return uso(maquina, id);
  if (id.startsWith('nombre/')) {
    const [, declaracion = '', cual] = /^nombre\/(.+?)(?:\/hueco-(\d+))?$/u.exec(id) ?? [];
    const suya = maquina.analisis.declaraciones.find((una) => una.id === declaracion);
    if (suya === undefined) return null;
    return cual === undefined ? nombre(maquina, suya) : hueco(maquina, suya, Number(cual));
  }
  const [, clase, numero = '', resto] = /^(linea|objeto|llamada)-([1-9]\d*)(\/flecha)?$/u.exec(id) ?? [];
  const cual = Number(numero);
  if (clase === 'linea' && resto === undefined) return linea(maquina, cual);
  if (clase === 'llamada' && resto === undefined) {
    const suya = maquina.llamadas[cual - 1];
    return suya === undefined ? null : llamada(maquina, suya);
  }
  const suyo = clase === 'objeto' ? maquina.objetos[cual - 1] : undefined;
  if (suyo === undefined) return null;
  return resto === undefined ? objeto(maquina, suyo) : flecha(maquina, suyo);
}

export function examinar(mirada: Mirada, id: IdPieza): PiezaViva | null {
  const pieza = examinarSinContraer(mirada, id);
  return pieza === null ? null : { ...pieza, nombre: contraer(pieza.nombre), valor: contraer(pieza.valor) };
}
