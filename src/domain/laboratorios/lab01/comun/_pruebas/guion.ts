/**
 * El guion de una mesa: todo lo que se lee en ella, escrito de corrido. Cada escena con su pregunta y la
 * respuesta que calcula el motor, cada paso con lo que cuenta y, en los fotogramas, cada pieza. Una pieza
 * que está igual que en el fotograma anterior no se repite.
 *
 * Se guarda en un archivo de texto al lado de las pruebas por dos motivos. Se puede leer en voz alta sin
 * abrir el laboratorio, que es como se encuentran las frases torcidas. Y si alguien cambia el motor o un
 * texto, la diferencia sale entera en la revisión.
 */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';

function piezas<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
  mostrar: (id: IdPieza) => boolean,
): string[] {
  const lineas: string[] = [];
  const visitar = (id: IdPieza, sangria: string): void => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) throw new Error(`La pieza «${id}» no existe`);
    if (!mostrar(id)) return;
    const { nombre, valor, explicacion, cifras = [], partes, relaciones } = pieza;
    lineas.push(
      [
        `${sangria}[${id}] ${nombre}: ${valor}. ${explicacion}`,
        ...cifras.map((cifra) => `${sangria}    ${cifra.nombre}: ${cifra.valor}`),
        ...relaciones.map(
          ({ tipo, hacia, explicacion: porque }) => `${sangria}    ${tipo} → ${hacia}. ${porque}`,
        ),
      ].join('\n'),
    );
    for (const parte of partes) visitar(parte, `${sangria}  `);
  };
  for (const id of motor.piezas(estado)) visitar(id, '    ');
  return lineas;
}

export interface OpcionesDelGuion {
  /** Qué piezas salen. Por omisión, todas. Sirve para no repetir los 64 bits de un registro. */
  readonly mostrar?: (id: IdPieza) => boolean;
  /** Pasos seguidos que se cuentan por escena. Por omisión, todos. */
  readonly pasos?: number;
}

/** Los pasos de una historia, uno detrás de otro, con las piezas en los momentos elegidos. */
export function guionDeLaHistoria<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  partida: Estado,
  horizonte: number,
  fotogramas: readonly number[],
  { mostrar = () => true, pasos = horizonte }: OpcionesDelGuion = {},
): string[] {
  const lineas: string[] = [];
  const yaEscritas = new Set<string>();
  let estado = partida;
  for (let paso = 0; paso <= Math.min(horizonte, pasos); paso += 1) {
    if (fotogramas.includes(paso)) {
      const ahora = piezas(motor, estado, mostrar);
      lineas.push(`  Fotograma ${paso}`, ...ahora.filter((pieza) => !yaEscritas.has(pieza)));
      yaEscritas.clear();
      for (const pieza of ahora) yaEscritas.add(pieza);
    }
    const accion = paso === horizonte ? null : motor.siguiente(estado);
    if (accion === null) break;
    const transicion = motor.reducir(estado, accion);
    lineas.push(`  ${paso + 1}. ${motor.describir(accion, estado)}`);
    for (const suceso of transicion.sucesos) lineas.push(`     ${motor.narrar(suceso).texto}`);
    ({ estado } = transicion);
  }
  return lineas;
}

function guionDeEscena<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  opciones: OpcionesDelGuion,
): string[] {
  const { id, titulo, invitacion, prediccion, comparar, horizonte, fotogramas } = escenario;
  const lineas = [`# ${titulo} (${id})`, invitacion];
  if (prediccion !== undefined) {
    const respuesta = responderEscena(motor, escenario);
    lineas.push('', prediccion.pregunta);
    prediccion.opciones.forEach((opcion, indice) => {
      const acierta = respuesta?.clase === 'respondida' && respuesta.opcion === indice;
      lineas.push(`${acierta ? '  (sí)' : '  ( )'} ${opcion}`);
    });
    if (respuesta?.clase === 'respondida') lineas.push(respuesta.explicacion);
  }
  const partida = partidaDe(motor, escenario);
  lineas.push('', comparar === undefined ? 'Historia' : `Historia: ${comparar.rotulos[0]}`);
  lineas.push(...guionDeLaHistoria(motor, partida, horizonte, fotogramas, opciones));
  if (comparar !== undefined) {
    const { rotulos, configuracion, preparacion = escenario.preparacion } = comparar;
    const { preparacion: _, ...sinPreparacion } = escenario;
    const otra = partidaDe(motor, {
      ...sinPreparacion,
      configuracion,
      ...(preparacion === undefined ? {} : { preparacion }),
    });
    lineas.push('', `Al lado: ${rotulos[1]}`);
    lineas.push(...guionDeLaHistoria(motor, otra, horizonte, fotogramas, opciones));
  }
  return [...lineas, ''];
}

export function guionDeLaMesa<Configuracion, Estado, Accion, Suceso>(
  { ficha, motor, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  opciones: OpcionesDelGuion = {},
): string {
  return [
    ficha.titulo.toUpperCase(),
    ficha.resumen,
    '',
    'Representa',
    ...ficha.representa.map((frase) => `  ${frase}`),
    'Omite',
    ...ficha.omite.map((frase) => `  ${frase}`),
    'Fuentes',
    ...ficha.fuentes.map(({ recurso, lugar }) => `  ${recurso}, ${lugar}`),
    '',
    ...escenarios.flatMap((escenario) => guionDeEscena(motor, escenario, opciones)),
  ].join('\n');
}
