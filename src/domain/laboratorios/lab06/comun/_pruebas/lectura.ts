/**
 * Una mesa escrita de corrido, como la lee quien no ve el dibujo: su ficha, sus escenas con la respuesta
 * marcada y lo que se cuenta en cada paso. Se compara con un archivo que ha revisado una persona, así que
 * cualquier cambio en un texto o en una cifra se ve al leer las diferencias.
 */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Escenario, Mesa, Motor, PiezaViva } from '../../../nucleo/motor.ts';

function contarHistoria<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  configuracion: Configuracion,
  preparacion: readonly Accion[],
  horizonte: number,
): readonly string[] {
  let estado = motor.iniciar(configuracion);
  for (const accion of preparacion) ({ estado } = motor.reducir(estado, accion));
  const lineas: string[] = [];
  for (let paso = 1; paso <= horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    lineas.push(`${paso}. ${motor.describir(accion, estado)}`);
    const transicion = motor.reducir(estado, accion);
    ({ estado } = transicion);
    lineas.push(...transicion.sucesos.map((suceso) => `   ${motor.narrar(suceso).texto}`));
  }
  const rotas = motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  return [...lineas, ...rotas.map((nombre) => `   Al final no se cumple: ${nombre}.`)];
}

function contarEscena<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escena: Escenario<Configuracion, Estado, Accion>,
): readonly string[] {
  const { id, titulo, invitacion, prediccion, comparar, configuracion, preparacion = [], horizonte } = escena;
  const respuesta = responderEscena(motor, escena);
  const elegida = respuesta?.clase === 'respondida' ? respuesta.opcion : -1;
  const historias = [
    ...(comparar === undefined ? [] : [`[${comparar.rotulos[0]}]`]),
    ...contarHistoria(motor, configuracion, preparacion, horizonte),
    ...(comparar === undefined
      ? []
      : [
          `[${comparar.rotulos[1]}]`,
          ...contarHistoria(motor, comparar.configuracion, comparar.preparacion ?? preparacion, horizonte),
        ]),
  ];
  return [
    '',
    `## ${id}: ${titulo}`,
    invitacion,
    ...(prediccion === undefined
      ? []
      : [
          '',
          prediccion.pregunta,
          ...prediccion.opciones.map((opcion, cual) => `  (${cual === elegida ? 'x' : ' '}) ${opcion}`),
          respuesta?.clase === 'respondida' ? respuesta.explicacion : (respuesta?.motivo ?? ''),
        ]),
    '',
    ...historias,
  ];
}

export function leerMesa<Configuracion, Estado, Accion, Suceso>({
  ficha,
  motor,
  escenarios,
}: Mesa<Configuracion, Estado, Accion, Suceso>): string {
  return `${[
    `# ${ficha.titulo}`,
    ficha.resumen,
    ...ficha.representa.map((uno) => `+ ${uno}`),
    ...ficha.omite.map((uno) => `- ${uno}`),
    ...escenarios.flatMap((escena) => contarEscena(motor, escena)),
  ].join('\n')}\n`;
}

/** Una pieza y las que tiene dentro, una por línea. */
export function leerPiezas(
  examinar: (id: string) => PiezaViva | null,
  id: string,
  sangria = '',
): readonly string[] {
  const pieza = examinar(id);
  if (pieza === null) return [`${sangria}${id} no existe`];
  const cifras = (pieza.cifras ?? []).map(({ nombre, valor }) => `${nombre}: ${valor}`);
  const relaciones = pieza.relaciones.map(({ tipo, hacia }) => `${tipo} → ${hacia}`);
  return [
    `${sangria}${[`${pieza.nombre} = ${pieza.valor}`, ...cifras, ...relaciones].join(' · ')}`,
    ...pieza.partes.flatMap((parte) => leerPiezas(examinar, parte, `${sangria}  `)),
  ];
}
