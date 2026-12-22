/**
 * Una mesa tal como la lee quien la abre: cada escena con su pregunta, su respuesta, lo que se cuenta en
 * cada paso y todas las piezas del final. Se guarda en un archivo para que un cambio en cualquier texto
 * o en cualquier cifra se vea en la revisión, escrito como lo verá el lector.
 */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Escenario, Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

function leerPieza({ id, nombre, valor, explicacion, cita, cifras = [], relaciones }: PiezaViva): string[] {
  return [
    `[${id}] ${nombre}: ${valor}`,
    `  ${explicacion}`,
    ...(cita === undefined ? [] : [`  Fuente: ${cita.recurso}, ${cita.lugar}`]),
    ...cifras.map((cifra) =>
      [`  · ${cifra.nombre}: ${cifra.valor}`, cifra.matiz].filter((uno) => uno !== undefined).join(', '),
    ),
    ...relaciones.map(({ tipo, hacia, explicacion: porque }) => `  → ${tipo} ${hacia}. ${porque}`),
  ];
}

/** Las piezas de un estado, cada una con las suyas dentro. */
export function leerPiezas<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): readonly string[] {
  const leer = (id: IdPieza, sangria: string): readonly string[] => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) return [`${sangria}[${id}] no existe`];
    return [
      ...leerPieza(pieza).map((linea) => `${sangria}${linea}`),
      ...pieza.partes.flatMap((parte) => leer(parte, `${sangria}    `)),
    ];
  };
  return motor.piezas(estado).flatMap((id) => leer(id, ''));
}

function leerHistoria<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  configuracion: Configuracion,
  preparacion: readonly Accion[],
  { pasos, conPiezas }: { readonly pasos: number; readonly conPiezas: boolean },
): readonly string[] {
  const lineas: string[] = [];
  let estado = motor.iniciar(configuracion);
  const dar = (accion: Accion, numero: string): void => {
    const { estado: siguiente, sucesos } = motor.reducir(estado, accion);
    lineas.push(`${numero}. ${motor.describir(accion, estado)}`);
    for (const suceso of sucesos) {
      const { texto, piezas = [] } = motor.narrar(suceso);
      lineas.push(`   ${texto}`, `   (${piezas.join(', ')})`);
    }
    estado = siguiente;
  };
  preparacion.forEach((accion, indice) => {
    dar(accion, `preparación ${indice + 1}`);
  });
  for (let paso = 1; paso <= pasos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    dar(accion, String(paso));
  }
  return conPiezas ? [...lineas, '', ...leerPiezas(motor, estado)] : lineas;
}

function leerEscena<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escena: Escenario<Configuracion, Estado, Accion>,
  pasosDeMuestra: number | undefined,
): readonly string[] {
  const { id, titulo, invitacion, prediccion, comparar, preparacion = [], horizonte } = escena;
  const medida = { pasos: pasosDeMuestra ?? horizonte, conPiezas: pasosDeMuestra === undefined };
  const respuesta = responderEscena(motor, escena);
  return [
    `## ${id}: ${titulo}`,
    invitacion,
    ...(prediccion === undefined || respuesta === null
      ? []
      : [
          '',
          prediccion.pregunta,
          ...prediccion.opciones.map(
            (opcion, indice) =>
              `  ${respuesta.clase === 'respondida' && respuesta.opcion === indice ? '(x)' : '( )'} ${opcion}`,
          ),
          respuesta.clase === 'respondida' ? respuesta.explicacion : `SIN RESPUESTA: ${respuesta.motivo}`,
        ]),
    '',
    ...(comparar === undefined ? [] : [`### ${comparar.rotulos[0]}`]),
    ...leerHistoria(motor, escena.configuracion, preparacion, medida),
    ...(comparar === undefined
      ? []
      : [
          '',
          `### ${comparar.rotulos[1]}`,
          ...leerHistoria(motor, comparar.configuracion, comparar.preparacion ?? preparacion, medida),
        ]),
  ];
}

/** De las escenas de `muestras` solo se leen los primeros pasos, los que se digan, y ninguna pieza. */
export function leerMesa<Configuracion, Estado, Accion, Suceso>(
  { ficha, motor, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  muestras: Readonly<Record<string, number>> = {},
): string {
  const cabecera = [
    `# ${ficha.titulo}`,
    ficha.resumen,
    ...ficha.representa.map((frase) => `+ ${frase}`),
    ...ficha.omite.map((frase) => `- ${frase}`),
  ];
  return [cabecera, ...escenarios.map((escena) => leerEscena(motor, escena, muestras[escena.id]))]
    .map((lineas) => `${lineas.join('\n')}\n`)
    .join('\n');
}
