/**
 * El guion de una mesa: todo lo que el lector lee en sus escenas, escrito de corrido.
 *
 * Se guarda en un archivo al lado de las pruebas. Sirve para leer las narraciones sin abrir el libro y
 * para que ningún cambio del motor altere un texto o un número sin que alguien lo vea. Se vuelve a
 * escribir con `pnpm pruebas <carpeta> -u`.
 */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Final, Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

/** Las relaciones iguales van juntas: una línea de caché guarda muchas casillas por el mismo motivo. */
function guionDeRelaciones(relaciones: PiezaViva['relaciones']): readonly string[] {
  const grupos = new Map<string, string[]>();
  for (const { tipo, matiz, hacia, explicacion } of relaciones) {
    const clave = `${matiz ?? tipo}: ${explicacion}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), hacia]);
  }
  return [...grupos].map(([clave, hacia]) => `      ${clave} → ${hacia.join(' ')}`);
}

function guionDePieza({
  id,
  padre,
  nombre,
  ingles,
  termino,
  valor,
  explicacion,
  cifras = [],
  partes,
  relaciones,
}: PiezaViva): string {
  return [
    `  ${id}${padre === null ? '' : ` (en ${padre})`} · ${nombre} = ${valor}`,
    ...(ingles === undefined ? [] : [`      en inglés: ${ingles}`]),
    ...(termino === undefined ? [] : [`      en el glosario: ${termino}`]),
    `      ${explicacion}`,
    ...cifras.map((cifra) => `      · ${cifra.nombre}: ${cifra.valor}`),
    ...(partes.length === 0 ? [] : [`      partes: ${partes.join(' ')}`]),
    ...guionDeRelaciones(relaciones),
  ].join('\n');
}

/** Todas las piezas de un estado, también las que están dentro de otras. */
function todasLasPiezas<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): readonly PiezaViva[] {
  const visitar = (id: string): readonly PiezaViva[] => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? [] : [pieza, ...pieza.partes.flatMap(visitar)];
  };
  return motor.piezas(estado).flatMap(visitar);
}

/**
 * Escribe las piezas de un estado y todas las que tienen dentro. Las que solo cambian en los números se
 * escriben una vez: el archivo enseña todo lo que se puede leer sin repetirlo mil veces.
 */
function crearVisor<Configuracion, Estado, Accion, Suceso>({
  motor,
}: Mesa<Configuracion, Estado, Accion, Suceso>): (estado: Estado) => readonly string[] {
  const escritas = new Set<string>();
  return (estado) =>
    todasLasPiezas(motor, estado).flatMap((pieza) => {
      const texto = guionDePieza(pieza);
      const plantilla = texto
        .replaceAll(/0x[0-9a-f]+|linea-[0-9a-f]+|\d+/gu, '#')
        .replaceAll(/(?:\S*#\S* )+/gu, '# ');
      if (escritas.has(plantilla)) return [];
      escritas.add(plantilla);
      return [texto];
    });
}

/** Las piezas de los fotogramas de cada escena, con sus dos historias si compara. */
export function guionDePiezas<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
): string {
  const ver = crearVisor(mesa);
  const lineas = mesa.escenarios.flatMap((escena) =>
    [escena, escenaComparada(escena)]
      .filter((historia) => historia !== null)
      .flatMap((historia, orden) =>
        escena.fotogramas.flatMap((fotograma) => [
          `# ${escena.id}, historia ${orden + 1}, paso ${fotograma}`,
          ...ver(estadoTras(mesa, historia, fotograma)),
        ]),
      ),
  );
  return `${lineas.join('\n')}\n`;
}

/** El estado de una escena después de `pasos` pasos del piloto. */
function estadoTras<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { configuracion, preparacion = [] }: Escenario<Configuracion, Estado, Accion>,
  pasos: number,
): Estado {
  let estado = motor.iniciar(configuracion);
  for (const accion of preparacion) estado = motor.reducir(estado, accion).estado;
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

function guionDeHistoria<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { configuracion, preparacion = [], horizonte }: Escenario<Configuracion, Estado, Accion>,
): string[] {
  const lineas: string[] = [];
  let estado = motor.iniciar(configuracion);
  for (const accion of preparacion) estado = motor.reducir(estado, accion).estado;
  for (let paso = 1; paso <= horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    lineas.push(`${paso}. ${motor.describir(accion, estado)}`);
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    for (const suceso of sucesos) {
      const { texto, piezas = [] } = motor.narrar(suceso);
      lineas.push(`   ${texto}${piezas.length === 0 ? '' : ` [${piezas.join(' ')}]`}`);
    }
    estado = despues;
  }
  const { reloj } = motor;
  if (reloj !== undefined) lineas.push(`Al final: ${reloj.describir(reloj.momento(estado))}.`);
  return lineas;
}

/** Las escenas de una mesa con todo lo que se narra en ellas, sus preguntas y sus respuestas. */
export function guionDeMesa<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
): string {
  const { motor, escenarios } = mesa;
  return escenarios
    .flatMap((escena) => {
      const otra = escenaComparada(escena);
      const { comparar, prediccion } = escena;
      const lineas = [`# ${escena.id}: ${escena.titulo}`, escena.invitacion, ''];
      if (comparar !== undefined) lineas.push(`## ${comparar.rotulos[0]}`);
      lineas.push(...guionDeHistoria(mesa, escena));
      if (comparar !== undefined && otra !== null)
        lineas.push('', `## ${comparar.rotulos[1]}`, ...guionDeHistoria(mesa, otra));
      const respuesta = responderEscena(motor, escena);
      if (prediccion !== undefined && respuesta !== null) {
        lineas.push('', prediccion.pregunta);
        if (respuesta.clase === 'sin-respuesta') lineas.push(respuesta.motivo);
        else {
          prediccion.opciones.forEach((opcion, posicion) =>
            lineas.push(`${posicion === respuesta.opcion ? '(x)' : '( )'} ${opcion}`),
          );
          lineas.push(respuesta.explicacion);
        }
      }
      return [...lineas, ''];
    })
    .join('\n');
}

/** Una historia que no es de ninguna escena: recorre lo que las escenas no llegan a tocar. */
export interface Ensayo<Configuracion> {
  readonly nombre: string;
  readonly configuracion: Configuracion;
}

const SIN_PRISA = 1000;

/** Lo que se lee en unas historias preparadas y cómo quedan sus piezas al terminar. */
export function guionDeEnsayos<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  ensayos: readonly Ensayo<Configuracion>[],
): string {
  const [modelo] = mesa.escenarios;
  const ver = crearVisor(mesa);
  return ensayos
    .flatMap(({ nombre, configuracion }) => {
      const historia = { ...modelo, preparacion: [], configuracion, horizonte: SIN_PRISA };
      const final = estadoTras(mesa, historia, SIN_PRISA);
      return [`# ${nombre}`, ...guionDeHistoria(mesa, historia), ...ver(final), ''];
    })
    .join('\n');
}

/**
 * Lo que contestaría cada pregunta si las historias acabaran de otra manera: cambiadas de orden, iguales o
 * sin empezar. La respuesta de una escena sale siempre del motor, y aquí se ve que lo mira de verdad.
 */
export function guionDeOtrosFinales<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
): string {
  const finalDe = (escena: Escenario<Configuracion, Estado, Accion>, pasos: number): Final<Estado> => ({
    estado: estadoTras(mesa, escena, pasos),
    terminada: true,
  });
  return mesa.escenarios
    .flatMap((escena) => {
      const { id, prediccion, horizonte } = escena;
      const otra = escenaComparada(escena);
      if (prediccion?.segun === 'esta-historia') {
        const final = [finalDe(escena, 0)] as const;
        return [`# ${id}`, `sin empezar: ${prediccion.correcta(final)}. ${prediccion.explicacion(final)}`];
      }
      if (prediccion?.segun !== 'las-dos-historias' || otra === null) return [];
      const [una, dos] = [finalDe(escena, horizonte), finalDe(otra, horizonte)];
      const casos = [
        ['al revés', [dos, una]],
        ['la primera dos veces', [una, una]],
        ['la segunda dos veces', [dos, dos]],
        ['sin empezar', [finalDe(escena, 0), finalDe(otra, 0)]],
      ] as const;
      return [
        `# ${id}`,
        ...casos.map(
          ([nombre, finales]) =>
            `${nombre}: ${prediccion.correcta(finales)}. ${prediccion.explicacion(finales)}`,
        ),
      ];
    })
    .join('\n');
}

/** Identificadores que se parecen a los de las piezas y no son de ninguna, pero que el motor acepta. */
export function idsQueSobran<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
): readonly string[] {
  return mesa.escenarios.flatMap((escena) => {
    const estado = estadoTras(mesa, escena, escena.horizonte);
    const buenos = new Set(todasLasPiezas(mesa.motor, estado).map(({ id }) => id));
    return [...buenos]
      .flatMap((id) => [
        `x${id}`,
        `${id}x`,
        `${id}/`,
        `${id}/0/0`,
        id.replace(/(\d+)$/u, '0$1'),
        id.replace(/\d+$/u, '987654321'),
      ])
      .filter((id) => !buenos.has(id) && mesa.motor.examinar(estado, id) !== null);
  });
}
