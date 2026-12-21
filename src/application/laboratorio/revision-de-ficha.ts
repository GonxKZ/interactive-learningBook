/**
 * Lo que se comprueba de una mesa leyéndola, sin recorrer ninguna escena: su ficha, cómo están escritas las
 * escenas y si la respuesta de cada pregunta sale de los finales.
 */
import { esIdInstrumento, esIdMesa, esNombreEstable } from '#dominio/compartido/identificadores.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Finales, Mesa, Prediccion } from '#dominio/laboratorios/nucleo/motor.ts';
import { esDatoPlano } from './datos.ts';
import { vigilarLectura } from './estropear.ts';
import { responderEscena } from './respuestas.ts';
import { intentar, mensajeDe } from './revisor.ts';
import type { Revisor } from './revisor.ts';

export function revisarFicha<Configuracion, Estado, Accion, Suceso>(
  { ficha, motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { anotar, revisarTexto, revisarCita }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const donde = 'ficha';
  const id: string = ficha.id;
  if (id !== motor.id) anotar('ficha', donde, `La ficha es de «${id}», pero el motor es «${motor.id}»`);
  if (!esIdMesa(id) && !esIdInstrumento(id)) {
    anotar(
      'ficha',
      donde,
      `«${id}» no es el nombre de una mesa («lab02/cache») ni de un instrumento («ins-…»)`,
    );
  }
  revisarTexto('ficha', donde, 'El título de la ficha', ficha.titulo, 'rotulo');
  revisarTexto('ficha', donde, 'El resumen de la ficha', ficha.resumen, 'frase');
  ficha.representa.forEach((texto, posicion) => {
    revisarTexto('ficha', donde, `Lo que representa, en el punto ${posicion + 1},`, texto, 'frase');
  });
  ficha.omite.forEach((texto, posicion) => {
    revisarTexto('ficha', donde, `Lo que omite, en el punto ${posicion + 1},`, texto, 'frase');
  });
  ficha.fuentes.forEach(({ recurso, lugar }, posicion) => {
    if (recurso.trim() === '') anotar('ficha', donde, `La fuente ${posicion + 1} no dice qué obra cita`);
    else revisarCita('ficha', donde, `La fuente ${posicion + 1}`, recurso);
    if (lugar.trim() === '')
      anotar('ficha', donde, `La fuente ${posicion + 1} no dice en qué lugar de la obra`);
  });
  const matices = ficha.matices ?? [];
  matices.forEach((matiz, posicion) => {
    if (!esNombreEstable(matiz.id))
      anotar('ficha', donde, `El matiz «${matiz.id}» no tiene un nombre estable`);
    if (matices.findIndex(({ id }) => id === matiz.id) !== posicion) {
      anotar('ficha', donde, `Hay dos matices que se llaman «${matiz.id}»`);
    }
    revisarTexto('ficha', donde, `La lectura directa del matiz «${matiz.id}»`, matiz.directa, 'nombre');
    revisarTexto('ficha', donde, `La lectura inversa del matiz «${matiz.id}»`, matiz.inversa, 'nombre');
    revisarTexto('ficha', donde, `Lo que significa el matiz «${matiz.id}»`, matiz.queSignifica, 'frase');
  });
  if (motor.invariantes.length === 0) {
    anotar('invariante', donde, 'El motor no declara ningún invariante');
  }
  motor.invariantes.forEach(({ nombre }, posicion) => {
    revisarTexto('invariante', donde, `El nombre del invariante ${posicion + 1}`, nombre, 'nombre');
    if (motor.invariantes.findIndex((otro) => otro.nombre === nombre) !== posicion) {
      anotar('invariante', donde, `Hay dos invariantes que se llaman «${nombre}»`);
    }
  });
}

export function revisarEscenarioQuieto<Configuracion, Estado, Accion, Suceso>(
  { escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  { anotar, revisarTexto, revisarDato }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const { id, horizonte, fotogramas, prediccion } = escenario;
  const donde = `escena «${id}»`;
  if (!esNombreEstable(id)) anotar('escenario', donde, `«${id}» no es un nombre estable para una escena`);
  if (escenarios.filter((otro) => otro.id === id).length > 1) {
    anotar('escenario', donde, `Hay dos escenas que se llaman «${id}»`);
  }
  revisarTexto('escenario', donde, `El título de «${id}»`, escenario.titulo, 'rotulo');
  revisarTexto('escenario', donde, `La invitación de «${id}»`, escenario.invitacion, 'frase');
  revisarDato(donde, escenario.configuracion, 'configuracion');
  if (!Number.isSafeInteger(horizonte) || horizonte < 1) {
    anotar(
      'escenario',
      donde,
      `El horizonte de «${id}» tiene que ser un número entero de pasos mayor que cero`,
    );
  }
  if (fotogramas.length === 0) {
    anotar(
      'escenario',
      donde,
      `«${id}» no tiene fotogramas: sin ellos no se imprime ni se lee sin JavaScript`,
    );
  }
  fotogramas.forEach((fotograma, posicion) => {
    if (!Number.isSafeInteger(fotograma) || fotograma < 0 || fotograma > horizonte) {
      anotar(
        'escenario',
        donde,
        `El fotograma ${fotograma} de «${id}» queda fuera de los pasos 0 a ${horizonte}`,
      );
    }
    const anterior = fotogramas[posicion - 1];
    if (anterior !== undefined && anterior >= fotograma) {
      anotar('escenario', donde, `Los fotogramas de «${id}» no van de menor a mayor ni sin repetirse`);
    }
  });
  const { comparar } = escenario;
  if (comparar !== undefined) {
    const [suya, otra] = comparar.rotulos;
    revisarTexto('escenario', donde, `El rótulo de la primera historia de «${id}»`, suya, 'rotulo');
    revisarTexto('escenario', donde, `El rótulo de la segunda historia de «${id}»`, otra, 'rotulo');
    if (suya === otra) anotar('escenario', donde, `Las dos historias de «${id}» se llaman «${suya}»`);
    revisarDato(donde, comparar.configuracion, 'comparar.configuracion');
    const [una, laOtra] = [escenario, escenaComparada(escenario)].map((cual) => [
      cual?.configuracion,
      cual?.preparacion ?? [],
    ]);
    if (esDatoPlano(una) && esDatoPlano(laOtra) && mismoDato(una, laOtra)) {
      anotar(
        'escenario',
        donde,
        `Las dos historias de «${id}» son la misma: cambia la configuración o la preparación de una de ellas`,
      );
    }
  }
  if (prediccion === undefined) return;
  revisarTexto('prediccion', donde, `La pregunta de «${id}»`, prediccion.pregunta, 'pregunta');
  prediccion.opciones.forEach((opcion, posicion) => {
    revisarTexto('prediccion', donde, `La opción ${posicion + 1} de «${id}»`, opcion, 'rotulo');
    if (prediccion.opciones.indexOf(opcion) !== posicion) {
      anotar('prediccion', donde, `La pregunta de «${id}» repite la opción «${opcion}»`);
    }
  });
}

function vigilarPrediccion<Estado>(prediccion: Prediccion<Estado>): {
  readonly prediccion: Prediccion<Estado>;
  readonly leyoCorrecta: () => boolean;
  readonly leyoExplicacion: () => boolean;
  readonly llamoCorrecta: () => boolean;
  readonly llamoExplicacion: () => boolean;
} {
  let llamoCorrecta = false;
  let llamoExplicacion = false;
  let leyoCorrecta = false;
  let leyoExplicacion = false;
  const envolver = <Recibidos extends Finales<Estado>>(base: {
    readonly correcta: (finales: Recibidos) => number;
    readonly explicacion: (finales: Recibidos) => string;
  }) => ({
    correcta: (finales: Recibidos): number => {
      llamoCorrecta = true;
      const vigilado = vigilarLectura(finales);
      const resultado = base.correcta(vigilado.valor);
      leyoCorrecta = vigilado.leido();
      return resultado;
    },
    explicacion: (finales: Recibidos): string => {
      llamoExplicacion = true;
      const vigilado = vigilarLectura(finales);
      const resultado = base.explicacion(vigilado.valor);
      leyoExplicacion = vigilado.leido();
      return resultado;
    },
  });
  let vigilada: Prediccion<Estado>;
  switch (prediccion.segun) {
    case 'esta-historia':
      vigilada = { ...prediccion, ...envolver(prediccion) };
      break;
    case 'todas-las-historias':
      vigilada = { ...prediccion, ...envolver(prediccion) };
      break;
    case 'las-dos-historias':
      vigilada = { ...prediccion, ...envolver(prediccion) };
      break;
  }
  return {
    prediccion: vigilada,
    llamoCorrecta: () => llamoCorrecta,
    llamoExplicacion: () => llamoExplicacion,
    leyoCorrecta: () => leyoCorrecta,
    leyoExplicacion: () => leyoExplicacion,
  };
}

/** La respuesta de la predicción, calculada como la calcula el sitio. */
export function revisarPrediccion<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  { anotar, revisarTexto }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const { id, prediccion } = escenario;
  if (prediccion === undefined) return;
  const donde = `escena «${id}»`;
  const vigilancia = vigilarPrediccion(prediccion);
  const intento = intentar(() => responderEscena(motor, { ...escenario, prediccion: vigilancia.prediccion }));
  if (!intento.ok) {
    anotar(
      'totalidad',
      donde,
      `Al contestar la pregunta de «${id}», salta un error: ${mensajeDe(intento.error)}`,
    );
    return;
  }
  const respuesta = intento.valor;
  if (respuesta === null) return;
  if (vigilancia.llamoCorrecta() && !vigilancia.leyoCorrecta()) {
    anotar('prediccion', donde, `La respuesta de «${id}» no mira los finales: está escrita a mano`);
  }
  if (respuesta.clase === 'sin-respuesta') anotar('prediccion', donde, respuesta.motivo);
  else {
    if (vigilancia.llamoExplicacion() && !vigilancia.leyoExplicacion()) {
      anotar('prediccion', donde, `La explicación de «${id}» no mira los finales: está escrita a mano`);
    }
    const sujeto = `La explicación de la respuesta de «${id}»`;
    revisarTexto('prediccion', donde, sujeto, respuesta.explicacion, 'frase');
  }
}

/** La última escena de una mesa de laboratorio es `libre`; un instrumento no la necesita. */
export function revisarOrdenDeEscenas<Configuracion, Estado, Accion, Suceso>(
  { ficha, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { anotar }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  if (esIdMesa(ficha.id) && escenarios.at(-1)?.id !== 'libre') {
    anotar(
      'escenario',
      'escenas',
      'La última escena de una mesa de laboratorio se llama «libre» y deja cambiarlo todo',
    );
  }
}
