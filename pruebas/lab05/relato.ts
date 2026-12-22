/** Cuenta una mesa de corrido, tal como la oye quien no ve el dibujo. */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { escenaComparada, partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';

/** Cada pieza con lo que contesta: su nombre, su valor, sus cifras y con qué se relaciona. */
export function contarPiezas<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): string {
  const lineas: string[] = [];
  const bajar = (id: IdPieza, hondo: number): void => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) {
      lineas.push(`${'  '.repeat(hondo)}${id}: no existe`);
      return;
    }
    const margen = '  '.repeat(hondo);
    lineas.push(`${margen}${id} · ${pieza.nombre} = ${pieza.valor}`, `${margen}  ${pieza.explicacion}`);
    for (const { nombre, valor, categoria, matiz } of pieza.cifras ?? []) {
      lineas.push(
        `${margen}  # ${nombre}: ${valor} (${categoria}${matiz === undefined ? '' : `; ${matiz}`})`,
      );
    }
    for (const { tipo, matiz, hacia, explicacion } of pieza.relaciones) {
      lineas.push(`${margen}  → ${matiz ?? tipo} ${hacia}: ${explicacion}`);
    }
    for (const parte of pieza.partes) bajar(parte, hondo + 1);
  };
  for (const id of motor.piezas(estado)) bajar(id, 0);
  return lineas.join('\n');
}

/** Lo que se lee al aplicar una acción y las piezas que se encienden. */
export function contarPaso<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
  accion: Accion,
): { readonly texto: string; readonly estado: Estado } {
  const paso = motor.reducir(estado, accion);
  const contado = paso.sucesos.map((suceso) => {
    const { texto, piezas } = motor.narrar(suceso);
    return piezas === undefined ? texto : `${texto}\n     · ${piezas.join(' ')}`;
  });
  return { texto: `[${motor.describir(accion, estado)}] ${contado.join(' ')}`, estado: paso.estado };
}

/** La escena entera: sus historias paso a paso, cómo quedan las piezas y la respuesta a su pregunta. */
export function contarEscena<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  escena: Escenario<Configuracion, Estado, Accion>,
): string {
  const otra = escenaComparada(escena);
  const historias = [escena, ...(otra === null ? [] : [otra])].map((una, cual) => {
    let estado = partidaDe(motor, una);
    const lineas = [`── ${escena.comparar?.rotulos[cual] ?? 'La historia'}`];
    for (let paso = 1; paso <= una.horizonte; paso += 1) {
      const accion = motor.siguiente(estado);
      if (accion === null) break;
      const contado = contarPaso(motor, estado, accion);
      ({ estado } = contado);
      lineas.push(`${paso}. ${contado.texto}`);
    }
    return [...lineas, '', contarPiezas(motor, estado)].join('\n');
  });
  const respuesta = responderEscena(motor, escena);
  const pregunta =
    escena.prediccion === undefined || respuesta === null
      ? 'Sin pregunta.'
      : [
          escena.prediccion.pregunta,
          ...escena.prediccion.opciones.map(
            (opcion, cual) =>
              `${respuesta.clase === 'respondida' && respuesta.opcion === cual ? '(x)' : '( )'} ${opcion}`,
          ),
          respuesta.clase === 'respondida' ? respuesta.explicacion : respuesta.motivo,
        ].join('\n');
  return `${escena.titulo}\n${escena.invitacion}\n\n${historias.join('\n\n')}\n\n── La pregunta\n${pregunta}\n`;
}
