/**
 * El programa: crea objetos, cambia punteros y usa lo que tiene a mano. Si una escritura necesita una
 * barrera, la barrera es trabajo suyo, y por eso se le apunta a él.
 */
import type { Transicion } from '../../nucleo/motor.ts';
import {
  alcanzables,
  buscarSitio,
  cambiar,
  celdaDelCampo,
  escondidos,
  esConcurrente,
  esJoven,
  huecosDe,
  largo,
  objetoDe,
  objetoEn,
  porDireccion,
  tarjetaDe,
  zonaDeReserva,
} from './monton.ts';
import { pausar, sombrear } from './recolector.ts';
import type { Estado, Fallo, Instruccion, Motivo, Objeto, Programa, Suceso } from './tipos.ts';

type Paso = Transicion<Estado, Suceso>;

const de = (estado: Estado, ...sucesos: readonly Suceso[]): Paso => ({ estado, sucesos });

const trabajar = (estado: Estado, celdas: number): Estado => ({
  ...estado,
  trabajo: { ...estado.trabajo, programa: estado.trabajo.programa + celdas },
});

const con = (estado: Estado, cambios: Partial<Programa>): Estado => ({
  ...estado,
  programa: { ...estado.programa, ...cambios },
});

export const haTerminado = ({ programa, ajustes }: Estado): boolean =>
  programa.siguiente >= ajustes.programa.length;

/** Si el recolector está marcando y el programa puede escribir a la vez. */
export const marcaALaVez = ({ recolector, ajustes, programa }: Estado): boolean =>
  recolector.fase === 'marcado' && esConcurrente(ajustes) && programa.espera === null;

/** Por qué no puede dar un paso el programa, o `null` si puede. */
export function impedimento(estado: Estado): Motivo | null {
  const { programa, recolector } = estado;
  if (programa.fallo !== null) return { tipo: 'programa-detenido' };
  if (recolector.pedida) return { tipo: programa.espera === null ? 'programa-parado' : 'programa-esperando' };
  if (recolector.fase === 'reposo' || marcaALaVez(estado)) return null;
  return { tipo: programa.espera === null ? 'programa-parado' : 'programa-esperando' };
}

// --------------------------------------------------------------------------------- Lo que se nombra

const nombrados = (instruccion: Instruccion): readonly string[] => {
  switch (instruccion.tipo) {
    case 'crear':
    case 'recolectar':
      return [];
    case 'enlazar':
      return [instruccion.objeto, ...(instruccion.hacia === null ? [] : [instruccion.hacia])];
    case 'apuntar':
      return instruccion.hacia === null ? [] : [instruccion.hacia];
    case 'usar':
      return [instruccion.objeto];
  }
};

const seLlamaron = ({ objetos, liberados }: Estado): ReadonlySet<string> =>
  new Set([...objetos, ...liberados].map(({ id }) => id));

/** Nombres que el programa pondrá más adelante: si el lector usara uno, el programa ya no podría. */
const reservados = ({ programa, ajustes }: Estado): readonly string[] =>
  ajustes.programa
    .slice(programa.siguiente)
    .flatMap((instruccion) =>
      instruccion.tipo === 'crear' && instruccion.id !== undefined ? [instruccion.id] : [],
    );

const LETRAS = 'abcdefghijklmnopqrstuvwxyz';

/** El primer nombre que no ha tenido ni tendrá ningún objeto: de la `a` a la `z`, y después `a2`, `b2`… */
export function nombreLibre(estado: Estado): string {
  const usados = new Set([...seLlamaron(estado), ...reservados(estado)]);
  for (let vuelta = 1; ; vuelta += 1) {
    for (const letra of LETRAS) {
      const nombre = vuelta === 1 ? letra : `${letra}${vuelta}`;
      if (!usados.has(nombre)) return nombre;
    }
  }
}

function motivoAlCrear(
  estado: Estado,
  { raiz, tamano, campos, id }: Extract<Instruccion, { tipo: 'crear' }>,
  propia: boolean,
): Motivo | null {
  if (!estado.raices.some(({ nombre }) => nombre === raiz)) return { tipo: 'raiz-desconocida', raiz };
  const cabe =
    Number.isSafeInteger(tamano) &&
    Number.isSafeInteger(campos) &&
    campos >= 0 &&
    tamano >= 1 + campos &&
    tamano <= estado.ajustes.celdas;
  if (!cabe) return { tipo: 'tamano-imposible', tamano, campos };
  if (id === undefined) return null;
  if (!/^[a-z][a-z0-9]*$/u.test(id)) return { tipo: 'nombre-raro', nombre: id };
  const ocupado = seLlamaron(estado).has(id) || (!propia && reservados(estado).includes(id));
  return ocupado ? { tipo: 'nombre-ocupado', nombre: id } : null;
}

/** Por qué no tiene sentido una instrucción, o `null` si se puede ejecutar. */
function motivoDe(estado: Estado, instruccion: Instruccion, propia: boolean): Motivo | null {
  if (instruccion.tipo === 'crear') return motivoAlCrear(estado, instruccion, propia);
  const vivos = alcanzables(estado);
  const conocidos = seLlamaron(estado);
  for (const nombre of nombrados(instruccion)) {
    if (!conocidos.has(nombre)) return { tipo: 'nombre-desconocido', nombre };
    if (!vivos.has(nombre)) return { tipo: 'inalcanzable', objeto: nombre };
  }
  if (instruccion.tipo === 'apuntar' && !estado.raices.some(({ nombre }) => nombre === instruccion.raiz)) {
    return { tipo: 'raiz-desconocida', raiz: instruccion.raiz };
  }
  if (instruccion.tipo === 'enlazar') {
    const { objeto, campo } = instruccion;
    const tiene = objetoDe(estado, objeto)?.campos[campo] !== undefined;
    if (!tiene) return { tipo: 'campo-inexistente', objeto, campo };
  }
  return null;
}

// --------------------------------------------------------------------------------------- Ejecutar

const detener = (estado: Estado, fallo: Fallo): Estado => con(estado, { fallo });

/** Reserva sitio para un objeto. Si no lo hay, el programa espera a que el recolector lo encuentre. */
function crear(
  estado: Estado,
  { raiz, tamano, campos, id }: Extract<Instruccion, { tipo: 'crear' }>,
  propia: boolean,
): { readonly paso: Paso; readonly hecha: boolean } {
  const region = zonaDeReserva(estado, tamano);
  const dir = buscarSitio(estado, region, tamano);
  if (dir === null) return { paso: pedirSitio(estado, tamano, propia), hecha: false };
  // Con la barrera de borrado, lo que nace durante el marcado nace negro: no estaba en la instantánea.
  const color = marcaALaVez(estado) && estado.ajustes.barrera === 'borrado' ? 'negro' : 'blanco';
  const objeto: Objeto = {
    id: id ?? nombreLibre(estado),
    dir,
    tamano,
    campos: Array.from({ length: campos }, () => null),
    color,
    edad: 0,
    destino: null,
  };
  const creado: Estado = {
    ...estado,
    objetos: porDireccion([...estado.objetos, objeto]),
    raices: estado.raices.map((una) => (una.nombre === raiz ? { ...una, dir } : una)),
  };
  return {
    paso: de(con(trabajar(creado, tamano + 1), { espera: null }), {
      tipo: 'reserva',
      objeto: objeto.id,
      dir,
      tamano,
      raiz,
      color,
    }),
    hecha: true,
  };
}

function pedirSitio(estado: Estado, tamano: number, propia: boolean): Paso {
  const huecos = huecosDe(estado, zonaDeReserva(estado, tamano)).map(largo);
  const sinSitio: Suceso = {
    tipo: 'sin-sitio',
    tamano,
    libres: huecos.reduce((suma, hueco) => suma + hueco, 0),
    mayorHueco: Math.max(0, ...huecos),
  };
  if (estado.recolector.fase !== 'reposo') {
    if (!propia) return de(estado, sinSitio, { tipo: 'ya-recolecta' });
    return de(con(pausar(estado), { espera: 'fin-del-ciclo' }), sinSitio, { tipo: 'espera-al-ciclo' });
  }
  if (propia && estado.programa.espera === 'recoleccion-pedida') {
    return de(detener(estado, { tipo: 'sin-memoria', tamano }), sinSitio, { tipo: 'sin-memoria', tamano });
  }
  const pedido = { ...estado, recolector: { ...estado.recolector, pedida: true } };
  return de(propia ? con(pausar(pedido), { espera: 'recoleccion-pedida' }) : pedido, sinSitio, {
    tipo: 'pide-recoleccion',
    porFaltaDeSitio: true,
    reintenta: propia,
  });
}

/** Escribe un campo, con lo que cueste avisar al recolector. */
function enlazar(
  estado: Estado,
  { objeto: id, campo, hacia }: Extract<Instruccion, { tipo: 'enlazar' }>,
): Paso {
  const objeto = objetoDe(estado, id);
  if (objeto === undefined) return de(estado, { tipo: 'usa-liberado', objeto: id });
  const viejo = objeto.campos[campo] ?? null;
  const destino = hacia === null ? undefined : objetoDe(estado, hacia);
  const nuevo = destino?.dir ?? null;
  const escrito = trabajar(
    {
      ...estado,
      objetos: cambiar(estado.objetos, [id], (uno) => ({
        ...uno,
        campos: uno.campos.map((dir, lugar) => (lugar === campo ? nuevo : dir)),
      })),
    },
    1,
  );
  const enlaza: Suceso = {
    tipo: 'enlaza',
    objeto: id,
    campo,
    hacia,
    antes: objetoEn(estado, viejo)?.id ?? null,
  };
  const conTarjeta = marcarTarjeta(escrito, objeto, campo, destino);
  if (!marcaALaVez(estado)) return de(conTarjeta.estado, enlaza, ...conTarjeta.sucesos);
  const avisado = avisar(escrito, objeto, viejo, destino);
  return de(avisado.estado, enlaza, ...avisado.sucesos);
}

/**
 * El marcado de tarjetas de Wilson: escribir en un objeto viejo ensucia la tarjeta de la celda escrita. Lo
 * cuenta Hölzle, que después lo abarata marcando la del principio del objeto.
 */
function marcarTarjeta(estado: Estado, objeto: Objeto, campo: number, destino: Objeto | undefined): Paso {
  const { algoritmo, generaciones } = estado.ajustes;
  if (algoritmo !== 'generacional' || generaciones === undefined) return de(estado);
  const tarjeta = tarjetaDe(estado, celdaDelCampo(objeto, campo));
  if (generaciones.barreraDeTarjetas) {
    const pagado = trabajar(estado, 1);
    if (tarjeta === null) return de(pagado);
    const yaLoEstaba = estado.tarjetas[tarjeta] ?? false;
    const tarjetas = estado.tarjetas.map((sucia, numero) => sucia || numero === tarjeta);
    return de({ ...pagado, tarjetas }, { tipo: 'tarjeta-sucia', tarjeta, objeto: objeto.id, yaLoEstaba });
  }
  if (tarjeta === null || destino === undefined || !esJoven(estado, destino.dir)) return de(estado);
  if (estado.tarjetas[tarjeta] === true) return de(estado);
  return de(
    { ...estado, sinTarjetas: true },
    { tipo: 'tarjeta-olvidada', objeto: objeto.id, hacia: destino.id },
  );
}

/** Lo que hace la barrera del marcado, o lo que pasa cuando no la hay. */
function avisar(escrito: Estado, objeto: Objeto, viejo: number | null, destino: Objeto | undefined): Paso {
  const { barrera } = escrito.ajustes;
  if (barrera === 'ninguna') {
    const estado = { ...escrito, sinBarrera: true };
    return destino?.color === 'blanco' && objeto.color === 'negro'
      ? de(estado, { tipo: 'a-ciegas', objeto: objeto.id, hacia: destino.id })
      : de(estado);
  }
  const mirado = barrera === 'insercion' ? (destino?.dir ?? null) : viejo;
  const { estado: pintado, pintados, celdas } = sombrear(escrito, [mirado]);
  // La de borrado tiene que leer antes lo que va a pisar; la de inserción ya tiene el puntero nuevo.
  const estado = trabajar(pintado, celdas + (barrera === 'borrado' ? 1 : 0));
  const [objetivo] = pintados;
  return objetivo === undefined ? de(estado) : de(estado, { tipo: 'barrera', barrera, objeto: objetivo });
}

function apuntar(estado: Estado, { raiz, hacia }: Extract<Instruccion, { tipo: 'apuntar' }>): Paso {
  const dir = hacia === null ? null : (objetoDe(estado, hacia)?.dir ?? null);
  const raices = estado.raices.map((una) => (una.nombre === raiz ? { ...una, dir } : una));
  return de(trabajar({ ...estado, raices }, 1), { tipo: 'apunta', raiz, hacia });
}

function pedirRecoleccion(estado: Estado): Paso {
  if (estado.recolector.fase !== 'reposo') return de(estado, { tipo: 'ya-recolecta' });
  return de(
    { ...estado, recolector: { ...estado.recolector, pedida: true } },
    { tipo: 'pide-recoleccion', porFaltaDeSitio: false, reintenta: false },
  );
}

/** Lee una celda del objeto que se nombra. */
function usar(estado: Estado, id: string): Paso {
  const dir = objetoDe(estado, id)?.dir;
  return dir === undefined
    ? de(estado, { tipo: 'usa-liberado', objeto: id })
    : de(trabajar(estado, 1), { tipo: 'usa', objeto: id, dir });
}

/**
 * Si la instrucción acaba de dejar algo escondido, lo cuenta. Se esconde al escribir un campo y también al
 * soltar una raíz, así que se mira después de cualquier instrucción.
 */
function contarEscondidos(antes: Estado, { estado, sucesos }: Paso): Paso {
  const yaLoEstaban = escondidos(antes);
  const objetos = escondidos(estado).filter((id) => !yaLoEstaban.includes(id));
  if (objetos.length === 0) return { estado, sucesos };
  return de(estado, ...sucesos.filter(({ tipo }) => tipo !== 'a-ciegas'), { tipo: 'esconde', objetos });
}

function ejecutar(
  estado: Estado,
  instruccion: Instruccion,
  propia: boolean,
): { readonly paso: Paso; readonly hecha: boolean } {
  const { paso, hecha } = ejecutarSinMirar(estado, instruccion, propia);
  return { paso: contarEscondidos(estado, paso), hecha };
}

function ejecutarSinMirar(
  estado: Estado,
  instruccion: Instruccion,
  propia: boolean,
): { readonly paso: Paso; readonly hecha: boolean } {
  switch (instruccion.tipo) {
    case 'crear':
      return crear(estado, instruccion, propia);
    case 'enlazar':
      return { paso: enlazar(estado, instruccion), hecha: true };
    case 'apuntar':
      return { paso: apuntar(estado, instruccion), hecha: true };
    case 'usar':
      return { paso: usar(estado, instruccion.objeto), hecha: true };
    case 'recolectar':
      return { paso: pedirRecoleccion(estado), hecha: true };
  }
}

/** El objeto que se nombra y que el recolector ha borrado mientras el programa todavía lo tenía a mano. */
const perdidoEn = (estado: Estado, instruccion: Instruccion): string | undefined =>
  nombrados(instruccion).find((nombre) => estado.liberados.some(({ id, enUso }) => id === nombre && enUso));

/** Ejecuta la siguiente instrucción del programa. */
export function avanzarPrograma(estado: Estado): Paso {
  const { siguiente } = estado.programa;
  const instruccion = estado.ajustes.programa[siguiente];
  const motivo = impedimento(estado);
  if (motivo !== null) return de(estado, { tipo: 'no-procede', motivo });
  if (instruccion === undefined) {
    return de(estado, { tipo: 'no-procede', motivo: { tipo: 'programa-terminado' } });
  }
  const perdido = perdidoEn(estado, instruccion);
  if (perdido !== undefined) {
    return de(detener(estado, { tipo: 'memoria-liberada', objeto: perdido }), {
      tipo: 'usa-liberado',
      objeto: perdido,
    });
  }
  const imposible = motivoDe(estado, instruccion, true);
  if (imposible !== null) {
    return de(detener(estado, { tipo: 'imposible', instruccion: siguiente, motivo: imposible }), {
      tipo: 'instruccion-imposible',
      instruccion,
      motivo: imposible,
    });
  }
  const { paso, hecha } = ejecutar(estado, instruccion, true);
  if (!hecha) return paso;
  const avanzado = con(paso.estado, { siguiente: siguiente + 1 });
  return de(
    avanzado,
    ...paso.sucesos,
    ...(haTerminado(avanzado) ? [{ tipo: 'fin-del-programa' } as const] : []),
  );
}

/** Ejecuta una instrucción escrita por el lector, sin mover el programa de donde está. */
export function ejecutarDelLector(estado: Estado, instruccion: Instruccion): Paso {
  const motivo = impedimento(estado) ?? motivoDe(estado, instruccion, false);
  return motivo === null
    ? ejecutar(estado, instruccion, false).paso
    : de(estado, { tipo: 'no-procede', motivo });
}
