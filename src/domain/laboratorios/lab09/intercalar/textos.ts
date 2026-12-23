/** Cómo se cuenta en español lo que pasa en la mesa `intercalar`. */
import type { Narracion } from '../../nucleo/motor.ts';
import { CARRERA, ESPERA, SIN_OBSERVAR, type Aviso, type Motivo } from './ejecucion.ts';
import type { IdEvento } from './grafo.ts';
import type { Arista, Dejado, Regla } from './ordenes.ts';
import type { Suceso } from './tipos.ts';

const esInicial = (id: IdEvento): boolean => id.endsWith('/inicial');

/** «la línea 2 del hilo 1» o «el valor inicial de `x`». */
export const nombrar = (id: IdEvento): string =>
  esInicial(id)
    ? `el valor inicial de \`${id.slice('variable-'.length, -'/inicial'.length)}\``
    : id.replace(/hilo-(\d+)\/linea-(\d+)/u, 'la línea $2 del hilo $1');

export const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

/** «a», «a y b», «a, b y c». */
export function enumerar(cosas: readonly string[], y = 'y'): string {
  const ultima = cosas.at(-1) ?? '';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} ${y} ${ultima}`;
}

/** Un valor con su origen: «el 0 inicial» o «el 1 de la línea 1 del hilo 1». */
export const valorDe = (valor: number, fuente: IdEvento): string =>
  esInicial(fuente) ? `el ${valor} inicial` : `el ${valor} de ${nombrar(fuente)}`;

/** De dónde sale lo que se lee: «, su valor inicial» o «, que viene de la línea 2 del hilo 1». */
export const procedencia = (fuente: IdEvento): string =>
  esInicial(fuente) ? 'su valor inicial' : `que viene de ${nombrar(fuente)}`;

/** Cada regla, dicha al principio de una frase o en la lista de quién permite un final. */
export const SEGUN_LA_REGLA: Readonly<Record<Regla, string>> = {
  cpp: 'En C++ (RC11)',
  norma: 'Con la fila `seq_cst` de la norma',
  sc: 'Intercalando línea a línea',
  x86: 'En x86-64',
  armv8: 'En ARMv8',
};

/** Por qué va antes la primera de las dos. Si obligan otras dos líneas, las nombra. */
function razonDe({ desde, hasta, porque, mediante, valores, instruccion = '' }: Arista): string {
  const [a, b] = mediante ?? [desde, hasta];
  const una = mediante === undefined ? '' : `${nombrar(a)} `;
  const otra = mediante === undefined ? 'la otra' : nombrar(b);
  switch (porque) {
    case 'programa':
      return 'así está escrito en su hilo';
    case 'ocurre-antes':
      return 'ocurre antes';
    case 'lee-de':
      return `${una}escribe lo que lee ${otra}`;
    case 'escribe-antes':
      return `${una}escribe antes que ${otra} en la misma variable`;
    case 'lee-antes':
      return `${una}lee un valor que ${otra} sustituye`;
    case 'lee-algo-posterior': {
      const [viejo, nuevo] = valores ?? [];
      const suyo = viejo?.escritura === a ? `escribe el ${viejo.valor}` : `lee ${dejado(viejo)}`;
      return `${una}${suyo}, y ${otra} lee ya ${dejado(nuevo)}, que es posterior`;
    }
    case 'en-orden':
      return 'x86-64 solo deja que una lectura se adelante a una escritura anterior';
    case 'lleva-lock':
      return 'una de las dos se hace con `lock` o con `xchg`, que vacían el búfer: ni se adelanta ni deja que la adelanten';
    case 'valla':
      return `entre las dos hay una valla, \`${instruccion}\``;
    case 'adquiere':
      return `lee con \`${instruccion}\`, y nada de lo que viene detrás se le adelanta`;
    case 'libera':
      return `la otra escribe con \`${instruccion}\`, que espera a todo lo que tiene delante`;
    case 'libera-y-adquiere':
      return 'una libera y la otra adquiere, y ARMv8 no cambia de orden un `stlr` y un `ldar`';
    case 'dato':
      return 'de lo que lee sale lo que escribe la otra';
    case 'salto':
      return 'entre las dos hay un salto que depende de lo que lee, y una escritura no se hace hasta saber adónde va';
    case 'sobrescribe':
      return `la otra sobrescribe ${nombrar(a)}, que tiene que esperar a esta`;
    case 'lee-lo-suyo':
      return `la otra lee lo que escribe ${nombrar(a)}, y ese valor sale de aquí`;
  }
}

const dejado = (cual: Dejado | undefined): string => valorDe(cual?.valor ?? 0, cual?.escritura ?? '');

/** El círculo que cerraría una elección, paso a paso, como argumento. */
function contarCiclo(regla: Regla, aristas: readonly Arista[]): string {
  const pasos = aristas.map(
    (arista) => `${nombrar(arista.desde)} va antes que ${nombrar(arista.hasta)} porque ${razonDe(arista)}`,
  );
  const principio =
    regla === 'cpp' || regla === 'norma'
      ? 'Las operaciones `seq_cst` tienen que caber en una sola fila'
      : `${SEGUN_LA_REGLA[regla]} esto tiene que caber en una sola fila`;
  return `${principio}, y así se cierra en círculo: ${pasos.join('; ')}.`;
}

const hiloDe = (id: IdEvento): string => id.slice(0, id.indexOf('/'));

/** Cómo le consta a un hilo lo que ha hecho otro, detrás de haber nombrado esa línea. */
export function comoLeConsta(por: IdEvento, { de, en }: Aviso): string {
  if (de === por) return `con ella se ha sincronizado ${nombrar(en)}`;
  const enlace = `y con esa se ha sincronizado ${nombrar(en)}`;
  return hiloDe(de) === hiloDe(por)
    ? `va delante de ${nombrar(de)}, ${enlace}`
    : `${nombrar(de)} ya contaba con ella, ${enlace}`;
}

export function explicarMotivo(regla: Regla, motivo: Motivo): string {
  switch (motivo.clase) {
    case 'tapada': {
      const { por, aviso } = motivo;
      const linea =
        aviso === null
          ? 'va delante en este mismo hilo y ya ha llegado más allá en esa variable'
          : `ya ha llegado más allá en esa variable, y para este hilo ya ha ocurrido: ${comoLeConsta(por, aviso)}`;
      return `${conMayuscula(nombrar(por))} ${linea}. Nadie vuelve a un valor anterior al que ya le consta.`;
    }
    case 'ya-ordenada': {
      const { por, aviso } = motivo;
      return `No choca con ${nombrar(por)}, que aquí ya ha ocurrido${aviso === null ? '' : `: ${comoLeConsta(por, aviso)}`}.`;
    }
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

export function contarFinal(final: string, circulo: readonly number[] = []): string {
  if (final === ESPERA) {
    if (circulo.length === 0) return 'Nadie puede seguir y queda algún hilo esperando.';
    const esperas = circulo.map(
      (hilo, i) => `el hilo ${hilo} espera al ${circulo[(i + 1) % circulo.length] ?? hilo}`,
    );
    return `Nadie puede seguir: ${enumerar(esperas)}. Es un interbloqueo.`;
  }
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
      const otro = con.slice(0, con.indexOf('/')).replace('-', ' ');
      return {
        texto: `${conMayuscula(nombrar(con))} se sincroniza con ${nombrar(linea(hilo, suceso.linea))}: lo que el ${otro} había hecho hasta ahí ocurre antes que lo que haga el hilo ${hilo} a partir de aquí.`,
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
      return { texto: contarFinal(suceso.final, suceso.circulo), piezas: ['finales'] };
    case 'da-vueltas': {
      const quienes = suceso.esperan.map(
        ({ hilo, lugar }) => `el hilo ${hilo} no sale con lo último que hay en \`${lugar}\``,
      );
      const siempre =
        quienes.length === 1
          ? 'Si no lee otra cosa, dará vueltas para siempre.'
          : 'Si no leen otra cosa, darán vueltas para siempre.';
      return {
        texto: `Ya nadie va a cambiar nada: ${enumerar(quienes)}. ${siempre}`,
        piezas: [...suceso.esperan.map(({ hilo }) => `hilo-${hilo}`), 'finales'],
      };
    }
    case 'no-puede': {
      const { hilo, variable, valor } = suceso;
      const hacerlo = suceso.lee ? `leer ese ${valor} en` : `poner su ${valor} en ese sitio de`;
      return {
        texto: `El hilo ${hilo} no puede ${hacerlo} \`${variable}\`. ${explicarMotivo(suceso.regla, suceso.motivo)}`,
      };
    }
    case 'cerrojo-ocupado': {
      const { hilo, cerrojo, dueno } = suceso;
      const intento = `El hilo ${hilo} no puede tomar \`${cerrojo}\` ahí`;
      return {
        texto:
          dueno === null
            ? `${intento}. ${explicarMotivo(suceso.regla, suceso.motivo)}`
            : `${intento}: entonces lo tenía el hilo ${dueno}.`,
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
