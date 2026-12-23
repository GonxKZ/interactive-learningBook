import type { Cita } from '../../compartido/identificadores.ts';
import { mismoDato } from '../../laboratorios/nucleo/datos.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { DIRECCION, INICIAL, MODELOS, TAMANO, avanzarUnPaso } from './modelos.ts';
import type { Estado as EstadoDeModelo, Falta, Modelo, Procedencia, Valor } from './modelos.ts';
import { ENTEROS, PUNTEROS, VARIABLES, escribirInstruccion } from './programa.ts';
import type { Entero, Instruccion, Puntero, Variable } from './programa.ts';

export interface Configuracion {
  /** El programa de la escena. Si el lector ejecuta otra cosa, se olvida lo que quedaba. */
  readonly programa: readonly Instruccion[];
}

export interface Estado {
  readonly modelos: Readonly<Record<Modelo, EstadoDeModelo>>;
  readonly hechas: readonly Instruccion[];
  readonly guion: readonly Instruccion[];
}

export interface Suceso {
  readonly instruccion: Instruccion;
  readonly antes: Estado['modelos'];
  readonly despues: Estado['modelos'];
}

export const CITA_MODELOS: Cita = { recurso: '04-paper-2022-wg14-n3005', lugar: 'B.2.3' };
export const CITA_TS: Cita = {
  recurso: '04-especificacion-2024-wg14-ts6010-n3231',
  lugar: '§6.2.6.1 y §6.3.2.3',
};

export const NOMBRES: Readonly<Record<Modelo, string>> = {
  concreto: 'Solo direcciones',
  'por-los-enteros': 'PVI',
  'pnvi-simple': 'PNVI simple',
  'pnvi-ae-udi': 'PNVI-ae-udi',
};

const REGLAS: Readonly<Record<Modelo, string>> = {
  concreto:
    'Un puntero es una dirección y nada más. Vale todo lo que acierte con el principio de una variable, venga de donde venga.',
  'por-los-enteros':
    'La procedencia también viaja por los enteros. Al juntar dos de memorias distintas, se pierde.',
  'pnvi-simple':
    'Los enteros no llevan procedencia. Al convertir uno en puntero se le da la de la variable que haya en esa dirección.',
  'pnvi-ae-udi':
    'Los enteros no llevan procedencia. Al convertir uno en puntero se le da la de una memoria expuesta que llegue hasta esa dirección, y si hay dos decide el uso que se haga de él.',
};

const codigo = (texto: string): string => `\`${texto}\``;
export const enHexadecimal = (numero: number): string =>
  numero < 0 ? `−0x${(0 - numero).toString(16)}` : `0x${numero.toString(16)}`;

/** La instrucción como se escribiría en C, con sus conversiones. */
export function enC(instruccion: Instruccion): string {
  switch (instruccion.clase) {
    case 'a-entero':
      return `${instruccion.en} = (uintptr_t)${instruccion.de};`;
    case 'a-puntero':
      return `${instruccion.en} = (int *)${instruccion.de};`;
    case 'lee':
      return `printf("%d\\n", *${instruccion.por});`;
    case 'toma':
    case 'avanza':
    case 'pone':
    case 'calcula':
    case 'escribe':
      return `${escribirInstruccion(instruccion)};`;
  }
}

/** Por qué un modelo deja de responder del programa. */
export function porQueFalla({ clase, nombre }: Falta): string {
  const quien = codigo(nombre);
  switch (clase) {
    case 'sin-valor':
      return `${quien} no tiene ningún valor todavía`;
    case 'sin-procedencia':
      return `${quien} no viene de ninguna memoria`;
    case 'se-sale':
      return `la cuenta se sale de la memoria de la que viene ${quien}`;
    case 'fuera':
      return `la dirección de ${quien} cae fuera de la memoria de la que viene`;
    case 'mal-alineado':
      return `la dirección de ${quien} no es múltiplo de cuatro`;
    case 'sin-memoria':
      return `en la dirección de ${quien} no empieza ninguna variable`;
  }
}

/** De qué variables puede ser un valor: ninguna, una o las dos. */
export function duenos({ dudas }: EstadoDeModelo, procedencia: Procedencia): readonly Variable[] {
  switch (procedencia.clase) {
    case 'vacia':
      return [];
    case 'de':
      return [procedencia.variable];
    case 'dudosa':
      return dudas[procedencia.duda] ?? [];
  }
}

const enLista = (textos: readonly string[]): string =>
  textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join(', ')} y ${textos.slice(-1).join('')}`;

/** Los modelos, nombrados dentro de una frase. */
export const nombrar = (modelos: readonly Modelo[]): string =>
  enLista(modelos.map((modelo) => (modelo === 'concreto' ? 'el modelo de direcciones' : NOMBRES[modelo])));

/** Lo que cambia sin que nadie se queje: qué memoria se expone y de quién pasa a ser un puntero. */
function narrarDeQuienEs({
  antes: { 'pnvi-ae-udi': antes },
  despues: { 'pnvi-ae-udi': despues },
}: Suceso): string {
  const nuevas = despues.expuestas.filter((variable) => !antes.expuestas.includes(variable));
  const punteros = PUNTEROS.flatMap((nombre) => {
    const valor = despues.punteros[nombre];
    if (valor?.procedencia.clase !== 'dudosa') return [];
    const eran = antes.dudas[valor.procedencia.duda]?.length ?? 0;
    const mismo = antes.punteros[nombre] === valor;
    return [{ nombre: codigo(nombre), mismo, eran, son: duenos(despues, valor.procedencia) }];
  });
  const dudosos = punteros.filter(({ mismo, son }) => !mismo && son.length > 1);
  const decididos = punteros.filter(({ eran, son }) => eran > 1 && son.length === 1);
  const suyo = decididos.flatMap(({ son }) => son)[0];
  return [
    ...(nuevas.length === 0
      ? []
      : [` En PNVI-ae-udi, además, la memoria de ${enLista(nuevas.map(codigo))} queda expuesta.`]),
    ...dudosos.map(
      ({ nombre, son }) =>
        ` En PNVI-ae-udi, ${nombre} puede ser de ${son.map(codigo).join(' o de ')}. Se decidirá al usarlo.`,
    ),
    ...(suyo === undefined
      ? []
      : [
          ` En PNVI-ae-udi queda decidido que ${enLista(decididos.map(({ nombre }) => nombre))} ${decididos.length > 1 ? 'son' : 'es'} de ${codigo(suyo)}.`,
        ]),
  ].join('');
}

/** Qué hace la instrucción en los modelos que la aceptan. Si alguno ya estaba parado, dice cuáles la ejecutan. */
function narrarLoQueVale({ instruccion, antes, despues }: Suceso, siguen: readonly Modelo[]): string {
  const imprime = siguen.map((modelo) => despues[modelo].leido)[0];
  const lee = instruccion.clase === 'lee' && typeof imprime === 'number';
  const todos = MODELOS.every((modelo) => antes[modelo].falta === null);
  if (todos) return lee ? `imprime ${String(imprime)} en los cuatro modelos.` : 'no rompe ninguna regla.';
  const quien = siguen.length === 1 ? `solo lo ejecuta ${nombrar(siguen)}` : `lo ejecutan ${nombrar(siguen)}`;
  return `${quien}, ${lee ? `e imprime ${String(imprime)}` : 'y no rompe ninguna regla'}.`;
}

function narrarPaso(suceso: Suceso): string {
  const { instruccion, antes, despues } = suceso;
  const hecho = codigo(enC(instruccion));
  if (MODELOS.every((modelo) => antes[modelo].falta !== null))
    return `${hecho} ya no lo ejecuta ningún modelo. Todos habían dejado de responder del programa.`;
  const caen = MODELOS.flatMap((modelo) => {
    const { falta } = despues[modelo];
    return falta === null || antes[modelo].falta !== null ? [] : [{ modelo, motivo: porQueFalla(falta) }];
  });
  const siguen = MODELOS.filter((modelo) => despues[modelo].falta === null);
  const deQuienEs = narrarDeQuienEs(suceso);
  if (caen.length === 0) return `${hecho} ${narrarLoQueVale(suceso, siguen)}${deQuienEs}`;
  const motivos = [...new Set(caen.map(({ motivo }) => motivo))].map((motivo, cual) => {
    const suyos = caen.filter((caida) => caida.motivo === motivo).map(({ modelo }) => modelo);
    const donde = suyos.length === MODELOS.length ? 'los cuatro modelos' : nombrar(suyos);
    return cual === 0 ? `es comportamiento indefinido en ${donde}: ${motivo}.` : `En ${donde}, ${motivo}.`;
  });
  const resto =
    siguen.length === 0
      ? ''
      : ` ${siguen.length === 1 ? 'Solo lo acepta' : 'Lo aceptan'} ${nombrar(siguen)}.`;
  return `${hecho} ${motivos.join(' ')}${resto}${deQuienEs}`;
}

const categoria = 'ilustracion' as const;

function relacionesDe(modelo: Modelo, estado: EstadoDeModelo, valor: Valor): readonly RelacionViva[] {
  const cae = VARIABLES.find(
    (variable) => valor.direccion >= DIRECCION[variable] && valor.direccion < DIRECCION[variable] + TAMANO,
  );
  const suyas = duenos(estado, valor.procedencia);
  return [
    ...(cae === undefined
      ? []
      : [
          {
            tipo: 'apunta',
            hacia: `${modelo}-${cae}`,
            explicacion: 'Su dirección cae aquí.',
            categoria,
          } as const,
        ]),
    ...suyas.map(
      (variable) =>
        ({
          tipo: 'necesita',
          hacia: `${modelo}-${variable}`,
          explicacion:
            suyas.length > 1 ? 'Puede ser de esta memoria. Está sin decidir.' : 'Viene de esta memoria.',
          categoria,
        }) as const,
    ),
  ];
}

function valorEscrito(modelo: Modelo, estado: EstadoDeModelo, valor: Valor, esPuntero: boolean): string {
  const direccion = enHexadecimal(valor.direccion);
  if (modelo === 'concreto' || (!esPuntero && modelo !== 'por-los-enteros')) return direccion;
  const suyas = duenos(estado, valor.procedencia);
  return suyas.length === 0 ? `${direccion}, de nadie` : `${direccion}, de ${suyas.join(' o de ')}`;
}

function piezaDeNombre(
  modelo: Modelo,
  estado: EstadoDeModelo,
  nombre: Puntero | Entero,
  valor: Valor,
  esPuntero: boolean,
): PiezaViva {
  return {
    id: `${modelo}-${nombre}`,
    padre: `modelo-${modelo}`,
    nombre: `${esPuntero ? 'El puntero' : 'El entero'} ${nombre}`,
    categoria,
    ...(esPuntero ? { termino: 'puntero' } : {}),
    valor: valorEscrito(modelo, estado, valor, esPuntero),
    explicacion: esPuntero
      ? 'Una dirección y, si el modelo la tiene en cuenta, la memoria de la que viene.'
      : modelo === 'por-los-enteros'
        ? 'Un número que en este modelo recuerda de qué memoria salió.'
        : 'Un número. No recuerda de qué puntero salió.',
    partes: [],
    relaciones: relacionesDe(modelo, estado, valor),
  };
}

function partesDe(modelo: Modelo, estado: EstadoDeModelo): readonly string[] {
  return [
    ...VARIABLES,
    ...PUNTEROS.filter((nombre) => estado.punteros[nombre] !== undefined),
    ...ENTEROS.filter((nombre) => estado.enteros[nombre] !== undefined),
    ...(modelo === 'pnvi-ae-udi' ? ['expuestas'] : []),
  ].map((nombre) => `${modelo}-${nombre}`);
}

function examinarParte(modelo: Modelo, estado: EstadoDeModelo, parte: string): PiezaViva | null {
  const variable = VARIABLES.find((candidata) => candidata === parte);
  if (variable !== undefined)
    return {
      id: `${modelo}-${variable}`,
      padre: `modelo-${modelo}`,
      nombre: `La variable ${variable}`,
      categoria,
      valor: String(estado.memoria[variable]),
      explicacion: `Un \`int\` que ocupa cuatro bytes a partir de ${enHexadecimal(DIRECCION[variable])}.`,
      partes: [],
      relaciones: [],
    };
  const puntero = PUNTEROS.find((candidato) => candidato === parte);
  const apuntado = puntero === undefined ? undefined : estado.punteros[puntero];
  if (puntero !== undefined && apuntado !== undefined)
    return piezaDeNombre(modelo, estado, puntero, apuntado, true);
  const entero = ENTEROS.find((candidato) => candidato === parte);
  const numero = entero === undefined ? undefined : estado.enteros[entero];
  if (entero !== undefined && numero !== undefined)
    return piezaDeNombre(modelo, estado, entero, numero, false);
  if (parte !== 'expuestas' || modelo !== 'pnvi-ae-udi') return null;
  return {
    id: 'pnvi-ae-udi-expuestas',
    padre: 'modelo-pnvi-ae-udi',
    nombre: 'Memorias expuestas',
    ingles: 'exposed storage instances',
    categoria: 'norma',
    valor: estado.expuestas.length === 0 ? 'ninguna' : enLista(estado.expuestas),
    explicacion:
      'Las que se han convertido en entero alguna vez. Solo a ellas puede llegar un puntero que salga de un número.',
    partes: [],
    relaciones: estado.expuestas.map((expuesta) => ({
      tipo: 'describe',
      hacia: `pnvi-ae-udi-${expuesta}`,
      explicacion: 'Se ha expuesto, y ya no se puede volver a esconder.',
      categoria: 'norma',
    })),
    cita: CITA_TS,
  };
}

function examinar({ modelos }: Pick<Estado, 'modelos'>, id: string): PiezaViva | null {
  for (const modelo of MODELOS) {
    const estado = modelos[modelo];
    if (id === `modelo-${modelo}`)
      return {
        id,
        padre: null,
        nombre: NOMBRES[modelo],
        categoria,
        valor:
          estado.falta !== null
            ? `indefinido: ${porQueFalla(estado.falta)}`
            : estado.leido === null
              ? 'definido'
              : `definido, y ha leído ${String(estado.leido)}`,
        explicacion: REGLAS[modelo],
        partes: partesDe(modelo, estado),
        relaciones: [],
        cita: CITA_MODELOS,
      };
    if (id.startsWith(`${modelo}-`)) return examinarParte(modelo, estado, id.slice(modelo.length + 1));
  }
  return null;
}

/** Las piezas que este paso ha dejado distintas, que son las que cita la narración. */
function cambiadas({ antes, despues }: Suceso): readonly string[] {
  return MODELOS.flatMap((modelo) => [`modelo-${modelo}`, ...partesDe(modelo, despues[modelo])]).filter(
    (id) => haCambiado(examinar({ modelos: antes }, id), examinar({ modelos: despues }, id)),
  );
}

const porModelo = <T>(valor: (modelo: Modelo) => T): Readonly<Record<Modelo, T>> => ({
  concreto: valor('concreto'),
  'por-los-enteros': valor('por-los-enteros'),
  'pnvi-simple': valor('pnvi-simple'),
  'pnvi-ae-udi': valor('pnvi-ae-udi'),
});

const CON_PROCEDENCIA = ['por-los-enteros', 'pnvi-simple', 'pnvi-ae-udi'] as const;

export const motor: Motor<Configuracion, Estado, Instruccion, Suceso> = {
  id: 'ins-cuatro-modelos-de-procedencia',
  iniciar: ({ programa }) => ({ modelos: porModelo(() => INICIAL), hechas: [], guion: programa }),
  reducir: ({ modelos, hechas, guion }, instruccion) => {
    const despues = porModelo((modelo) => avanzarUnPaso(modelo, modelos[modelo], instruccion));
    return {
      estado: {
        modelos: despues,
        hechas: [...hechas, instruccion],
        guion: mismoDato(guion[0], instruccion) ? guion.slice(1) : [],
      },
      sucesos: [{ instruccion, antes: modelos, despues }],
    };
  },
  siguiente: ({ guion }) => guion[0] ?? null,
  describir: (instruccion) => `Ejecuta ${codigo(enC(instruccion))}`,
  narrar: (suceso): Narracion => ({
    texto: narrarPaso(suceso),
    categoria,
    piezas: cambiadas(suceso),
  }),
  piezas: () => MODELOS.map((modelo) => `modelo-${modelo}`),
  examinar,
  invariantes: [
    {
      nombre:
        'Si un modelo con procedencia acepta un programa, deja en la memoria lo mismo que el de direcciones',
      seCumple: ({ modelos }) =>
        CON_PROCEDENCIA.every(
          (modelo) =>
            modelos[modelo].falta !== null ||
            (modelos.concreto.falta === null && mismoDato(modelos[modelo].memoria, modelos.concreto.memoria)),
        ),
    },
    {
      nombre:
        'Mientras ningún entero se convierte en puntero, los tres modelos con procedencia dicen lo mismo',
      seCumple: ({ modelos, hechas }) =>
        hechas.some(({ clase }) => clase === 'a-puntero') ||
        CON_PROCEDENCIA.every((modelo) => mismoDato(modelos[modelo].falta, modelos['pnvi-ae-udi'].falta)),
    },
  ],
};
