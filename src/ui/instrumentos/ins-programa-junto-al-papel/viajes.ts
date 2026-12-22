/** Qué datos se mueven en cada paso del programa, y de dónde a dónde. */
import { loQueLee, loQueToca, mostrar } from '#dominio/instrumentos/ins-programa-junto-al-papel/maquina.ts';
import type { Lugar, Maquina } from '#dominio/instrumentos/ins-programa-junto-al-papel/maquina.ts';
import { programaDe } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import { piezaEn } from '#dominio/instrumentos/ins-programa-junto-al-papel/piezas.ts';
import type { Tipo } from '#dominio/instrumentos/ins-programa-junto-al-papel/sintaxis.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

interface Paso {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}

/** Un dato más largo no se lee mientras se mueve. */
const LARGO = 12;
const SUELTO: Tipo = { clase: 'int' };
const FILA = 'llamada-1/fila';

const piezaDe = ({ objetos }: Maquina, lugar: Lugar): string => piezaEn(objetos, lugar, SUELTO) ?? 'linea';

/** De qué piezas salen los datos de la sentencia que se acaba de ejecutar, una vez cada una. */
function fuentesDe(anterior: Estado): readonly { readonly desde: string; readonly que: string }[] {
  const vistas = new Map<string, string>();
  for (const { lugar, valor, para } of loQueLee(programaDe(anterior), anterior.maquina))
    if (para === 'valor') vistas.set(piezaDe(anterior.maquina, lugar), valor);
  return [...vistas].map(([desde, que]) => ({ desde, que }));
}

/** Una dirección sale de lo que señala. `null` si en esa variable no hay ninguna. */
function direccionEn({ maquina: { objetos } }: Estado, id: string): Viaje | null {
  const objeto = objetos[id];
  const [valor] = objeto?.casillas ?? [];
  if (objeto?.tipo.clase !== 'puntero' || typeof valor !== 'object' || valor.hacia === null) return null;
  const desde = piezaEn(objetos, valor.hacia, objeto.tipo.hacia);
  return desde === null ? null : { desde, hacia: `llamada-${id}`, que: mostrar(objetos, objeto.tipo, valor) };
}

/** Cada argumento llega por su lado: las direcciones, de lo que señalan, y los números, de donde estaban. */
function losQueRecibe(anterior: Estado, estado: Estado): readonly Viaje[] {
  const numeros = [...fuentesDe(anterior)];
  return (estado.maquina.llamadas.at(-1)?.objetos ?? []).flatMap((id): readonly Viaje[] => {
    const direccion = direccionEn(estado, id);
    if (direccion !== null) return [direccion];
    const fuente = numeros.shift();
    return fuente === undefined ? [] : [{ ...fuente, hacia: `llamada-${id}` }];
  });
}

/** Lo que se guarda sale de los datos con los que se ha calculado, o de la línea si estaba escrito en ella. */
function losQueGuarda(
  anterior: Estado,
  hacia: string,
  ahora: string | null,
  direccion: Viaje | null,
): readonly Viaje[] {
  const { maquina } = anterior;
  const devuelto = maquina.llamadas.at(-1)?.devuelto ?? null;
  if (devuelto !== null) {
    const que = mostrar(maquina.objetos, devuelto.tipo, devuelto.valor);
    return [{ desde: `llamada-${maquina.llamadas.at(-1)?.id ?? 1}`, hacia, que }];
  }
  if (direccion !== null) return [direccion];
  const fuentes = fuentesDe(anterior);
  if (fuentes.length > 0)
    return fuentes.filter(({ desde }) => desde !== hacia).map((una) => ({ ...una, hacia }));
  return ahora === null || ahora.length > LARGO ? [] : [{ desde: 'linea', hacia, que: ahora }];
}

/** Las filas que ha ganado la hoja, que salen de `fila` en la memoria. */
const lasQueCopia = (anterior: Estado, { hoja }: Estado): readonly Viaje[] =>
  anterior.maquina.objetos['1/fila'] === undefined
    ? []
    : hoja
        .slice(anterior.hoja.length)
        .map(({ t, dibujo }) => ({ desde: FILA, hacia: `hoja/${t}`, que: dibujo }));

export function viajesDe({ sucesos, anterior, estado }: Paso): readonly Viaje[] {
  const filas = lasQueCopia(anterior, estado);
  // En un paso largo solo se ve lo que ha quedado escrito.
  if (estado.maquina.hechas !== anterior.maquina.hechas + 1 || filas.length > 0) return filas;
  if (loQueToca(programaDe(anterior), anterior.maquina) === null) return [];
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.clase) {
      case 'crea':
        return losQueGuarda(
          anterior,
          `llamada-${suceso.objeto}`,
          suceso.valor,
          direccionEn(estado, suceso.objeto),
        );
      case 'guarda':
        return losQueGuarda(anterior, piezaDe(estado.maquina, suceso.lugar), suceso.ahora, null);
      case 'mira':
        return fuentesDe(anterior).map((una) => ({ ...una, hacia: 'linea' }));
      case 'llama':
        return losQueRecibe(anterior, estado);
      case 'imprime':
        return fuentesDe(anterior).map((una) => ({ ...una, hacia: 'salida' }));
      case 'devuelve': {
        const [quien, deQuien] = [anterior.maquina.llamadas.at(-1), estado.maquina.llamadas.at(-1)];
        return suceso.valor === null || quien === undefined || deQuien === undefined
          ? []
          : [{ desde: `llamada-${quien.id}`, hacia: `llamada-${deQuien.id}`, que: suceso.valor }];
      }
      case 'calcula':
      case 'termina':
      case 'se-para':
      case 'da-la-vuelta':
      case 'sale-del-bucle':
      case 'sin-bucle':
      case 'sin-vuelta':
      case 'ya-terminado':
      case 'ya-parado':
        return [];
    }
  });
}
