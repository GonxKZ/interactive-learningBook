/** Cómo se cuenta en español lo que pasa en la mesa `intercalar`. */
import type { Narracion } from '../../nucleo/motor.ts';
import { CARRERA, ESPERA, SIN_OBSERVAR, type Motivo } from './ejecucion.ts';
import type { IdEvento } from './grafo.ts';
import type { Arista, Regla } from './ordenes.ts';
import type { Suceso } from './tipos.ts';

/** «la línea 2 del hilo 1» o «el valor inicial de `x`». */
export function nombrar(id: IdEvento): string {
  const [, hilo, linea] = /^hilo-(\d+)\/linea-(\d+)$/u.exec(id) ?? [];
  if (hilo !== undefined && linea !== undefined) return `la línea ${linea} del hilo ${hilo}`;
  return `el valor inicial de \`${id.slice('variable-'.length, -'/inicial'.length)}\``;
}

export const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

/** «a», «a y b», «a, b y c». */
export function enumerar(cosas: readonly string[], y = 'y'): string {
  const ultima = cosas.at(-1) ?? '';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} ${y} ${ultima}`;
}

const esInicial = (id: IdEvento): boolean => id.endsWith('/inicial');

/** Un valor con su origen: «el 0 inicial» o «el 1 de la línea 1 del hilo 1». */
export const valorDe = (valor: number, fuente: IdEvento): string =>
  esInicial(fuente) ? `el ${valor} inicial` : `el ${valor} de ${nombrar(fuente)}`;

/** De dónde sale lo que se lee: «, su valor inicial» o «, que viene de la línea 2 del hilo 1». */
export const procedencia = (fuente: IdEvento): string =>
  esInicial(fuente) ? 'su valor inicial' : `que viene de ${nombrar(fuente)}`;

export const NOMBRES_DE_REGLA: Readonly<Record<Regla, string>> = {
  cpp: 'C++',
  norma: 'la letra de la norma',
  sc: 'intercalar línea a línea',
  x86: 'x86-64',
  armv8: 'ARMv8',
};

const razonDe = ({ porque, mediante }: Arista): string => {
  const [a, b] = mediante?.map(nombrar) ?? [];
  const alrededor = a === undefined || b === undefined || a === b ? '' : ` (${a} y ${b})`;
  switch (porque) {
    case 'programa':
      return 'porque así está escrito en su hilo';
    case 'ocurre-antes':
      return 'porque ocurre antes';
    case 'lee-de':
      return `porque una lee lo que escribe la otra${alrededor}`;
    case 'escribe-antes':
      return `porque escribe antes en la misma variable${alrededor}`;
    case 'lee-antes':
      return `porque lee un valor que la otra sustituye${alrededor}`;
  }
};

/** El círculo que cerraría una elección, paso a paso, como argumento. */
function contarCiclo(regla: Regla, aristas: readonly Arista[]): string {
  const pasos = aristas.map(
    (arista) => `${nombrar(arista.desde)} va antes que ${nombrar(arista.hasta)} ${razonDe(arista)}`,
  );
  const principio =
    regla === 'cpp' || regla === 'norma'
      ? 'Las operaciones `seq_cst` tienen que caber en una sola fila'
      : `En ${NOMBRES_DE_REGLA[regla]} esto tiene que caber en una sola fila`;
  return `${principio}, y así se cierra en círculo: ${pasos.join('; ')}.`;
}

export function explicarMotivo(regla: Regla, motivo: Motivo): string {
  switch (motivo.clase) {
    case 'tapada':
      return `${conMayuscula(nombrar(motivo.por))} ocurre antes y ya ha llegado más allá en esa variable. Nadie vuelve a un valor anterior al que ya le consta.`;
    case 'indivisible':
      return `${conMayuscula(nombrar(motivo.por))} lee y escribe de una vez, y entre las dos mitades no cabe otra escritura.`;
    case 'sigue-esperando':
      return `Con un ${motivo.leido} la línea no acaba: el hilo vuelve a leer hasta que cambie.`;
    case 'ciclo':
      return contarCiclo(regla, motivo.aristas);
    case 'no-es-la-ultima':
      return `Aquí los hilos se turnan y todos ven la memoria al día: lo último es ${nombrar(motivo.ultima)}.`;
  }
}

const linea = (hilo: number, numero: number): string => `hilo-${hilo}/linea-${numero}`;

const conRegistro = (hilo: number, registro: string | null): readonly string[] =>
  registro === null ? [] : [`hilo-${hilo}/registro-${registro}`];

export function contarFinal(final: string): string {
  if (final === ESPERA) return 'Nadie puede seguir y queda algún hilo esperando: es un interbloqueo.';
  if (final === SIN_OBSERVAR) return 'Todos los hilos han terminado.';
  return `Todos los hilos han terminado: ${final
    .split(', ')
    .map((parte) => `\`${parte}\``)
    .join(', ')}.`;
}

/** Un final como lo ve el lector en la lista. */
export const rotularFinal = (final: string): string => {
  if (final === CARRERA || final === ESPERA) return conMayuscula(final);
  return final === SIN_OBSERVAR ? 'Todos terminan' : `\`${final}\``;
};

/** El final al que ha llegado una historia. */
export function decirFinal(final: string): string {
  if (final === CARRERA) return 'Ha salido una carrera de datos';
  if (final === ESPERA) return 'Se han quedado esperando';
  return final === SIN_OBSERVAR ? 'Han terminado todos' : `Ha salido \`${final}\``;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'escribe': {
      const { hilo, valor, variable, delanteDe } = suceso;
      const sitio =
        delanteDe === null
          ? ''
          : ` En el orden de \`${variable}\` queda antes que ${nombrar(delanteDe)}, que ya estaba: nadie ha dicho todavía cuál fue primero.`;
      return {
        texto: `El hilo ${hilo} escribe ${valor} en \`${variable}\`.${sitio}`,
        piezas: [`hilo-${hilo}`, linea(hilo, suceso.linea), `variable-${variable}`],
      };
    }
    case 'lee': {
      const { hilo, valor, variable, fuente, registro } = suceso;
      const atraso = suceso.atrasada
        ? ' Ya hay escrituras posteriores, pero nada obliga a este hilo a haberse enterado.'
        : '';
      const salida = suceso.sale ? ' Es lo que esperaba, y sale del bucle.' : '';
      return {
        texto: `El hilo ${hilo} lee ${valor} en \`${variable}\`, ${procedencia(fuente)}.${salida}${atraso}`,
        piezas: [`hilo-${hilo}`, linea(hilo, suceso.linea), fuente, ...conRegistro(hilo, registro)],
      };
    }
    case 'lee-y-escribe': {
      const { hilo, leido, escrito, variable, fuente, registro } = suceso;
      return {
        texto: `El hilo ${hilo} lee ${leido} en \`${variable}\`, ${procedencia(fuente)}, y escribe ${escrito} de una vez.`,
        piezas: [
          `hilo-${hilo}`,
          linea(hilo, suceso.linea),
          `variable-${variable}`,
          fuente,
          ...conRegistro(hilo, registro),
        ],
      };
    }
    case 'pasa-valla':
      return {
        texto: `El hilo ${suceso.hilo} pasa la valla \`${suceso.orden}\`. No toca ninguna variable: cambia lo que valen las líneas que tiene alrededor.`,
        piezas: [`hilo-${suceso.hilo}`, linea(suceso.hilo, suceso.linea)],
      };
    case 'toma':
    case 'suelta': {
      const { hilo, cerrojo, fuente } = suceso;
      return {
        texto: `El hilo ${hilo} ${suceso.tipo} el cerrojo \`${cerrojo}\`.`,
        piezas: [
          `hilo-${hilo}`,
          linea(hilo, suceso.linea),
          `variable-${cerrojo}`,
          ...(fuente === null ? [] : [fuente]),
        ],
      };
    }
    case 'se-sincroniza': {
      const { hilo, con } = suceso;
      const otro = /^hilo-(\d+)/u.exec(con)?.[1] ?? '';
      return {
        texto: `${conMayuscula(nombrar(con))} se sincroniza con ${nombrar(linea(hilo, suceso.linea))}: lo que el hilo ${otro} había hecho hasta ahí ocurre antes que lo que haga el hilo ${hilo} a partir de aquí.`,
        piezas: [con, linea(hilo, suceso.linea)],
      };
    }
    case 'salta': {
      const { hilo, registro, vale, hacia } = suceso;
      return {
        texto: `Como \`${registro}\` vale ${vale} y no ${hacia}, el hilo ${hilo} se salta la línea ${suceso.linea}.`,
        piezas: [linea(hilo, suceso.linea)],
      };
    }
    case 'carrera': {
      const { primera, segunda, variable } = suceso;
      return {
        texto: `${conMayuscula(nombrar(primera))} y ${nombrar(segunda)} tocan \`${variable}\`, al menos una escribe y ninguna ocurre antes que la otra. Es una carrera de datos: para C++ el programa entero deja de significar algo, y la mesa deja de enseñar valores.`,
        categoria: 'norma',
        piezas: ['carrera', primera, segunda],
      };
    }
    case 'acaba':
      return { texto: contarFinal(suceso.final), piezas: ['finales'] };
    case 'no-puede': {
      const { hilo, variable, valor } = suceso;
      const hacerlo = suceso.lee ? `leer ese ${valor} en` : `poner su ${valor} en ese sitio de`;
      return {
        texto: `El hilo ${hilo} no puede ${hacerlo} \`${variable}\`. ${explicarMotivo(suceso.regla, suceso.motivo)}`,
      };
    }
    case 'hay-que-elegir':
      return {
        texto: `La línea ${suceso.linea} del hilo ${suceso.hilo} puede ir de ${suceso.valores.length} maneras. Elige con qué escritura.`,
      };
    case 'espera':
      return {
        texto: `El hilo ${suceso.hilo} sigue en la línea ${suceso.linea}, esperando a que cambie \`${suceso.lugar}\`. Haz avanzar a otro.`,
      };
    case 'ya-ha-terminado':
      return { texto: `El hilo ${suceso.hilo} ya ha hecho todas sus líneas.` };
    case 'no-existe':
      return { texto: `Este programa no tiene hilo ${suceso.hilo}.` };
    case 'sin-significado':
      return {
        texto:
          'El programa tiene una carrera de datos. Lo que venga después no significa nada, así que aquí se para.',
      };
  }
}
