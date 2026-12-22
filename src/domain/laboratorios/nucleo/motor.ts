/**
 * Contrato de las simulaciones del libro. Ver docs/adr/0006-contrato-de-laboratorio.md
 *
 * Un laboratorio reúne varias **mesas**, y cada mesa es una simulación completa: su motor, sus escenas,
 * su ficha y su vista. Un **instrumento**, el hermano pequeño que vive dentro de un capítulo, es una sola
 * mesa con el mismo contrato.
 *
 * Un motor es una función de reducción pura. No conoce la pantalla, el reloj ni el azar global: todo lo
 * que necesita está en la configuración o en el estado. La configuración, el estado y las acciones son
 * datos planos, sin clases ni funciones: se pueden comparar, guardar, imprimir y enviar a otro hilo.
 */
import type { FichaDePieza } from '../../anatomia/anatomia.ts';
import type { Matiz, Relacion } from '../../anatomia/relacion.ts';
import type { Cita, IdLaboratorio, IdMesa, IdMotor, IdPieza } from '../../compartido/identificadores.ts';
import type { CategoriaEpistemica } from '../../epistemologia/categoria.ts';

/** Resultado de aplicar una acción: el estado siguiente y lo que ha ocurrido al aplicarla. */
export interface Transicion<Estado, Suceso> {
  readonly estado: Estado;
  /** Lo que ha ocurrido, en orden. Nunca está vacío: una acción que no procede explica por qué. */
  readonly sucesos: readonly Suceso[];
}

/** Explicación de un suceso en español claro. La usan la narración, el lector de pantalla y la impresión. */
export interface Narracion {
  readonly texto: string;
  /** Clase de verdad de lo que se afirma, si no es evidente por el contexto. */
  readonly categoria?: CategoriaEpistemica;
  /**
   * Piezas a las que afecta el suceso. Cuando un paso cambia varias cosas a la vez, como una escritura
   * que invalida la copia de otro núcleo, sirven para contar a cada pieza solo lo que le pasó a ella; al
   * leer la narración, se iluminan en el dibujo.
   */
  readonly piezas?: readonly IdPieza[];
}

/** Algo que debe ser cierto en todo estado alcanzable. */
export interface Invariante<Estado> {
  /** Lo que dice la teoría, como se lee en una frase: «un solo escritor o muchos lectores». */
  readonly nombre: string;
  readonly seCumple: (estado: Estado) => boolean;
  /**
   * Si se exige en este estado; por omisión, siempre. Una escena que quita una protección para enseñar
   * qué pasa sin ella deja de exigirlo: entonces puede romperse, y la mesa lo enseña roto. Las pruebas
   * exigen que, en cada escena en la que deja de exigirse, se rompa de verdad en algún estado.
   */
  readonly exigible?: (estado: Estado) => boolean;
}

/** Un vínculo de la pieza examinada con otra, tal como es en este instante. */
export type RelacionViva = Omit<Relacion, 'desde' | 'quorum'>;

/**
 * Una pieza de la simulación tal como está en un instante: una línea de caché, una entrada de la TLB,
 * un hilo, un mensaje en vuelo. Nada de lo que se ve en pantalla es decorado: todo lo que el lector
 * puede señalar responde qué es, cuánto vale, de qué se compone y con qué se relaciona.
 *
 * Su identificador la acompaña toda la vida. Si cambia de sitio, cambia su `padre`, nunca su `id`: de
 * otro modo no se podría preguntar qué paso la dejó como está, ni verla moverse.
 */
export interface PiezaViva extends FichaDePieza {
  /** Valor actual, legible. */
  readonly valor: string;
  /** Qué es y qué significa que valga eso ahora. */
  readonly explicacion: string;
  /** Las piezas que contiene ahora. Cada una, al examinarla, dice que esta es su `padre`. */
  readonly partes: readonly IdPieza[];
  readonly relaciones: readonly RelacionViva[];
}

const loQueSeVe = ({ nombre, padre, valor, cifras = [], partes, relaciones }: PiezaViva): string =>
  JSON.stringify([
    nombre,
    padre,
    valor,
    cifras.map((cifra) => [cifra.nombre, cifra.valor]),
    partes,
    relaciones.map(({ tipo, hacia, enLamina, matiz }) => [tipo, hacia, enLamina, matiz]),
  ]);

/**
 * ¿Es distinta la pieza en estos dos instantes? `null` significa que en ese instante no existe.
 *
 * Con esto se averigua qué paso la dejó como está. Comparar solo el valor no basta: un objeto que pasa de
 * la generación joven a la vieja vale lo mismo y ha cambiado de sitio. La explicación no cuenta, porque
 * puede hablar de lo que hay alrededor.
 */
export function haCambiado(antes: PiezaViva | null, ahora: PiezaViva | null): boolean {
  if (antes === null || ahora === null) return antes !== ahora;
  return loQueSeVe(antes) !== loQueSeVe(ahora);
}

/** Reloj de un modelo cuyo tiempo no avanza al ritmo de los pasos: ciclos, milisegundos, instrucciones. */
export interface Reloj<Estado> {
  /** Momento de un estado en la unidad del modelo. Nunca retrocede de un paso al siguiente. */
  readonly momento: (estado: Estado) => number;
  /** Cómo se lee un momento: «ciclo 40», «12 ms». */
  readonly describir: (momento: number) => string;
}

export interface Motor<Configuracion, Estado, Accion, Suceso> {
  readonly id: IdMotor;
  readonly iniciar: (configuracion: Configuracion) => Estado;
  /**
   * Total, pura y determinista: acepta cualquier acción en cualquier estado.
   * Una acción que no procede devuelve el mismo estado y un suceso que explica por qué.
   */
  readonly reducir: (estado: Estado, accion: Accion) => Transicion<Estado, Suceso>;
  /** Acción que elegiría la simulación si nadie interviene; `null` cuando ya no queda nada por ocurrir. */
  readonly siguiente: (estado: Estado) => Accion | null;
  /**
   * Todo lo que podría ocurrir ahora cuando el orden no está decidido: qué hilo avanza, qué mensaje
   * llega primero. Permite al lector elegir, y al libro recorrer todas las historias posibles.
   *
   * Si el motor lo define, `siguiente` es siempre una de ellas, y es `null` solo cuando no hay ninguna.
   */
  readonly alternativas?: (estado: Estado) => readonly Accion[];
  /**
   * Qué hace una acción en un estado, en pocas palabras y sin punto final: «El hilo 1 ejecuta `x = 1`»,
   * «Llega el mensaje de B a C». Se escribe antes de aplicarla, y la leen el selector de alternativas,
   * la línea de tiempo, el lector de pantalla y el aviso de que se ha descartado un futuro.
   */
  readonly describir: (accion: Accion, estado: Estado) => string;
  /**
   * Si lo tiene, dos historias se comparan en el mismo momento: el ciclo 40 de una con el ciclo 40 de
   * la otra, aunque una haya dado más pasos. Si no, en el mismo número de paso.
   */
  readonly reloj?: Reloj<Estado>;
  readonly narrar: (suceso: Suceso) => Narracion;
  /** Piezas de primer nivel que existen en este estado. */
  readonly piezas: (estado: Estado) => readonly IdPieza[];
  /** Cómo está una pieza; `null` si en este estado no existe. */
  readonly examinar: (estado: Estado, id: IdPieza) => PiezaViva | null;
  readonly invariantes: readonly Invariante<Estado>[];
}

/** Cómo acaba una historia. */
export interface Final<Estado> {
  readonly estado: Estado;
  /** Falso si el horizonte la cortó cuando todavía podía ocurrir algo: lo que no ha pasado aún podría pasar. */
  readonly terminada: boolean;
}

/** Los finales que hay que mirar para contestar una pregunta: uno, dos o los de todas las historias posibles. */
export type Finales<Estado> = readonly [Final<Estado>, ...Final<Estado>[]];

/** Lo que tienen en común todas las predicciones, sea cual sea el conjunto de finales que miran. */
interface BaseDePrediccion<Estado, Recibidos extends Finales<Estado>> {
  readonly pregunta: string;
  readonly opciones: readonly [string, string, ...string[]];
  /**
   * La pregunta se refiere solo a los pasos que caben en el horizonte, porque la simulación no termina sola
   * o tiene demasiadas historias. El libro lo dice al lado: «en los primeros doce pasos». Si alguna historia
   * queda cortada y esto no se declara, la pregunta no tiene respuesta y la construcción se detiene.
   */
  readonly hastaElHorizonte?: true;
  /** Índice de la opción correcta. */
  readonly correcta: (finales: Recibidos) => number;
  /** Por qué ha salido así y por qué la intuición suele fallar. */
  readonly explicacion: (finales: Recibidos) => string;
}

/**
 * Pregunta que se plantea antes de revelar el resultado.
 * La respuesta la calcula el motor a partir de los finales (ver `historias.ts`): nunca se escribe a mano.
 *
 * `segun` dice de qué finales se deduce la respuesta:
 * - `'esta-historia'`: cómo acaba esta historia si nadie interviene (`[final]`).
 * - `'todas-las-historias'`: cómo acaban todas las historias posibles (`[primero, ...resto]`).
 * - `'las-dos-historias'`: cómo acaban las dos historias de `comparar`, primero la de la escena (`[primera, segunda]`).
 */
export type Prediccion<Estado> =
  | (BaseDePrediccion<Estado, readonly [Final<Estado>]> & { readonly segun: 'esta-historia' })
  | (BaseDePrediccion<Estado, Finales<Estado>> & { readonly segun: 'todas-las-historias' })
  | (BaseDePrediccion<Estado, readonly [Final<Estado>, Final<Estado>]> & {
      readonly segun: 'las-dos-historias';
    });

/**
 * La otra mitad de una comparación A/B: la misma escena con una sola cosa distinta. El lector ve las dos
 * historias a la vez, alineadas por el reloj del motor o, si no tiene, por el número de paso.
 */
export interface Comparacion<Configuracion, Accion> {
  /** Cómo se llama cada historia, primero la de la escena: «Con búfer», «Sin búfer». */
  readonly rotulos: readonly [string, string];
  readonly configuracion: Configuracion;
  /** Si no se da, la otra historia se prepara igual que la escena. */
  readonly preparacion?: readonly Accion[];
}

/** Situación de partida preparada para enseñar una cosa concreta. */
export interface Escenario<Configuracion, Estado, Accion> {
  /**
   * Nombre estable, único dentro de la mesa. Un capítulo la cita con su mesa,
   * `<Laboratorio id="lab02" escena="cache/libre">`, o solo con su nombre si ninguna otra mesa del
   * laboratorio tiene una escena que se llame igual.
   */
  readonly id: string;
  readonly titulo: string;
  /** Qué mirar, en una o dos frases. */
  readonly invitacion: string;
  readonly configuracion: Configuracion;
  /** Acciones que se aplican antes de ceder el control, si las hay. El paso 0 es el que viene después. */
  readonly preparacion?: readonly Accion[];
  /**
   * Pasos que dura la historia como mucho, contados desde que el lector toma el control. Acaba antes si la
   * simulación termina; un consenso o un bucle de juego no terminan nunca, y se cortan aquí.
   */
  readonly horizonte: number;
  readonly prediccion?: Prediccion<Estado>;
  /** La misma escena con una sola cosa distinta, para verlas una al lado de la otra. */
  readonly comparar?: Comparacion<Configuracion, Accion>;
  /** Pasos cuyo estado se imprime en papel y se muestra sin JavaScript. */
  readonly fotogramas: readonly number[];
}

/** Presentación de una mesa: qué reproduce del sistema real y qué deja fuera. */
export interface FichaDeMesa {
  readonly id: IdMotor;
  readonly titulo: string;
  readonly resumen: string;
  /** Aspectos del sistema real que el modelo reproduce con fidelidad. */
  readonly representa: readonly [string, ...string[]];
  /** Aspectos que omite o simplifica, y por qué importan. */
  readonly omite: readonly [string, ...string[]];
  /** Nombres propios de las relaciones en esta disciplina, si los verbos comunes se quedan cortos. */
  readonly matices?: readonly Matiz[];
  readonly fuentes: readonly [Cita, ...Cita[]];
}

/** Una simulación completa: qué es, cómo funciona y por dónde empezar. */
export interface Mesa<Configuracion, Estado, Accion, Suceso> {
  readonly ficha: FichaDeMesa;
  readonly motor: Motor<Configuracion, Estado, Accion, Suceso>;
  readonly escenarios: readonly [
    Escenario<Configuracion, Estado, Accion>,
    ...Escenario<Configuracion, Estado, Accion>[],
  ];
}

/**
 * Una mesa cuyos tipos internos no hace falta conocer.
 *
 * Motores con estados distintos no caben en una misma lista sin perder los tipos. Quien recorre la
 * lista entrega a `usar` una función que sirva para cualquiera, y dentro de ella los tipos vuelven a
 * encajar entre sí.
 */
export interface MesaRegistrada {
  readonly ficha: FichaDeMesa;
  readonly usar: <Resultado>(
    con: <Configuracion, Estado, Accion, Suceso>(
      mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
    ) => Resultado,
  ) => Resultado;
}

export function registrar<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
): MesaRegistrada {
  return { ficha: mesa.ficha, usar: (con) => con(mesa) };
}

/**
 * Portada de un laboratorio: cómo se llama, qué enseña y en qué orden se recorren sus mesas. Vive en
 * `src/domain/laboratorios/<id>/laboratorio.ts`; cada mesa, en una carpeta a su lado.
 */
export interface Laboratorio {
  readonly id: IdLaboratorio;
  readonly titulo: string;
  readonly resumen: string;
  /** Carpetas de sus mesas, en el orden en que se presentan: «cache» es la mesa `lab02/cache`. */
  readonly mesas: readonly [string, ...string[]];
  /**
   * Las mesas que faltan por hacer, por su carpeta. Los capítulos pueden citar ya sus escenas, que quedan a
   * la espera. Cuando una está hecha pasa a `mesas`, y dejarla aquí es un defecto.
   */
  readonly previstas?: readonly string[];
}

export function idsDeMesas({ id, mesas }: Laboratorio): readonly IdMesa[] {
  return mesas.map((mesa): IdMesa => `${id}/${mesa}`);
}
