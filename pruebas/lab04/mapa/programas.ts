/**
 * Archivos de C al azar para la mesa `mapa`, el programa que mide dónde ha caído cada cosa y lo que la
 * mesa dice que va a salir. Lo comparten el medidor y la prueba de la integración continua.
 */
import { crearAzar, elegir, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import {
  FUERA,
  cabeceraDe,
  esAutomatico,
  escribirObjeto,
  objetosDe,
  porQueNoCompila,
} from '#dominio/laboratorios/lab04/mapa/codigo.ts';
import type { Archivo, Objeto, TipoDeObjeto } from '#dominio/laboratorios/lab04/mapa/codigo.ts';
import { marcoDe, seccionDe } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import type { Compilador } from '#dominio/laboratorios/lab04/mapa/colocar.ts';

/** De la última a la primera a la que se llama, como se escriben en C para no declararlas antes. */
const FUNCIONES = ['tres', 'dos', 'uno'] as const;
const TIPOS = ['char', 'short', 'int', 'long', 'double', 'texto'] as const;

/** Tres funciones, `uno` llama a `dos` y `dos` a `tres`, con sus parámetros y sus locales; y unas globales. */
export function generarArchivo(semilla: number): Archivo {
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
  let nombres = 0;
  const objeto = (donde: string, parametro: boolean): Objeto => {
    nombres += 1;
    const tipo = uno<TipoDeObjeto>(TIPOS);
    const esArray = !parametro && tipo !== 'texto' && real() < 0.35;
    const conAlmacen = !parametro && real() < 0.4;
    return {
      nombre: `o${nombres}`,
      donde,
      tipo,
      constante: real() < 0.3,
      valor: parametro ? 'ninguno' : uno(['ninguno', 'cero', 'otro'] as const),
      ...(parametro ? { parametro: true } : {}),
      ...(esArray ? { cuantos: entero(1, 24) } : {}),
      ...(conAlmacen ? { almacen: uno(['static', 'hilo'] as const) } : {}),
    };
  };
  const varios = (cuantos: number, donde: string, parametro = false): readonly Objeto[] =>
    Array.from({ length: cuantos }, () => objeto(donde, parametro));
  return {
    funciones: FUNCIONES.map((nombre, lugar) => ({ nombre, llama: FUNCIONES.slice(lugar - 1, lugar) })),
    objetos: [
      ...varios(entero(1, 6), FUERA),
      ...FUNCIONES.flatMap((funcion) => [
        ...varios(entero(0, 5), funcion, true),
        ...varios(entero(0, 6), funcion),
      ]),
    ],
  };
}

const conSufijo = (archivo: Archivo, sufijo: string): Archivo => ({
  funciones: archivo.funciones.map(({ nombre, llama }) => ({
    nombre: `${nombre}${sufijo}`,
    llama: llama.map((otra) => `${otra}${sufijo}`),
  })),
  objetos: archivo.objetos.map((uno) => ({
    ...uno,
    nombre: `${uno.nombre}${sufijo}`,
    donde: uno.donde === FUERA ? FUERA : `${uno.donde}${sufijo}`,
  })),
});

/**
 * Un solo programa con todos los archivos dentro. Cada función apunta la dirección de su marco y la
 * distancia hasta cada uno de sus objetos, sin llamar a nadie más que a la siguiente.
 */
export function escribirPrograma(archivos: readonly Archivo[]): string {
  const lineas: string[] = [
    '#include <stdio.h>',
    'static long apuntado[1 << 20];',
    'static const void *vistos[1 << 16];',
  ];
  const llamadas: string[] = [];
  let sitio = 0;
  let visto = 0;
  archivos.forEach((original, indice) => {
    const archivo = conSufijo(original, `_${indice}`);
    if (archivo.objetos.some((objeto) => porQueNoCompila(objeto) !== null)) throw new Error('No compila');
    for (const objeto of archivo.objetos.filter(({ donde }) => donde === FUERA)) {
      lineas.push(`${escribirObjeto(objeto)};`);
    }
    archivo.funciones.forEach(({ nombre: funcion, llama }) => {
      const { locales, parametros } = objetosDe(archivo, funcion);
      lineas.push(`${cabeceraDe(archivo, funcion)} {`);
      for (const local of locales) lineas.push(`  ${escribirObjeto(local)};`);
      lineas.push(`  apuntado[${sitio}] = (long)__builtin_frame_address(0);`);
      sitio += 1;
      for (const { nombre } of [...parametros, ...locales].filter(esAutomatico)) {
        lineas.push(
          `  apuntado[${sitio}] = (long)((char *)&${nombre} - (char *)__builtin_frame_address(0));`,
        );
        sitio += 1;
      }
      for (const { nombre } of locales.filter((local) => !esAutomatico(local))) {
        lineas.push(`  vistos[${visto}] = &${nombre};`);
        visto += 1;
      }
      for (const otra of llama) lineas.push(`  ${llamar(archivo, otra)}`);
      lineas.push('}');
    });
    const primera = archivo.funciones.at(-1);
    if (primera !== undefined) llamadas.push(`  ${llamar(archivo, primera.nombre)}`);
    for (const { nombre } of archivo.objetos.filter(({ donde }) => donde === FUERA)) {
      llamadas.push(`  vistos[${visto}] = &${nombre};`);
      visto += 1;
    }
  });
  return [
    ...lineas,
    'int main(void) {',
    ...llamadas,
    `  for (int i = 0; i < ${sitio}; i++) printf("%ld\\n", apuntado[i]);`,
    '}',
    '',
  ].join('\n');
}

const llamar = (archivo: Archivo, funcion: string): string =>
  `${funcion}(${objetosDe(archivo, funcion)
    .parametros.map(() => '0')
    .join(', ')});`;

/** Lo que apunta cada archivo: la distancia entre marcos y el sitio de cada objeto, y su sección. */
export function predecir(archivo: Archivo, compilador: Compilador): string {
  const { funciones } = archivo;
  const marcos = funciones.map(({ nombre: funcion }, lugar) => {
    const { objetos } = marcoDe(archivo, funcion, compilador);
    const { parametros, locales } = objetosDe(archivo, funcion);
    const quienLlama = funciones[lugar + 1]?.nombre;
    // Desde el marco de quien llama: lo que él reserva, la dirección de retorno y el `%rbp` guardado.
    const salto = quienLlama === undefined ? 0 : marcoDe(archivo, quienLlama, compilador).reserva + 16;
    const sitios = [...parametros, ...locales]
      .filter(esAutomatico)
      .map(({ nombre }) => objetos.find((uno) => uno.nombre === nombre)?.desde ?? 0);
    return [salto, ...sitios].join(' ');
  });
  const secciones = archivo.objetos
    .flatMap((objeto) => {
      const seccion = seccionDe(objeto, compilador);
      return seccion === null ? [] : [`${objeto.nombre}:${seccion}`];
    })
    .toSorted();
  return `${marcos.join(' | ')} || ${secciones.join(' ')}`;
}

/** Lo mismo, a partir de lo que imprime el programa y de la tabla de símbolos del ejecutable. */
export function leerMedidas(
  archivos: readonly Archivo[],
  apuntado: readonly number[],
  secciones: ReadonlyMap<string, string>,
): readonly string[] {
  let sitio = 0;
  return archivos.map((archivo, indice) => {
    const bases: number[] = [];
    const sitios = archivo.funciones.map(({ nombre: funcion }) => {
      const { parametros, locales } = objetosDe(archivo, funcion);
      const cuantos = [...parametros, ...locales].filter(esAutomatico).length;
      bases.push(apuntado[sitio] ?? 0);
      const suyos = apuntado.slice(sitio + 1, sitio + 1 + cuantos);
      sitio += 1 + cuantos;
      return suyos;
    });
    const marcos = sitios.map((suyos, lugar) => {
      const quienLlama = bases[lugar + 1];
      const salto = quienLlama === undefined ? 0 : quienLlama - (bases[lugar] ?? 0);
      return [salto, ...suyos].join(' ');
    });
    const suyas = archivo.objetos
      .flatMap(({ nombre }) => {
        const seccion = secciones.get(`${nombre}_${indice}`);
        return seccion === undefined ? [] : [`${nombre}:${seccion}`];
      })
      .toSorted();
    return `${marcos.join(' | ')} || ${suyas.join(' ')}`;
  });
}
