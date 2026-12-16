/**
 * Contrato común de los doce laboratorios y de los instrumentos, sus hermanos pequeños, que ponen en
 * marcha un solo mecanismo dentro de un capítulo. Ver docs/adr/0006-contrato-de-laboratorio.md
 *
 * Un motor es una función de reducción pura. No conoce la pantalla, el reloj ni el azar global:
 * todo lo que necesita está en la configuración o en el estado.
 */
import type { IdPieza, TipoDeRelacion } from '../../anatomia/relacion.ts';
import type { Cita, IdMotor, IdTermino } from '../../compartido/identificadores.ts';
import type { CategoriaEpistemica } from '../../epistemologia/categoria.ts';

/** Resultado de aplicar una acción: el estado siguiente y lo que ha ocurrido al aplicarla. */
export interface Transicion<Estado, Suceso> {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** Explicación de un suceso en español claro. La usan la narración, el lector de pantalla y la impresión. */
export interface Narracion {
  readonly texto: string;
  /** Clase de verdad de lo que se afirma, si no es evidente por el contexto. */
  readonly categoria?: CategoriaEpistemica;
}

/** Algo que debe ser cierto en todo estado alcanzable. */
export interface Invariante<Estado> {
  readonly nombre: string;
  readonly seCumple: (estado: Estado) => boolean;
}

/** Un vínculo de la pieza examinada con otra, tal como es en este instante. */
export interface RelacionViva {
  readonly tipo: TipoDeRelacion;
  readonly hacia: IdPieza;
  readonly explicacion: string;
}

/**
 * Radiografía de una pieza de la simulación en un instante: una línea de caché, una entrada de la
 * TLB, un hilo, un mensaje en vuelo. Nada de lo que se ve en pantalla es decorado: todo lo que el
 * lector puede señalar responde qué es, cuánto vale, de qué se compone y con qué se relaciona.
 */
export interface Examen {
  readonly id: IdPieza;
  readonly nombre: string;
  /**
   * Valor actual, legible. Dos instantes con el mismo valor significan que la pieza no ha cambiado:
   * comparándolos se averigua qué paso la dejó como está.
   */
  readonly valor: string;
  /** Qué es y qué significa que valga eso ahora. */
  readonly explicacion: string;
  /** Piezas de las que se compone; su identificador empieza por el de esta. */
  readonly partes: readonly IdPieza[];
  readonly relaciones: readonly RelacionViva[];
  readonly termino?: IdTermino;
  readonly categoria?: CategoriaEpistemica;
}

export interface Motor<Configuracion, Estado, Accion, Suceso> {
  readonly id: IdMotor;
  readonly iniciar: (configuracion: Configuracion) => Estado;
  /**
   * Total, pura y determinista: acepta cualquier acción en cualquier estado.
   * Una acción que no procede devuelve el mismo estado y un suceso que explica por qué.
   */
  readonly reducir: (estado: Estado, accion: Accion) => Transicion<Estado, Suceso>;
  /** Acción que elegiría la simulación si nadie interviene; `null` cuando ha terminado. */
  readonly siguiente: (estado: Estado) => Accion | null;
  readonly narrar: (suceso: Suceso) => Narracion;
  /** Piezas de primer nivel que existen en este estado. */
  readonly piezas: (estado: Estado) => readonly IdPieza[];
  /** Radiografía de una pieza; `null` si en este estado no existe. */
  readonly examinar: (estado: Estado, id: IdPieza) => Examen | null;
  readonly invariantes: readonly Invariante<Estado>[];
}

/**
 * Pregunta que se plantea antes de revelar el resultado.
 * La respuesta la calcula el motor a partir del estado final: nunca se escribe a mano.
 */
export interface Prediccion<Estado> {
  readonly pregunta: string;
  readonly opciones: readonly [string, string, ...string[]];
  /** Índice de la opción correcta, deducido del estado final. */
  readonly correcta: (final: Estado) => number;
  /** Por qué ha salido así y por qué la intuición suele fallar. */
  readonly explicacion: (final: Estado) => string;
}

/** Situación de partida preparada para enseñar una cosa concreta. */
export interface Escenario<Configuracion, Estado, Accion> {
  readonly id: string;
  readonly titulo: string;
  /** Qué mirar, en una o dos frases. */
  readonly invitacion: string;
  readonly configuracion: Configuracion;
  /** Acciones que se aplican antes de ceder el control, si las hay. */
  readonly preparacion?: readonly Accion[];
  readonly prediccion?: Prediccion<Estado>;
  /** Pasos cuyo estado se imprime en papel y se muestra sin JavaScript. */
  readonly fotogramas: readonly number[];
}

/** Presentación del laboratorio y, sobre todo, declaración honesta de sus límites. */
export interface FichaDeLaboratorio {
  readonly id: IdMotor;
  readonly titulo: string;
  readonly resumen: string;
  /** Aspectos del sistema real que el modelo reproduce con fidelidad. */
  readonly representa: readonly string[];
  /** Aspectos que omite o simplifica, y por qué importan. */
  readonly omite: readonly string[];
  readonly fuentes: readonly [Cita, ...Cita[]];
}
