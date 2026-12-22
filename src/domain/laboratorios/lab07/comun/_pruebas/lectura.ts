/**
 * Todo lo que un lector puede llegar a leer de una mesa siguiendo sus escenas, en un solo texto: así se
 * revisa de corrido, y una palabra que cambie sin querer se ve en la prueba.
 */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenaComparada, partidaDe } from '../../../nucleo/historias.ts';
import type { Mesa, Motor, PiezaViva } from '../../../nucleo/motor.ts';

/** Lo que dice una pieza, línea a línea. */
export function escribirPieza({
  id,
  padre,
  nombre,
  ingles,
  valor,
  explicacion,
  cifras = [],
  partes,
  relaciones,
}: PiezaViva): readonly string[] {
  return [
    `${nombre}${ingles === undefined ? '' : ` (${ingles})`}: ${valor}. ${explicacion} [${id}, en ${padre ?? 'la mesa'}]`,
    ...(partes.length === 0 ? [] : [`${id} se compone de ${partes.join(', ')}`]),
    ...cifras.map((cifra) => `${id}, ${cifra.nombre}: ${cifra.valor} (${cifra.categoria})`),
    ...relaciones.map(({ tipo, hacia, explicacion: porque }) => `${id} ${tipo} ${hacia}: ${porque}`),
  ];
}

/** Las piezas de un estado, de arriba abajo. */
export function recorrerPiezas<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): readonly PiezaViva[] {
  const ver = (id: string): readonly PiezaViva[] => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? [] : [pieza, ...pieza.partes.flatMap(ver)];
  };
  return motor.piezas(estado).flatMap(ver);
}

/** Cuenta unas acciones una a una y devuelve lo contado y los estados por los que se pasa. */
export function contarHistoria<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  partida: Estado,
  siguiente: (estado: Estado, paso: number) => Accion | null,
  horizonte: number,
): { readonly lineas: readonly string[]; readonly estados: readonly Estado[] } {
  const lineas: string[] = [];
  const estados = [partida];
  let estado = partida;
  for (let paso = 0; paso < horizonte; paso += 1) {
    const accion = siguiente(estado, paso);
    if (accion === null) break;
    const titulo = motor.describir(accion, estado);
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    const momento = motor.reloj?.describir(motor.reloj.momento(despues));
    lineas.push(`${paso + 1}. ${titulo}${momento === undefined ? '' : ` [${momento}]`}`);
    for (const suceso of sucesos) {
      const { texto, piezas = [] } = motor.narrar(suceso);
      lineas.push(`   ${texto}${piezas.length === 0 ? '' : ` {${piezas.join(' ')}}`}`);
    }
    estado = despues;
    estados.push(estado);
  }
  return { lineas, estados };
}

/** Una línea sin sus números ni sus nombres: dos líneas con el mismo molde salen de la misma frase. */
const moldeDe = (linea: string): string =>
  linea
    .replace(/`[^`]*`/gu, '·')
    .replace(/\b(objeto|raiz|hueco|reenvio)-[a-z0-9]+/gu, '$1')
    .replace(/\d+/gu, '0');

/** Las escenas de una mesa contadas por el piloto, con sus preguntas contestadas y lo que dicen
 * las piezas en los fotogramas, con un solo ejemplo de las frases que solo cambian en un número o un nombre. */
export function loQueSeLee<Configuracion, Estado, Accion, Suceso>(
  { motor, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  otras: readonly {
    readonly titulo: string;
    readonly partida: Estado;
    readonly acciones: readonly Accion[];
  }[] = [],
): string {
  const piezas = new Map<string, string>();
  const lineas: string[] = [];
  const contar = (
    titulo: string,
    partida: Estado,
    siguiente: (estado: Estado, paso: number) => Accion | null,
    horizonte: number,
    elegido: (paso: number) => boolean,
  ): void => {
    const historia = contarHistoria(motor, partida, siguiente, horizonte);
    lineas.push('', `## ${titulo}`, ...historia.lineas);
    for (const estado of historia.estados.filter((_, paso) => elegido(paso))) {
      for (const linea of recorrerPiezas(motor, estado).flatMap(escribirPieza)) {
        const molde = moldeDe(linea);
        if (!piezas.has(molde)) piezas.set(molde, linea);
      }
    }
  };
  for (const escena of escenarios) {
    lineas.push('', `# ${escena.titulo}`);
    const comparada = escenaComparada(escena);
    const [suya, otra] = escena.comparar?.rotulos ?? [escena.id, ''];
    const impreso = (paso: number): boolean => escena.fotogramas.includes(paso);
    contar(suya, partidaDe(motor, escena), motor.siguiente, escena.horizonte, impreso);
    if (comparada !== null) {
      contar(otra, partidaDe(motor, comparada), motor.siguiente, escena.horizonte, () => false);
    }
    const respuesta = responderEscena(motor, escena);
    if (respuesta?.clase === 'respondida') {
      lineas.push('', `${respuesta.opcion + 1}. ${respuesta.explicacion}`);
    }
  }
  for (const { titulo, partida, acciones } of otras) {
    contar(
      titulo,
      partida,
      (_, paso) => acciones[paso] ?? null,
      acciones.length,
      () => true,
    );
  }
  return `${[...lineas, '', '# Piezas', '', ...piezas.values()].join('\n').trim()}\n`;
}
