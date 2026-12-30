/** Multiplicar dos matrices con una caché pequeña y sin conjuntos, y contar las líneas que se traen. */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Acceso } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { dentro, NADA, partida, quedan, total } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { comoSeParte, lineas, narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';
import { cacheDe, matrizDe, ordenDe, POR_PASO, sitiosDe } from './producto.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

function seguir(estado: Estado): Paso {
  const { tesela, cabida, hechas, traidas, cache } = estado;
  if (quedan(estado) === 0) return { estado, sucesos: [{ tipo: 'acabado', traidas }] };
  const accesos = ordenDe(tesela)
    .slice(hechas, hechas + POR_PASO)
    .flatMap((una) => {
      const [a, b, c] = sitiosDe(una);
      return [
        { tipo: 'lectura', direccion: a, bytes: 8 },
        { tipo: 'lectura', direccion: b, bytes: 8 },
        { tipo: 'modificacion', direccion: c, bytes: 8 },
      ] satisfies readonly Acceso[];
    });
  const tras = recorrer(cacheDe(cabida), cache, accesos);
  const nuevas = tras.ocurridos
    .flatMap((ocurrido) => ocurrido.lineas)
    .filter(({ desde }) => desde === 'memoria')
    .reduce((suma, { linea }) => {
      const cual = matrizDe(linea);
      return { ...suma, [cual]: suma[cual] + 1 };
    }, NADA);
  const nuevo: Estado = {
    ...estado,
    hechas: hechas + POR_PASO,
    traidas: { a: traidas.a + nuevas.a, b: traidas.b + nuevas.b, c: traidas.c + nuevas.c },
    cache: tras.estado,
  };
  const cambian = piezas().filter((id) => examinar(estado, id)?.valor !== examinar(nuevo, id)?.valor);
  return { estado: nuevo, sucesos: [{ tipo: 'tramo', hechas: nuevo.hechas, nuevas, cambian }] };
}

function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'seguir') return seguir(estado);
  const tesela = accion.tipo === 'partir' ? accion.tesela : estado.tesela;
  const cabida = accion.tipo === 'agrandar' ? accion.cabida : estado.cabida;
  return {
    estado: partida({ tesela, cabida }),
    sucesos: [{ tipo: 'vuelta-a-empezar', tesela, cabida }],
  };
}

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'seguir':
      return 'Hacer las 256 multiplicaciones siguientes';
    case 'partir':
      return `Multiplicar ${comoSeParte(accion.tesela)}`;
    case 'agrandar':
      return `Poner una caché de ${lineas(accion.cabida)}`;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cache-ideal',
  iniciar: partida,
  reducir,
  siguiente: (estado) => (quedan(estado) > 0 ? { tipo: 'seguir' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'En la caché no hay más líneas de las que caben ni de las que se han traído',
      seCumple: (estado) => {
        const hay = dentro(estado);
        return (
          total(hay) <= estado.cabida &&
          hay.a <= estado.traidas.a &&
          hay.b <= estado.traidas.b &&
          hay.c <= estado.traidas.c
        );
      },
    },
    {
      nombre: 'Al acabar se han usado las 96 líneas, así que se han traído por lo menos una vez',
      seCumple: (estado) => quedan(estado) > 0 || total(estado.traidas) >= 96,
    },
  ],
};
