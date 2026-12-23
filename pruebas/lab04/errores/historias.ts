/**
 * Programas al azar para la mesa `errores`, cómo se le escriben a `interprete.c` y qué predice la mesa que
 * va a contestar cada sanitizador, con las mismas palabras.
 */
import { crearAzar, elegir, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import { escenariosDeErrores } from '#dominio/laboratorios/lab04/errores/escenarios.ts';
import type { Final, Hecho } from '#dominio/laboratorios/lab04/errores/hechos.ts';
import { VERDAD_INICIAL, juzgar } from '#dominio/laboratorios/lab04/errores/programa.ts';
import type { Ancho, Instruccion } from '#dominio/laboratorios/lab04/errores/programa.ts';
import { crearMemoria, ejecutar } from '#dominio/laboratorios/lab04/errores/protecciones.ts';
import type { EleccionDeProteccion, Memoria } from '#dominio/laboratorios/lab04/errores/protecciones.ts';
import { variableDe } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import { sombraDe } from '#dominio/laboratorios/lab04/errores/sombra.ts';

/** Los programas de todas las escenas, también los de la otra mitad de cada comparación. */
export const programasDeLasEscenas = (): readonly (readonly Instruccion[])[] =>
  escenariosDeErrores.flatMap(({ configuracion, comparar }) => [
    configuracion.programa,
    ...(comparar === undefined ? [] : [comparar.configuracion.programa]),
  ]);

const LETRAS = ['a', 'b', 'c', 'd', 'e'] as const;
const TAMANOS = [8, 13, 16, 16, 16, 24, 24, 30, 40, 48, 49, 64, 96] as const;
const TEXTOS = ['a', 'Ana', 'estrato', 'estratos', 'memoria', 'un.texto.bastante.largo'] as const;
/** Cuánto se equivoca cada programa: unos nada, otros de vez en cuando y otros a menudo. */
const DESCUIDOS = [0, 0.03, 0.1, 0.3] as const;

/** Un programa que casi siempre usa bien su memoria, y a veces no. */
export function generarPrograma(semilla: number): readonly Instruccion[] {
  let azar = crearAzar(semilla);
  const real = (): number => {
    const tirada = tirarReal(azar);
    ({ azar } = tirada);
    return tirada.valor;
  };
  const entero = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    ({ azar } = tirada);
    return tirada.valor;
  };
  const uno = <T>(opciones: readonly [T, ...T[]]): T => {
    const tirada = elegir(azar, opciones);
    ({ azar } = tirada);
    return tirada.valor;
  };

  const descuido = uno(DESCUIDOS);
  const seDescuida = (): boolean => real() < descuido;
  // Los bytes de un puntero dependen de dónde ponga el sistema la memoria: quien guarda punteros no los lee.
  const guardaPunteros = real() < 0.35;
  const programa: Instruccion[] = [];
  let verdad = VERDAD_INICIAL;
  const anotar = (instruccion: Instruccion): void => {
    ({ verdad } = juzgar(verdad, instruccion));
    programa.push(instruccion);
  };
  const bytesDe = (variable: string): number =>
    verdad.bloques.find(({ nombre }) => nombre === verdad.variables[variable])?.bytes ?? 16;
  const estaVivo = (variable: string): boolean =>
    verdad.bloques.some(({ nombre, vivo }) => vivo && nombre === verdad.variables[variable]);
  /** Una variable que ya existe: casi siempre, de las que llevan a un bloque vivo. */
  const alguna = (): string | null => {
    const todas = Object.keys(verdad.variables);
    const buenas = todas.filter(estaVivo);
    const [primera, ...resto] = seDescuida() ? todas : buenas;
    return primera === undefined ? null : uno([primera, ...resto]);
  };
  const sitio = (variable: string, ancho: number): number | null => {
    const largo = bytesDe(variable);
    if (seDescuida()) return entero(-16 / ancho, Math.floor((largo + 40) / ancho)) * ancho;
    const caben = Math.floor(largo / ancho);
    return caben === 0 ? null : entero(0, caben - 1) * ancho;
  };

  const largo = entero(5, 30);
  while (programa.length < largo) {
    const suerte = real();
    const variable = alguna();
    if (variable === null || suerte < 0.22) {
      const bytes = real() < 0.7 ? uno(TAMANOS) : entero(1, 96);
      anotar({ tipo: 'pedir', variable: uno(LETRAS), bytes });
    } else if (suerte < 0.38) anotar({ tipo: 'liberar', variable });
    else if (suerte < 0.46) anotar({ tipo: 'copiar', de: variable, a: uno(LETRAS) });
    else if (suerte < 0.49) anotar({ tipo: 'olvidar', variable });
    else if (suerte < 0.55) {
      const suyo = uno(TEXTOS);
      if (suyo.length < bytesDe(variable) || seDescuida()) anotar({ tipo: 'texto', variable, texto: suyo });
    } else if (guardaPunteros && suerte < 0.75) {
      const desde = sitio(variable, 8);
      const otra = uno([variable, ...Object.keys(verdad.variables)]);
      if (desde !== null) anotar({ tipo: 'enlazar', en: variable, desde, variable: otra });
    } else if (guardaPunteros && suerte > 0.86) {
      continue;
    } else if (!guardaPunteros && suerte < 0.62) {
      const suya = verdad.bloques.find(({ nombre }) => nombre === verdad.variables[variable]);
      const llevaCuenta = suya?.vivo === true && suya.valores.slice(0, 4).every((valor) => valor !== null);
      if (llevaCuenta && suya.valores.length >= 4) {
        anotar({ tipo: uno(['tomar', 'soltar'] as const), variable });
      }
    } else {
      const ancho = uno<Ancho>([1, 2, 4]);
      const desde = sitio(variable, ancho);
      if (desde === null) continue;
      const escribe = suerte < 0.86;
      const valor = real() < 0.3 ? entero(0, 2) : entero(0, 256 ** ancho - 1);
      const juicio = juzgar(verdad, { tipo: 'leer', variable, desde, ancho });
      if (escribe) anotar({ tipo: 'escribir', variable, desde, ancho, valor });
      else if (juicio.falta !== 'sin-inicializar' || seDescuida()) {
        anotar({ tipo: 'leer', variable, desde, ancho });
      }
    }
  }
  // Para que haya fugas de bloques a los que solo se llega desde otro perdido.
  if (guardaPunteros) {
    for (const variable of Object.keys(verdad.variables)) {
      if (real() < 0.5) anotar({ tipo: 'olvidar', variable });
    }
  }
  anotar({ tipo: 'terminar' });
  return programa;
}

/** Una instrucción como la lee `interprete.c`. Las variables son de una letra. */
function escribirInstruccion(instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'pedir':
      return `P${instruccion.variable}${instruccion.bytes}`;
    case 'liberar':
      return `F${instruccion.variable}`;
    case 'copiar':
      return `C${instruccion.a}${instruccion.de}`;
    case 'olvidar':
      return `N${instruccion.variable}`;
    case 'escribir':
      return `W${instruccion.variable}${instruccion.desde},${instruccion.ancho},${instruccion.valor}`;
    case 'texto':
      return `T${instruccion.variable}${instruccion.texto.replaceAll(' ', '_')}`;
    case 'leer':
      return `R${instruccion.variable}${instruccion.desde},${instruccion.ancho}`;
    case 'enlazar':
      return `S${instruccion.en}${instruccion.desde},${instruccion.variable}`;
    case 'tomar':
      return `K${instruccion.variable}`;
    case 'soltar':
      return `L${instruccion.variable}`;
    case 'terminar':
      return 'E';
  }
}

/** Los nombres largos de las escenas, en letras sueltas: el primero que sale es `a`. */
export function escribirPrograma(programa: readonly Instruccion[]): string {
  const letras = new Map<string, string>();
  const letra = (nombre: string): string => {
    const suya = letras.get(nombre) ?? String.fromCharCode(97 + letras.size);
    letras.set(nombre, suya);
    return suya;
  };
  const abreviar = (instruccion: Instruccion): Instruccion => {
    if (instruccion.tipo === 'terminar') return instruccion;
    if (instruccion.tipo === 'copiar') {
      return { ...instruccion, de: letra(instruccion.de), a: letra(instruccion.a) };
    }
    if (instruccion.tipo === 'enlazar') {
      return { ...instruccion, en: letra(instruccion.en), variable: letra(instruccion.variable) };
    }
    return { ...instruccion, variable: letra(instruccion.variable) };
  };
  return programa.map((instruccion) => escribirInstruccion(abreviar(instruccion))).join(';');
}

const hex = (valor: number): string => valor.toString(16);

function dichoDe(hechos: readonly Hecho[], memoria: Memoria): string {
  for (const hecho of hechos) {
    if (hecho.tipo === 'sin-sitio') return '0';
    if (hecho.tipo === 'lee') return `=${hex(hecho.valor)}`;
    if (hecho.tipo === 'acaba') return 'fin';
    if (hecho.tipo === 'entrega') {
      if (memoria.clase !== 'sombra') return hex(hecho.direccion);
      const { estado } = memoria;
      const cuantos = Math.ceil(hecho.bytes / 8) + 4;
      const sombra = Array.from({ length: cuantos }, (_, lugar) =>
        hex(sombraDe(estado, hecho.direccion + (lugar - 2) * 8)).padStart(2, '0'),
      );
      return `${hex(hecho.direccion)}=${sombra.join('')}`;
    }
  }
  return 'ok';
}

function dichoDelFinal(
  final: Final,
  memoria: Memoria,
  base: number,
  bytes: ReadonlyMap<string, number>,
): string {
  if (final.clase === 'muere') return base === 0 ? '!nulo' : '!terreno';
  if (final.clase !== 'avisa') return '';
  const { aviso } = final;
  switch (aviso.por) {
    case 'zona-roja':
      return `!heap-buffer-overflow@${hex(aviso.direccion)}`;
    case 'liberada':
      return `!heap-use-after-free@${hex(aviso.direccion)}`;
    case 'doble-liberacion':
      return `!double-free@${hex(aviso.direccion)}`;
    case 'libera-lo-que-no-es':
      return '!bad-free@0';
    case 'sin-valor':
      return '!use-of-uninitialized-value';
    // Los dos lo llaman `SEGV`. AddressSanitizer da además su propio nombre a la dirección.
    case 'no-existe':
      if (memoria.clase === 'valores') return '!SEGV';
      return aviso.direccion < 0 ? '!wild-addr-read@0' : '!null-deref@0';
    case 'fugas': {
      const sumar = (cuales: readonly string[]): number =>
        cuales.reduce((suma, uno) => suma + (bytes.get(uno) ?? 0), 0);
      const contar = (como: string, cuales: readonly string[]): readonly string[] =>
        cuales.length === 0 ? [] : [`${como}:${sumar(cuales)}/${cuales.length}`];
      return ['fin', ...contar('directa', aviso.directas), ...contar('indirecta', aviso.indirectas)].join(
        ' ',
      );
    }
    case 'limites':
    case 'sin-etiqueta':
      return `!${aviso.por}`;
  }
}

/** Lo que la mesa dice que va a contestar el intérprete, palabra por palabra. */
export function predecir(programa: readonly Instruccion[], eleccion: EleccionDeProteccion): string {
  let memoria = crearMemoria(eleccion);
  let verdad = VERDAD_INICIAL;
  const bytes = new Map<string, number>();
  const dichos: string[] = [];
  for (const instruccion of programa) {
    const variable = variableDe(instruccion);
    const bloque = `${variable}${verdad.bloques.length + 1}`;
    if (instruccion.tipo === 'pedir') bytes.set(bloque, instruccion.bytes);
    const base =
      memoria.clase === 'generaciones' || memoria.clase === 'capacidades'
        ? 1
        : (memoria.estado.variables[variable] ?? 0);
    const { estado, hechos, final } = ejecutar(memoria, instruccion, {
      bloque,
      propio: verdad.variables[variable] ?? null,
    });
    memoria = estado;
    ({ verdad } = juzgar(verdad, instruccion));
    if (final.clase !== 'sigue') {
      // `pedir` y `liberar` no pasan por la comprobación de puntero nulo del intérprete.
      const suya = instruccion.tipo === 'pedir' || instruccion.tipo === 'liberar' ? 1 : base;
      return [...dichos, dichoDelFinal(final, memoria, suya, bytes)].join(' ');
    }
    dichos.push(dichoDe(hechos, memoria));
  }
  return dichos.join(' ');
}
