/**
 * Las piezas de la mesa `envios`, que son todo lo que se dibuja y se puede señalar.
 *
 *   reloj                    lo que llevamos y cuánto se ha solapado
 *   procesador               lo que hace ahora, y dentro su programa
 *   orden-ida-3              una instrucción del programa: orden-evento-3, orden-espera-3, orden-uso-3…
 *   stream-2                 una cola de órdenes
 *   motor-de-ida, sm, motor-de-vuelta   lo que trabaja en la GPU
 *   buferes, bufer-1         los búferes fijados del controlador (solo con memoria paginable)
 *   trozo-3                  una parte de los datos: dónde está ahora
 *   trozo-3/ida              la orden de subirlo, que va del programa al stream y del stream a su motor
 *   trozo-3/ida/tramo-2      un tramo de una copia escondida
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytes as enBytes, caudal, porcentaje, tiempo } from '../comun/cifras.ts';
import { aLaVez, carrilMasOcupado, delProcesador, ocupado, unoTrasOtro } from './cuentas.ts';
import type { MedidasDeEnvios } from './maquina.ts';
import { FASES } from './programa.ts';
import type { Fase, Instruccion } from './programa.ts';
import { acabo, anteriorDe, empezo, esEscondida, llego } from './simulacion.ts';
import type { EstadoDeEnvios, Operacion } from './simulacion.ts';
import {
  LA_ORDEN,
  MOTOR_DE,
  delTrozo,
  enCodigo,
  mayuscula,
  operacion as idDeOperacion,
  orden as idDeOrden,
} from './textos.ts';

const cifra = (nombre: string, valor: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  ...(matiz === undefined ? {} : { matiz }),
});

const idDe = ({ trozo, fase }: Operacion): IdPieza => idDeOperacion(trozo, fase);

/** Los streams que usa algún trozo, en orden. */
const streamsUsados = ({ operaciones }: EstadoDeEnvios): readonly number[] =>
  [...new Set(operaciones.map(({ stream }) => stream))].sort((a, b) => a - b);

const conBuferes = ({ plan }: EstadoDeEnvios): boolean => plan.memoria === 'paginable';

export function raices(estado: EstadoDeEnvios): readonly IdPieza[] {
  return [
    'reloj',
    'procesador',
    ...(conBuferes(estado) ? ['buferes'] : []),
    ...streamsUsados(estado).map((stream) => `stream-${String(stream)}`),
    ...FASES.map((fase) => MOTOR_DE[fase]),
    ...Array.from({ length: estado.plan.trozos }, (_, i) => `trozo-${String(i + 1)}`),
  ];
}

/** Dónde está una orden: en el programa, en su stream o en su motor. */
function padreDe(operacion: Operacion): IdPieza {
  if (empezo(operacion) !== null) return MOTOR_DE[operacion.fase];
  return operacion.encolada === null
    ? `trozo-${String(operacion.trozo)}`
    : `stream-${String(operacion.stream)}`;
}

const partesDe = ({ operaciones }: EstadoDeEnvios, padre: IdPieza): readonly IdPieza[] =>
  operaciones.filter((operacion) => padreDe(operacion) === padre).map(idDe);

function elReloj(estado: EstadoDeEnvios): PiezaViva {
  const { ahora } = estado;
  const seguido = unoTrasOtro(estado);
  return {
    id: 'reloj',
    padre: null,
    nombre: 'El reloj',
    valor: tiempo(ahora),
    explicacion:
      'El tiempo que ha pasado desde la primera orden. Si los tres motores trabajaran por turnos, el total sería la suma de lo que tarda cada uno. Si pudieran ir siempre a la vez, sería lo que tarda el más ocupado.',
    cifras: [
      cifra('Uno detrás de otro', tiempo(seguido)),
      cifra('El motor más ocupado', tiempo(carrilMasOcupado(estado))),
      cifra('Con dos motores o más a la vez', tiempo(aLaVez(estado, 2))),
      cifra('Con los tres a la vez', tiempo(aLaVez(estado, 3))),
    ],
    partes: [],
    relaciones: [],
  };
}

/** Qué hace el procesador ahora mismo, dicho en pocas palabras. */
function quehacer(estado: EstadoDeEnvios): string {
  const { procesador, programa, turno } = estado;
  const suya = programa[turno];
  switch (procesador.tipo) {
    case 'llama':
      return suya?.tipo === 'encolar'
        ? `Encolando ${LA_ORDEN[suya.fase]} ${delTrozo(suya.trozo)}`
        : 'Llamando a CUDA';
    case 'llena':
      return 'Llenando un búfer';
    case 'vacia':
      return 'Vaciando un búfer';
    case 'usa':
      return `Sumando el trozo ${String(procesador.trozo)}`;
    case 'espera':
      return 'Parado, esperando a la GPU';
    case 'termina':
      return 'Ha terminado';
  }
}

function aQuienEspera({ procesador, operaciones }: EstadoDeEnvios): readonly RelacionViva[] {
  if (procesador.tipo !== 'espera') return [];
  const { motivo } = procesador;
  const pendiente = (cuales: readonly Operacion[]): readonly RelacionViva[] => {
    const ultima = cuales.filter((una) => una.encolada !== null && acabo(una) === null).at(-1);
    return ultima === undefined
      ? []
      : [
          {
            tipo: 'espera',
            hacia: idDe(ultima),
            explicacion: 'No seguirá con su programa hasta que esta orden acabe.',
          },
        ];
  };
  switch (motivo.tipo) {
    case 'stream':
      return pendiente(operaciones.filter(({ stream }) => stream === motivo.stream));
    case 'evento':
      return pendiente(operaciones.filter(({ trozo }) => trozo === motivo.trozo));
    case 'todo':
      return pendiente(operaciones);
    case 'bufer':
    case 'tramo':
      return [
        {
          tipo: 'espera',
          hacia: 'buferes',
          explicacion: 'Sin un búfer en el que trabajar no puede seguir con la copia.',
        },
      ];
  }
}

function elProcesador(estado: EstadoDeEnvios): PiezaViva {
  const { llama, llena, vacia, usa, espera } = delProcesador(estado);
  return {
    id: 'procesador',
    padre: null,
    nombre: 'El procesador',
    valor: quehacer(estado),
    explicacion:
      'Un hilo del programa, que reparte el trabajo. Encolar una orden le cuesta un par de microsegundos, y la GPU la hará cuando le toque. Si espera un resultado, no encola nada mientras tanto.',
    cifras: [
      cifra('Encolando y anotando', tiempo(llama)),
      ...(conBuferes(estado) ? [cifra('Copiando de un búfer a otro', tiempo(llena + vacia))] : []),
      ...(estado.plan.usar ? [cifra('Usando resultados', tiempo(usa))] : []),
      cifra('Parado', tiempo(espera)),
    ],
    partes: estado.programa.map(idDeOrden),
    relaciones: aQuienEspera(estado),
  };
}

function nombreDeOrden(instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'encolar':
      return `Encolar ${LA_ORDEN[instruccion.fase]} ${delTrozo(instruccion.trozo)}`;
    case 'anotar-evento':
      return `Dejar un evento detrás ${delTrozo(instruccion.trozo)}`;
    case 'esperar-evento':
      return `Esperar el evento ${delTrozo(instruccion.trozo)}`;
    case 'esperar-stream':
      return `Esperar al stream ${String(instruccion.stream)}`;
    case 'esperar-todo':
      return 'Esperar a toda la GPU';
    case 'usar':
      return `Sumar el resultado ${delTrozo(instruccion.trozo)}`;
  }
}

function unaOrden(estado: EstadoDeEnvios, id: IdPieza): PiezaViva | null {
  const sitio = estado.programa.findIndex((una) => idDeOrden(una) === id);
  const instruccion = estado.programa[sitio];
  if (instruccion === undefined) return null;
  const { turno, ratos, procesador } = estado;
  const suyos = ratos.filter(({ orden }) => orden === sitio);
  const primero = suyos[0];
  const ultimo = suyos.at(-1);
  const cuando = ((): string => {
    if (sitio < turno) {
      return ultimo === undefined || primero === undefined
        ? 'Hecha'
        : `Hecha en ${tiempo(ultimo.hasta - primero.desde)}`;
    }
    return sitio === turno && procesador.tipo !== 'termina' ? 'En marcha' : 'Pendiente';
  })();
  const explicacion = {
    encolar:
      estado.plan.memoria === 'paginable' && instruccion.tipo === 'encolar' && instruccion.fase !== 'calculo'
        ? 'Pide una copia. Como la memoria del programa es paginable, la llamada no vuelve hasta que el procesador ha pasado los datos por los búferes del controlador.'
        : 'Pone una orden al final de un stream y vuelve. La orden se hará cuando le toque.',
    'anotar-evento':
      'Pone un evento al final de un stream. Ocurre cuando la GPU ha acabado todo lo que había delante.',
    'esperar-evento': 'Para al procesador hasta que ocurra ese evento.',
    'esperar-stream': 'Para al procesador hasta que ese stream se quede sin órdenes.',
    'esperar-todo': 'Para al procesador hasta que todos los streams se queden sin órdenes.',
    usar: 'El procesador lee el resultado y suma todos sus números.',
  }[instruccion.tipo];
  return {
    id,
    padre: 'procesador',
    nombre: nombreDeOrden(instruccion),
    valor: enCodigo(instruccion, estado),
    explicacion,
    cifras: [cifra('Estado', cuando)],
    partes: [],
    relaciones:
      instruccion.tipo === 'encolar'
        ? [
            {
              tipo: 'controla',
              hacia: idDeOperacion(instruccion.trozo, instruccion.fase),
              explicacion: 'Esta llamada es la que la pone en su stream.',
            },
          ]
        : [],
  };
}

function unStream(estado: EstadoDeEnvios, id: IdPieza): PiezaViva | null {
  const stream = Number(/^stream-([1-9]\d*)$/u.exec(id)?.[1]);
  if (!streamsUsados(estado).includes(stream)) return null;
  const cola = partesDe(estado, id);
  return {
    id,
    padre: null,
    nombre: `Stream ${String(stream)}`,
    valor:
      cola.length === 0
        ? 'Vacío'
        : `${String(cola.length)} ${cola.length === 1 ? 'orden' : 'órdenes'} en cola`,
    explicacion:
      'Una cola de órdenes. Dentro de un stream, cada orden empieza cuando ha acabado la anterior. Entre dos streams no hay ningún orden, y por eso sus órdenes pueden ir a la vez.',
    partes: cola,
    relaciones: FASES.filter((fase) =>
      estado.operaciones.some((una) => una.stream === stream && una.fase === fase && padreDe(una) === id),
    ).map((fase) => ({
      tipo: 'alimenta' as const,
      hacia: MOTOR_DE[fase],
      explicacion: 'Le dará una orden cuando la que tiene delante haya acabado.',
    })),
  };
}

const QUE_ES: Readonly<Record<Fase, { readonly nombre: string; readonly explicacion: string }>> = {
  ida: {
    nombre: 'El motor de copia de ida',
    explicacion:
      'Lleva datos de la memoria del ordenador a la de la tarjeta por el bus PCIe, sin ocupar al procesador ni a los SM. Hace una copia cada vez.',
  },
  calculo: {
    nombre: 'Los SM',
    explicacion:
      'Los 36 procesadores de la GPU, que ejecutan los kernels. Los dos kernels de esta mesa llenan la tarjeta entera, así que se hacen de uno en uno.',
  },
  vuelta: {
    nombre: 'El motor de copia de vuelta',
    explicacion:
      'Trae datos de la memoria de la tarjeta a la del ordenador por el otro sentido del bus PCIe. Hace una copia cada vez, y puede trabajar a la vez que el de ida.',
  },
};

function unMotor(estado: EstadoDeEnvios, fase: Fase): PiezaViva {
  const { enMarcha } = estado.motores[fase];
  const suya = enMarcha === null ? undefined : estado.operaciones[enMarcha.operacion];
  const trabajado = ocupado(estado, fase);
  const id = MOTOR_DE[fase];
  return {
    id,
    padre: null,
    ...QUE_ES[fase],
    valor: suya === undefined ? 'Parado' : `Con el trozo ${String(suya.trozo)}`,
    cifras: [
      cifra('Ha trabajado', tiempo(trabajado)),
      cifra('Del tiempo total', porcentaje(estado.ahora === 0 ? 0 : trabajado / estado.ahora)),
    ],
    partes: partesDe(estado, id),
    relaciones:
      fase === 'ida'
        ? [{ tipo: 'alimenta', hacia: 'sm', explicacion: 'Lo que sube es lo que los SM van a calcular.' }]
        : fase === 'calculo'
          ? [
              {
                tipo: 'alimenta',
                hacia: 'motor-de-vuelta',
                explicacion: 'Lo que calculan es lo que después hay que bajar.',
              },
            ]
          : [],
  };
}

/** Los búferes que hay, con el tramo que tiene cada uno. Los tramos los van ocupando por turnos. */
function ocupantes(estado: EstadoDeEnvios, medidas: MedidasDeEnvios): readonly (string | null)[] {
  const sitios: (string | null)[] = Array.from({ length: medidas.escondida.buferes }, () => null);
  for (const operacion of estado.operaciones) {
    if (!esEscondida(estado.plan, operacion.fase)) continue;
    operacion.tramos.forEach(({ bufer, motor }, i) => {
      const [entra, sale] = operacion.fase === 'ida' ? [bufer, motor] : [motor, bufer];
      if (entra === null || (sale !== null && sale.hasta !== null)) return;
      sitios[i % sitios.length] = `Trozo ${String(operacion.trozo)}, tramo ${String(i + 1)}`;
    });
  }
  return sitios;
}

function losBuferes(estado: EstadoDeEnvios, id: IdPieza, medidas: MedidasDeEnvios): PiezaViva | null {
  if (!conBuferes(estado)) return null;
  const sitios = ocupantes(estado, medidas);
  if (id === 'buferes') {
    const llenos = sitios.filter((uno) => uno !== null).length;
    return {
      id,
      padre: null,
      nombre: 'Los búferes del controlador',
      ingles: 'staging buffers',
      valor: `${String(llenos)} de ${String(sitios.length)} ocupados`,
      explicacion: `Memoria fijada que el controlador tiene reservada. El motor de copia no puede leer la memoria paginable del programa, así que el procesador pasa los datos por aquí de ${enBytes(medidas.escondida.tramo)} en ${enBytes(medidas.escondida.tramo)}.`,
      cifras: [
        cifra(
          'Tamaño de cada uno',
          enBytes(medidas.escondida.tramo),
          'deducido de los tiempos: no está documentado',
        ),
      ],
      partes: sitios.map((_, i) => `bufer-${String(i + 1)}`),
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'motor-de-ida',
          explicacion:
            'De aquí sí puede leer el motor de copia sin que el sistema operativo le mueva las páginas.',
        },
      ],
    };
  }
  const numero = Number(/^bufer-([1-9]\d*)$/u.exec(id)?.[1]);
  const dentro = sitios[numero - 1];
  if (dentro === undefined) return null;
  return {
    id,
    padre: 'buferes',
    nombre: `Búfer ${String(numero)}`,
    valor: dentro ?? 'Libre',
    explicacion:
      dentro === null
        ? 'Está libre: el procesador o el motor de vuelta pueden dejar aquí un tramo.'
        : 'Tiene un tramo que todavía no ha llegado a su sitio. Mientras lo tenga, no se puede usar para otro.',
    partes: [],
    relaciones: [],
  };
}

/** Dónde están los datos de un trozo. */
function paradero(estado: EstadoDeEnvios, trozo: number): string {
  const de = (fase: Fase): Operacion | undefined =>
    estado.operaciones.find((una) => una.trozo === trozo && una.fase === fase);
  const [ida, calculo, vuelta] = [de('ida'), de('calculo'), de('vuelta')];
  if (ida === undefined || calculo === undefined || vuelta === undefined) return 'En ningún sitio';
  if (estado.usos.some((uso) => uso.trozo === trozo && !uso.aTiempo)) return 'Usado antes de llegar';
  if (estado.usos.some((uso) => uso.trozo === trozo)) return 'De vuelta y usado';
  if (llego(vuelta) !== null) return 'De vuelta en el ordenador';
  if (empezo(vuelta) !== null) return 'Bajando';
  if (acabo(calculo) !== null) return 'Calculado, en la GPU';
  if (empezo(calculo) !== null) return 'Calculándose';
  if (acabo(ida) !== null) return 'En la GPU, sin calcular';
  return empezo(ida) !== null ? 'Subiendo' : 'En el ordenador';
}

function unTrozo(estado: EstadoDeEnvios, id: IdPieza): PiezaViva | null {
  const trozo = Number(/^trozo-([1-9]\d*)$/u.exec(id)?.[1]);
  const suyas = estado.operaciones.filter((una) => una.trozo === trozo);
  const [ida] = suyas;
  if (ida === undefined) return null;
  return {
    id,
    padre: null,
    nombre: `Trozo ${String(trozo)}`,
    valor: paradero(estado, trozo),
    explicacion:
      'Una parte de los datos, que se sube, se calcula y se baja por separado. Mientras sus órdenes no estén en un stream, el programa todavía puede cambiarlo de sitio.',
    cifras: [cifra('Tamaño', enBytes(ida.bytes)), cifra('Stream', String(ida.stream))],
    partes: partesDe(estado, id),
    relaciones: suyas
      .filter((una) => padreDe(una) !== id)
      .map((una) => ({
        tipo: 'necesita' as const,
        hacia: idDe(una),
        explicacion: 'Sin esta orden, sus datos no llegan al paso siguiente.',
      })),
  };
}

/** Por qué no ha empezado todavía una orden que ya está en su stream. */
function porQueEspera(estado: EstadoDeEnvios, indice: number): readonly RelacionViva[] {
  const suya = estado.operaciones[indice];
  if (suya === undefined || suya.encolada === null || empezo(suya) !== null) return [];
  const previa = anteriorDe(estado, indice);
  if (previa !== null && acabo(previa) === null) {
    return [
      {
        tipo: 'espera',
        hacia: idDe(previa),
        explicacion: 'Va delante en el mismo stream, y dentro de un stream todo va en orden.',
      },
    ];
  }
  const { enMarcha } = estado.motores[suya.fase];
  const ocupante = enMarcha === null ? undefined : estado.operaciones[enMarcha.operacion];
  return ocupante === undefined
    ? []
    : [
        {
          tipo: 'espera',
          hacia: idDe(ocupante),
          explicacion: 'Tiene ocupado el motor que las dos necesitan, y cada motor hace una cosa a la vez.',
        },
      ];
}

function cuandoFue(operacion: Operacion, ahora: number): readonly Cifra[] {
  const { encolada } = operacion;
  const [desde, hasta] = [empezo(operacion), acabo(operacion)];
  if (encolada === null) return [];
  return [
    cifra('Entró en la cola', `a los ${tiempo(encolada)}`),
    ...(desde === null
      ? []
      : [cifra('Empezó', `a los ${tiempo(desde)}`), cifra('Lleva', tiempo((hasta ?? ahora) - desde))]),
    ...(desde === null || hasta === null || operacion.fase === 'calculo'
      ? []
      : [cifra('Caudal', caudal(operacion.bytes / (hasta - desde)))]),
  ];
}

/** Bytes que el procesador ya ha metido en un búfer, o ya ha sacado de él. */
const porLosBuferes = ({ tramos }: Operacion): number =>
  tramos.reduce((suma, { bytes, bufer }) => suma + (bufer !== null && bufer.hasta !== null ? bytes : 0), 0);

function estadoDe(operacion: Operacion): string {
  if (acabo(operacion) !== null) return 'Ha acabado';
  if (empezo(operacion) !== null) return 'En marcha';
  return operacion.encolada === null ? 'Sin encolar' : 'En cola';
}

const QUE_HACE: Readonly<Record<Fase, string>> = {
  ida: 'Sube los datos del trozo a la memoria de la tarjeta.',
  calculo: 'Hace las cuentas del trozo con los datos que ya están en la tarjeta.',
  vuelta: 'Baja el resultado del trozo a la memoria del programa.',
};

function unaOperacion(estado: EstadoDeEnvios, id: IdPieza): PiezaViva | null {
  const partes = /^trozo-([1-9]\d*)\/(ida|calculo|vuelta)(?:\/tramo-([1-9]\d*))?$/u.exec(id);
  const indice = estado.operaciones.findIndex(
    (una) => una.trozo === Number(partes?.[1]) && una.fase === partes?.[2],
  );
  const suya = estado.operaciones[indice];
  if (suya === undefined) return null;
  const varios = suya.tramos.length > 1;
  if (partes?.[3] !== undefined) {
    const tramo = varios ? suya.tramos[Number(partes[3]) - 1] : undefined;
    if (tramo === undefined) return null;
    const { bufer, motor } = tramo;
    const pasos =
      suya.fase === 'ida'
        ? ([
            [motor, 'En la GPU', 'Cruzando el bus'],
            [bufer, 'En un búfer', 'Entrando en un búfer'],
          ] as const)
        : ([
            [bufer, 'En el ordenador', 'Saliendo del búfer'],
            [motor, 'En un búfer', 'Cruzando el bus'],
          ] as const);
    const visto = pasos.find(([cuando]) => cuando !== null);
    return {
      id,
      padre: idDe(suya),
      nombre: `Tramo ${partes[3]} de ${LA_ORDEN[suya.fase]} ${delTrozo(suya.trozo)}`,
      valor:
        visto === undefined
          ? suya.fase === 'ida'
            ? 'En el ordenador'
            : 'En la GPU'
          : visto[0]?.hasta === null
            ? visto[2]
            : visto[1],
      explicacion: 'Un pedazo de la copia que cabe en un búfer del controlador.',
      cifras: [cifra('Tamaño', enBytes(tramo.bytes))],
      partes: [],
      relaciones: [],
    };
  }
  return {
    id,
    padre: padreDe(suya),
    nombre: mayuscula(`${LA_ORDEN[suya.fase]} ${delTrozo(suya.trozo)}`),
    valor: estadoDe(suya),
    explicacion: QUE_HACE[suya.fase],
    cifras: [
      cifra('Tamaño', enBytes(suya.bytes)),
      ...(esEscondida(estado.plan, suya.fase)
        ? [cifra('Pasado por los búferes', enBytes(porLosBuferes(suya)))]
        : []),
      ...cuandoFue(suya, estado.ahora),
    ],
    partes: varios ? suya.tramos.map((_, i) => `${id}/tramo-${String(i + 1)}`) : [],
    relaciones: porQueEspera(estado, indice),
  };
}

export function examinar(estado: EstadoDeEnvios, id: IdPieza, medidas: MedidasDeEnvios): PiezaViva | null {
  if (id === 'reloj') return elReloj(estado);
  if (id === 'procesador') return elProcesador(estado);
  if (id === 'buferes' || id.startsWith('bufer-')) return losBuferes(estado, id, medidas);
  const fase = FASES.find((una) => MOTOR_DE[una] === id);
  if (fase !== undefined) return unMotor(estado, fase);
  if (id.startsWith('orden-')) return unaOrden(estado, id);
  if (id.startsWith('stream-')) return unStream(estado, id);
  return id.includes('/') ? unaOperacion(estado, id) : unTrozo(estado, id);
}
