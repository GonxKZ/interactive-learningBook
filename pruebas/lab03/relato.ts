/**
 * Escribe una escena entera como la oiría alguien que no ve el dibujo: qué se le propone, qué se le
 * pregunta, qué pasa en cada paso y cómo están todas las piezas en el último fotograma.
 *
 * Los relatos se guardan junto a las pruebas. Sirven para leer de corrido todos los textos de una mesa y
 * para enterarse de cualquier cambio en lo que cuenta.
 */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenaComparada, partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

const sangrar = (texto: string): string => texto.replace(/^(?=.)/gmu, '  ');

export function contarPieza(pieza: PiezaViva): string {
  const { id, nombre, valor, explicacion, cifras = [], relaciones, cita } = pieza;
  return [
    `${id} · ${nombre}: ${valor}`,
    `  ${explicacion}`,
    ...cifras.map((cifra) => `  ${cifra.nombre}: ${cifra.valor}`),
    ...relaciones.map((relacion) => `  ${relacion.tipo} → ${relacion.hacia}: ${relacion.explicacion}`),
    ...(cita === undefined ? [] : [`  (${cita.recurso}, ${cita.lugar})`]),
  ].join('\n');
}

/** Todas las piezas de un estado, cada una detrás de la que la contiene. */
export function contarPiezas<Configuracion, Estado, Accion, Suceso>(
  { piezas, examinar }: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): string {
  const contar = (id: string): string => {
    const pieza = examinar(estado, id);
    return pieza === null
      ? `${id} · no existe`
      : [contarPieza(pieza), ...pieza.partes.map((parte) => sangrar(contar(parte)))].join('\n');
  };
  return piezas(estado).map(contar).join('\n');
}

export function contarPaso<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
  accion: Accion,
): { readonly estado: Estado; readonly texto: string } {
  const paso = motor.reducir(estado, accion);
  const momento = motor.reloj?.describir(motor.reloj.momento(paso.estado));
  const narraciones = paso.sucesos.map((suceso) => {
    const { texto, piezas = [] } = motor.narrar(suceso);
    return `  ${texto}${piezas.length === 0 ? '' : ` [${piezas.join(', ')}]`}`;
  });
  return {
    estado: paso.estado,
    texto: [
      `${motor.describir(accion, estado)}${momento === undefined ? '' : ` (${momento})`}`,
      ...narraciones,
    ].join('\n'),
  };
}

function contarHistoria<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escena: Escenario<Configuracion, Estado, Accion>,
  conPiezas: boolean,
): string {
  let estado = partidaDe(motor, escena);
  const lineas: string[] = [];
  for (let paso = 0; paso <= escena.horizonte; paso += 1) {
    if (conPiezas && escena.fotogramas.at(-1) === paso) {
      lineas.push(`— así está todo en el paso ${paso} —`, sangrar(contarPiezas(motor, estado)));
    }
    const accion = motor.siguiente(estado);
    if (accion === null || paso === escena.horizonte) break;
    const contado = contarPaso(motor, estado, accion);
    estado = contado.estado;
    lineas.push(`${paso + 1}. ${contado.texto}`);
  }
  return lineas.join('\n');
}

export function contarEscena<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  escena: Escenario<Configuracion, Estado, Accion>,
): string {
  const { titulo, invitacion, prediccion, comparar } = escena;
  const respuesta = responderEscena(motor, escena);
  const otra = escenaComparada(escena);
  const pregunta =
    prediccion === undefined || respuesta === null
      ? []
      : [
          prediccion.pregunta,
          ...prediccion.opciones.map(
            (opcion, indice) =>
              `  ${respuesta.clase === 'respondida' && respuesta.opcion === indice ? '✓' : '·'} ${opcion}`,
          ),
          respuesta.clase === 'respondida' ? respuesta.explicacion : `Sin respuesta: ${respuesta.motivo}`,
        ];
  return [
    titulo.toUpperCase(),
    invitacion,
    '',
    ...pregunta,
    '',
    ...(comparar === undefined ? [] : [`== ${comparar.rotulos[0]} ==`]),
    contarHistoria(motor, escena, true),
    ...(otra === null || comparar === undefined
      ? []
      : ['', `== ${comparar.rotulos[1]} ==`, contarHistoria(motor, otra, false)]),
    '',
  ].join('\n');
}
