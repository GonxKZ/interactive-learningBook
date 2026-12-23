/**
 * Lo que hace un servidor de Raft con cada mensaje, según la figura 2 del artículo de Ongaro y Ousterhout.
 *
 * Todo lo de aquí es de un solo servidor: recibe algo, cambia él y contesta. No sabe qué hora es ni cómo
 * están los demás. De los plazos, los cables y las máquinas que se apagan se encarga `motor.ts`.
 *
 * Cada regla que protege algo se puede quitar por su nombre, para ver qué se rompe sin ella.
 */

export const GRUPO = ['s1', 's2', 's3', 's4', 's5'] as const;
export type IdServidor = (typeof GRUPO)[number];

/** Las reglas que se pueden quitar. */
export const REGLAS = [
  'un-voto-por-mandato',
  'votar-al-que-esta-al-dia',
  'esperar-a-la-mayoria',
  'rechazar-al-lider-viejo',
  'comprobar-la-anterior',
  'borrar-lo-que-choca',
  'contar-solo-lo-de-su-mandato',
  'guardar-el-voto',
  'guardar-el-registro',
] as const;
export type Regla = (typeof REGLAS)[number];

/** Una orden de un cliente y el mandato en el que un líder la apuntó. */
export interface Entrada {
  readonly mandato: number;
  /** Qué orden es, contando desde cero en el orden en que se pidieron. */
  readonly orden: number;
}

export type Papel = 'seguidor' | 'candidato' | 'lider';

/** Lo que un líder lleva apuntado de cada uno de los demás. */
export interface Cuenta {
  readonly id: IdServidor;
  /** La posición de la próxima entrada que le va a mandar: `nextIndex`. */
  readonly siguiente: number;
  /** Hasta dónde sabe que los dos registros son iguales: `matchIndex`. */
  readonly coincide: number;
}

export interface Servidor {
  readonly id: IdServidor;
  readonly encendido: boolean;
  /** En el disco: el último mandato que ha visto, a quién votó en él y su registro. */
  readonly mandato: number;
  readonly voto: IdServidor | null;
  readonly registro: readonly Entrada[];
  /** En memoria: lo demás se pierde al apagarse. */
  readonly papel: Papel;
  /** Hasta qué posición del registro sabe que está confirmado. */
  readonly confirmado: number;
  /** Las órdenes que ha aplicado, que es lo que se lee en su letrero. */
  readonly letrero: readonly number[];
  /** Quién le ha votado en este mandato, si es candidato. */
  readonly votos: readonly IdServidor[];
  /** Una por cada uno de los demás, si es líder. */
  readonly cuentas: readonly Cuenta[];
  /** A qué hora vence su plazo: el de presentarse o, si es líder, el de mandar otro latido. */
  readonly vence: number;
  /** Cuántos plazos ha sorteado. */
  readonly plazos: number;
}

export type Carga =
  | {
      readonly tipo: 'pide-voto';
      readonly mandato: number;
      readonly ultimaPosicion: number;
      readonly ultimoMandato: number;
    }
  | { readonly tipo: 'voto'; readonly mandato: number; readonly concedido: boolean }
  | {
      readonly tipo: 'entradas';
      readonly mandato: number;
      readonly posicionAnterior: number;
      readonly mandatoAnterior: number;
      /** Vacía, es un latido. */
      readonly entradas: readonly Entrada[];
      readonly confirmado: number;
    }
  | {
      readonly tipo: 'acuse';
      readonly mandato: number;
      readonly aceptadas: boolean;
      /** Si las acepta, hasta dónde coinciden los registros; si no, la posición que no casaba. */
      readonly posicion: number;
    };

/** Un mensaje que un servidor quiere mandar. */
export interface Envio {
  readonly a: IdServidor;
  readonly carga: Carga;
}

export type MotivoDeNegativa = 'mandato-viejo' | 'ya-ha-votado' | 'registro-atrasado';

/** Lo que ha hecho un servidor con un mensaje. */
export type Efecto =
  | { readonly tipo: 'vota'; readonly por: IdServidor }
  | {
      readonly tipo: 'niega-el-voto';
      readonly a: IdServidor;
      readonly motivo: MotivoDeNegativa;
      /** A quién votó en ese mandato, si ese es el motivo. */
      readonly votado: IdServidor | null;
    }
  | {
      readonly tipo: 'cuenta-un-voto';
      readonly de: IdServidor;
      readonly votos: number;
      readonly necesita: number;
      readonly gana: boolean;
    }
  | { readonly tipo: 'recibe-una-negativa'; readonly de: IdServidor }
  | {
      readonly tipo: 'guarda';
      readonly lider: IdServidor;
      /** La posición de la primera entrada del mensaje. */
      readonly desde: number;
      readonly borradas: readonly Entrada[];
      readonly nuevas: readonly Entrada[];
      readonly aplicadas: readonly Entrada[];
    }
  | {
      readonly tipo: 'no-casa';
      readonly lider: IdServidor;
      readonly posicion: number;
      readonly pedido: number;
      /** El mandato de lo que tiene en esa posición; `null` si no tiene nada. */
      readonly tiene: number | null;
    }
  | { readonly tipo: 'rechaza-al-lider-viejo'; readonly lider: IdServidor; readonly mandato: number }
  | {
      readonly tipo: 'sabe-que-coincide';
      readonly con: IdServidor;
      readonly posicion: number;
      readonly avanza: boolean;
      readonly aplicadas: readonly Entrada[];
    }
  | { readonly tipo: 'retrocede'; readonly con: IdServidor; readonly siguiente: number }
  | {
      readonly tipo: 'desoye-el-rechazo';
      readonly con: IdServidor;
      /** Hasta dónde le había dicho ya que coinciden. `null` si es que ya ha retrocedido por otro rechazo. */
      readonly coincide: number | null;
      readonly siguiente: number;
    }
  | { readonly tipo: 'llega-tarde'; readonly de: IdServidor };

export interface Reaccion {
  readonly servidor: Servidor;
  readonly envios: readonly Envio[];
  readonly efecto: Efecto;
  /** Qué era hasta ahora, si ha visto un mandato mayor o si en el suyo hay otro líder. */
  readonly deja: Papel | null;
  /** Si tiene que volver a poner en marcha su plazo. */
  readonly rearma: boolean;
}

export interface Condiciones {
  readonly grupo: readonly IdServidor[];
  readonly quitadas: readonly Regla[];
}

/** Más de la mitad de todos los servidores, también de los que están apagados. */
export const mayoriaDe = (cuantos: number): number => Math.floor(cuantos / 2) + 1;

/** Los votos que hacen falta para ganar y las copias que hacen falta para confirmar. */
export const cuantosHacenFalta = ({ grupo, quitadas }: Condiciones): number =>
  quitadas.includes('esperar-a-la-mayoria') ? Math.floor(grupo.length / 2) : mayoriaDe(grupo.length);

export const ultimaPosicion = ({ registro }: Pick<Servidor, 'registro'>): number => registro.length;
export const mandatoEn = ({ registro }: Pick<Servidor, 'registro'>, posicion: number): number =>
  registro[posicion - 1]?.mandato ?? 0;

/** Si el registro de quien pide el voto está al menos tan al día como el de quien vota (§ 5.4.1). */
const estaAlDia = (
  votante: Servidor,
  { ultimaPosicion: posicion, ultimoMandato }: Extract<Carga, { tipo: 'pide-voto' }>,
): boolean => {
  const suyo = mandatoEn(votante, ultimaPosicion(votante));
  return ultimoMandato === suyo ? posicion >= ultimaPosicion(votante) : ultimoMandato > suyo;
};

/** Aplica lo que acaba de saber que está confirmado. Lo que ya aplicó no se deshace. */
function confirmarHasta(
  servidor: Servidor,
  posicion: number,
): { readonly servidor: Servidor; readonly aplicadas: readonly Entrada[] } {
  if (posicion <= servidor.confirmado) return { servidor, aplicadas: [] };
  const aplicadas = servidor.registro.slice(servidor.confirmado, posicion);
  return {
    servidor: {
      ...servidor,
      confirmado: servidor.confirmado + aplicadas.length,
      letrero: [...servidor.letrero, ...aplicadas.map(({ orden }) => orden)],
    },
    aplicadas,
  };
}

/** Lo que un líder manda a uno de los demás: todo lo que cree que le falta, que puede ser nada. */
export function entradasPara(lider: Servidor, a: IdServidor): Envio | null {
  const cuenta = lider.cuentas.find(({ id }) => id === a);
  if (cuenta === undefined) return null;
  const posicionAnterior = cuenta.siguiente - 1;
  return {
    a,
    carga: {
      tipo: 'entradas',
      mandato: lider.mandato,
      posicionAnterior,
      mandatoAnterior: mandatoEn(lider, posicionAnterior),
      entradas: lider.registro.slice(posicionAnterior),
      confirmado: lider.confirmado,
    },
  };
}

export const entradasParaTodos = (lider: Servidor): readonly Envio[] =>
  lider.cuentas.flatMap(({ id }) => entradasPara(lider, id) ?? []);

const comoSeguidor = (servidor: Servidor): Servidor => ({
  ...servidor,
  papel: 'seguidor',
  votos: [],
  cuentas: [],
});

const conMandato = (servidor: Servidor, mandato: number): Servidor => ({
  ...comoSeguidor(servidor),
  mandato,
  voto: null,
});

const comoLider = (servidor: Servidor, { grupo }: Condiciones): Servidor => ({
  ...servidor,
  papel: 'lider',
  votos: [],
  cuentas: grupo
    .filter((id) => id !== servidor.id)
    .map((id) => ({ id, siguiente: ultimaPosicion(servidor) + 1, coincide: 0 })),
});

/** El plazo ha vencido: sube el mandato, se vota y pide el voto a todos los demás (§ 5.2). */
export function presentarse(
  servidor: Servidor,
  condiciones: Condiciones,
): { readonly servidor: Servidor; readonly envios: readonly Envio[]; readonly gana: boolean } {
  const candidato: Servidor = {
    ...comoSeguidor(servidor),
    papel: 'candidato',
    mandato: servidor.mandato + 1,
    voto: servidor.id,
    votos: [servidor.id],
  };
  // Con un grupo de uno, o sin la regla de la mayoría, su propio voto ya le basta.
  if (candidato.votos.length >= cuantosHacenFalta(condiciones)) {
    return { servidor: comoLider(candidato, condiciones), envios: [], gana: true };
  }
  const posicion = ultimaPosicion(candidato);
  const carga: Carga = {
    tipo: 'pide-voto',
    mandato: candidato.mandato,
    ultimaPosicion: posicion,
    ultimoMandato: mandatoEn(candidato, posicion),
  };
  return {
    servidor: candidato,
    envios: condiciones.grupo.filter((id) => id !== servidor.id).map((a) => ({ a, carga })),
    gana: false,
  };
}

/** La posición más alta que tiene la mayoría y que este líder puede dar por confirmada (§ 5.3 y § 5.4.2). */
function posicionConfirmable(lider: Servidor, condiciones: Condiciones): number {
  const necesita = cuantosHacenFalta(condiciones);
  for (let posicion = ultimaPosicion(lider); posicion > lider.confirmado; posicion -= 1) {
    const laTienen = 1 + lider.cuentas.filter(({ coincide }) => coincide >= posicion).length;
    const esSuya =
      mandatoEn(lider, posicion) === lider.mandato ||
      condiciones.quitadas.includes('contar-solo-lo-de-su-mandato');
    if (laTienen >= necesita && esSuya) return posicion;
  }
  return lider.confirmado;
}

/** Un cliente le pide algo al líder: lo apunta en su registro. */
export function apuntar(
  lider: Servidor,
  orden: number,
  condiciones: Condiciones,
): { readonly servidor: Servidor; readonly aplicadas: readonly Entrada[] } {
  const con: Servidor = {
    ...lider,
    registro: [...lider.registro, { mandato: lider.mandato, orden }],
  };
  return confirmarHasta(con, posicionConfirmable(con, condiciones));
}

type Atendido = Omit<Reaccion, 'deja'>;

function atenderPeticionDeVoto(
  servidor: Servidor,
  de: IdServidor,
  carga: Extract<Carga, { tipo: 'pide-voto' }>,
  { quitadas }: Condiciones,
): Atendido {
  const negar = (motivo: MotivoDeNegativa): Atendido => ({
    servidor,
    envios: [{ a: de, carga: { tipo: 'voto', mandato: servidor.mandato, concedido: false } }],
    efecto: {
      tipo: 'niega-el-voto',
      a: de,
      motivo,
      votado: motivo === 'ya-ha-votado' ? servidor.voto : null,
    },
    rearma: false,
  });
  if (carga.mandato < servidor.mandato) return negar('mandato-viejo');
  const libre = servidor.voto === null || servidor.voto === de;
  if (!libre && !quitadas.includes('un-voto-por-mandato')) return negar('ya-ha-votado');
  if (!estaAlDia(servidor, carga) && !quitadas.includes('votar-al-que-esta-al-dia')) {
    return negar('registro-atrasado');
  }
  return {
    servidor: { ...servidor, voto: de },
    envios: [{ a: de, carga: { tipo: 'voto', mandato: servidor.mandato, concedido: true } }],
    efecto: { tipo: 'vota', por: de },
    rearma: true,
  };
}

function atenderVoto(
  servidor: Servidor,
  de: IdServidor,
  { mandato, concedido }: Extract<Carga, { tipo: 'voto' }>,
  condiciones: Condiciones,
): Atendido {
  const nada = { servidor, envios: [], rearma: false } as const;
  if (servidor.papel !== 'candidato' || mandato !== servidor.mandato || servidor.votos.includes(de)) {
    return { ...nada, efecto: { tipo: 'llega-tarde', de } };
  }
  if (!concedido) return { ...nada, efecto: { tipo: 'recibe-una-negativa', de } };
  const votos = [...servidor.votos, de].toSorted();
  const necesita = cuantosHacenFalta(condiciones);
  const gana = votos.length >= necesita;
  const con: Servidor = { ...servidor, votos };
  return {
    servidor: gana ? comoLider(con, condiciones) : con,
    envios: [],
    efecto: { tipo: 'cuenta-un-voto', de, votos: votos.length, necesita, gana },
    rearma: false,
  };
}

/** Los pasos 3 y 4 de la figura 2: borra desde la primera que choca y añade las que faltan. */
function guardar(
  { registro }: Servidor,
  posicionAnterior: number,
  entradas: readonly Entrada[],
  quitadas: readonly Regla[],
): {
  readonly registro: readonly Entrada[];
  readonly borradas: readonly Entrada[];
  readonly nuevas: readonly Entrada[];
} {
  // Si se quita la comprobación, puede haber un hueco: lo que llega se escribe a continuación de lo que hay.
  const base = Math.min(posicionAnterior, registro.length);
  const primera = entradas.findIndex(({ mandato }, orden) => registro[base + orden]?.mandato !== mandato);
  if (primera === -1) return { registro, borradas: [], nuevas: [] };
  const choca = base + primera < registro.length;
  if (choca && quitadas.includes('borrar-lo-que-choca')) {
    // Las que ya ocupan el sitio se quedan, y solo se añade lo que cabe detrás.
    const nuevas = entradas.slice(registro.length - base);
    return { registro: [...registro, ...nuevas], borradas: [], nuevas };
  }
  const nuevas = entradas.slice(primera);
  return {
    registro: [...registro.slice(0, base + primera), ...nuevas],
    borradas: registro.slice(base + primera),
    nuevas,
  };
}

function atenderEntradas(
  servidor: Servidor,
  de: IdServidor,
  carga: Extract<Carga, { tipo: 'entradas' }>,
  { quitadas }: Condiciones,
): Atendido {
  const { mandato } = servidor;
  if (carga.mandato < mandato && !quitadas.includes('rechazar-al-lider-viejo')) {
    return {
      servidor,
      envios: [
        { a: de, carga: { tipo: 'acuse', mandato, aceptadas: false, posicion: carga.posicionAnterior } },
      ],
      efecto: { tipo: 'rechaza-al-lider-viejo', lider: de, mandato: carga.mandato },
      rearma: false,
    };
  }
  // Un candidato que recibe entradas de su mandato reconoce al que ha ganado.
  const seguidor = servidor.papel === 'seguidor' ? servidor : comoSeguidor(servidor);
  const { posicionAnterior, mandatoAnterior, entradas } = carga;
  const casa =
    posicionAnterior <= ultimaPosicion(seguidor) && mandatoEn(seguidor, posicionAnterior) === mandatoAnterior;
  if (!casa && !quitadas.includes('comprobar-la-anterior')) {
    return {
      servidor: seguidor,
      envios: [{ a: de, carga: { tipo: 'acuse', mandato, aceptadas: false, posicion: posicionAnterior } }],
      efecto: {
        tipo: 'no-casa',
        lider: de,
        posicion: posicionAnterior,
        pedido: mandatoAnterior,
        tiene: seguidor.registro[posicionAnterior - 1]?.mandato ?? null,
      },
      rearma: true,
    };
  }
  const { registro, borradas, nuevas } = guardar(seguidor, posicionAnterior, entradas, quitadas);
  const ultimaNueva = posicionAnterior + entradas.length;
  const con: Servidor = registro === seguidor.registro ? seguidor : { ...seguidor, registro };
  const confirmacion = confirmarHasta(con, Math.min(carga.confirmado, ultimaNueva));
  return {
    servidor: confirmacion.servidor,
    envios: [{ a: de, carga: { tipo: 'acuse', mandato, aceptadas: true, posicion: ultimaNueva } }],
    efecto: {
      tipo: 'guarda',
      lider: de,
      desde: posicionAnterior + 1,
      borradas,
      nuevas,
      aplicadas: confirmacion.aplicadas,
    },
    rearma: true,
  };
}

function atenderAcuse(
  servidor: Servidor,
  de: IdServidor,
  { mandato, aceptadas, posicion }: Extract<Carga, { tipo: 'acuse' }>,
  condiciones: Condiciones,
): Atendido {
  const cuenta = servidor.cuentas.find(({ id }) => id === de);
  if (cuenta === undefined || mandato !== servidor.mandato) {
    return { servidor, envios: [], efecto: { tipo: 'llega-tarde', de }, rearma: false };
  }
  const conCuenta = (nueva: Cuenta): Servidor => ({
    ...servidor,
    cuentas: servidor.cuentas.map((una) => (una.id === de ? nueva : una)),
  });
  if (!aceptadas) {
    const siguiente = Math.max(cuenta.coincide + 1, Math.min(cuenta.siguiente, posicion));
    if (siguiente === cuenta.siguiente) {
      // Un rechazo repetido o que llega tarde no hace retroceder lo que ya se sabe que coincide. Tampoco el de
      // quien ha perdido su disco: el líder no puede distinguirlos.
      const coincide = posicion <= cuenta.coincide ? cuenta.coincide : null;
      return {
        servidor,
        envios: [],
        efecto: { tipo: 'desoye-el-rechazo', con: de, coincide, siguiente },
        rearma: false,
      };
    }
    const con = conCuenta({ ...cuenta, siguiente });
    const otraVez = entradasPara(con, de);
    return {
      servidor: con,
      envios: otraVez === null ? [] : [otraVez],
      efecto: { tipo: 'retrocede', con: de, siguiente },
      rearma: false,
    };
  }
  const coincide = Math.max(cuenta.coincide, posicion);
  const siguiente = Math.max(cuenta.siguiente, coincide + 1);
  const avanza = coincide > cuenta.coincide;
  const con =
    avanza || siguiente !== cuenta.siguiente ? conCuenta({ id: de, siguiente, coincide }) : servidor;
  const { servidor: confirmado, aplicadas } = confirmarHasta(con, posicionConfirmable(con, condiciones));
  return {
    servidor: confirmado,
    envios: [],
    efecto: { tipo: 'sabe-que-coincide', con: de, posicion: coincide, avanza, aplicadas },
    rearma: false,
  };
}

function atenderSegunElTipo(
  servidor: Servidor,
  de: IdServidor,
  carga: Carga,
  condiciones: Condiciones,
): Atendido {
  switch (carga.tipo) {
    case 'pide-voto':
      return atenderPeticionDeVoto(servidor, de, carga, condiciones);
    case 'voto':
      return atenderVoto(servidor, de, carga, condiciones);
    case 'entradas':
      return atenderEntradas(servidor, de, carga, condiciones);
    case 'acuse':
      return atenderAcuse(servidor, de, carga, condiciones);
  }
}

/** Un servidor encendido recibe un mensaje de otro. */
export function atender(
  servidor: Servidor,
  de: IdServidor,
  carga: Carga,
  condiciones: Condiciones,
): Reaccion {
  // «Si una petición o una respuesta trae un mandato T mayor que el suyo, pone el suyo a T y pasa a seguidor.»
  if (carga.mandato <= servidor.mandato) {
    const atendido = atenderSegunElTipo(servidor, de, carga, condiciones);
    const seRetira = servidor.papel !== 'seguidor' && atendido.servidor.papel === 'seguidor';
    return { ...atendido, deja: seRetira ? servidor.papel : null };
  }
  const alDia = conMandato(servidor, carga.mandato);
  const atendido = atenderSegunElTipo(alDia, de, carga, condiciones);
  return { ...atendido, deja: servidor.papel, rearma: atendido.rearma || servidor.papel === 'lider' };
}

/** Lo que queda de un servidor cuando se apaga: lo que tiene en el disco. */
export function apagar(servidor: Servidor, vence: number): Servidor {
  return { ...comoSeguidor(servidor), encendido: false, confirmado: 0, letrero: [], vence };
}

/** Vuelve a arrancar con lo que lea del disco, que puede ser nada. */
export function encender(servidor: Servidor, discoVacio: boolean, { quitadas }: Condiciones): Servidor {
  const sinVoto = discoVacio || quitadas.includes('guardar-el-voto');
  const sinRegistro = discoVacio || quitadas.includes('guardar-el-registro');
  return {
    ...servidor,
    encendido: true,
    ...(sinVoto ? { mandato: 0, voto: null } : {}),
    ...(sinRegistro ? { registro: [] } : {}),
  };
}

export function servidorNuevo(id: IdServidor, vence: number): Servidor {
  return {
    id,
    encendido: true,
    mandato: 0,
    voto: null,
    registro: [],
    papel: 'seguidor',
    confirmado: 0,
    letrero: [],
    votos: [],
    cuentas: [],
    vence,
    plazos: 0,
  };
}

/** Pone a un servidor al frente de su mandato, como si acabara de ganar las elecciones. */
export const nombrarLider = (servidor: Servidor, condiciones: Condiciones): Servidor =>
  comoLider(servidor, condiciones);
