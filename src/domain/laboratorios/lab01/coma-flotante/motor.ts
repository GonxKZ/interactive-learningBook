/**
 * Motor de la mesa `coma-flotante`: ejecuta un programa corto con números de coma flotante y enseña, en
 * cada cuenta, entre qué dos números existentes ha caído el resultado y con cuál se ha quedado.
 *
 * Las cuentas las hace `camino.ts`, contrastado con un procesador de verdad; lo que valdría cada variable
 * sin redondear, `racional.ts`.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { compararFlotantes, patronDeTexto, redondear, type FormatoFlotante } from '../comun/flotante.ts';
import { anotarPiezas } from '../comun/piezas.ts';
import type {
  AccionDeFlotante,
  ConfiguracionDeFlotante,
  Contexto,
  EstadoDeFlotante,
  SucesoDeFlotante,
} from './estado.ts';
import { examinar, raices } from './piezas.ts';
import {
  avanzar,
  bitsDe,
  censoHasta,
  empezar,
  esConstante,
  formatoDe,
  huecoDe,
  mirarCuenta,
  recorrido,
  variable,
  type Avance,
  type Hueco,
} from './programa.ts';
import { describir, enHexadecimal, narrar } from './textos.ts';

type Paso = Transicion<EstadoDeFlotante, SucesoDeFlotante>;

const noProcede = (estado: EstadoDeFlotante, motivo: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function contarAvance({ formato, modo }: EstadoDeFlotante, avance: Avance): SucesoDeFlotante {
  switch (avance.clase) {
    case 'etapa': {
      const { a, b, en, operacion } = avance.linea;
      const contexto: Contexto = { formato, modo, operacion, a, b, en };
      return { tipo: 'etapa', contexto, etapa: avance.etapa };
    }
    case 'guardada': {
      const { linea, nombre, patron, exacto } = avance;
      return { tipo: 'guardada', formato, linea, nombre, patron, exacto };
    }
    case 'comparada': {
      const { linea, a, b, orden, volcado } = avance;
      return { tipo: 'comparada', formato, linea, a, b, orden, volcado };
    }
    case 'siguiente':
      return { tipo: 'siguiente', formato, nombre: avance.nombre, patron: avance.patron };
  }
}

function darUnPaso(estado: EstadoDeFlotante): Paso {
  const paso = avanzar(estado);
  return paso === null
    ? noProcede(
        estado,
        'El programa ha terminado. Cambia un número, una operación o el redondeo para volver a ejecutarlo.',
      )
    : { estado: paso.estado, sucesos: paso.avances.map((avance) => contarAvance(estado, avance)) };
}

function terminarLinea(estado: EstadoDeFlotante): Paso {
  let paso = darUnPaso(estado);
  while (paso.estado.linea === estado.linea && paso.estado !== estado) {
    const siguiente = darUnPaso(paso.estado);
    if (siguiente.estado === paso.estado) return paso;
    paso = siguiente;
  }
  return { estado: paso.estado, sucesos: paso.sucesos.slice(-1) };
}

/** Por qué no se puede cambiar un número que está escrito dentro de una línea. */
function estaEscritoEnLaLinea({ datos }: EstadoDeFlotante, nombre: string): string {
  const otro = datos.find((dato) => !esConstante(dato.nombre));
  return `Ese ${nombre} está escrito en la línea y vale siempre lo mismo.${otro === undefined ? '' : ` Cambia \`${otro.nombre}\`.`}`;
}

function escribir(estado: EstadoDeFlotante, nombre: string, texto: string): Paso {
  if (!estado.datos.some((dato) => dato.nombre === nombre))
    return noProcede(estado, 'Ese nombre no es un número escrito en el programa: lo calcula una línea.');
  if (esConstante(nombre)) return noProcede(estado, estaEscritoEnLaLinea(estado, nombre));
  const f = formatoDe(estado);
  if (patronDeTexto(f, texto) === null) {
    const limpio = texto.trim().replaceAll('`', '').slice(0, 40);
    return noProcede(
      estado,
      `${limpio === '' ? 'No hay ningún número escrito' : `\`${limpio}\` no se puede leer como un número`}. Vale \`0,1\`, \`1e-3\`, \`1/3\`, \`inf\`, \`NaN\` o los bits en hexadecimal, como \`${enHexadecimal(f, f.bitSigno)}\`.`,
    );
  }
  const datos = estado.datos.map((dato) => (dato.nombre === nombre ? { nombre, texto } : dato));
  return cambiarDato(estado, { ...estado, datos }, nombre, null);
}

function cambiarDato(
  antes: EstadoDeFlotante,
  configuracion: ConfiguracionDeFlotante,
  nombre: string,
  posicion: number | null,
): Paso {
  const estado = empezar(configuracion);
  const una = variable(estado, nombre);
  const [patron, exacto] = [bitsDe(estado, nombre), una?.exacto ?? null];
  return {
    estado,
    sucesos: [{ tipo: 'dato-cambiado', formato: antes.formato, nombre, posicion, patron, exacto }],
  };
}

function actuar(estado: EstadoDeFlotante, accion: AccionDeFlotante): Paso {
  switch (accion.tipo) {
    case 'paso':
      return darUnPaso(estado);
    case 'terminar-linea':
      return terminarLinea(estado);
    case 'reiniciar':
      return { estado: empezar(estado), sucesos: [{ tipo: 'desde-el-principio' }] };
    case 'escribir':
      return escribir(estado, accion.nombre, accion.texto);
    case 'alternar-bit': {
      const { nombre, posicion } = accion;
      const f = formatoDe(estado);
      const dato = estado.datos.find((uno) => uno.nombre === nombre);
      if (dato === undefined)
        return noProcede(estado, 'Solo se pueden cambiar los bits de los números escritos en el programa.');
      if (esConstante(nombre)) return noProcede(estado, estaEscritoEnLaLinea(estado, nombre));
      if (!Number.isInteger(posicion) || posicion < 0 || posicion >= f.anchura)
        return noProcede(estado, `Los bits van del 0 al ${f.anchura - 1}: no hay un bit ${posicion}.`);
      const patron = (patronDeTexto(f, dato.texto) ?? 0n) ^ (1n << BigInt(posicion));
      const texto = `0x${patron.toString(16)}`;
      const datos = estado.datos.map((uno) => (uno.nombre === nombre ? { nombre, texto } : uno));
      return cambiarDato(estado, { ...estado, datos }, nombre, posicion);
    }
    case 'cambiar-operacion': {
      const linea = estado.lineas[accion.linea];
      if (linea?.clase !== 'cuenta')
        return noProcede(estado, 'En esa línea no hay ninguna cuenta que cambiar.');
      const nueva = { ...linea, operacion: accion.operacion };
      const lineas = estado.lineas.with(accion.linea, nueva);
      return {
        estado: empezar({ ...estado, lineas }),
        sucesos: [{ tipo: 'operacion-elegida', linea: nueva }],
      };
    }
    case 'cambiar-modo':
      return {
        estado: empezar({ ...estado, modo: accion.modo }),
        sucesos: [{ tipo: 'modo-elegido', modo: accion.modo }],
      };
    case 'cambiar-subnormales':
      return {
        estado: empezar({ ...estado, subnormales: accion.subnormales }),
        sucesos: [{ tipo: 'subnormales-elegidos', subnormales: accion.subnormales }],
      };
  }
}

/** El número que acaba de guardar una cuenta, con el hueco en el que cayó; `null` si no viene de ahí. */
function recienGuardado(estado: EstadoDeFlotante): { readonly patron: bigint; readonly hueco: Hueco } | null {
  const [mirada, hueco] = [mirarCuenta(estado), huecoDe(estado)];
  if (mirada === null || hueco === null || estado.cuenta?.linea !== estado.linea - 1) return null;
  return { patron: bitsDe(estado, mirada.linea.en), hueco };
}

/** Dos patrones que se escriben igual o que valen lo mismo, como 0 y −0. */
const sonElMismo = (f: FormatoFlotante, a: bigint, b: bigint): boolean =>
  a === b || compararFlotantes(f, a, b) === 'igual';

export const motorDeFlotante: Motor<
  ConfiguracionDeFlotante,
  EstadoDeFlotante,
  AccionDeFlotante,
  SucesoDeFlotante
> = {
  id: 'lab01/coma-flotante',
  iniciar: empezar,
  reducir: (antes, accion) => anotarPiezas(antes, actuar(antes, accion), raices, examinar),
  siguiente: ({ linea, lineas }) => (linea < lineas.length ? { tipo: 'paso' } : null),
  describir,
  narrar,
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'lo que se guarda es una de las dos marcas entre las que cae el resultado exacto',
      seCumple: (estado) => {
        const recien = recienGuardado(estado);
        if (recien === null) return true;
        const { patron, hueco } = recien;
        return [hueco.abajo, hueco.arriba].some((marca) => sonElMismo(formatoDe(estado), patron, marca));
      },
    },
    {
      nombre: 'el camino del circuito guarda lo mismo que redondear la fracción exacta',
      seCumple: (estado) => {
        const recien = recienGuardado(estado);
        if (recien === null) return true;
        const f = formatoDe(estado);
        const { exacto } = recien.hueco;
        return sonElMismo(f, recien.patron, redondear(f, exacto, estado.modo, estado.subnormales));
      },
    },
    {
      nombre: 'el recuento de las zonas suma los patrones que se han visto',
      seCumple: (estado) => {
        const hasta = recorrido(estado);
        if (hasta === null) return true;
        const cuentas = Object.values(censoHasta(formatoDe(estado), hasta));
        return BigInt(cuentas.reduce((suma, una) => suma + una, 0)) === hasta + 1n;
      },
    },
  ],
};
