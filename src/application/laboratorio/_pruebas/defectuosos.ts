/**
 * La mesa de la cuenta estropeada a propósito, una vez por cada defecto que el arnés tiene que
 * descubrir. Cada caso dice qué regla incumple y un trozo del mensaje que debe dar.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Finales,
  Invariante,
  Mesa,
  MesaRegistrada,
  PiezaViva,
  Prediccion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import type { Regla } from '../revision.ts';
import { conVentaja, dosHilos, libre, masHilos, mesaDeCuenta, motorDeCuenta } from './cuenta.ts';
import type {
  AccionDeCuenta,
  ConfiguracionDeCuenta,
  EstadoDeCuenta,
  MesaDeCuenta,
  MotorDeCuenta,
  SucesoDeCuenta,
} from './cuenta.ts';

export interface Defectuosa {
  readonly nombre: string;
  readonly mesa: MesaRegistrada;
  readonly regla: Regla;
  readonly mensaje: string;
}

/** Con dos escenas de pocos estados basta para ver cada defecto, y las pruebas acaban antes. */
const conMotor = (cambios: Partial<MotorDeCuenta>): MesaDeCuenta => ({
  ...mesaDeCuenta,
  escenarios: [dosHilos, { ...libre, configuracion: { hilos: 3, vueltas: 1 } }],
  motor: { ...motorDeCuenta, ...cambios },
});

const examinarCon =
  (cambiar: (pieza: PiezaViva, estado: EstadoDeCuenta) => PiezaViva | null) =>
  (estado: EstadoDeCuenta, id: string): PiezaViva | null => {
    const pieza = motorDeCuenta.examinar(estado, id);
    return pieza === null ? null : cambiar(pieza, estado);
  };

let llamadas = 0;

class HiloComoClase {
  readonly hechas = 0;
}

const sinCumplir: Invariante<EstadoDeCuenta> = {
  nombre: 'la cuenta nunca pasa de cien',
  seCumple: ({ cuenta }) => cuenta <= 100,
  exigible: () => false,
};

const { alternativas: _sinAlternativas, ...motorSinAlternativas } = motorDeCuenta;
const comparacion = masHilos.comparar ?? { rotulos: ['A', 'B'], configuracion: masHilos.configuracion };

interface CambiosDePrediccion {
  readonly pregunta?: string;
  readonly opciones?: readonly [string, string, ...string[]];
  readonly segun?: Prediccion<EstadoDeCuenta>['segun'];
  readonly hastaElHorizonte?: true;
  readonly correcta?: (finales: Finales<EstadoDeCuenta>) => number;
  readonly explicacion?: (finales: Finales<EstadoDeCuenta>) => string;
}

const conPrediccion = (cambios: CambiosDePrediccion): MesaDeCuenta => {
  const {
    pregunta = '¿Cuánto valdrá la cuenta al final?',
    opciones = ['Dos', 'Cuatro'] as const,
    segun = 'esta-historia',
    hastaElHorizonte,
    correcta = ([final]: Finales<EstadoDeCuenta>) => (final.estado.cuenta === 4 ? 1 : 0),
    explicacion = ([final]: Finales<EstadoDeCuenta>) => `La cuenta acaba en ${final.estado.cuenta}.`,
  } = cambios;
  return {
    ...mesaDeCuenta,
    escenarios: [
      {
        ...dosHilos,
        prediccion: {
          pregunta,
          opciones,
          segun,
          ...(hastaElHorizonte === undefined ? {} : { hastaElHorizonte }),
          correcta,
          explicacion,
        },
      },
    ],
  };
};

let vueltas = 0;
const alternar = (): number => {
  vueltas += 1;
  return vueltas % 2;
};

/** La escena sin comparación, para darle una configuración de otro tipo. */
const { comparar: _sinComparacion, ...sinComparar } = dosHilos;

const conFecha: Mesa<
  ConfiguracionDeCuenta & { readonly desde: Date },
  EstadoDeCuenta,
  AccionDeCuenta,
  SucesoDeCuenta
> = {
  ...mesaDeCuenta,
  escenarios: [{ ...sinComparar, configuracion: { hilos: 2, vueltas: 2, desde: new Date(0) } }],
};

const caso = <Configuracion, Estado, Accion, Suceso>(
  nombre: string,
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  regla: Regla,
  mensaje: string,
): Defectuosa => ({
  nombre,
  mesa: registrar(mesa),
  regla,
  mensaje,
});

export const DEFECTUOSAS: readonly Defectuosa[] = [
  caso(
    'un motor que no da siempre lo mismo',
    conMotor({
      reducir: (estado, accion) => {
        llamadas += 1;
        const { estado: siguiente, sucesos } = motorDeCuenta.reducir(estado, accion);
        return { estado: { ...siguiente, ns: siguiente.ns + (llamadas % 2) * 10 }, sucesos };
      },
    }),
    'determinismo',
    'dos resultados distintos',
  ),
  caso(
    'un motor que escribe en el estado que recibe',
    conMotor({
      reducir: (estado, accion) => {
        const hilos: unknown = estado.hilos;
        if (Array.isArray(hilos)) hilos.push({ hechas: 0 });
        return motorDeCuenta.reducir(estado, accion);
      },
    }),
    'inmutabilidad',
    'modifica lo que recibe',
  ),
  caso(
    'un motor que cambia el estado que recibe sin que salte ningún error',
    conMotor({
      reducir: (estado, accion) => {
        Reflect.set(estado, 'ns', -1);
        return motorDeCuenta.reducir(estado, accion);
      },
    }),
    'inmutabilidad',
    'ha cambiado el estado que recibió',
  ),
  caso(
    'un motor que no acepta una acción que no procede',
    conMotor({
      reducir: (estado, accion) => {
        if ((estado.hilos[accion.hilo - 1]?.hechas ?? 0) >= estado.vueltas)
          throw new Error('ese hilo ya ha acabado');
        return motorDeCuenta.reducir(estado, accion);
      },
    }),
    'totalidad',
    'ese hilo ya ha acabado',
  ),
  caso(
    'un motor que incumple su invariante',
    conMotor({
      reducir: (estado, accion) => {
        const { estado: siguiente, sucesos } = motorDeCuenta.reducir(estado, accion);
        return { estado: { ...siguiente, cuenta: siguiente.cuenta * 2 }, sucesos };
      },
    }),
    'invariante',
    '«la cuenta es la suma de las vueltas de todos los hilos»',
  ),
  caso(
    'una pieza que dice tener una parte que no existe',
    conMotor({
      examinar: examinarCon((pieza) =>
        pieza.id === 'hilos' ? { ...pieza, partes: [...pieza.partes, 'hilo-9'] } : pieza,
      ),
    }),
    'anatomia',
    '«hilo-9»',
  ),
  caso(
    'una parte que no reconoce a su padre',
    conMotor({
      examinar: examinarCon((pieza) => (pieza.id === 'hilo-2' ? { ...pieza, padre: null } : pieza)),
    }),
    'anatomia',
    'su padre',
  ),
  caso(
    'una relación con una pieza que no existe',
    conMotor({
      examinar: examinarCon((pieza) =>
        pieza.id === 'hilo-1'
          ? { ...pieza, relaciones: [{ tipo: 'alimenta', hacia: 'total', explicacion: 'Suma al total.' }] }
          : pieza,
      ),
    }),
    'anatomia',
    '«total»',
  ),
  caso(
    'una pieza sin explicación',
    conMotor({
      examinar: examinarCon((pieza) => (pieza.id === 'cuenta' ? { ...pieza, explicacion: '' } : pieza)),
    }),
    'anatomia',
    'no tiene texto',
  ),
  caso(
    'una narración con raya',
    conMotor({ narrar: (suceso) => ({ texto: `${motorDeCuenta.narrar(suceso).texto} — y sigue.` }) }),
    'narracion',
    'raya',
  ),
  caso(
    'una descripción que acaba en punto',
    conMotor({ describir: ({ hilo }) => `El hilo ${hilo} suma uno.` }),
    'descripcion',
    'acaba en punto',
  ),
  caso(
    'un piloto automático que elige algo que no puede pasar',
    conMotor({ siguiente: (estado) => (motorDeCuenta.siguiente(estado) === null ? null : { hilo: 7 }) }),
    'alternativas',
    'no está entre las alternativas',
  ),
  caso(
    'un piloto automático que se para antes de tiempo',
    conMotor({ siguiente: (estado) => (estado.cuenta >= 1 ? null : motorDeCuenta.siguiente(estado)) }),
    'alternativas',
    'quedan alternativas',
  ),
  caso(
    'un estado que guarda objetos de una clase',
    conMotor({
      iniciar: (configuracion) => ({ ...motorDeCuenta.iniciar(configuracion), hilos: [new HiloComoClase()] }),
    }),
    'dato-plano',
    'clase HiloComoClase',
  ),
  caso(
    'una pieza que cambia de identificador al cambiar de valor',
    conMotor({
      piezas: (estado) => [`cuenta-${estado.cuenta}`, 'hilos'],
      examinar: (estado, id) => {
        if (id !== `cuenta-${estado.cuenta}`)
          return id.startsWith('cuenta') ? null : motorDeCuenta.examinar(estado, id);
        const cuenta = motorDeCuenta.examinar(estado, 'cuenta');
        return cuenta === null ? null : { ...cuenta, id };
      },
    }),
    'identidad',
    'conserva su identificador',
  ),
  caso(
    'un reloj que va hacia atrás',
    conMotor({ reloj: { momento: ({ ns }) => 100 - ns, describir: (ns) => `${ns} ns` } }),
    'reloj',
    'retrocede',
  ),
  caso(
    'un paso que no cuenta nada',
    conMotor({ reducir: (estado, accion) => ({ ...motorDeCuenta.reducir(estado, accion), sucesos: [] }) }),
    'sucesos',
    'ningún suceso',
  ),
  caso(
    'un fotograma que la historia no alcanza',
    {
      ...mesaDeCuenta,
      escenarios: [{ ...dosHilos, fotogramas: [0, 9] }],
    },
    'escenario',
    'fotograma 9',
  ),
  caso(
    'un invariante que la escena deja romper y nunca se rompe',
    conMotor({ invariantes: [...motorDeCuenta.invariantes, sinCumplir] }),
    'invariante',
    'no se rompe',
  ),
  caso(
    'una ficha sin resumen',
    { ...mesaDeCuenta, ficha: { ...mesaDeCuenta.ficha, resumen: ' ' } },
    'ficha',
    'resumen',
  ),
  caso(
    'una ficha que no es la de su motor',
    { ...mesaDeCuenta, ficha: { ...mesaDeCuenta.ficha, id: 'lab01/otra' } },
    'ficha',
    '«lab01/otra»',
  ),
  caso(
    'un piloto automático que no decide siempre igual',
    conMotor({ siguiente: (estado) => motorDeCuenta.alternativas?.(estado)[alternar()] ?? null }),
    'determinismo',
    'siguiente da dos respuestas distintas',
  ),
  caso(
    'unas alternativas que cambian de una vez a otra',
    conMotor({
      alternativas: (estado) => {
        const todas = motorDeCuenta.alternativas?.(estado) ?? [];
        return alternar() === 0 ? todas : [...todas].reverse();
      },
    }),
    'determinismo',
    'alternativas da dos respuestas distintas',
  ),
  caso(
    'una narración que cambia de una vez a otra',
    conMotor({
      narrar: (suceso) => ({
        texto: `${motorDeCuenta.narrar(suceso).texto}${alternar() === 0 ? '' : ' Ya.'}`,
      }),
    }),
    'determinismo',
    'cambia de una vez a otra',
  ),
  caso(
    'unas alternativas que repiten una acción',
    conMotor({ alternativas: (estado) => [...(motorDeCuenta.alternativas?.(estado) ?? []), { hilo: 1 }] }),
    'alternativas',
    'repiten «El hilo 1 suma uno»',
  ),
  caso(
    'un piloto automático que propone algo cuando ya no queda nada',
    conMotor({
      alternativas: (estado) => (estado.cuenta >= 2 ? [] : (motorDeCuenta.alternativas?.(estado) ?? [])),
    }),
    'alternativas',
    'no queda ninguna alternativa',
  ),
  caso(
    'una relación con un matiz que la ficha no declara',
    conMotor({
      examinar: examinarCon((pieza) =>
        pieza.id === 'hilo-1'
          ? { ...pieza, relaciones: pieza.relaciones.map((relacion) => ({ ...relacion, matiz: 'suma-a' })) }
          : pieza,
      ),
    }),
    'anatomia',
    'el matiz «suma-a»',
  ),
  caso(
    'una pieza con un identificador en mayúsculas',
    conMotor({ piezas: () => ['cuenta', 'Hilos'] }),
    'anatomia',
    '«Hilos» no es un identificador de pieza',
  ),
  caso(
    'una pieza que cuelga de dos sitios',
    conMotor({ piezas: () => ['cuenta', 'hilos', 'cuenta'] }),
    'anatomia',
    '«cuenta» aparece dos veces',
  ),
  caso(
    'un examen que devuelve otra pieza',
    conMotor({
      examinar: examinarCon((pieza) => (pieza.id === 'cuenta' ? { ...pieza, id: 'total' } : pieza)),
    }),
    'anatomia',
    'dice ser «total»',
  ),
  caso(
    'una pieza de primer nivel que dice tener padre',
    conMotor({
      examinar: examinarCon((pieza) => (pieza.id === 'cuenta' ? { ...pieza, padre: 'hilos' } : pieza)),
    }),
    'anatomia',
    'es de primer nivel, pero dice que su padre es «hilos»',
  ),
  caso(
    'una narración que cita una pieza que no existe',
    conMotor({ narrar: (suceso) => ({ ...motorDeCuenta.narrar(suceso), piezas: ['marcador'] }) }),
    'narracion',
    'cita «marcador», que no existe',
  ),
  caso(
    'un reloj que no da números',
    conMotor({ reloj: { momento: () => Number.NaN, describir: (ns) => `${ns} ns` } }),
    'reloj',
    'no es un número',
  ),
  caso(
    'un reloj que se lee mal',
    conMotor({ reloj: { momento: ({ ns }) => ns, describir: (ns) => `${ns} ns.` } }),
    'reloj',
    'acaba en punto',
  ),
  caso(
    'un motor que no sabe empezar',
    conMotor({
      iniciar: () => {
        throw new Error('falta la configuración');
      },
    }),
    'totalidad',
    'iniciar lanza un error: falta la configuración',
  ),
  caso(
    'un invariante que lanza un error',
    conMotor({
      invariantes: [
        {
          nombre: 'la cuenta existe',
          seCumple: () => {
            throw new Error('no sé mirar');
          },
        },
      ],
    }),
    'totalidad',
    'no sé mirar',
  ),
  caso(
    'una escena sin nombre estable',
    { ...mesaDeCuenta, escenarios: [{ ...dosHilos, id: 'Dos hilos' }] },
    'escenario',
    'no es un nombre estable',
  ),
  caso(
    'una escena sin fotogramas',
    { ...mesaDeCuenta, escenarios: [{ ...dosHilos, fotogramas: [] }] },
    'escenario',
    'no tiene fotogramas',
  ),
  caso(
    'unos fotogramas desordenados',
    { ...mesaDeCuenta, escenarios: [{ ...dosHilos, fotogramas: [3, 1] }] },
    'escenario',
    'no van de menor a mayor',
  ),
  caso(
    'un fotograma más allá del horizonte',
    { ...mesaDeCuenta, escenarios: [{ ...dosHilos, fotogramas: [0, 11] }] },
    'escenario',
    'fuera de los pasos 0 a 10',
  ),
  caso(
    'una escena sin horizonte',
    { ...mesaDeCuenta, escenarios: [{ ...dosHilos, horizonte: 0, fotogramas: [0] }] },
    'escenario',
    'mayor que cero',
  ),
  caso(
    'una escena con una invitación sin punto',
    { ...mesaDeCuenta, escenarios: [{ ...dosHilos, invitacion: 'Mira la cuenta' }] },
    'escenario',
    'La invitación de «dos-hilos» no acaba en punto',
  ),
  caso(
    'una configuración que no es un dato plano',
    conFecha,
    'dato-plano',
    '«configuracion.desde» es un Date',
  ),
  caso(
    'una pregunta sin signos de interrogación',
    conPrediccion({ pregunta: 'Cuánto valdrá' }),
    'prediccion',
    'no va entre «¿» y «?»',
  ),
  caso(
    'una pregunta con dos opciones iguales',
    conPrediccion({ opciones: ['Dos', 'Dos'] }),
    'prediccion',
    'repite la opción «Dos»',
  ),
  caso(
    'una pregunta por todas las historias sin alternativas',
    { ...conPrediccion({ segun: 'todas-las-historias' }), motor: motorSinAlternativas },
    'prediccion',
    'su motor solo conoce una',
  ),
  caso(
    'una pregunta por las dos historias de una escena que no compara nada',
    conPrediccion({ segun: 'las-dos-historias' }),
    'prediccion',
    'pregunta por las dos historias de una comparación, pero no tiene ninguna',
  ),
  caso(
    'una pregunta que se contesta antes de que la historia acabe',
    {
      ...conPrediccion({}),
      escenarios: [{ ...conPrediccion({}).escenarios[0], horizonte: 3, fotogramas: [0] }],
    },
    'prediccion',
    'no termina siempre en 3 pasos',
  ),
  caso(
    'una respuesta que no es ninguna de las opciones',
    conPrediccion({ correcta: () => 5 }),
    'prediccion',
    'contesta con la opción 5',
  ),
  caso(
    'una explicación de la respuesta sin punto final',
    conPrediccion({ explicacion: () => 'Cada hilo suma dos veces' }),
    'prediccion',
    'La explicación de la respuesta de «dos-hilos» no acaba en punto',
  ),
  caso(
    'una respuesta que lanza un error',
    conPrediccion({
      correcta: () => {
        throw new Error('no sé contar');
      },
    }),
    'totalidad',
    'Al contestar la pregunta de «dos-hilos», salta un error: no sé contar',
  ),
  caso(
    'dos historias con el mismo rótulo',
    {
      ...mesaDeCuenta,
      escenarios: [{ ...masHilos, comparar: { ...comparacion, rotulos: ['Dos hilos', 'Dos hilos'] } }],
    },
    'escenario',
    'Las dos historias de «mas-hilos» se llaman «Dos hilos»',
  ),
  caso(
    'una comparación sin ninguna diferencia',
    {
      ...mesaDeCuenta,
      escenarios: [{ ...masHilos, comparar: { ...comparacion, configuracion: masHilos.configuracion } }],
    },
    'escenario',
    'Las dos historias de «mas-hilos» son la misma',
  ),
  caso(
    'un rótulo de historia que acaba en punto',
    {
      ...mesaDeCuenta,
      escenarios: [{ ...masHilos, comparar: { ...comparacion, rotulos: ['Dos hilos', 'Tres hilos.'] } }],
    },
    'escenario',
    'El rótulo de la segunda historia de «mas-hilos» acaba en punto',
  ),
  caso(
    'una mesa de laboratorio que no acaba en una escena libre',
    { ...mesaDeCuenta, escenarios: [dosHilos, conVentaja] },
    'escenario',
    'La última escena de una mesa de laboratorio se llama «libre»',
  ),
  caso(
    'una ficha con un nombre que no es de mesa',
    { ...conMotor({ id: 'lab01/Cuenta' }), ficha: { ...mesaDeCuenta.ficha, id: 'lab01/Cuenta' } },
    'ficha',
    'no es el nombre de una mesa',
  ),
  caso(
    'una fuente sin lugar',
    {
      ...mesaDeCuenta,
      ficha: {
        ...mesaDeCuenta.ficha,
        fuentes: [{ recurso: '03-libro-2023-ostep-26-threads-intro', lugar: '' }],
      },
    },
    'ficha',
    'no dice en qué lugar',
  ),
  caso(
    'una fuente sin obra',
    { ...mesaDeCuenta, ficha: { ...mesaDeCuenta.ficha, fuentes: [{ recurso: '', lugar: 'cap. 1' }] } },
    'ficha',
    'no dice qué obra',
  ),
  caso(
    'dos matices con el mismo nombre',
    {
      ...mesaDeCuenta,
      ficha: {
        ...mesaDeCuenta.ficha,
        matices: [
          {
            id: 'suma-a',
            verbo: 'alimenta',
            directa: 'suma a',
            inversa: 'recibe de',
            queSignifica: 'Le suma uno.',
          },
          {
            id: 'suma-a',
            verbo: 'alimenta',
            directa: 'suma a',
            inversa: 'recibe de',
            queSignifica: 'Le suma uno.',
          },
        ],
      },
    },
    'ficha',
    'dos matices que se llaman «suma-a»',
  ),
  caso(
    'un matiz con un nombre inestable',
    {
      ...mesaDeCuenta,
      ficha: {
        ...mesaDeCuenta.ficha,
        matices: [
          {
            id: 'Suma',
            verbo: 'alimenta',
            directa: 'suma a',
            inversa: 'recibe de',
            queSignifica: 'Le suma uno.',
          },
        ],
      },
    },
    'ficha',
    'no tiene un nombre estable',
  ),
  caso(
    'dos invariantes con el mismo nombre',
    conMotor({ invariantes: [...motorDeCuenta.invariantes, ...motorDeCuenta.invariantes] }),
    'invariante',
    'dos invariantes que se llaman',
  ),
  caso(
    'dos escenas con el mismo nombre',
    { ...mesaDeCuenta, escenarios: [dosHilos, dosHilos] },
    'escenario',
    'dos escenas',
  ),
  caso(
    'un motor que llega siempre al mismo estado y no cuenta siempre lo mismo',
    conMotor({
      reducir: (estado, accion) => {
        llamadas += 1;
        const transicion = motorDeCuenta.reducir(estado, accion);
        const sucesos = transicion.sucesos.map((suceso) => ({
          ...suceso,
          hilo: suceso.hilo + (llamadas % 2),
        }));
        return { estado: transicion.estado, sucesos };
      },
    }),
    'determinismo',
    'dos resultados distintos',
  ),
  caso(
    'una respuesta escrita a mano sin mirar los finales',
    conPrediccion({ correcta: () => 1 }),
    'prediccion',
    'La respuesta de «dos-hilos» no mira los finales: está escrita a mano',
  ),
  caso(
    'una explicación escrita a mano sin mirar los finales',
    conPrediccion({ explicacion: () => 'Cada hilo suma dos veces.' }),
    'prediccion',
    'La explicación de «dos-hilos» no mira los finales: está escrita a mano',
  ),
  caso(
    'un iniciar que no da siempre lo mismo',
    conMotor({
      iniciar: (configuracion) => ({ ...motorDeCuenta.iniciar(configuracion), ns: alternar() }),
    }),
    'determinismo',
    'iniciar da dos respuestas distintas',
  ),
  caso(
    'un piezas que cambia de orden entre llamadas',
    conMotor({
      piezas: () => (alternar() === 0 ? ['cuenta', 'hilos'] : ['hilos', 'cuenta']),
    }),
    'determinismo',
    'piezas da dos respuestas distintas',
  ),
  caso(
    'un examinar que devuelve un valor distinto cada vez',
    conMotor({
      examinar: examinarCon((pieza) =>
        pieza.id === 'cuenta' ? { ...pieza, valor: `${pieza.valor} (${alternar()} ns)` } : pieza,
      ),
    }),
    'determinismo',
    'examinar «cuenta» da dos respuestas distintas',
  ),
  caso(
    'un describir que cambia de una vez a otra',
    conMotor({
      describir: ({ hilo }) => `El hilo ${hilo} suma ${alternar() === 0 ? 'uno' : '1'}`,
    }),
    'determinismo',
    'describir da dos respuestas distintas',
  ),
  caso(
    'un reloj cuyo momento cambia en el mismo estado',
    conMotor({
      reloj: { momento: ({ ns }) => ns + alternar(), describir: (ns) => `${ns} ns` },
    }),
    'determinismo',
    'El reloj da dos respuestas distintas',
  ),
  caso(
    'un reloj cuya lectura cambia para el mismo momento',
    conMotor({
      reloj: {
        momento: ({ ns }) => ns,
        describir: (ns) => `${ns} ${alternar() === 0 ? 'ns' : 'nanosegundos'}`,
      },
    }),
    'determinismo',
    'La lectura del reloj da dos respuestas distintas',
  ),
  caso(
    'un invariante que cambia de opinión en el mismo estado',
    conMotor({
      invariantes: [
        {
          nombre: 'la cuenta es la suma de las vueltas de todos los hilos',
          seCumple: () => alternar() === 0,
        },
      ],
    }),
    'determinismo',
    'da dos respuestas distintas',
  ),
  caso(
    'un exigible que cambia de opinión en el mismo estado',
    conMotor({
      invariantes: [
        {
          nombre: 'la cuenta es la suma de las vueltas de todos los hilos',
          seCumple: ({ cuenta, hilos }) => cuenta === hilos.reduce((suma, { hechas }) => suma + hechas, 0),
          exigible: () => alternar() === 0,
        },
      ],
    }),
    'determinismo',
    'da dos respuestas distintas sobre si se exige',
  ),
  caso(
    'una comparación cuya configuración no cambia las historias',
    {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        iniciar: () => motorDeCuenta.iniciar({ hilos: 2, vueltas: 2 }),
      },
      escenarios: [masHilos, libre],
    },
    'escenario',
    'Las dos historias de «mas-hilos» son iguales paso a paso: la configuración de comparar no cambia nada',
  ),
  caso(
    'un piloto atascado sin alternativas',
    {
      ...mesaDeCuenta,
      motor: { ...motorSinAlternativas, siguiente: () => ({ hilo: 7 }) },
      escenarios: [dosHilos, libre],
    },
    'alternativas',
    'siguiente propone «El hilo 7 suma uno», que no cambia nada: el piloto la repetiría hasta el horizonte',
  ),
  caso(
    'un piloto atascado con alternativas',
    {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        alternativas: (estado) => [...(motorDeCuenta.alternativas?.(estado) ?? []), { hilo: 9 }],
        siguiente: () => ({ hilo: 9 }),
      },
      escenarios: [dosHilos, libre],
    },
    'alternativas',
    'siguiente propone «El hilo 9 suma uno», que no cambia nada: el piloto la repetiría hasta el horizonte',
  ),
  caso(
    'una preparación que no cambia el estado',
    {
      ...mesaDeCuenta,
      escenarios: [{ ...conVentaja, preparacion: [{ hilo: 3 }] }, libre],
    },
    'escenario',
    'El paso 1 de la preparación («El hilo 3 suma uno») no cambia el estado',
  ),
  caso(
    'dos alternativas distintas descritas igual',
    conMotor({ describir: () => 'Un hilo suma uno' }),
    'descripcion',
    'Las alternativas «{"hilo":1}» y «{"hilo":2}» se describen igual («Un hilo suma uno»): el lector no sabría cuál elige',
  ),
  caso(
    'un estado que guarda una lista de bytes, que ni siquiera se puede congelar',
    conMotor({
      reducir: (estado, accion) => {
        const { estado: siguiente, sucesos } = motorDeCuenta.reducir(estado, accion);
        return { estado: { ...siguiente, bytes: new Uint8Array(2) }, sucesos };
      },
    }),
    'dato-plano',
    '«estado.bytes» es un Uint8Array: usa una lista de números',
  ),
  caso(
    'una narración que cita una pieza sin cambios y calla la que sí cambió',
    conMotor({
      narrar: (suceso) => {
        const original = motorDeCuenta.narrar(suceso);
        if (suceso.tipo !== 'suma') return original;
        const otro = suceso.hilo === 1 ? 2 : 1;
        return { ...original, piezas: ['cuenta', `hilo-${otro}`] };
      },
    }),
    'narracion',
    'cambia «hilo-1» sin que la cite ningún suceso, mientras se cita «hilo-2», que no ha cambiado',
  ),
  caso(
    'un motor sin ningún invariante',
    conMotor({ invariantes: [] }),
    'invariante',
    'El motor no declara ningún invariante',
  ),
  caso(
    'un invariante que no mira el estado y siempre dice que se cumple',
    conMotor({
      invariantes: [{ nombre: 'siempre se cumple', seCumple: () => true }],
    }),
    'invariante',
    'El invariante «siempre se cumple» no mira el estado: siempre dice que se cumple',
  ),
  caso(
    'un invariante vacío que lee el estado pero no nota ningún cambio',
    conMotor({
      invariantes: [{ nombre: 'tautología', seCumple: ({ cuenta }) => cuenta === cuenta }],
    }),
    'invariante',
    'Ningún invariante nota un estado estropeado',
  ),
  caso(
    'un fotograma justo después del último paso',
    { ...mesaDeCuenta, escenarios: [{ ...dosHilos, fotogramas: [0, 5] }] },
    'escenario',
    'El fotograma 5 de «dos-hilos» no llega: la historia termina en el paso 4',
  ),
];
