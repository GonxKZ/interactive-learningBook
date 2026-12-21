/**
 * El guion de una mesa: todo lo que el lector lee en sus escenas, escrito de corrido.
 *
 * Se guarda en un archivo al lado de las pruebas. Sirve para leer las narraciones sin abrir el libro y
 * para que ningún cambio del motor altere un texto o un número sin que alguien lo vea. Se vuelve a
 * escribir con `pnpm pruebas <carpeta> -u`.
 */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Mesa, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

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
  valor,
  explicacion,
  cifras = [],
  partes,
  relaciones,
}: PiezaViva): string {
  return [
    `  ${id}${padre === null ? '' : ` (en ${padre})`} · ${nombre} = ${valor}`,
    `      ${explicacion}`,
    ...cifras.map((cifra) => `      · ${cifra.nombre}: ${cifra.valor}`),
    ...(partes.length === 0 ? [] : [`      partes: ${partes.join(' ')}`]),
    ...guionDeRelaciones(relaciones),
  ].join('\n');
}

/**
 * Las piezas de los fotogramas de cada escena, con sus dos historias si compara. Las que solo cambian en
 * los números se escriben una vez: el archivo enseña todo lo que se puede leer sin repetirlo mil veces.
 */
export function guionDePiezas<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
): string {
  const { motor, escenarios } = mesa;
  const escritas = new Set<string>();
  const lineas: string[] = [];
  const visitar = (estado: Estado, id: string): void => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) return;
    const texto = guionDePieza(pieza);
    const plantilla = texto
      .replaceAll(/0x[0-9a-f]+|linea-[0-9a-f]+|\d+/gu, '#')
      .replaceAll(/(?:\S*#\S* )+/gu, '# ');
    if (!escritas.has(plantilla)) lineas.push(texto);
    escritas.add(plantilla);
    for (const parte of pieza.partes) visitar(estado, parte);
  };
  for (const escena of escenarios) {
    const historias = [escena, escenaComparada(escena)].filter((historia) => historia !== null);
    for (const [orden, historia] of historias.entries()) {
      for (const fotograma of escena.fotogramas) {
        lineas.push(`# ${escena.id}, historia ${orden + 1}, paso ${fotograma}`);
        const estado = estadoTras(mesa, historia, fotograma);
        for (const id of motor.piezas(estado)) visitar(estado, id);
      }
    }
  }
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
