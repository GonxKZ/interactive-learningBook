/**
 * Lo que tienen en común los motores que ejecutan un programa: el trabajo del anfitrión alrededor.
 *
 * El anfitrión da valor a cada declaración del programa, y después llama a `principal` o aplica las reglas a
 * una partícula. Entre una cosa y otra, un núcleo ejecuta paso a paso. Aquí se cuenta todo eso y se decide
 * hasta dónde llega cada acción; qué se ve por dentro lo dice cada núcleo.
 */
import type { IdMotor, IdPieza } from '../compartido/identificadores.ts';
import type { Invariante, Narracion, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '../texto/numeros.ts';
import { funcionGlobal, type Contexto, type EstadoDeNucleo, type Nucleo } from './a-pasos.ts';
import {
  CONDICIONES,
  comoValor,
  enParticula,
  redondear,
  type Condiciones,
  type DeclaracionConValor,
  type Particula,
} from './anfitrion.ts';
import type { DeclaracionFuncion, DeclaracionRegla } from './ast.ts';
import { codigo, enumerar, type ErrorDeL } from './errores.ts';
import { EXPLICACION_DE_FALLO, sitioDe, type FalloSituado, type Sitio } from './fallos.ts';
import { numeroDe, pieza, type MotorDeL } from './guion.ts';
import { simboloDe } from './memoria.ts';
import { examinarError, idsDeErrores } from './piezas-de-error.ts';
import { decirPosicion } from './posicion.ts';
import { preparar, type ProgramaPreparado } from './preparar.ts';
import { mostrarValor, type Valor } from './valores.ts';

/** Lo que se le pide al programa: que ejecute `principal` o que mueva una partícula. */
export type Encargo =
  | { readonly clase: 'principal' }
  | { readonly clase: 'reglas'; readonly particula: Particula; readonly dt: number };

export interface ConfiguracionDeEjecucion {
  readonly fuente: string;
  /** Si no se dice, `principal`. */
  readonly encargo?: Encargo;
  readonly condiciones?: Condiciones;
}

export interface EstadoDeEjecucion<Estado> {
  readonly fuente: string;
  readonly encargo: Encargo;
  readonly condiciones: Condiciones;
  /** Si el programa tiene errores no se ejecuta. */
  readonly errores: readonly ErrorDeL[];
  /** Cuántas declaraciones y llamadas ha terminado ya el anfitrión. */
  readonly hechos: number;
  /** Si la siguiente ya ha empezado. */
  readonly enMarcha: boolean;
  readonly nucleo: Estado;
  /** Cómo quedó el núcleo después de la última declaración. Cada llamada del anfitrión empieza así. */
  readonly alCargar: Estado;
  /** Lo que escribieron las llamadas anteriores. */
  readonly escrito: readonly string[];
  /** Lo que gastaron. */
  readonly gastadoAntes: number;
  readonly particula: Particula | null;
  /** El fallo del programa, o una regla que ha cambiado el `id`. */
  readonly fallo: FalloSituado | null;
}

/**
 * Hasta dónde se avanza: lo más pequeño que se puede hacer, hasta la línea siguiente, hasta volver de la
 * función en la que está, o hasta el final.
 */
export type AccionDeEjecucion = 'paso' | 'linea' | 'volver' | 'final';

export type SucesoDeEjecucion<Detalle> =
  | { readonly tipo: 'paso'; readonly detalle: Detalle }
  | { readonly tipo: 'declara'; readonly nombre: string }
  | { readonly tipo: 'calcula'; readonly nombre: string }
  | { readonly tipo: 'guarda'; readonly nombre: string; readonly valor: string }
  | { readonly tipo: 'llama'; readonly nombre: string; readonly argumentos: readonly string[] }
  | { readonly tipo: 'vuelve'; readonly nombre: string }
  | {
      readonly tipo: 'recoge';
      readonly nombre: string;
      readonly devuelta: Particula;
      readonly guardada: Particula;
      /** Si la regla ha cambiado variables que comparten varias funciones. Vuelven a como estaban al cargar. */
      readonly repone: boolean;
    }
  | {
      readonly tipo: 'avanza';
      readonly pasos: number;
      readonly escribe: readonly string[];
      readonly hasta: Sitio | null;
    }
  | { readonly tipo: 'falla'; readonly fallo: FalloSituado }
  | { readonly tipo: 'acabado'; readonly porque: 'errores' | 'fallo' | 'final' };

/** Lo que cada núcleo cuenta de sí mismo. */
export interface Retrato<Estado, Detalle> {
  readonly id: IdMotor;
  readonly nucleo: Nucleo<Estado & EstadoDeNucleo>;
  /** Cuántas llamadas hay abiertas. */
  readonly hondura: (estado: Estado) => number;
  /** Dónde está lo siguiente que se hace; `null` si no es de ninguna línea. */
  readonly sitio: (estado: Estado, preparado: ProgramaPreparado) => Sitio | null;
  /** Lo que valen las variables que comparten varias funciones, por el número de su celda. */
  readonly compartidas: (estado: Estado) => readonly Valor[];
  /** Lo que ha pasado entre un estado y el siguiente. */
  readonly detallar: (antes: Estado, despues: Estado, preparado: ProgramaPreparado) => Detalle;
  /** Qué va a pasar, en pocas palabras y sin punto. */
  readonly anunciar: (estado: Estado, preparado: ProgramaPreparado) => string;
  readonly narrar: (detalle: Detalle) => Narracion;
  readonly piezas: (estado: Estado, preparado: ProgramaPreparado) => readonly IdPieza[];
  readonly examinar: (estado: Estado, preparado: ProgramaPreparado, id: IdPieza) => PiezaViva | null;
  readonly invariantes: readonly Invariante<Estado>[];
}

export type MotorDeEjecucion<Estado, Detalle> = MotorDeL<
  ConfiguracionDeEjecucion,
  EstadoDeEjecucion<Estado>,
  AccionDeEjecucion,
  SucesoDeEjecucion<Detalle>
>;

/** Los campos de una estructura con su nombre, para verlos uno a uno. */
export function cifrasDeCampos(
  { comprobado }: ProgramaPreparado,
  valor: Valor,
): NonNullable<PiezaViva['cifras']> {
  if (typeof valor !== 'object' || valor?.clase !== 'estructura') return [];
  const nombres = comprobado.tipos.estructuras.get(valor.nombre)?.campos ?? [];
  return nombres.map(({ nombre }, lugar) => ({
    nombre,
    valor: codigo(mostrarValor(valor.campos[lugar] ?? null)),
    categoria: 'implementacion',
  }));
}

// El trabajo del anfitrión

type Trabajo =
  | { readonly clase: 'declarar'; readonly declaracion: DeclaracionConValor }
  | { readonly clase: 'llamar'; readonly funcion: DeclaracionFuncion | DeclaracionRegla };

function trabajosDe({ comprobado }: ProgramaPreparado, encargo: Encargo): readonly Trabajo[] {
  const conValor = comprobado.programa.declaraciones.filter((d) => d.clase !== 'estructura');
  const llamadas =
    encargo.clase === 'principal'
      ? conValor.filter((d) => d.clase === 'funcion').filter(({ nombre }) => nombre === 'principal')
      : conValor.filter((d) => d.clase === 'regla');
  return [
    ...conValor.map((declaracion) => ({ clase: 'declarar', declaracion }) as const),
    ...llamadas.map((funcion) => ({ clase: 'llamar', funcion }) as const),
  ];
}

const REALES = ['x', 'y', 'vx', 'vy'] as const;

function contarParticula(nombre: string, devuelta: Particula, guardada: Particula): string {
  const redondeados = REALES.filter((campo) => !Object.is(devuelta[campo], guardada[campo]));
  const [primero, ...otros] = redondeados;
  const base = `El anfitrión recoge la partícula que devuelve ${codigo(nombre)}.`;
  if (primero === undefined) return `${base} Todos sus números caben en 32 bits tal como están.`;
  const { [primero]: antes } = devuelta;
  const { [primero]: despues } = guardada;
  const mas = `${otros.length === 1 ? 'Cambia' : 'Cambian'} también ${enumerar(otros.map(codigo))}.`;
  return `${base} Al guardarla en 32 bits, ${codigo(primero)} pasa de ${codigo(mostrarValor(antes))} a ${codigo(mostrarValor(despues))}.${otros.length === 0 ? '' : ` ${mas}`}`;
}

const REPONE =
  ' La regla ha cambiado variables que comparten varias funciones. Vuelven a valer lo que valían antes de llamarla, así que ninguna otra llamada lo nota.';

const ACABADO: Readonly<Record<'errores' | 'fallo' | 'final', string>> = {
  errores: 'El programa tiene errores, y así no se puede ejecutar.',
  fallo: 'El programa se ha detenido por un fallo y ya no sigue.',
  final: 'El programa ya ha terminado: no queda nada por hacer.',
};

export function motorDeEjecucion<Estado extends EstadoDeNucleo, Detalle extends object>(
  retrato: Retrato<Estado, Detalle> & { readonly nucleo: Nucleo<Estado> },
): MotorDeEjecucion<Estado, Detalle> {
  type Completo = EstadoDeEjecucion<Estado>;
  type Suceso = SucesoDeEjecucion<Detalle>;
  const { nucleo } = retrato;

  /** El programa y lo que toca hacer ahora; `null` si ya no hay nada. */
  const pendiente = (
    estado: Completo,
  ): { readonly preparado: ProgramaPreparado; readonly trabajo: Trabajo } | null => {
    const { preparado } = preparar(estado.fuente);
    if (preparado === null || estado.fallo !== null) return null;
    const trabajo = trabajosDe(preparado, estado.encargo)[estado.hechos];
    return trabajo === undefined ? null : { preparado, trabajo };
  };

  const contextoDe = ({ condiciones: { limites } }: Completo, preparado: ProgramaPreparado): Contexto => ({
    preparado,
    limites,
  });

  /** Lo que hace el anfitrión antes de poner el núcleo en marcha. */
  const empezar = (
    estado: Completo,
    preparado: ProgramaPreparado,
    trabajo: Trabajo,
  ): readonly [Completo, Suceso] => {
    const quieto = nucleo.copiar(estado.nucleo);
    if (trabajo.clase === 'declarar') {
      const { declaracion } = trabajo;
      const { nombre } = declaracion;
      if (declaracion.clase !== 'ligadura') {
        const { ranura } = simboloDe(preparado.comprobado, declaracion.id);
        quieto.globales[ranura] = funcionGlobal(declaracion);
        return [
          { ...estado, nucleo: quieto, alCargar: quieto, hechos: estado.hechos + 1 },
          { tipo: 'declara', nombre },
        ];
      }
      nucleo.calcular(quieto, declaracion);
      return [
        { ...estado, nucleo: quieto, enMarcha: true },
        { tipo: 'calcula', nombre },
      ];
    }
    const { funcion } = trabajo;
    const { encargo, particula } = estado;
    const argumentos =
      encargo.clase === 'reglas' && particula !== null ? [comoValor(particula), encargo.dt] : [];
    const sitio = sitioDe(funcion.tramoNombre.inicio);
    nucleo.llamar(quieto, contextoDe(estado, preparado), funcionGlobal(funcion), argumentos, sitio);
    const { nombre } = funcion;
    return [
      { ...estado, nucleo: quieto, enMarcha: true, fallo: quieto.fallo },
      { tipo: 'llama', nombre, argumentos: argumentos.map(mostrarValor) },
    ];
  };

  /** Lo que hace cuando el núcleo ha terminado. */
  const terminar = (
    estado: Completo,
    preparado: ProgramaPreparado,
    trabajo: Trabajo,
  ): readonly [Completo, Suceso] => {
    const valor = nucleo.resultado(estado.nucleo);
    const despues: Completo = {
      ...estado,
      nucleo: nucleo.reponer(estado.alCargar),
      hechos: estado.hechos + 1,
      enMarcha: false,
      escrito: [...estado.escrito, ...estado.nucleo.salida],
      gastadoAntes: estado.gastadoAntes + estado.nucleo.gastado,
    };
    if (trabajo.clase === 'declarar') {
      const { id, nombre } = trabajo.declaracion;
      const cargado = nucleo.reponer(nucleo.copiar(estado.nucleo));
      cargado.globales[simboloDe(preparado.comprobado, id).ranura] = valor;
      return [
        { ...despues, nucleo: cargado, alCargar: cargado },
        { tipo: 'guarda', nombre, valor: mostrarValor(valor) },
      ];
    }
    const { nombre, tramoNombre } = trabajo.funcion;
    if (estado.particula === null) return [despues, { tipo: 'vuelve', nombre }];
    const devuelta = enParticula(valor);
    if (devuelta.id !== estado.particula.id) {
      const fallo = { clase: 'id-cambiado', sitio: sitioDe(tramoNombre.inicio) } as const;
      return [
        { ...despues, fallo },
        { tipo: 'falla', fallo },
      ];
    }
    const guardada = redondear(devuelta);
    const ahora = retrato.compartidas(estado.nucleo);
    const repone = retrato.compartidas(estado.alCargar).some((v, celda) => !Object.is(v, ahora[celda]));
    return [
      { ...despues, particula: guardada },
      { tipo: 'recoge', nombre, devuelta, guardada, repone },
    ];
  };

  /** Avanza el núcleo sin parar mientras `sigue` diga que sí, como mucho `tope` pasos. */
  const correr = (
    estado: Completo,
    preparado: ProgramaPreparado,
    sigue: (ahora: Estado) => boolean,
    tope: number,
  ): readonly [Estado, number] => {
    const ahora = nucleo.copiar(estado.nucleo);
    const contexto = contextoDe(estado, preparado);
    let pasos = 0;
    while (pasos < tope && nucleo.sigue(ahora) && (pasos === 0 || sigue(ahora))) {
      nucleo.paso(ahora, contexto);
      pasos += 1;
    }
    return [ahora, pasos];
  };

  /** Los pasos del núcleo de una acción. Si uno falla, todo se queda como estaba justo antes de darlo. */
  const avanzar = (
    estado: Completo,
    preparado: ProgramaPreparado,
    sigue: (ahora: Estado) => boolean,
  ): readonly [Completo, readonly Suceso[]] => {
    const [ahora, pasos] = correr(estado, preparado, sigue, Infinity);
    const { fallo, gastado } = ahora;
    const bien = fallo === null ? pasos : pasos - 1;
    const hasta = fallo === null ? ahora : correr(estado, preparado, sigue, bien)[0];
    const quieto = fallo === null ? hasta : { ...hasta, fallo, gastado };
    const sucesos: Suceso[] = [];
    if (bien === 1)
      sucesos.push({ tipo: 'paso', detalle: retrato.detallar(estado.nucleo, hasta, preparado) });
    else if (bien > 1) {
      const escribe = hasta.salida.slice(estado.nucleo.salida.length);
      const donde = nucleo.sigue(ahora) ? retrato.sitio(ahora, preparado) : null;
      sucesos.push({ tipo: 'avanza', pasos: bien, escribe, hasta: donde });
    }
    if (fallo !== null) sucesos.push({ tipo: 'falla', fallo });
    return [{ ...estado, nucleo: quieto, fallo }, sucesos];
  };

  /** Cuándo se para el núcleo en cada acción. */
  const paradaDe = (
    accion: AccionDeEjecucion,
    { nucleo: antes }: Completo,
    preparado: ProgramaPreparado,
  ): ((ahora: Estado) => boolean) => {
    const hondura = retrato.hondura(antes);
    const linea = retrato.sitio(antes, preparado)?.linea;
    switch (accion) {
      case 'paso':
        return () => false;
      case 'final':
        return () => true;
      case 'volver':
        return (ahora) => retrato.hondura(ahora) >= hondura;
      case 'linea':
        return (ahora) => {
          if (retrato.hondura(ahora) !== hondura) return retrato.hondura(ahora) > hondura;
          const actual = retrato.sitio(ahora, preparado);
          return actual === null || actual.linea === linea;
        };
    }
  };

  /** Un paso del anfitrión, o los del núcleo que pida la acción. */
  const mover = (estado: Completo, accion: AccionDeEjecucion): readonly [Completo, readonly Suceso[]] => {
    const queda = pendiente(estado);
    if (queda === null) {
      const porque = estado.errores.length > 0 ? 'errores' : estado.fallo === null ? 'final' : 'fallo';
      return [estado, [{ tipo: 'acabado', porque }]];
    }
    const { preparado, trabajo } = queda;
    if (!estado.enMarcha) {
      const [despues, suceso] = empezar(estado, preparado, trabajo);
      return [despues, despues.fallo === null ? [suceso] : [suceso, { tipo: 'falla', fallo: despues.fallo }]];
    }
    if (nucleo.sigue(estado.nucleo)) {
      return avanzar(estado, preparado, paradaDe(accion, estado, preparado));
    }
    const [despues, suceso] = terminar(estado, preparado, trabajo);
    return [despues, [suceso]];
  };

  const narrar = (suceso: Suceso): Narracion => {
    switch (suceso.tipo) {
      case 'paso':
        return retrato.narrar(suceso.detalle);
      case 'declara':
        return {
          texto: `Apunta la función ${codigo(suceso.nombre)}. Su cuerpo no se ejecuta hasta que alguien la llame.`,
        };
      case 'calcula':
        return { texto: `Empieza a calcular cuánto vale ${codigo(suceso.nombre)}.` };
      case 'guarda':
        return {
          texto: `Guarda en ${codigo(suceso.nombre)} el valor ${codigo(suceso.valor)}, que ya no cambia.`,
        };
      case 'llama': {
        const { nombre, argumentos } = suceso;
        const con = argumentos.length === 0 ? '' : ` con ${argumentos.map(codigo).join(' y ')}`;
        return { texto: `El anfitrión llama a ${codigo(nombre)}${con}.` };
      }
      case 'vuelve':
        return { texto: `${codigo(suceso.nombre)} ha terminado, y con ella el programa.` };
      case 'recoge':
        return {
          texto: `${contarParticula(suceso.nombre, suceso.devuelta, suceso.guardada)}${suceso.repone ? REPONE : ''}`,
        };
      case 'avanza': {
        const { pasos, escribe, hasta } = suceso;
        const donde = hasta === null ? '' : ` y se para en la ${decirPosicion(hasta)}`;
        const [linea] = escribe;
        const salida =
          linea === undefined
            ? ''
            : escribe.length === 1
              ? ` Escribe ${codigo(linea)}.`
              : ` Escribe ${escribe.length} líneas.`;
        return { texto: `Da ${pasos} pasos${donde}.${salida}` };
      }
      case 'falla': {
        const { clase, sitio } = suceso.fallo;
        const { mensaje, motivo, sugerencia } = EXPLICACION_DE_FALLO[clase];
        return { texto: `Falla en la ${decirPosicion(sitio)}. ${mensaje} ${motivo} ${sugerencia}` };
      }
      case 'acabado':
        return { texto: ACABADO[suceso.porque] };
    }
  };

  const anunciar = (estado: Completo): string => {
    const queda = pendiente(estado);
    if (queda === null) return 'No queda nada por hacer';
    const { preparado, trabajo } = queda;
    const nombre = codigo(trabajo.clase === 'declarar' ? trabajo.declaracion.nombre : trabajo.funcion.nombre);
    if (estado.enMarcha) {
      if (nucleo.sigue(estado.nucleo)) return retrato.anunciar(estado.nucleo, preparado);
      if (trabajo.clase === 'declarar') return `Guardar el valor de ${nombre}`;
      return estado.particula === null ? `Terminar con ${nombre}` : `Recoger la partícula de ${nombre}`;
    }
    if (trabajo.clase === 'llamar') return `Llamar a ${nombre}`;
    return trabajo.declaracion.clase === 'ligadura' ? `Calcular ${nombre}` : `Apuntar la función ${nombre}`;
  };

  const DE_LARGO: Readonly<Record<Exclude<AccionDeEjecucion, 'paso'>, string>> = {
    linea: 'Seguir hasta la línea siguiente',
    volver: 'Seguir hasta volver de esta función',
    final: 'Seguir hasta terminar esta llamada',
  };

  const salidaDe = ({ escrito, nucleo: { salida } }: Completo): readonly string[] => [...escrito, ...salida];

  const examinar = (estado: Completo, id: IdPieza): PiezaViva | null => {
    const { preparado } = preparar(estado.fuente);
    if (preparado === null) return examinarError(estado.errores, id);
    if (id === 'presupuesto') {
      const { gastado } = estado.nucleo;
      const { presupuesto } = estado.condiciones.limites;
      return pieza({
        id,
        nombre: 'Presupuesto',
        valor: `${numeroEscrito(gastado)} de ${numeroEscrito(presupuesto)}`,
        explicacion:
          'Gastan una unidad cada llamada a una función del programa, cada vuelta de un `para` y cada 64 bytes de texto que se unen, se comparan o se escriben. El anfitrión da el presupuesto entero en cada llamada que hace.',
        cifras: [
          { nombre: 'quedan', valor: numeroEscrito(presupuesto - gastado), categoria: 'implementacion' },
          {
            nombre: 'niveles abiertos',
            valor: numeroEscrito(estado.nucleo.niveles),
            categoria: 'implementacion',
          },
        ],
      });
    }
    const salida = salidaDe(estado);
    if (id === 'salida') {
      return pieza({
        id,
        nombre: 'Salida',
        valor: salida.length === 1 ? '1 línea' : `${salida.length} líneas`,
        explicacion:
          'Lo que el programa ha escrito hasta ahora con `escribe`. Si después falla, no se borra.',
        partes: salida.map((_, lugar) => `salida-${lugar + 1}`),
      });
    }
    const linea = numeroDe(id, 'salida');
    const escrita = linea === null ? undefined : salida[linea - 1];
    if (escrita !== undefined) {
      return pieza({
        id,
        padre: 'salida',
        nombre: `Línea ${linea}`,
        valor: escrita === '' ? 'vacía' : codigo(escrita),
        explicacion: 'Cada llamada a `escribe` añade una línea.',
      });
    }
    if (id === 'particula' && estado.particula !== null) {
      const { id: numero, ...campos } = estado.particula;
      return pieza({
        id,
        nombre: `Partícula ${numero}`,
        valor: codigo(`(${estado.particula.x}, ${estado.particula.y})`),
        explicacion:
          'La tiene el anfitrión, con sus números en 32 bits. Cada regla recibe una copia y devuelve otra.',
        cifras: Object.entries(campos).map(([nombre, valor]) => ({
          nombre,
          valor: mostrarValor(valor),
          categoria: 'implementacion',
        })),
      });
    }
    return retrato.examinar(estado.nucleo, preparado, id);
  };

  return {
    id: retrato.id,
    iniciar: ({ fuente, encargo = { clase: 'principal' }, condiciones = CONDICIONES }) => {
      const nuevo = nucleo.nuevo(condiciones.caja);
      return {
        fuente,
        encargo,
        condiciones,
        errores: preparar(fuente).analisis.errores,
        hechos: 0,
        enMarcha: false,
        nucleo: nuevo,
        alCargar: nuevo,
        escrito: [],
        gastadoAntes: 0,
        particula: encargo.clase === 'reglas' ? redondear(encargo.particula) : null,
        fallo: null,
      };
    },
    reducir: (estado, accion) => {
      const [despues, sucesos] = mover(estado, accion);
      return { estado: despues, sucesos };
    },
    siguiente: (estado) => (pendiente(estado) === null ? null : 'paso'),
    describir: (accion, estado) => {
      const deUnPaso = accion === 'paso' || !estado.enMarcha || !nucleo.sigue(estado.nucleo);
      return deUnPaso ? anunciar(estado) : DE_LARGO[accion];
    },
    narrar,
    piezas: (estado) => {
      const { preparado } = preparar(estado.fuente);
      if (preparado === null) return idsDeErrores(estado.errores);
      const deParticula = estado.particula === null ? [] : ['particula'];
      return ['presupuesto', 'salida', ...deParticula, ...retrato.piezas(estado.nucleo, preparado)];
    },
    examinar,
    invariantes: [
      {
        nombre: 'nunca se gasta más presupuesto del que hay',
        seCumple: ({ nucleo: { gastado }, condiciones: { limites } }) =>
          gastado >= 0 && gastado <= limites.presupuesto,
      },
      {
        nombre: 'si nada está en marcha no queda ninguna llamada abierta',
        seCumple: ({ enMarcha, nucleo: { niveles }, fallo }) => enMarcha || fallo !== null || niveles === 0,
      },
      ...retrato.invariantes.map(({ nombre, seCumple }) => ({
        nombre,
        seCumple: ({ nucleo: ahora }: Completo) => seCumple(ahora),
      })),
    ],
  };
}
