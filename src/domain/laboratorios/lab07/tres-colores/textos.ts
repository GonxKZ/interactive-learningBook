/** Lo que se lee: cómo se escribe una instrucción, cómo se llama cada acción y cómo se cuenta cada suceso. */
import type { Narracion } from '../../nucleo/motor.ts';
import type {
  Accion,
  Algoritmo,
  Barrera,
  Estado,
  Instruccion,
  Modo,
  Motivo,
  Recolector,
  Suceso,
} from './tipos.ts';

const CAMPOS = ['izq', 'der'] as const;
export const nombreDeCampo = (campo: number): string => CAMPOS[campo] ?? `campo${campo + 1}`;

const contar = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;
export const enCeldas = (cuantas: number): string => contar(cuantas, 'celda', 'celdas');
export const enObjetos = (cuantos: number): string => contar(cuantos, 'objeto', 'objetos');

export const celdasTocadas = (cuantas: number): string => contar(cuantas, 'celda tocada', 'celdas tocadas');

const codigo = (texto: string): string => `\`${texto}\``;

/** «`a`», «`a` y `b`», «`a`, `b` y `c`». */
export function enumerar(nombres: readonly string[]): string {
  const citados = nombres.map(codigo);
  const ultimo = citados.at(-1);
  if (ultimo === undefined) return 'ninguno';
  const enlace = /^[iy]\d*$/u.test(nombres.at(-1) ?? '') ? 'e' : 'y';
  return citados.length === 1 ? ultimo : `${citados.slice(0, -1).join(', ')} ${enlace} ${ultimo}`;
}

export function escribirInstruccion(instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'crear':
      return `${instruccion.raiz} = nuevo(${instruccion.tamano})`;
    case 'enlazar':
      return `${instruccion.objeto}.${nombreDeCampo(instruccion.campo)} = ${instruccion.hacia ?? 'null'}`;
    case 'apuntar':
      return `${instruccion.raiz} = ${instruccion.hacia ?? 'null'}`;
    case 'usar':
      return `leer(${instruccion.objeto})`;
    case 'recolectar':
      return 'recolectar()';
  }
}

// ------------------------------------------------------------------------------------- Describir

const EMPIEZA: Readonly<Record<Algoritmo, string>> = {
  'marcar-y-barrer': 'El recolector empieza a marcar',
  'marcar-y-compactar': 'El recolector empieza a marcar',
  copiar: 'El recolector empieza a copiar',
  generacional: 'El recolector empieza por la generación joven',
};

const REPASA: Readonly<Record<Barrera, string>> = {
  ninguna: 'El recolector para el programa y repasa las raíces',
  insercion: 'El recolector para el programa y repasa las raíces',
  borrado: 'El recolector para el programa y mira si queda algo en la cola',
};

function describirRecolector({ recolector, objetos, raices, ajustes, tarjetas }: Estado): string {
  const { fase, grises, cursor } = recolector;
  const [gris] = grises;
  const objeto = objetos.find(({ dir }) => dir >= cursor);
  switch (fase) {
    case 'reposo':
      return EMPIEZA[ajustes.algoritmo];
    case 'marcado':
    case 'remate':
      return gris === undefined ? REPASA[ajustes.barrera] : `El recolector escanea ${codigo(gris)}`;
    case 'barrido':
      return `El recolector llega a ${codigo(objeto?.id ?? '')} al barrer`;
    case 'compactar-destinos':
      return `El recolector decide a dónde irá ${codigo(objeto?.id ?? '')}`;
    case 'compactar-raices':
      return 'El recolector corrige las raíces';
    case 'compactar-punteros': {
      const conCampos = objetos.find(
        ({ dir, campos }) => dir >= cursor && campos.some((campo) => campo !== null),
      );
      return `El recolector corrige los punteros de ${codigo(conCampos?.id ?? '')}`;
    }
    case 'compactar-mover':
      return `El recolector lleva ${codigo(objeto?.id ?? '')} a su sitio`;
    case 'copiar-raices':
    case 'joven-raices':
      return `El recolector sigue la raíz ${codigo(raices[cursor]?.nombre ?? '')}`;
    case 'joven-tarjetas': {
      const tarjeta = tarjetas.findIndex((sucia, numero) => sucia && numero >= cursor);
      return `El recolector mira la tarjeta ${tarjeta + 1}`;
    }
    case 'copiar-escaneo':
      return gris === undefined
        ? 'El recolector vacía la mitad de la que ha copiado'
        : `El recolector escanea la copia de ${codigo(gris)}`;
    case 'joven-escaneo':
      return gris === undefined
        ? 'El recolector vacía el edén y el espacio de supervivientes del que ha copiado'
        : `El recolector escanea la copia de ${codigo(gris)}`;
  }
}

function describirPrograma({ programa, ajustes }: Estado): string {
  const instruccion = ajustes.programa[programa.siguiente];
  if (instruccion === undefined) return 'El programa sigue, pero ya ha terminado';
  const escrita = codigo(escribirInstruccion(instruccion));
  return programa.espera === null
    ? `El programa ejecuta ${escrita}`
    : `El programa intenta otra vez ${escrita}`;
}

const PONER_BARRERA: Readonly<Record<Barrera, string>> = {
  ninguna: 'Quitas la barrera del marcado',
  insercion: 'Pones la barrera de inserción',
  borrado: 'Pones la barrera de borrado',
};

const PONER_MODO: Readonly<Record<Modo, string>> = {
  parado: 'Haces que el programa espere mientras se marca',
  concurrente: 'Dejas que el programa siga mientras se marca',
};

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'avanzar':
      return accion.quien === 'programa' ? describirPrograma(estado) : describirRecolector(estado);
    case 'instruccion':
      return `Escribes ${codigo(escribirInstruccion(accion.instruccion))}`;
    case 'completar':
      return estado.recolector.fase === 'reposo'
        ? 'El recolector hace un ciclo entero de un golpe'
        : 'El recolector termina el ciclo de un golpe';
    case 'cambiar-barrera':
      return PONER_BARRERA[accion.barrera];
    case 'cambiar-modo':
      return PONER_MODO[accion.modo];
    case 'cambiar-tarjetas':
      return accion.activa ? 'Pones la barrera de tarjetas' : 'Quitas la barrera de tarjetas';
    case 'cambiar-compactacion':
      return accion.activa
        ? 'Haces que el recolector junte lo que sobrevive'
        : 'Haces que el recolector deje cada objeto en su sitio';
  }
}

// ---------------------------------------------------------------------------------------- Motivos

const NOMBRE_DEL_ALGORITMO: Readonly<Record<Algoritmo, string>> = {
  'marcar-y-barrer': 'marca y barre',
  'marcar-y-compactar': 'marca y compacta',
  copiar: 'copia',
  generacional: 'trabaja por generaciones',
};

export function explicarMotivo(motivo: Motivo): string {
  switch (motivo.tipo) {
    case 'programa-terminado':
      return 'El programa ya ha ejecutado todas sus instrucciones.';
    case 'programa-detenido':
      return 'El programa se detuvo por un error y ya no puede pasar nada más. Vuelve atrás para probar otra cosa.';
    case 'programa-parado':
      return 'El programa está parado mientras el recolector trabaja. Deja que termine.';
    case 'programa-esperando':
      return 'El programa espera a que el recolector le encuentre sitio. Deja que termine.';
    case 'recolector-quieto':
      return 'El recolector está quieto: nadie le ha pedido nada. Escribe `recolectar()` si quieres que pase.';
    case 'en-plena-recoleccion':
      return 'El recolector está a medias y cambiarle las reglas ahora estropearía lo que lleva hecho. Espera a que acabe el ciclo.';
    case 'sin-cambios':
      return 'Ya estaba así.';
    case 'sin-generaciones':
      return 'Este montón no tiene generaciones, así que tampoco tiene tarjetas.';
    case 'solo-al-marcar':
      return `Este recolector ${NOMBRE_DEL_ALGORITMO[motivo.algoritmo]} con el programa parado, así que ese ajuste no cambiaría nada.`;
    case 'nombre-desconocido':
      return `No hay ningún objeto que se llame ${codigo(motivo.nombre)}.`;
    case 'inalcanzable':
      return `El programa ya no tiene ningún camino hasta ${codigo(motivo.objeto)}: no puede ni nombrarlo.`;
    case 'raiz-desconocida':
      return `El programa no tiene ninguna variable que se llame ${codigo(motivo.raiz)}.`;
    case 'campo-inexistente':
      return `El objeto ${codigo(motivo.objeto)} no tiene ningún campo ${codigo(nombreDeCampo(motivo.campo))}.`;
    case 'tamano-imposible':
      return `Un objeto con ${contar(motivo.campos, 'campo', 'campos')} no puede ocupar ${enCeldas(motivo.tamano)}: hacen falta una para la cabecera y otra por campo, y tiene que caber en el montón.`;
    case 'nombre-ocupado':
      return `El nombre ${codigo(motivo.nombre)} ya es de otro objeto o lo va a usar el programa.`;
    case 'nombre-raro':
      return `No se puede llamar ${codigo(motivo.nombre)} a un objeto: tiene que empezar por una letra minúscula y llevar solo minúsculas y cifras.`;
  }
}

// ---------------------------------------------------------------------------------------- Narrar

const deObjeto = (id: string): string => `objeto-${id}`;
const deCampo = (id: string, campo: number): string => `objeto-${id}/${nombreDeCampo(campo)}`;

const solo = (texto: string, piezas?: readonly string[]): Narracion =>
  piezas === undefined || piezas.length === 0 ? { texto } : { texto, piezas };

const pintaDeGris = (pintados: readonly string[]): string =>
  `Pinta de gris ${enumerar(pintados)}, que aún no había visto.`;

function narrarEnlace({ objeto, campo, hacia, antes }: Extract<Suceso, { tipo: 'enlaza' }>): Narracion {
  const sitio = codigo(`${objeto}.${nombreDeCampo(campo)}`);
  const cambia = hacia !== antes;
  const loQueHabia =
    antes === null || !cambia ? '' : ` El puntero a ${codigo(antes)} que había ahí se pierde.`;
  const texto =
    hacia === null
      ? antes === null
        ? `El programa pone ${sitio} a \`null\`.`
        : `El programa borra ${sitio}, que apuntaba a ${codigo(antes)}.`
      : `El programa guarda en ${sitio} un puntero a ${codigo(hacia)}.${loQueHabia}`;
  return solo(texto, cambia ? [deCampo(objeto, campo)] : []);
}

const DONDE_SE_COPIA = {
  'otra-mitad': 'a la otra mitad',
  superviviente: 'al espacio de supervivientes vacío',
  vieja: 'a la generación vieja',
} as const;

function narrarCopia({ objeto, desde, hacia, destino, edad }: Extract<Suceso, { tipo: 'copia' }>): Narracion {
  const viaje = `El recolector copia ${codigo(objeto)} ${DONDE_SE_COPIA[destino]}, de la celda ${desde} a la ${hacia}, y deja en el sitio viejo la dirección nueva.`;
  const anos =
    destino === 'otra-mitad'
      ? ''
      : destino === 'vieja'
        ? ` Ha sobrevivido a ${contar(edad, 'recolección', 'recolecciones')} y deja de ser joven.`
        : ` Ya ha sobrevivido a ${contar(edad, 'recolección', 'recolecciones')}.`;
  return solo(`${viaje}${anos}`, [deObjeto(objeto)]);
}

function narrarVaciado({ joven, liberados, enUso, celdas }: Extract<Suceso, { tipo: 'vacia' }>): Narracion {
  const que = joven
    ? 'el edén y el espacio de supervivientes del que ha copiado'
    : 'la mitad de la que ha copiado';
  const texto =
    liberados.length === 0
      ? `El recolector vacía ${que}. No quedaba nada dentro.`
      : `El recolector vacía de una vez ${que}, sin mirar lo que queda. ${liberados.length === 1 ? 'Desaparece' : 'Desaparecen'} ${enumerar(liberados)}: ${enCeldas(celdas)}.`;
  const error = enUso.length === 0 ? '' : ` El programa todavía llegaba a ${enumerar(enUso)}.`;
  return solo(`${texto}${error}`, liberados.map(deObjeto));
}

function narrarFinDelMarcado({ blancos, enUso }: Extract<Suceso, { tipo: 'fin-del-marcado' }>): Narracion {
  if (blancos.length === 0)
    return solo('No quedan grises, y tampoco blancos: este ciclo no va a liberar nada.');
  const sentencia = `No quedan grises. Lo que sigue blanco (${enumerar(blancos)}) es basura para el recolector.`;
  return solo(
    enUso.length === 0
      ? sentencia
      : `${sentencia} Se equivoca con ${enumerar(enUso)}: el programa todavía llega.`,
  );
}

const EMPIEZA_A: Readonly<Record<Algoritmo, string>> = {
  'marcar-y-barrer': 'El programa se para y el recolector empieza a marcar.',
  'marcar-y-compactar': 'El programa se para y el recolector empieza a marcar.',
  copiar: 'El programa se para y el recolector empieza a copiar lo vivo a la otra mitad.',
  generacional:
    'El programa se para y empieza una recolección joven. A los objetos viejos los da por vivos sin mirarlos.',
};

function narrarPrograma(suceso: Extract<Suceso, { tipo: 'reserva' | 'sin-sitio' | 'apunta' }>): Narracion {
  switch (suceso.tipo) {
    case 'reserva': {
      const { objeto, dir, tamano, raiz, color } = suceso;
      const nacido =
        color === 'negro' ? ' Nace negro: este ciclo lo da por vivo aunque muera enseguida.' : '';
      return solo(
        `El programa reserva ${enCeldas(tamano)} para ${codigo(objeto)}, desde la celda ${dir}, y guarda su dirección en ${codigo(raiz)}.${nacido}`,
        [deObjeto(objeto), `raiz-${raiz}`],
      );
    }
    case 'sin-sitio': {
      const { tamano, libres, mayorHueco } = suceso;
      const porque =
        libres >= tamano
          ? `Hay ${enCeldas(libres)} libres, pero el hueco más grande es de ${mayorHueco}.`
          : `Solo quedan ${enCeldas(libres)} libres.`;
      return solo(`El programa pide ${enCeldas(tamano)} seguidas y no caben. ${porque}`);
    }
    case 'apunta': {
      const { raiz, hacia } = suceso;
      return solo(
        hacia === null
          ? `El programa pone ${codigo(raiz)} a \`null\`.`
          : `El programa guarda en ${codigo(raiz)} un puntero a ${codigo(hacia)}.`,
      );
    }
  }
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'no-procede':
      return solo(explicarMotivo(suceso.motivo));
    case 'reserva':
    case 'sin-sitio':
    case 'apunta':
      return narrarPrograma(suceso);
    case 'pide-recoleccion':
      return solo(
        !suceso.porFaltaDeSitio
          ? 'El programa pide una recolección.'
          : suceso.reintenta
            ? 'Pide una recolección para volver a intentarlo cuando acabe.'
            : 'Pide una recolección. Cuando acabe, prueba otra vez.',
      );
    case 'ya-recolecta':
      return solo('Ya hay una recolección en marcha.');
    case 'espera-al-ciclo':
      return solo('Se queda parado hasta que acabe el ciclo que hay en marcha.');
    case 'sin-memoria':
      return solo(
        `El recolector ya ha pasado y ${enCeldas(suceso.tamano)} siguen sin caber. El programa se detiene: se ha quedado sin memoria.`,
      );
    case 'enlaza':
      return narrarEnlace(suceso);
    case 'usa':
      return solo(`El programa lee ${codigo(suceso.objeto)} en la celda ${suceso.dir}.`);
    case 'usa-liberado':
      return solo(
        `El programa va a leer ${codigo(suceso.objeto)} y ahí ya no hay nada suyo: el recolector lo liberó mientras lo estaba usando. El programa se detiene.`,
      );
    case 'instruccion-imposible':
      return solo(
        `El programa no puede ejecutar ${codigo(escribirInstruccion(suceso.instruccion))} y se detiene. ${explicarMotivo(suceso.motivo)}`,
      );
    case 'fin-del-programa':
      return solo('Era la última instrucción del programa.');
    case 'barrera':
      return solo(
        suceso.barrera === 'insercion'
          ? `La barrera pinta de gris ${codigo(suceso.objeto)}, porque un puntero nuevo apunta a él.`
          : `La barrera pinta de gris ${codigo(suceso.objeto)}, porque se borra un puntero que apuntaba a él.`,
        [deObjeto(suceso.objeto)],
      );
    case 'a-ciegas':
      return solo(
        `Nadie avisa al recolector. Ya terminó con ${codigo(suceso.objeto)} y no volverá a mirarlo, así que no sabe que ahora lleva a ${codigo(suceso.hacia)}, que sigue blanco.`,
      );
    case 'esconde':
      return solo(
        `Ningún objeto gris lleva ya a ${enumerar(suceso.objetos)}, y el programa todavía llega. Si no guarda otro puntero en una variable o en un objeto que falte por mirar, el recolector ${suceso.objetos.length === 1 ? 'lo' : 'los'} borrará.`,
        suceso.objetos.map(deObjeto),
      );
    case 'tarjeta-sucia':
      return suceso.yaLoEstaba
        ? solo(`La barrera marca la tarjeta ${suceso.tarjeta + 1}, que ya estaba sucia.`)
        : solo(
            `La barrera ensucia la tarjeta ${suceso.tarjeta + 1}: ahí, en ${codigo(suceso.objeto)}, se ha escrito un puntero.`,
            [`tarjeta-${suceso.tarjeta + 1}`],
          );
    case 'tarjeta-olvidada':
      return solo(
        `Nadie apunta que un objeto viejo, ${codigo(suceso.objeto)}, lleva ahora a uno joven, ${codigo(suceso.hacia)}.`,
      );
    case 'empieza':
      return solo(
        suceso.concurrente
          ? 'El programa se para un momento para que el recolector lea las raíces, y sigue mientras se marca.'
          : EMPIEZA_A[suceso.algoritmo],
        ['recolector'],
      );
    case 'pinta-raices':
      return suceso.pintados.length === 0
        ? solo('Ninguna raíz apunta a nada.')
        : solo(
            `Pinta de gris lo que está a un paso de las raíces: ${enumerar(suceso.pintados)}.`,
            suceso.pintados.map(deObjeto),
          );
    case 'escanea':
      return solo(
        suceso.pintados.length === 0
          ? `El recolector mira los punteros de ${codigo(suceso.objeto)} y no encuentra nada nuevo. Lo pinta de negro.`
          : `El recolector mira los punteros de ${codigo(suceso.objeto)} y lo pinta de negro. ${pintaDeGris(suceso.pintados)}`,
        [suceso.objeto, ...suceso.pintados].map(deObjeto),
      );
    case 'repasa-raices':
      return solo(
        `El programa se para y el recolector lee otra vez las raíces. ${
          suceso.pintados.length === 0 ? 'No hay nada nuevo.' : pintaDeGris(suceso.pintados)
        }`,
        suceso.pintados.map(deObjeto),
      );
    case 'remata':
      return solo('El programa se para y el recolector comprueba que la cola de grises está vacía.');
    case 'fin-del-marcado':
      return narrarFinDelMarcado(suceso);
    case 'libera': {
      const { objeto, dir, tamano, enUso } = suceso;
      const texto = `El recolector libera ${codigo(objeto)}: ${enCeldas(tamano)} desde la ${dir}.`;
      return solo(enUso ? `${texto} El programa todavía lo tenía a mano.` : texto, [deObjeto(objeto)]);
    }
    case 'blanquea':
      return solo(`${codigo(suceso.objeto)} se queda donde está. Vuelve a blanco para el ciclo siguiente.`, [
        deObjeto(suceso.objeto),
      ]);
    case 'destino':
      return solo(
        suceso.desde === suceso.hacia
          ? `${codigo(suceso.objeto)} ya está en su sitio, la celda ${suceso.hacia}.`
          : `${codigo(suceso.objeto)} irá de la celda ${suceso.desde} a la ${suceso.hacia}. Todavía no se mueve.`,
        [deObjeto(suceso.objeto)],
      );
    case 'corrige-raices':
      if (!suceso.apuntan) return solo('Ninguna raíz apunta a nada: no hay ninguna que corregir.');
      return suceso.raices.length === 0
        ? solo('Las raíces apuntan a objetos que no se van a mover.')
        : solo(
            suceso.raices.length === 1
              ? `El recolector cambia ${enumerar(suceso.raices)} para que lleve a donde va a estar su objeto.`
              : `El recolector cambia ${enumerar(suceso.raices)} para que lleven a donde va a estar cada objeto.`,
            suceso.raices.map((raiz) => `raiz-${raiz}`),
          );
    case 'corrige':
      return suceso.campos.length === 0
        ? solo(`Los punteros de ${codigo(suceso.objeto)} llevan a objetos que no se van a mover.`)
        : solo(
            `El recolector corrige ${enumerar(suceso.campos.map((campo) => `${suceso.objeto}.${nombreDeCampo(campo)}`))} para que ${suceso.campos.length === 1 ? 'lleve' : 'lleven'} al sitio nuevo.`,
            suceso.campos.map((campo) => deCampo(suceso.objeto, campo)),
          );
    case 'mueve':
      return solo(
        `${codigo(suceso.objeto)} se muda de la celda ${suceso.desde} a la ${suceso.hacia}. Los punteros ya lo esperaban ahí.`,
        [deObjeto(suceso.objeto)],
      );
    case 'se-queda':
      return solo(`${codigo(suceso.objeto)} no se mueve de la celda ${suceso.dir}.`, [
        deObjeto(suceso.objeto),
      ]);
    case 'copia':
      return narrarCopia(suceso);
    case 'reenvia':
      return solo(
        `${codigo(suceso.objeto)} ya se había copiado: donde estaba, el recolector lee la dirección nueva, la celda ${suceso.hacia}, y corrige el puntero.`,
      );
    case 'raiz-vacia':
      return solo(`La raíz ${codigo(suceso.raiz)} no apunta a nada.`);
    case 'raiz-vieja':
      return solo(
        `La raíz ${codigo(suceso.raiz)} lleva a ${codigo(suceso.objeto)}, que es viejo: aquí no hay nada que copiar.`,
      );
    case 'escanea-copia':
      return solo(
        `El recolector termina con ${codigo(suceso.objeto)}: sus punteros ya llevan a los sitios nuevos.`,
        [deObjeto(suceso.objeto)],
      );
    case 'tarjeta':
      return suceso.sigueSucia
        ? solo(`La tarjeta ${suceso.tarjeta + 1} sigue sucia: lo que cuelga de ella todavía es joven.`)
        : solo(`La tarjeta ${suceso.tarjeta + 1} queda limpia: ya no lleva a ningún objeto joven.`, [
            `tarjeta-${suceso.tarjeta + 1}`,
          ]);
    case 'sin-garantia':
      return solo(
        `Si todo lo joven sobreviviera harían falta ${enCeldas(suceso.jovenes)} en la generación vieja, y solo quedan ${suceso.libres}. El programa se detiene: se ha quedado sin memoria.`,
      );
    case 'vacia':
      return narrarVaciado(suceso);
    case 'termina':
      return solo(
        suceso.liberados === 0
          ? `Acaba la recolección ${suceso.ciclo} sin haber liberado nada.`
          : `Acaba la recolección ${suceso.ciclo}. Ha recuperado ${enCeldas(suceso.celdas)} de ${enObjetos(suceso.liberados)}.`,
        ['recolector'],
      );
    case 'cambia-barrera':
      return solo(
        suceso.barrera === 'ninguna'
          ? 'Desde ahora el programa cambia punteros sin avisar a nadie.'
          : suceso.barrera === 'insercion'
            ? 'Desde ahora, mientras se marque, guardar un puntero pintará de gris el objeto al que apunta.'
            : 'Desde ahora, mientras se marque, borrar un puntero pintará de gris el objeto al que apuntaba.',
        ['recolector/barrera'],
      );
    case 'cambia-modo':
      return solo(
        suceso.modo === 'parado'
          ? 'Desde ahora el programa espera quieto a que acabe cada recolección.'
          : 'Desde ahora el programa sigue trabajando mientras el recolector marca.',
        ['recolector'],
      );
    case 'cambia-tarjetas':
      return solo(
        suceso.activa
          ? 'Desde ahora, escribir en un objeto viejo ensucia su tarjeta.'
          : 'Desde ahora nadie apunta qué objetos viejos se escriben.',
        ['recolector/barrera'],
      );
    case 'cambia-compactacion':
      return solo(
        suceso.activa
          ? 'Desde ahora el recolector juntará en un extremo lo que sobreviva.'
          : 'Desde ahora el recolector dejará cada objeto en su sitio y apuntará los huecos.',
        ['recolector'],
      );
  }
}

// ------------------------------------------------------------------------------ Fases con nombre

const FASES: Readonly<Record<Recolector['fase'], string>> = {
  reposo: 'Quieto',
  marcado: 'Marcando',
  remate: 'Terminando de marcar, con el programa parado',
  barrido: 'Barriendo',
  'compactar-destinos': 'Decidiendo a dónde irá cada objeto',
  'compactar-raices': 'Corrigiendo las raíces',
  'compactar-punteros': 'Corrigiendo los punteros',
  'compactar-mover': 'Juntando los objetos',
  'copiar-raices': 'Copiando lo que cuelga de las raíces',
  'copiar-escaneo': 'Escaneando las copias',
  'joven-raices': 'Copiando lo joven que cuelga de las raíces',
  'joven-tarjetas': 'Mirando las tarjetas sucias',
  'joven-escaneo': 'Escaneando las copias',
};

export const nombreDeFase = (fase: Recolector['fase']): string => FASES[fase];
