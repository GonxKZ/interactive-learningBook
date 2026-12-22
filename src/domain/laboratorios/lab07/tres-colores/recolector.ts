/**
 * El recolector, paso a paso. Cada paso mira un objeto, una raíz o una tarjeta, y cuesta tantas unidades
 * de trabajo como celdas lee o escribe.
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
  estaEn,
  finDe,
  huecosDe,
  largo,
  mitad,
  objetoEn,
  porDireccion,
  reenvioEn,
  superviviente,
  tarjetaDe,
  zona,
} from './monton.ts';
import type { Color, Estado, Fase, Objeto, Recolector, Suceso } from './tipos.ts';

type Paso = Transicion<Estado, Suceso>;

const de = (estado: Estado, ...sucesos: readonly Suceso[]): Paso => ({ estado, sucesos });

export const momento = ({ trabajo }: Estado): number => trabajo.programa + trabajo.recolector;

const trabajar = (estado: Estado, celdas: number): Estado => ({
  ...estado,
  trabajo: { ...estado.trabajo, recolector: estado.trabajo.recolector + celdas },
});

const con = (estado: Estado, cambios: Partial<Recolector>): Estado => ({
  ...estado,
  recolector: { ...estado.recolector, ...cambios },
});

/** El programa deja de avanzar. Si ya estaba parado, la pausa sigue siendo la misma. */
export const pausar = (estado: Estado): Estado =>
  estado.pausaDesde === null ? { ...estado, pausaDesde: momento(estado) } : estado;

const reanudar = (estado: Estado): Estado =>
  estado.pausaDesde === null
    ? estado
    : {
        ...estado,
        pausas: [...estado.pausas, { desde: estado.pausaDesde, hasta: momento(estado) }],
        pausaDesde: null,
      };

const pintar = (objetos: readonly Objeto[], ids: readonly string[], color: Color): readonly Objeto[] =>
  cambiar(objetos, ids, (objeto) => ({ ...objeto, color }));

const blanquear = (objetos: readonly Objeto[]): readonly Objeto[] =>
  objetos.map((objeto) => (objeto.color === 'blanco' ? objeto : { ...objeto, color: 'blanco' }));

/**
 * Pinta de gris los blancos de una lista de direcciones y los pone a la cola. En `celdas` va lo que cuesta:
 * leer el color de cada uno y escribirlo si cambia.
 */
export function sombrear(
  estado: Estado,
  direcciones: readonly (number | null)[],
): { readonly estado: Estado; readonly pintados: readonly string[]; readonly celdas: number } {
  const pintados = [
    ...new Set(
      direcciones.flatMap((dir) => {
        const objeto = objetoEn(estado, dir);
        return objeto?.color === 'blanco' ? [objeto.id] : [];
      }),
    ),
  ];
  const mirados = direcciones.filter((dir) => objetoEn(estado, dir) !== undefined).length;
  if (pintados.length === 0) return { estado, pintados, celdas: mirados };
  return {
    estado: con(
      { ...estado, objetos: pintar(estado.objetos, pintados, 'gris') },
      { grises: [...estado.recolector.grises, ...pintados] },
    ),
    pintados,
    celdas: mirados + pintados.length,
  };
}

const empezarFase = (estado: Estado, fase: Fase): Estado => con(estado, { fase, cursor: 0 });

function terminar(estado: Estado, sucesos: readonly Suceso[]): Paso {
  const { ciclos } = estado.recolector;
  const ciclo = ciclos + 1;
  const suyos = estado.liberados.filter((liberado) => liberado.ciclo === ciclo);
  const huboPerdidas = estado.liberados.some(({ enUso }) => enUso);
  const quieto = con(
    { ...estado, objetos: blanquear(estado.objetos), sinBarrera: estado.sinBarrera && huboPerdidas },
    { fase: 'reposo', grises: [], escondidos: [], cursor: 0, escaneo: 0, libre: 0, ciclos: ciclo },
  );
  return de(reanudar(quieto), ...sucesos, {
    tipo: 'termina',
    ciclo,
    liberados: suyos.length,
    celdas: suyos.reduce((suma, { tamano }) => suma + tamano, 0),
  });
}

/** Ya no quedan grises con el programa parado: lo que sigue blanco es basura. */
function cerrarMarcado(estado: Estado, sucesos: readonly Suceso[]): Paso {
  const enUso = escondidos(estado);
  const blancos = estado.objetos.filter(({ color }) => color === 'blanco').map(({ id }) => id);
  const compacta = estado.ajustes.algoritmo === 'marcar-y-compactar';
  const cerrado = con(empezarFase(estado, compacta ? 'compactar-destinos' : 'barrido'), {
    escondidos: enUso,
    libre: 0,
  });
  return asentar(cerrado, [...sucesos, { tipo: 'fin-del-marcado', blancos, enUso }]);
}

const objetoDesde = ({ objetos, recolector }: Estado): Objeto | undefined =>
  objetos.find(({ dir }) => dir >= recolector.cursor);

const conPunteros = (objeto: Objeto): boolean => objeto.campos.some((campo) => campo !== null);

const siguienteTarjetaSucia = ({ tarjetas, recolector }: Estado): number =>
  tarjetas.findIndex((sucia, numero) => sucia && numero >= recolector.cursor);

/** Si a la fase en curso ya no le queda nada que mirar, pasa a la siguiente. */
function asentar(estado: Estado, sucesos: readonly Suceso[]): Paso {
  const { recolector, raices, ajustes } = estado;
  switch (recolector.fase) {
    case 'marcado':
      if (recolector.grises.length > 0 || esConcurrente(ajustes)) return de(estado, ...sucesos);
      return cerrarMarcado(estado, sucesos);
    case 'remate':
      if (recolector.grises.length > 0) return de(estado, ...sucesos);
      return cerrarMarcado(estado, sucesos);
    case 'barrido':
    case 'compactar-mover':
      return objetoDesde(estado) === undefined ? terminar(estado, sucesos) : de(estado, ...sucesos);
    case 'compactar-destinos':
      return de(
        objetoDesde(estado) === undefined ? empezarFase(estado, 'compactar-raices') : estado,
        ...sucesos,
      );
    case 'compactar-punteros': {
      const quedan = estado.objetos.some((objeto) => objeto.dir >= recolector.cursor && conPunteros(objeto));
      return quedan ? de(estado, ...sucesos) : asentar(empezarFase(estado, 'compactar-mover'), sucesos);
    }
    case 'copiar-raices':
      return de(
        recolector.cursor >= raices.length ? empezarFase(estado, 'copiar-escaneo') : estado,
        ...sucesos,
      );
    case 'joven-raices':
      return recolector.cursor >= raices.length
        ? asentar(empezarFase(estado, 'joven-tarjetas'), sucesos)
        : de(estado, ...sucesos);
    case 'joven-tarjetas':
      return de(
        siguienteTarjetaSucia(estado) === -1 ? empezarFase(estado, 'joven-escaneo') : estado,
        ...sucesos,
      );
    case 'reposo':
    case 'compactar-raices':
    case 'copiar-escaneo':
    case 'joven-escaneo':
      return de(estado, ...sucesos);
  }
}

// ---------------------------------------------------------------------------------------- Marcar

function empezarAMarcar(estado: Estado, empieza: Suceso): Paso {
  const {
    estado: pintado,
    pintados,
    celdas,
  } = sombrear(
    empezarFase(estado, 'marcado'),
    estado.raices.map(({ dir }) => dir),
  );
  const trabajado = trabajar(pintado, estado.raices.length + celdas);
  const seguido =
    esConcurrente(estado.ajustes) && estado.programa.espera === null ? reanudar(trabajado) : trabajado;
  return asentar(seguido, [empieza, { tipo: 'pinta-raices', pintados }]);
}

function escanear(estado: Estado): Paso {
  const [id, ...grises] = estado.recolector.grises;
  const objeto = estado.objetos.find((uno) => uno.id === id);
  if (objeto === undefined) return repasar(estado);
  const negro = con({ ...estado, objetos: pintar(estado.objetos, [objeto.id], 'negro') }, { grises });
  const { estado: pintado, pintados, celdas } = sombrear(negro, objeto.campos);
  // Lee la cabecera y los campos, mira el color de los hijos y escribe el suyo.
  return asentar(trabajar(pintado, 2 + objeto.campos.length + celdas), [
    { tipo: 'escanea', objeto: objeto.id, pintados },
  ]);
}

/**
 * El programa se para y el recolector mira qué le falta. Con la barrera de borrado basta con la cola: las
 * raíces se fotografiaron al empezar y lo que ha nacido después ya es negro. Con la de inserción hay que
 * volver a leer las raíces, porque escribir en una variable local no avisa a nadie.
 */
function repasar(estado: Estado): Paso {
  const parado = con(pausar(estado), { fase: 'remate' });
  if (estado.ajustes.barrera === 'borrado') return asentar(parado, [{ tipo: 'remata' }]);
  const {
    estado: pintado,
    pintados,
    celdas,
  } = sombrear(
    parado,
    estado.raices.map(({ dir }) => dir),
  );
  return asentar(trabajar(pintado, estado.raices.length + celdas), [{ tipo: 'repasa-raices', pintados }]);
}

// --------------------------------------------------------------------------- Barrer y compactar

const liberar = (estado: Estado, objetos: readonly Objeto[], enUso: ReadonlySet<string>): Estado => ({
  ...estado,
  objetos: estado.objetos.filter((objeto) => !objetos.includes(objeto)),
  liberados: [
    ...estado.liberados,
    ...objetos.map(({ id, dir, tamano }) => ({
      id,
      dir,
      tamano,
      ciclo: estado.recolector.ciclos + 1,
      enUso: enUso.has(id),
    })),
  ],
});

const sucesoDeLiberar = ({ id, dir, tamano }: Objeto, enUso: boolean): Suceso => ({
  tipo: 'libera',
  objeto: id,
  dir,
  tamano,
  enUso,
});

/** Lee la cabecera y escribe en ella: el color blanco si el objeto se queda, o que ahí empieza un hueco. */
function barrer(estado: Estado, objeto: Objeto): Paso {
  const visto = con(trabajar(estado, 2), { cursor: finDe(objeto) });
  if (objeto.color !== 'blanco') {
    return asentar({ ...visto, objetos: pintar(visto.objetos, [objeto.id], 'blanco') }, [
      { tipo: 'blanquea', objeto: objeto.id },
    ]);
  }
  const enUso = new Set(estado.recolector.escondidos);
  return asentar(liberar(visto, [objeto], enUso), [sucesoDeLiberar(objeto, enUso.has(objeto.id))]);
}

function darDestino(estado: Estado, objeto: Objeto): Paso {
  const { libre, escondidos: perdidos } = estado.recolector;
  const visto = con(trabajar(estado, 1), { cursor: finDe(objeto) });
  if (objeto.color === 'blanco') {
    const enUso = new Set(perdidos);
    return asentar(liberar(visto, [objeto], enUso), [sucesoDeLiberar(objeto, enUso.has(objeto.id))]);
  }
  return asentar(
    con(
      {
        ...trabajar(visto, 1),
        objetos: cambiar(visto.objetos, [objeto.id], (uno) => ({ ...uno, destino: libre })),
      },
      { libre: libre + objeto.tamano },
    ),
    [{ tipo: 'destino', objeto: objeto.id, desde: objeto.dir, hacia: libre }],
  );
}

/** El sitio al que se mudará lo que hay en una dirección; la misma si allí no queda nada. */
const mudanza = (estado: Estado, dir: number | null): number | null => objetoEn(estado, dir)?.destino ?? dir;

const cuantosApuntan = (direcciones: readonly (number | null)[]): number =>
  direcciones.filter((dir) => dir !== null).length;

function corregirRaices(estado: Estado): Paso {
  const raices = estado.raices.map((raiz) => ({ ...raiz, dir: mudanza(estado, raiz.dir) }));
  const cambiadas = raices.flatMap(({ nombre, dir }, lugar) =>
    dir === estado.raices[lugar]?.dir ? [] : [nombre],
  );
  // Lee cada raíz, lee en su objeto a dónde irá y escribe las que cambian.
  const apuntan = cuantosApuntan(raices.map(({ dir }) => dir));
  const corregido = trabajar({ ...estado, raices }, raices.length + apuntan + cambiadas.length);
  return asentar(empezarFase(corregido, 'compactar-punteros'), [
    { tipo: 'corrige-raices', raices: cambiadas, apuntan: apuntan > 0 },
  ]);
}

function corregirPunteros(estado: Estado, objeto: Objeto): Paso {
  const campos = objeto.campos.map((dir) => mudanza(estado, dir));
  const cambiados = campos.flatMap((dir, campo) => (dir === objeto.campos[campo] ? [] : [campo]));
  const corregido = {
    ...estado,
    objetos: cambiar(estado.objetos, [objeto.id], (uno) => ({ ...uno, campos })),
  };
  const celdas = 1 + campos.length + cuantosApuntan(campos) + cambiados.length;
  return asentar(con(trabajar(corregido, celdas), { cursor: finDe(objeto) }), [
    { tipo: 'corrige', objeto: objeto.id, campos: cambiados },
  ]);
}

function mover(estado: Estado, objeto: Objeto): Paso {
  const hacia = objeto.destino ?? objeto.dir;
  const seMueve = hacia !== objeto.dir;
  const movido = {
    ...estado,
    objetos: cambiar(estado.objetos, [objeto.id], (uno) => ({
      ...uno,
      dir: hacia,
      destino: null,
      color: 'blanco',
    })),
  };
  // Mudarse es leer y escribir cada celda. Quien se queda solo pierde el color.
  return asentar(con(trabajar(movido, seMueve ? 2 * objeto.tamano : 2), { cursor: finDe(objeto) }), [
    seMueve
      ? { tipo: 'mueve', objeto: objeto.id, desde: objeto.dir, hacia }
      : { tipo: 'se-queda', objeto: objeto.id, dir: hacia },
  ]);
}

// ---------------------------------------------------------------------------------------- Copiar

type Destino = Extract<Suceso, { tipo: 'copia' }>['destino'];

/** Dónde va la copia de un objeto. Uno joven que ya ha cumplido, o que no cabe, pasa a la generación vieja. */
function sitioDeLaCopia(estado: Estado, objeto: Objeto): { readonly destino: Destino; readonly dir: number } {
  const { algoritmo, generaciones } = estado.ajustes;
  if (algoritmo !== 'generacional' || generaciones === undefined) {
    return { destino: 'otra-mitad', dir: estado.recolector.libre };
  }
  const cumple = objeto.edad + 1 >= generaciones.umbral;
  const joven = cumple ? null : buscarSitio(estado, superviviente(estado, true), objeto.tamano);
  if (joven !== null) return { destino: 'superviviente', dir: joven };
  const vieja = zona(estado.ajustes, 'vieja');
  // Al empezar se comprobó que en la generación vieja cabe todo lo joven: el sitio existe.
  return { destino: 'vieja', dir: buscarSitio(estado, vieja, objeto.tamano) ?? vieja.desde };
}

function copiar(
  estado: Estado,
  objeto: Objeto,
): { readonly estado: Estado; readonly suceso: Suceso; readonly dir: number } {
  const { destino, dir } = sitioDeLaCopia(estado, objeto);
  const { id, tamano } = objeto;
  const edad = destino === 'otra-mitad' ? objeto.edad : objeto.edad + 1;
  const copiado: Objeto = { ...objeto, dir, edad, color: 'gris' };
  const despues = con(
    trabajar(
      {
        ...estado,
        objetos: porDireccion([...estado.objetos.filter((uno) => uno !== objeto), copiado]),
        reenvios: [...estado.reenvios, { id, dir: objeto.dir, tamano, hacia: dir }],
      },
      // Leer y escribir cada celda, y dejar en el sitio viejo la dirección nueva.
      2 * tamano + 1,
    ),
    {
      grises: [...estado.recolector.grises, id],
      ...(destino === 'otra-mitad' ? { libre: dir + tamano } : {}),
    },
  );
  return {
    estado: despues,
    dir,
    suceso: { tipo: 'copia', objeto: id, desde: objeto.dir, hacia: dir, destino, edad },
  };
}

/** Si una celda está en el espacio que esta recolección va a vaciar. */
function esDeOrigen(estado: Estado, celda: number): boolean {
  if (estado.ajustes.algoritmo === 'copiar') return estaEn(mitad(estado), celda);
  return esJoven(estado, celda) && !estaEn(superviviente(estado, true), celda);
}

/** Pone a salvo aquello a lo que apunta un puntero y devuelve el puntero corregido. */
function salvar(
  estado: Estado,
  dir: number | null,
): { readonly estado: Estado; readonly dir: number | null; readonly sucesos: readonly Suceso[] } {
  if (dir === null || !esDeOrigen(estado, dir)) return { estado, dir, sucesos: [] };
  const reenvio = reenvioEn(estado, dir);
  if (reenvio !== undefined) {
    return {
      estado: trabajar(estado, 1),
      dir: reenvio.hacia,
      sucesos: [{ tipo: 'reenvia', objeto: reenvio.id, hacia: reenvio.hacia }],
    };
  }
  const objeto = objetoEn(estado, dir);
  if (objeto === undefined) return { estado, dir, sucesos: [] };
  const copia = copiar(estado, objeto);
  return { estado: copia.estado, dir: copia.dir, sucesos: [copia.suceso] };
}

/** Salva, uno a uno, los campos elegidos de un objeto y deja en él los punteros corregidos. */
function salvarCampos(
  estado: Estado,
  { id, campos }: Objeto,
  elegido: (campo: number) => boolean = () => true,
): Paso {
  let actual = estado;
  const sucesos: Suceso[] = [];
  const corregidos = campos.map((dir, campo) => {
    if (!elegido(campo)) return dir;
    const salvado = salvar(actual, dir);
    actual = salvado.estado;
    sucesos.push(...salvado.sucesos);
    return salvado.dir;
  });
  const cambiados = corregidos.filter((dir, campo) => dir !== campos[campo]).length;
  const objetos = cambiar(actual.objetos, [id], (uno) => ({ ...uno, campos: corregidos }));
  return de(trabajar({ ...actual, objetos }, cambiados), ...sucesos);
}

function salvarRaiz(estado: Estado): Paso {
  const { cursor } = estado.recolector;
  const raiz = estado.raices[cursor];
  if (raiz === undefined) return asentar(estado, []);
  const { estado: salvado, dir, sucesos } = salvar(trabajar(estado, 1), raiz.dir);
  const quien = objetoEn(estado, raiz.dir);
  const [primero] = sucesos;
  const nada: Suceso =
    quien === undefined
      ? { tipo: 'raiz-vacia', raiz: raiz.nombre }
      : { tipo: 'raiz-vieja', raiz: raiz.nombre, objeto: quien.id };
  return asentar(
    con(
      {
        ...trabajar(salvado, dir === raiz.dir ? 0 : 1),
        raices: salvado.raices.map((una) => (una === raiz ? { ...una, dir } : una)),
      },
      { cursor: cursor + 1 },
    ),
    primero === undefined ? [nada] : sucesos,
  );
}

/** Escanea la siguiente copia y copia aquello a lo que apunta. */
function escanearCopia(estado: Estado, objeto: Objeto): Paso {
  const { estado: salvado, sucesos } = salvarCampos(estado, objeto);
  const negro = con(
    trabajar(
      { ...salvado, objetos: pintar(salvado.objetos, [objeto.id], 'negro') },
      1 + objeto.campos.length,
    ),
    {
      grises: salvado.recolector.grises.slice(1),
      ...(estado.ajustes.algoritmo === 'copiar' ? { escaneo: finDe(objeto) } : {}),
    },
  );
  const { escaneo, libre } = negro.recolector;
  return de(ensuciarPorPromocion(negro, objeto.id), ...sucesos, {
    tipo: 'escanea-copia',
    objeto: objeto.id,
    escaneo,
    libre,
  });
}

/** Un objeto que ha pasado a la generación vieja y apunta a uno joven también deja sucia su tarjeta. */
function ensuciarPorPromocion(estado: Estado, id: string): Estado {
  const objeto = estado.objetos.find((uno) => uno.id === id);
  if (objeto === undefined) return estado;
  const suyas = objeto.campos.flatMap((dir, campo) => {
    const tarjeta = tarjetaDe(estado, celdaDelCampo(objeto, campo));
    return tarjeta !== null && dir !== null && esJoven(estado, dir) ? [tarjeta] : [];
  });
  const tarjetas = estado.tarjetas.map((sucia, numero) => sucia || suyas.includes(numero));
  return trabajar({ ...estado, tarjetas }, new Set(suyas).size);
}

/** Repasa los campos que caen en una tarjeta sucia: son los punteros de viejo a joven que hay que seguir. */
function repasarTarjeta(estado: Estado, tarjeta: number): Paso {
  const enLaTarjeta = (objeto: Objeto, campo: number): boolean =>
    tarjetaDe(estado, celdaDelCampo(objeto, campo)) === tarjeta;
  const duenos = estado.objetos.filter(({ campos, ...resto }) =>
    campos.some((_, campo) => enLaTarjeta({ campos, ...resto }, campo)),
  );
  let actual = estado;
  const sucesos: Suceso[] = [];
  let leidas = 1;
  for (const dueno of duenos) {
    const paso = salvarCampos(actual, dueno, (campo) => enLaTarjeta(dueno, campo));
    actual = paso.estado;
    sucesos.push(...paso.sucesos);
    leidas += dueno.campos.filter((_, campo) => enLaTarjeta(dueno, campo)).length;
  }
  const sigueSucia = actual.objetos.some((objeto) =>
    objeto.campos.some((dir, campo) => enLaTarjeta(objeto, campo) && dir !== null && esJoven(actual, dir)),
  );
  const repasada = con(
    trabajar(
      {
        ...actual,
        tarjetas: actual.tarjetas.map((sucia, numero) => (numero === tarjeta ? sigueSucia : sucia)),
      },
      sigueSucia ? leidas : leidas + 1,
    ),
    { cursor: tarjeta + 1 },
  );
  return asentar(repasada, [...sucesos, { tipo: 'tarjeta', tarjeta, sigueSucia }]);
}

/** Lo que queda en el espacio de origen no lo ha salvado nadie. Se vacía de una vez, sin tocar ni una celda. */
function vaciar(estado: Estado): Paso {
  const vivos = alcanzables(estado);
  const perdidos = estado.objetos.filter(({ dir }) => esDeOrigen(estado, dir));
  const enUso = perdidos.filter(({ id }) => vivos.has(id)).map(({ id }) => id);
  const joven = estado.ajustes.algoritmo === 'generacional';
  const vaciado: Estado = {
    ...liberar(estado, perdidos, vivos),
    reenvios: [],
    ...(joven
      ? { supervivientes: estado.supervivientes === 0 ? 1 : 0 }
      : { enLaMitadBaja: !estado.enLaMitadBaja }),
  };
  return terminar(vaciado, [
    {
      tipo: 'vacia',
      joven,
      liberados: perdidos.map(({ id }) => id),
      enUso,
      celdas: perdidos.reduce((suma, { tamano }) => suma + tamano, 0),
    },
  ]);
}

// ------------------------------------------------------------------------------------- El ciclo

function empezar(quieto: Estado): Paso {
  const { ajustes, objetos } = quieto;
  const estado = pausar(
    con(quieto, {
      pedida: false,

      grises: [],
      escondidos: [],
      cursor: 0,
    }),
  );
  const empieza: Suceso = {
    tipo: 'empieza',
    ciclo: estado.recolector.ciclos + 1,
    algoritmo: ajustes.algoritmo,
    concurrente: esConcurrente(ajustes) && estado.programa.espera === null,
  };
  switch (ajustes.algoritmo) {
    case 'marcar-y-barrer':
    case 'marcar-y-compactar':
      return empezarAMarcar(estado, empieza);
    case 'copiar': {
      const { desde } = mitad(estado, true);
      return asentar(con(empezarFase(estado, 'copiar-raices'), { escaneo: desde, libre: desde }), [empieza]);
    }
    case 'generacional': {
      const jovenes = objetos
        .filter(({ dir }) => esJoven(estado, dir))
        .reduce((suma, { tamano }) => suma + tamano, 0);
      const libres = huecosDe(estado, zona(ajustes, 'vieja')).reduce((suma, hueco) => suma + largo(hueco), 0);
      if (libres < jovenes) {
        return de(
          {
            ...estado,
            programa: { ...estado.programa, fallo: { tipo: 'sin-memoria', tamano: jovenes } },
          },
          { tipo: 'sin-garantia', jovenes, libres },
        );
      }
      // Lo viejo no se mira: se da por vivo y se pinta de negro, como si ya se hubiera recorrido.
      const viejos = objetos.filter(({ dir }) => !esJoven(estado, dir)).map(({ id }) => id);
      const pintado = { ...estado, objetos: pintar(objetos, viejos, 'negro') };
      return asentar(empezarFase(pintado, 'joven-raices'), [empieza]);
    }
  }
}

/** Da un paso del recolector. Si está quieto, empieza un ciclo. */
export function avanzarRecolector(estado: Estado): Paso {
  const { fase, grises } = estado.recolector;
  const objeto = objetoDesde(estado);
  switch (fase) {
    case 'reposo':
      return empezar(estado);
    case 'marcado':
    case 'remate':
      return escanear(estado);
    case 'barrido':
      return objeto === undefined ? asentar(estado, []) : barrer(estado, objeto);
    case 'compactar-destinos':
      return objeto === undefined ? asentar(estado, []) : darDestino(estado, objeto);
    case 'compactar-raices':
      return corregirRaices(estado);
    case 'compactar-punteros': {
      const conCampos = estado.objetos.find((uno) => uno.dir >= estado.recolector.cursor && conPunteros(uno));
      return conCampos === undefined ? asentar(estado, []) : corregirPunteros(estado, conCampos);
    }
    case 'compactar-mover':
      return objeto === undefined ? asentar(estado, []) : mover(estado, objeto);
    case 'copiar-raices':
    case 'joven-raices':
      return salvarRaiz(estado);
    case 'joven-tarjetas':
      return repasarTarjeta(estado, siguienteTarjetaSucia(estado));
    case 'copiar-escaneo':
    case 'joven-escaneo': {
      const copia = estado.objetos.find(({ id }) => id === grises[0]);
      return copia === undefined ? vaciar(estado) : escanearCopia(estado, copia);
    }
  }
}
