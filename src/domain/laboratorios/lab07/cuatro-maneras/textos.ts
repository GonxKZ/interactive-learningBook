/** Lo que se lee: cómo se llama cada acción, cómo se cuenta lo que ocurre y por qué algo no se puede hacer. */
import type { Narracion } from '../../nucleo/motor.ts';
import { codigo, enMayuscula, enObjetos, enumerar, juntar } from '../comun/lenguaje.ts';
import type {
  Accion,
  CodigoDeError,
  ComoApunta,
  ErrorDeCompilacion,
  Estado,
  Fallo,
  Hecho,
  Instruccion,
  Lenguaje,
  Lugar,
  Motivo,
  Paso,
  PorQueRecolecta,
  Suceso,
  Tarea,
  Vinculo,
} from './tipos.ts';

export const NOMBRE_DE_LENGUAJE: Readonly<Record<Lenguaje, string>> = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  python: 'Python',
  rust: 'Rust',
};

export const nombrar = (lenguajes: readonly Lenguaje[]): string =>
  juntar(lenguajes.map((uno) => NOMBRE_DE_LENGUAJE[uno]));

const en = (lenguajes: readonly Lenguaje[]): string => `En ${nombrar(lenguajes)}`;

export const enLugar = ({ variable, campo }: Lugar): string =>
  codigo(campo === undefined ? variable : `${variable}.${campo}`);

export const enLinea = (numero: number): string => `línea ${numero + 1}`;

const PASOS: Readonly<Record<Paso, (de: string, a: string) => string>> = {
  mover: (de, a) => `lo de ${de} pasa a ${a}`,
  compartir: (de, a) => `${a} comparte lo de ${de}`,
  observar: (de, a) => `${a} mira lo de ${de}`,
  prestar: (de, a) => `${a} toma prestado lo de ${de}`,
};

/** Lo que hace una instrucción, dicho sin tomar partido por ningún lenguaje. */
export function leerInstruccion(instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'abrir':
      return 'se abre un bloque';
    case 'cerrar':
      return 'se cierra el bloque';
    case 'crear': {
      const { variable, objeto, archivo } = instruccion;
      const creado = `se crea ${codigo(objeto)}${archivo === true ? ' con un archivo abierto' : ''}`;
      return variable === objeto ? creado : `${creado} y lo recibe ${codigo(variable)}`;
    }
    case 'asignar':
      return PASOS[instruccion.paso](codigo(instruccion.de), enLugar(instruccion.hacia));
    case 'soltar':
      return `${enLugar(instruccion.lugar)} suelta lo que tiene`;
    case 'usar':
      return `se usa lo de ${enLugar(instruccion.lugar)}`;
    case 'liberar':
      return `se libera a mano lo de ${enLugar(instruccion.lugar)}`;
    case 'recolectar':
      return 'se llama al recolector';
  }
}

// ------------------------------------------------------------------------------------- Describir

function describirTarea(estado: Estado, tarea: Tarea): string {
  switch (tarea.tipo) {
    case 'variable':
      return `se acaba la variable ${codigo(tarea.nombre)}`;
    case 'campo':
      return `se suelta ${codigo(`${tarea.objeto}.${estado.reglas.clase[tarea.campo]?.nombre ?? ''}`)}`;
    case 'liberar':
      return `se devuelve la memoria de ${codigo(tarea.objeto)}`;
  }
}

/** Lo que hace cada lenguaje con lo que tiene a medias, junto si es lo mismo. */
function describirPendiente(estado: Estado): string | null {
  const quienes = new Map<string, readonly Lenguaje[]>();
  for (const { lenguaje, pendientes } of estado.ejecuciones) {
    const tarea = pendientes.at(-1);
    if (tarea === undefined) continue;
    const suya = describirTarea(estado, tarea);
    quienes.set(suya, [...(quienes.get(suya) ?? []), lenguaje]);
  }
  const partes = [...quienes].map(([que, suyos]) => `en ${nombrar(suyos)} ${que}`);
  return partes.length === 0 ? null : enMayuscula(partes.join('; '));
}

function describirAvance(estado: Estado): string {
  const { programa, siguiente, terminado } = estado;
  if (terminado) return 'Seguir, pero el programa ya ha terminado';
  const instruccion = programa[siguiente];
  return (
    describirPendiente(estado) ??
    (instruccion === undefined
      ? 'Termina `main`'
      : `${enMayuscula(enLinea(siguiente))}: ${leerInstruccion(instruccion)}`)
  );
}

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'avanzar':
      return describirAvance(estado);
    case 'instruccion-entera':
      return `${describirAvance(estado)}, y todo lo que arrastra`;
    case 'pasa-el-recolector':
      return 'El recolector de Java pasa sin que nadie lo llame';
    case 'escribir':
      return `Escribes una línea: ${leerInstruccion(accion.instruccion)}`;
  }
}

// --------------------------------------------------------------------------------------- Motivos

export const NOMBRE_DE_VINCULO: Readonly<Record<Vinculo, string>> = {
  unico: 'dueño único',
  compartido: 'dueño compartido',
  debil: 'puntero débil',
  prestado: 'puntero prestado',
};

const NO_SE_PUEDE: Readonly<Record<Paso, string>> = {
  mover: 'solo un dueño puede pasar lo suyo a otro',
  compartir: 'solo se comparte lo que tiene un dueño compartido',
  observar:
    'solo se puede mirar así lo que tiene un dueño compartido, porque hace falta su bloque de control',
  prestar: 'antes hay que comprobar que el objeto sigue ahí',
};

export function explicarMotivo(motivo: Motivo): string {
  switch (motivo.tipo) {
    case 'programa-terminado':
      return 'El programa ya ha terminado en todos los lenguajes.';
    case 'instruccion-a-medias':
      return 'Hay una línea a medias. Termínala antes de escribir otra.';
    case 'sin-recolector-propio':
      return 'Aquí no hay ningún recolector que pase por su cuenta: solo lo hace el de Java.';
    case 'variable-desconocida':
      return `No hay ninguna variable ${codigo(motivo.variable)} en este punto del programa.`;
    case 'campo-desconocido':
      return `Los nodos no tienen ningún campo ${codigo(motivo.campo)}.`;
    case 'nombre-raro':
      return `${codigo(motivo.nombre)} no sirve de nombre en los cinco lenguajes. Prueba con una letra.`;
    case 'nombre-ocupado':
      return `Ya hay un objeto que se llama ${codigo(motivo.nombre)}.`;
    case 'tamano-imposible':
      return `Un objeto no puede medir ${motivo.tamano}: tiene que ser un número entero de 1 a 64 celdas.`;
    case 'a-si-mismo':
      return `${codigo(motivo.variable)} ya tiene lo suyo: asignarse a sí misma no cambia nada.`;
    case 'no-se-puede':
      return `${codigo(motivo.variable)} es un ${NOMBRE_DE_VINCULO[motivo.vinculo]}, y ${NO_SE_PUEDE[motivo.paso]}.`;
    case 'no-se-guarda-prestado':
      return 'Un puntero prestado no se guarda en un objeto: aquí solo puede estar en una variable.';
    case 'hay-que-comprobar':
      return `${codigo(motivo.variable)} es un puntero débil y su objeto puede haber desaparecido. No se puede ir a sus campos sin comprobarlo.`;
    case 'otro-vinculo':
      return `${enLugar(motivo.hacia)} es un ${NOMBRE_DE_VINCULO[motivo.tiene]} y lo que le llega es un ${NOMBRE_DE_VINCULO[motivo.llega]}.`;
    case 'nada-que-soltar':
      return `${codigo(motivo.variable)} es un puntero prestado: no sujeta nada que pueda soltar.`;
    case 'nada-que-cerrar':
      return 'No hay ningún bloque abierto, aparte de `main`.';
    case 'estropea-lo-que-sigue':
      return `Con esa línea aquí, la ${enLinea(motivo.numero)} dejaría de tener sentido.`;
  }
}

// ---------------------------------------------------------------------------------------- Narrar

export const EXPLICACION_DE_ERROR: Readonly<Record<CodigoDeError, (variable: string) => string>> = {
  E0382: (variable) => `usa ${variable}, que ya no tiene su valor`,
  E0505: (variable) => `se lleva lo de ${variable} mientras alguien lo tiene prestado`,
  E0506: (variable) => `cambia ${variable} mientras alguien lo tiene prestado`,
  E0597: (variable) => `presta ${variable}, que se acaba antes que quien lo ha tomado prestado`,
};

export const contarError = ({ codigo: numero, instruccion, variable }: ErrorDeCompilacion): string =>
  `la ${enLinea(instruccion)} ${EXPLICACION_DE_ERROR[numero](codigo(variable))} (${numero})`;

function narrarCompilacion(errores: readonly ErrorDeCompilacion[]): string {
  return errores.length === 0
    ? 'Antes de ejecutar nada, `rustc` lee el programa entero y lo acepta.'
    : `Antes de ejecutar nada, \`rustc\` lee el programa entero y lo rechaza: ${juntar(errores.map(contarError))}. En Rust, este programa no llega a existir.`;
}

const APUNTA: Readonly<Record<ComoApunta, (a: string, de: string, objeto: string) => string>> = {
  copia: (a, de, objeto) => `${a} recibe la misma dirección que tiene ${de}: los dos llevan a ${objeto}`,
  mira: (a, _, objeto) => `${a} recibe una referencia débil, que lleva a ${objeto} y no lo sujeta`,
  presta: (a, _, objeto) => `${a} lleva a ${objeto} sin hacerse cargo de él`,
  'ya-estaba': (a, de, objeto) => `${a} y ${de} ya compartían ${objeto}, y el contador se queda como estaba`,
};

const quienApunta = (por: string): string =>
  `${por.includes('.') ? 'el campo' : 'la variable'} ${codigo(por)}`;

function narrarCuenta({
  objeto,
  cual,
  cambio,
  queda,
  por,
}: Extract<Hecho, { readonly tipo: 'cuenta' }>): string {
  // La variable y su objeto suelen llamarse igual, así que aquí se dice cuál es cuál.
  const suyo = `el objeto ${codigo(objeto)}`;
  const quien = quienApunta(por);
  if (cual === 'debiles') {
    return `${quien} ${cambio === 1 ? 'mira' : 'deja de mirar'} ${suyo}: el contador de débiles queda en ${queda}`;
  }
  if (cambio === 1) return `${quien} también sujeta ${suyo}: su contador sube a ${queda}`;
  return queda === 0
    ? `solo ${quien} sujetaba ${suyo}, y su contador llega a 0`
    : `${quien} deja de sujetar ${suyo}: su contador baja a ${queda}`;
}

const AL_PERDERSE: Readonly<Record<Lenguaje, string>> = {
  c: 'esa memoria ya no se puede liberar, porque nadie tiene su dirección',
  cpp: 'ningún destructor se va a encargar ya de esa memoria',
  rust: 'ningún destructor se va a encargar ya de esa memoria',
  java: 'esa memoria es basura hasta que pase el recolector',
  python: 'esa memoria se queda ocupada hasta que alguien busque ciclos',
};

function narrarPerdida(lenguajes: readonly Lenguaje[], objetos: readonly string[]): string {
  const consecuencias = new Map<string, readonly Lenguaje[]>();
  for (const lenguaje of lenguajes) {
    const suya = AL_PERDERSE[lenguaje];
    consecuencias.set(suya, [...(consecuencias.get(suya) ?? []), lenguaje]);
  }
  const partes = [...consecuencias].map(([que, quienes]) =>
    lenguajes.length === 1 ? que : `en ${nombrar(quienes)}, ${que}`,
  );
  return `ya no hay camino hasta ${enumerar(objetos)}: ${partes.join('; ')}`;
}

const POR_QUE_RECOLECTA: Readonly<Record<PorQueRecolecta, string>> = {
  llamada: 'pasa el recolector',
  'falta-memoria': 'no cabe otro objeto y el recolector pasa antes de rendirse',
  'por-su-cuenta': 'el recolector pasa sin que nadie lo llame',
};

const revisar = (cuantos: number): string => {
  if (cuantos === 0) return 'No hay objetos que revisar';
  return `Revisa ${cuantos === 1 ? 'el único objeto que hay' : `los ${cuantos} objetos que hay`}`;
};

function narrarRecoleccion(
  lenguajes: readonly Lenguaje[],
  { motivo, liberados, cierra, recorridos }: Extract<Hecho, { readonly tipo: 'recolecta' }>,
): string {
  // El de Java sigue lo vivo. El de Python revisa todos los objetos para dar con los que solo se sujetan entre ellos.
  const mira = lenguajes.includes('python')
    ? revisar(recorridos)
    : recorridos === 0
      ? 'Desde las variables no se llega a nada'
      : `Desde las variables llega a ${enObjetos(recorridos)}`;
  const seLleva =
    liberados.length === 0 ? 'no encuentra nada que llevarse' : `se lleva ${enumerar(liberados)}`;
  const archivos =
    cierra.length === 0
      ? ''
      : ` De paso se ${cierra.length === 1 ? 'cierra el archivo' : 'cierran los archivos'} de ${enumerar(cierra)}.`;
  return `${POR_QUE_RECOLECTA[motivo]}. ${mira}, y ${seLleva}.${archivos}`;
}

const SIN_MEMORIA: Readonly<Record<Lenguaje, string>> = {
  c: '`malloc` devuelve `NULL`',
  cpp: '`new` lanza `std::bad_alloc`',
  java: 'salta `OutOfMemoryError`',
  python: 'salta `MemoryError`',
  rust: 'el proceso aborta',
};

function narrarFallo(lenguajes: readonly Lenguaje[], fallo: Fallo): string {
  switch (fallo.tipo) {
    case 'uso-despues-de-liberar':
      return `ese puntero lleva al sitio donde estaba ${codigo(fallo.objeto)}, que ya no existe. El lenguaje no promete nada a partir de aquí: puede leerse basura sin que nadie avise. En esta mesa el programa se para, como con AddressSanitizer.`;
    case 'liberado-dos-veces':
      return `${codigo(fallo.objeto)} ya estaba liberado. Liberarlo otra vez puede estropear las listas de \`malloc\`. En esta mesa el programa se para, como con AddressSanitizer.`;
    case 'puntero-nulo':
      return `${codigo(fallo.variable)} no lleva a ningún objeto, así que el programa se para.`;
    case 'sin-memoria': {
      const errores = lenguajes.map((uno) =>
        lenguajes.length === 1 ? SIN_MEMORIA[uno] : `en ${NOMBRE_DE_LENGUAJE[uno]}, ${SIN_MEMORIA[uno]}`,
      );
      return `no queda sitio para ${codigo(fallo.objeto)}: ${errores.join('; ')}.`;
    }
    case 'demasiados-archivos':
      return `no se puede abrir el archivo de ${codigo(fallo.objeto)}: el sistema dice que ya hay demasiados abiertos.`;
  }
}

function narrarHecho(lenguajes: readonly Lenguaje[], hecho: Hecho): string {
  const donde = `${en(lenguajes)}, `;
  switch (hecho.tipo) {
    case 'apunta':
      return `${donde}${APUNTA[hecho.como](enLugar(hecho.lugar), codigo(hecho.de), codigo(hecho.objeto))}.`;
    case 'deja':
      return `${donde}${quienApunta(hecho.por)} deja de llevar al objeto ${codigo(hecho.objeto)}.`;
    case 'cambia-de-dueno':
      return `${donde}${codigo(hecho.objeto)} cambia de dueño: ahora es ${enLugar(hecho.a)}, y ${codigo(hecho.de)} se queda sin nada.`;
    case 'cuenta':
      return `${donde}${narrarCuenta(hecho)}.`;
    case 'destruye':
      return `${donde}se destruye ${codigo(hecho.objeto)}${hecho.cierra ? ' y se cierra su archivo' : ''}.`;
    case 'libera':
      return `${donde}${hecho.tamano === 1 ? 'queda libre la celda' : `quedan libres las ${hecho.tamano} celdas`} de ${codigo(hecho.objeto)}${hecho.archivo ? ', pero su archivo sigue abierto' : ''}.`;
    case 'retiene':
      return `${donde}las celdas de ${codigo(hecho.objeto)} no se devuelven todavía: van en la misma petición que sus contadores, y ${hecho.debiles === 1 ? 'un puntero débil los mira' : `${hecho.debiles} punteros débiles los miran`}.`;
    case 'libera-el-bloque':
      return `${donde}queda libre el bloque de control de ${codigo(hecho.objeto)}.`;
    case 'lee':
      return `${donde}se lee ${codigo(hecho.objeto)}.`;
    case 'lee-nada':
      return `${donde}${enLugar(hecho.lugar)} no lleva a ningún objeto, y no se lee nada.`;
    case 'se-pierden':
      return `${donde}${narrarPerdida(lenguajes, hecho.objetos)}.`;
    case 'recolecta':
      return `${donde}${narrarRecoleccion(lenguajes, hecho)}`;
    case 'falla':
      return `${donde}${narrarFallo(lenguajes, hecho.fallo)}`;
  }
}

function narrarBalance({
  lenguajes,
  quedan,
  abiertos,
}: Extract<Suceso, { readonly tipo: 'balance' }>): string {
  const memoria =
    quedan.length === 0
      ? 'no queda nada en memoria'
      : `${quedan.length === 1 ? 'sigue' : 'siguen'} en memoria ${enumerar(quedan)}`;
  const archivos =
    abiertos.length === 0
      ? ''
      : `, con ${abiertos.length === 1 ? 'el archivo' : 'los archivos'} de ${enumerar(abiertos)} sin cerrar`;
  return `Al acabar \`main\`, en ${nombrar(lenguajes)} ${memoria}${archivos}.`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'no-procede':
      return { texto: explicarMotivo(suceso.motivo) };
    case 'ejecuta':
      return { texto: `${enMayuscula(enLinea(suceso.numero))}: ${leerInstruccion(suceso.instruccion)}.` };
    case 'cierra-main':
      return { texto: 'Termina `main`, y con él se acaban sus variables.' };
    case 'compila':
      return { texto: narrarCompilacion(suceso.errores) };
    case 'hecho': {
      const { lenguajes, hecho, piezas } = suceso;
      return { texto: narrarHecho(lenguajes, hecho), ...(piezas.length === 0 ? {} : { piezas }) };
    }
    case 'balance':
      return { texto: narrarBalance(suceso) };
  }
}
