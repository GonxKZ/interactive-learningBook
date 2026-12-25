/** La CPU mínima vista desde fuera: qué puede hacer el lector con ella, cómo se cuenta y qué piezas tiene. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { calcular, CIFRAS, NAND_DE_UNA_CIFRA } from './alu.ts';
import type { IdDeNand } from './alu.ts';
import { circuitoDe, examinarDentro } from './circuito.ts';
import {
  arrancar,
  celdaDe,
  CELDAS,
  ciclo,
  codigoDe,
  desensamblar,
  direccionDe,
  existeLaCelda,
  mandosDe,
  ordenDe,
} from './maquina.ts';
import type { Fase, Mandos, Maquina, Problema } from './maquina.ts';

export interface Configuracion {
  readonly memoria: readonly number[];
  /** Sin unidad de control: los mandos los mueve el lector. */
  readonly aMano?: boolean;
  /** Los mandos que se moverían si el lector no toca nada, uno por ciclo. Solo a mano. */
  readonly guion?: readonly Mandos[];
}

export interface Estado {
  readonly maquina: Maquina;
  readonly aMano: boolean;
  readonly guion: readonly Mandos[];
}

export type Accion =
  | { readonly tipo: 'ciclo' }
  /** Los ciclos que falten para acabar la orden en curso. */
  | { readonly tipo: 'orden' }
  | { readonly tipo: 'a-mano'; readonly mandos: Mandos }
  | { readonly tipo: 'escribe'; readonly celda: number; readonly valor: number };

export interface HaPasado {
  readonly tipo: 'ciclo';
  readonly antes: Maquina;
  readonly despues: Maquina;
  readonly mandos: Mandos;
  readonly aMano: boolean;
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | HaPasado
  | {
      readonly tipo: 'escrita';
      readonly celda: number;
      readonly valor: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'parada' | 'sin-control' }
  | { readonly tipo: 'mandos-imposibles'; readonly problema: Problema }
  | {
      readonly tipo: 'no-hay-celda' | 'no-cabe' | 'ya-estaba';
      readonly celda: number;
      readonly valor: number;
    };

const MAXIMO = 255;

const idDeCelda = (celda: number): IdPieza => `memoria/celda-${celda}`;

const PRIMERAS = [
  'memoria',
  'contador',
  'instruccion',
  'control',
  'dato',
  'alu',
  'acumulador',
  'cero',
] as const;
const PARTES: readonly IdPieza[] = [
  ...Array.from({ length: CELDAS }, (_, celda) => idDeCelda(celda)),
  'instruccion/codigo',
  'instruccion/direccion',
];

const CIFRAS_DE_LA_ALU: readonly IdPieza[] = Array.from(
  { length: CIFRAS },
  (_, lugar) => `alu/cifra-${lugar}`,
);
const partesDeUnaCifra = (cifra: IdPieza): readonly IdPieza[] => [
  ...NAND_DE_UNA_CIFRA.map(({ id }): IdPieza => `${cifra}/${id}`),
  `${cifra}/elige`,
];
const DENTRO_DE_LA_ALU: readonly IdPieza[] = CIFRAS_DE_LA_ALU.flatMap((cifra) => [
  cifra,
  ...partesDeUnaCifra(cifra),
]);

const NOMBRE_DE_NAND: Readonly<Record<IdDeNand, string>> = {
  n1: 'NAND de las dos cifras',
  n2: 'NAND de la cifra del acumulador',
  n3: 'NAND de la cifra del dato',
  n4: 'NAND de la O exclusiva',
  n5: 'NAND del acarreo que llega',
  n6: 'NAND de la O exclusiva, segunda vuelta',
  n7: 'NAND del acarreo, segunda vuelta',
  suma: 'NAND de la suma',
  acarreo: 'NAND del acarreo que sale',
  y: 'NAND que da la vuelta',
};

export const NOMBRE_DE_FASE: Readonly<Record<Fase, string>> = {
  buscar: 'busca la orden',
  preparar: 'mira qué pide y trae el dato',
  ejecutar: 'la ejecuta',
  parada: 'parada',
};

/** Los mandos que están puestos ahora, y que harán algo cuando suba el reloj. */
export const mandosAhora = ({ maquina, aMano, guion }: Estado): Mandos | null => {
  if (!aMano) return maquina.fase === 'parada' ? null : mandosDe(maquina);
  return guion[0] ?? null;
};

/** A quién gobierna la unidad de control en el ciclo que viene. */
function gobernadas(estado: Estado): readonly RelacionViva[] {
  const mandos = mandosAhora(estado);
  if (mandos === null) return [];
  const { memoria, instruccion, dato, alu, contador } = mandos;
  const pares: readonly (readonly [boolean, IdPieza, string])[] = [
    [
      memoria !== null,
      'memoria',
      memoria === 'lee' ? 'Le pide el contenido de una celda.' : 'Le manda guardar el acumulador.',
    ],
    [instruccion, 'instruccion', 'Le manda copiar lo que sale de la memoria.'],
    [dato, 'dato', 'Le manda copiar lo que sale de la memoria.'],
    [alu !== null, 'alu', 'Le dice qué operación toca.'],
    [alu !== null, 'acumulador', 'Le manda copiar lo que sale de la ALU.'],
    [
      contador !== null,
      'contador',
      contador === 'sube' ? 'Le manda pasar a la celda siguiente.' : 'Le manda saltar.',
    ],
  ];
  return pares.flatMap(([activo, hacia, explicacion]): RelacionViva[] =>
    activo ? [{ tipo: 'controla', hacia, explicacion }] : [],
  );
}

const QUE_HACE_LA_ALU = { suma: 'suma', y: 'hace la Y', pasa: 'deja pasar el dato' } as const;

function examinarCelda({ maquina }: Estado, id: IdPieza): PiezaViva | null {
  const celda = Number(id.slice('memoria/celda-'.length));
  const numero = maquina.memoria[celda];
  if (numero === undefined) return null;
  const orden = desensamblar(numero);
  return {
    id,
    padre: 'memoria',
    nombre: `Celda ${celda}`,
    valor: String(numero),
    explicacion:
      orden === 'ninguna orden'
        ? `Su dirección es ${celda} y contiene ${numero}. Si el contador llegara aquí, la máquina no sabría qué hacer con ella.`
        : `Su dirección es ${celda} y contiene ${numero}. Si el contador llega aquí, se leerá como «${orden}».`,
    termino: 'direccion',
    partes: [],
    relaciones: [],
  };
}

/** Lo que hace ahora la ALU. Si nadie mira su salida sigue sumando, porque un circuito no se apaga. */
export const calculoDeAhora = (estado: Estado) => {
  const operacion = mandosAhora(estado)?.alu ?? 'suma';
  return { operacion, ...calcular(operacion, estado.maquina.acumulador, estado.maquina.dato) };
};

function examinarAlu(estado: Estado): PiezaViva {
  const { acumulador, dato } = estado.maquina;
  const { operacion, resultado } = calculoDeAhora(estado);
  const laMiran = (mandosAhora(estado)?.alu ?? null) !== null;
  return {
    id: 'alu',
    padre: null,
    nombre: 'ALU',
    valor: laMiran ? `${QUE_HACE_LA_ALU[operacion]}: sale ${resultado}` : 'nadie mira su salida',
    explicacion: `Tiene en las entradas ${acumulador} y ${dato}. Son ocho cifras iguales, y cada una le pasa su acarreo a la siguiente.`,
    termino: 'alu',
    partes: CIFRAS_DE_LA_ALU,
    relaciones: [
      { tipo: 'alimenta', hacia: 'acumulador', explicacion: 'El resultado se guarda ahí si lo mandan.' },
    ],
  };
}

const ELIGE = {
  suma: 'Ahora deja pasar la cifra de la suma.',
  y: 'Ahora deja pasar la Y de las dos cifras.',
  pasa: 'Ahora deja pasar la cifra del dato sin tocarla.',
} as const;

/** A qué piezas de su misma cifra llega la salida de una puerta. */
const quienesMiran = (id: IdDeNand): readonly IdDeNand[] =>
  NAND_DE_UNA_CIFRA.filter(({ mira }) => mira.some((cable) => cable === id)).map((puerta) => puerta.id);

/** Una cifra de la ALU, o una de sus puertas. */
function examinarPorDentro(estado: Estado, id: IdPieza): PiezaViva | null {
  const [, nombreDeCifra = '', ...ruta] = id.split('/');
  const [pieza] = ruta;
  const lugar = Number(nombreDeCifra.slice('cifra-'.length));
  const { operacion, cifras } = calculoDeAhora(estado);
  const cifra = cifras[lugar];
  if (cifra === undefined) return null;
  const { entran, puertas, acarreo, sale } = cifra;
  const cifraId: IdPieza = `alu/cifra-${lugar}`;
  const aLaSiguiente: readonly RelacionViva[] =
    lugar + 1 < CIFRAS
      ? [{ tipo: 'alimenta', hacia: `alu/cifra-${lugar + 1}`, explicacion: 'Le pasa el acarreo.' }]
      : [];
  // Más adentro están los hilos y los transistores, que ya sabe contar la mesa de puertas.
  const dentro = (): PiezaViva | null =>
    examinarDentro(circuitoDe(entran, operacion), cifraId, ruta.join('/'));
  if (pieza === undefined) {
    return {
      id,
      padre: 'alu',
      nombre: `Cifra ${lugar}`,
      valor: String(sale),
      explicacion: `Le entran un ${entran.a} del acumulador, un ${entran.b} del dato y ${entran.llega === 1 ? 'un acarreo' : 'ningún acarreo'}. Saca un ${sale} y ${acarreo === 1 ? 'se lleva una' : 'no se lleva ninguna'}.`,
      termino: 'sumador',
      partes: partesDeUnaCifra(cifraId),
      relaciones: aLaSiguiente,
    };
  }
  if (ruta.length > 1) return dentro();
  if (pieza === 'elige') {
    return {
      id,
      padre: cifraId,
      nombre: 'Multiplexor de la cifra',
      valor: String(sale),
      explicacion: `Tiene tres caminos y deja pasar uno. ${ELIGE[operacion]}`,
      termino: 'multiplexor',
      partes: [],
      relaciones: [
        { tipo: 'alimenta', hacia: 'acumulador', explicacion: 'Es la cifra que se puede guardar.' },
      ],
    };
  }
  const puerta = NAND_DE_UNA_CIFRA.find((nand) => nand.id === pieza);
  if (puerta === undefined) return dentro();
  const alElegir = puerta.id === 'suma' || puerta.id === 'y';
  return {
    id,
    padre: cifraId,
    nombre: NOMBRE_DE_NAND[puerta.id],
    valor: String(puertas[puerta.id]),
    explicacion: puerta.dice,
    termino: 'puerta-logica',
    partes: [],
    relaciones: [
      ...quienesMiran(puerta.id).map((otra): RelacionViva => ({
        tipo: 'alimenta',
        hacia: `${cifraId}/${otra}`,
        explicacion: 'Es una de sus dos entradas.',
      })),
      ...(alElegir
        ? [
            {
              tipo: 'alimenta' as const,
              hacia: `${cifraId}/elige` as const,
              explicacion: 'Es uno de los caminos entre los que elige.',
            },
          ]
        : []),
      ...(puerta.id === 'acarreo' ? aLaSiguiente : []),
    ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { maquina, aMano } = estado;
  const { contador, instruccion, dato, acumulador, fase } = maquina;
  const simple = (
    pieza: Omit<PiezaViva, 'id' | 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
  ): PiezaViva => ({
    padre: null,
    partes: [],
    relaciones: [],
    ...pieza,
    id,
  });
  switch (id) {
    case 'memoria':
      return simple({
        nombre: 'Memoria',
        valor: `${CELDAS} celdas`,
        explicacion:
          'Una fila de celdas numeradas, con un número de 0 a 255 en cada una. Las órdenes y los datos están mezclados.',
        termino: 'memoria',
        partes: PARTES.filter((parte) => parte.startsWith('memoria/')),
        relaciones: [
          { tipo: 'alimenta', hacia: 'instruccion', explicacion: 'Por aquí llegan las órdenes.' },
          { tipo: 'alimenta', hacia: 'dato', explicacion: 'Por aquí llegan los datos.' },
        ],
      });
    case 'contador':
      return simple({
        nombre: 'Contador de programa',
        ingles: 'program counter',
        valor: String(contador),
        explicacion: `Guarda la dirección de la próxima orden, que está en la celda ${contador}.`,
        termino: 'contador-de-programa',
        relaciones: [
          { tipo: 'apunta', hacia: idDeCelda(contador), explicacion: 'De ahí saldrá la próxima orden.' },
          {
            tipo: 'alimenta',
            hacia: 'memoria',
            explicacion: 'Al buscar una orden, le dice a la memoria qué celda tiene que enseñar.',
          },
        ],
      });
    case 'instruccion':
      return simple({
        nombre: 'Registro de instrucción',
        ingles: 'instruction register',
        valor: String(instruccion),
        explicacion: `Guarda la última orden buscada. El número ${instruccion} se lee «${desensamblar(instruccion)}».`,
        termino: 'instruccion',
        partes: ['instruccion/codigo', 'instruccion/direccion'],
      });
    case 'instruccion/codigo':
      return simple({
        padre: 'instruccion',
        nombre: 'Código de operación',
        valor: String(codigoDe(instruccion)),
        explicacion: `Las cuatro cifras altas de la orden. ${ordenDe(instruccion) === null ? 'Ninguna orden tiene ese código.' : `Es el código de ${ordenDe(instruccion) ?? ''}.`}`,
        termino: 'codigo-de-operacion',
        relaciones: [
          { tipo: 'alimenta', hacia: 'control', explicacion: 'Es lo que mira para saber qué mandos mover.' },
        ],
      });
    case 'instruccion/direccion':
      return simple({
        padre: 'instruccion',
        nombre: 'Dirección de la orden',
        valor: String(direccionDe(instruccion)),
        explicacion:
          'Las cuatro cifras bajas de la orden. Dicen de qué celda trata, o adónde hay que saltar.',
        termino: 'direccion',
        relaciones: [
          {
            tipo: 'apunta',
            hacia: idDeCelda(direccionDe(instruccion)),
            explicacion: 'Es la celda que nombra la orden.',
          },
          {
            tipo: 'alimenta',
            hacia: 'memoria',
            explicacion: 'Si la orden trata de una celda, le dice a la memoria cuál es.',
          },
          {
            tipo: 'alimenta',
            hacia: 'contador',
            explicacion: 'En un salto, el contador copia esta dirección.',
          },
        ],
      });
    case 'control':
      return simple({
        nombre: aMano ? 'Tú, en los mandos' : 'Unidad de control',
        ingles: 'control unit',
        valor: aMano ? 'a mano' : NOMBRE_DE_FASE[fase],
        explicacion: aMano
          ? 'Alguien tiene que decidir en cada ciclo qué mandos se mueven. Ahora eres tú.'
          : 'Un circuito combinacional que mira en qué fase está y qué código hay en el registro de instrucción, y mueve los mandos.',
        relaciones: gobernadas(estado),
      });
    case 'dato':
      return simple({
        nombre: 'Registro de dato',
        valor: String(dato),
        explicacion: 'Lo último que se ha traído de la memoria para operar con ello.',
        termino: 'registro',
        relaciones: [{ tipo: 'alimenta', hacia: 'alu', explicacion: 'Es uno de sus dos operandos.' }],
      });
    case 'alu':
      return examinarAlu(estado);
    case 'acumulador':
      return simple({
        nombre: 'Acumulador',
        valor: String(acumulador),
        explicacion:
          'El único registro en el que se hacen cuentas. De aquí sale también lo que se guarda en la memoria.',
        termino: 'registro',
        relaciones: [
          { tipo: 'alimenta', hacia: 'alu', explicacion: 'Es el otro operando.' },
          { tipo: 'alimenta', hacia: 'cero', explicacion: 'Sus ocho cifras entran en el detector de cero.' },
          { tipo: 'alimenta', hacia: 'memoria', explicacion: 'Es lo que guarda un STORE.' },
        ],
      });
    case 'cero':
      return simple({
        nombre: 'Bandera de cero',
        ingles: 'zero flag',
        valor: acumulador === 0 ? '1' : '0',
        explicacion: 'Vale 1 cuando las ocho cifras del acumulador son 0. La orden JZ salta si está a 1.',
        termino: 'bandera',
        relaciones: [{ tipo: 'alimenta', hacia: 'control', explicacion: 'Con ella decide si un JZ salta.' }],
      });
    default:
      if (id.startsWith('alu/cifra-')) return examinarPorDentro(estado, id);
      return id.startsWith('memoria/celda-') ? examinarCelda(estado, id) : null;
  }
}

const mismasEntradas = ({ maquina: antes }: Estado, { maquina: ahora }: Estado): boolean =>
  antes.acumulador === ahora.acumulador && antes.dato === ahora.dato;

function cambiadas(antes: Estado, ahora: Estado): readonly IdPieza[] {
  const seMueveLaAlu =
    haCambiado(examinar(antes, 'alu'), examinar(ahora, 'alu')) || !mismasEntradas(antes, ahora);
  const candidatas = [...PRIMERAS, ...PARTES, ...(seMueveLaAlu ? DENTRO_DE_LA_ALU : [])];
  return candidatas.filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));
}

function pasarCiclo(estado: Estado, mandos?: Mandos): Transicion<Estado, Suceso> {
  const { maquina: antes, guion } = estado;
  const { maquina: despues, problema } = ciclo(antes, mandos);
  if (problema !== null) return { estado, sucesos: [{ tipo: 'mandos-imposibles', problema }] };
  const [previsto, ...resto] = guion;
  const siguiente: Estado = {
    ...estado,
    maquina: despues,
    guion: mandos !== undefined && JSON.stringify(previsto) === JSON.stringify(mandos) ? resto : guion,
  };
  const suceso: HaPasado = {
    tipo: 'ciclo',
    antes,
    despues,
    mandos: mandos ?? mandosDe(antes),
    aMano: mandos !== undefined,
    piezas: cambiadas(estado, siguiente),
  };
  return { estado: siguiente, sucesos: [suceso] };
}

function automatico(estado: Estado, hastaElFinalDeLaOrden: boolean): Transicion<Estado, Suceso> {
  if (estado.aMano) return { estado, sucesos: [{ tipo: 'sin-control' }] };
  if (estado.maquina.fase === 'parada') return { estado, sucesos: [{ tipo: 'parada' }] };
  let transicion = pasarCiclo(estado);
  while (hastaElFinalDeLaOrden && ['preparar', 'ejecutar'].includes(transicion.estado.maquina.fase)) {
    const { estado: siguiente, sucesos } = pasarCiclo(transicion.estado);
    transicion = { estado: siguiente, sucesos: [...transicion.sucesos, ...sucesos] };
  }
  return transicion;
}

function escribir(estado: Estado, celda: number, valor: number): Transicion<Estado, Suceso> {
  const { maquina } = estado;
  if (!existeLaCelda(celda)) return { estado, sucesos: [{ tipo: 'no-hay-celda', celda, valor }] };
  if (!Number.isInteger(valor) || valor < 0 || valor > MAXIMO)
    return { estado, sucesos: [{ tipo: 'no-cabe', celda, valor }] };
  if (maquina.memoria[celda] === valor) return { estado, sucesos: [{ tipo: 'ya-estaba', celda, valor }] };
  const siguiente: Estado = {
    ...estado,
    maquina: { ...maquina, memoria: maquina.memoria.with(celda, valor) },
  };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'escrita', celda, valor, piezas: cambiadas(estado, siguiente) }],
  };
}

/** Qué hizo la memoria en ese ciclo, si hizo algo. */
function contarMemoria({ antes, despues, mandos }: HaPasado): readonly string[] {
  const celda = celdaDe(antes, mandos);
  if (mandos.memoria === null || celda === null) return [];
  if (mandos.memoria === 'escribe') return [`La celda ${celda} pasa a valer ${despues.memoria[celda] ?? 0}.`];
  const leido = antes.memoria[celda] ?? 0;
  if (mandos.instruccion)
    return [
      `La celda ${celda} contiene ${leido}, que pasa al registro de instrucción y se lee «${desensamblar(leido)}».`,
    ];
  return [
    `La celda ${celda} contiene ${leido}, ${mandos.dato ? 'que pasa al registro de dato' : 'y nadie lo copia'}.`,
  ];
}

function contarElResto({ antes, despues, mandos }: HaPasado): readonly string[] {
  const frases: string[] = [];
  const vale = `pasa a valer ${despues.acumulador}`;
  if (mandos.alu === 'pasa') frases.push(`El acumulador copia el dato y ${vale}.`);
  if (mandos.alu === 'suma')
    frases.push(`La ALU suma ${antes.acumulador} y ${antes.dato}, y el acumulador ${vale}.`);
  if (mandos.alu === 'y')
    frases.push(`La ALU hace la Y de ${antes.acumulador} y ${antes.dato}, y el acumulador ${vale}.`);
  if (mandos.contador === 'sube') frases.push(`El contador pasa a ${despues.contador}.`);
  if (mandos.contador === 'salta') {
    const porQue =
      ordenDe(antes.instruccion) === 'JZ' ? 'El acumulador es 0, así que el contador' : 'El contador';
    frases.push(`${porQue} salta a ${despues.contador}.`);
  }
  return frases;
}

/** Los ciclos en los que la unidad de control no mueve ningún mando, que también son decisiones suyas. */
function contarQuietud({ antes }: HaPasado): string {
  const orden = ordenDe(antes.instruccion);
  if (antes.fase === 'preparar') {
    return orden === null
      ? `En el registro de instrucción hay un código ${codigoDe(antes.instruccion)}, que no es de ninguna orden.`
      : `La orden es ${desensamblar(antes.instruccion)}, que no necesita traer ningún dato.`;
  }
  if (orden === 'JZ') return 'El acumulador no es 0, así que se sigue por la orden siguiente.';
  return orden === 'HALT'
    ? 'La orden es HALT, y la máquina se para.'
    : `Ninguna orden tiene el código ${codigoDe(antes.instruccion)}, y la máquina se para.`;
}

function contarCiclo(suceso: HaPasado): string {
  const frases = [...contarMemoria(suceso), ...contarElResto(suceso)];
  return frases.length === 0 ? contarQuietud(suceso) : frases.join(' ');
}

const POR_QUE_NO: Readonly<Record<Problema, string>> = {
  nada: 'Así no cambia nada. No se usa la memoria, ni la ALU, ni el contador.',
  'sin-direccion': 'La memoria no sabe qué celda mirar, porque nadie le ha dado una dirección.',
  'no-hay-celda': 'No hay ninguna celda con ese número. Van de la 0 a la 15.',
  'sin-leer': 'Un registro no puede copiar de la memoria si la memoria no está leyendo.',
};

/** Qué se va a hacer a mano, dicho en pocas palabras. */
function describirMandos({ direccion, memoria, alu, contador }: Mandos): string {
  if (memoria !== null) {
    const celda = typeof direccion === 'number' ? `la celda ${direccion}` : 'la celda elegida';
    return memoria === 'lee' ? `Lee ${celda}` : `Guarda el acumulador en ${celda}`;
  }
  if (alu !== null) return `La ALU ${QUE_HACE_LA_ALU[alu]}`;
  return contador === null ? 'Deja los mandos sueltos' : 'Mueve el contador';
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cpu-minima',
  iniciar: ({ memoria, aMano = false, guion = [] }) => ({ maquina: arrancar(memoria), aMano, guion }),
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'ciclo':
        return automatico(estado, false);
      case 'orden':
        return automatico(estado, true);
      case 'a-mano':
        return pasarCiclo(estado, accion.mandos);
      case 'escribe':
        return escribir(estado, accion.celda, accion.valor);
    }
  },
  siguiente: ({ maquina, aMano, guion: [previsto] }) => {
    if (aMano) return previsto === undefined ? null : { tipo: 'a-mano', mandos: previsto };
    return maquina.fase === 'parada' ? null : { tipo: 'ciclo' };
  },
  describir: (accion, { maquina }) => {
    switch (accion.tipo) {
      case 'ciclo':
        return `Un ciclo. La máquina ${NOMBRE_DE_FASE[maquina.fase]}`;
      case 'orden':
        return 'Una orden entera';
      case 'a-mano':
        return describirMandos(accion.mandos);
      case 'escribe':
        return `Pon un ${accion.valor} en la celda ${accion.celda}`;
    }
  },
  reloj: { momento: ({ maquina }) => maquina.ciclo, describir: (momento) => `ciclo ${momento}` },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'ciclo':
        return { texto: contarCiclo(suceso), piezas: suceso.piezas };
      case 'escrita':
        return {
          texto: `Alguien pone un ${suceso.valor} en la celda ${suceso.celda}.`,
          piezas: suceso.piezas,
        };
      case 'parada':
        return { texto: 'La máquina está parada. Para volver a empezar hay que arrancarla.' };
      case 'sin-control':
        return { texto: 'Aquí no hay unidad de control. Los mandos los mueves tú.' };
      case 'mandos-imposibles':
        return { texto: POR_QUE_NO[suceso.problema] };
      case 'no-hay-celda':
        return { texto: `No hay ninguna celda ${suceso.celda}. Van de la 0 a la ${CELDAS - 1}.` };
      case 'no-cabe':
        return { texto: `En una celda caben números de 0 a ${MAXIMO}, y ${suceso.valor} no cabe.` };
      case 'ya-estaba':
        return { texto: `La celda ${suceso.celda} ya valía ${suceso.valor}.` };
    }
  },
  piezas: () => PRIMERAS,
  examinar,
  invariantes: [
    {
      nombre: 'cada celda y cada registro guarda un número de 0 a 255',
      seCumple: ({ maquina: { memoria, acumulador, dato, instruccion } }) =>
        [...memoria, acumulador, dato, instruccion].every(
          (n) => Number.isInteger(n) && n >= 0 && n <= MAXIMO,
        ),
    },
    {
      nombre: 'el contador señala siempre una celda que existe',
      seCumple: ({ maquina }) => existeLaCelda(maquina.contador),
    },
    {
      nombre: 'en cada ciclo hay como mucho un viaje a la memoria',
      seCumple: ({ maquina: { viajes, ciclo: ciclos } }) => viajes.ordenes + viajes.datos <= ciclos,
    },
  ],
};
