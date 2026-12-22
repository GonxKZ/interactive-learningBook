/** Cómo se escribe el programa y cómo se cuenta cada cosa que ocurre en él. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Narracion } from '../../laboratorios/nucleo/motor.ts';
import { compilar } from './maquina.ts';
import type { Accion, Estado, Fin, Linea, Paso, Suceso } from './maquina.ts';

export const PROGRAMA: IdPieza = 'programa';
export const idDeVariable = (nombre: string): IdPieza => `variable-${nombre}`;
export const idDeTrozo = (nombre: string): IdPieza => `trozo-${nombre}`;
export const idDeHueco = (id: string): IdPieza => `${PROGRAMA}/hueco-${id}`;

export const liberacionDe = (variable: string): string => `free(${variable});`;

/** Una línea del programa en C. */
export function enC(linea: Exclude<Linea, { hace: 'hueco' }> | Paso): string {
  switch (linea.hace) {
    case 'crear':
      return `char *${linea.en} = crear();`;
    case 'copiar':
      return `char *${linea.en} = ${linea.de};`;
    case 'mirar':
    case 'guardar':
      return `${linea.hace}(${linea.cual});`;
    case 'liberar':
      return liberacionDe(linea.cual);
    case 'preguntar':
    case 'si-falla':
      return 'if (falla)';
    case 'salir':
      return 'return 1;';
  }
}

/** «`a`», «`a` y `b`», «`a`, `b` y `c`». */
export function enLista(nombres: readonly string[]): string {
  const citados = nombres.map((nombre) => `\`${nombre}\``);
  const ultimo = citados.at(-1) ?? '';
  return citados.length < 2 ? ultimo : `${citados.slice(0, -1).join(', ')} y ${ultimo}`;
}

/** Por qué variable se llega al trozo, si no es la que le da nombre. */
const elTrozo = (trozo: string, variable: string): string =>
  variable === trozo
    ? `el trozo de \`${trozo}\``
    : `el trozo de \`${trozo}\`, al que llega por \`${variable}\`,`;

export function final(fin: Fin): string {
  switch (fin.como) {
    case 'limpio':
      return 'El programa acaba con todo lo que pidió liberado.';
    case 'fuga':
      return fin.trozos.length === 1
        ? `El programa acaba y el trozo de ${enLista(fin.trozos)} se queda sin liberar.`
        : `El programa acaba y los trozos de ${enLista(fin.trozos)} se quedan sin liberar.`;
    case 'doble-liberacion':
      return `\`free(${fin.variable})\` intenta liberar el trozo de \`${fin.trozo}\`, que ya estaba liberado. C no define lo que pasa después, y el programa se detiene aquí.`;
    case 'uso-tras-liberar':
      return `Esta línea usa \`${fin.variable}\`, y el trozo de \`${fin.trozo}\` ya está liberado. C no define lo que pasa después, y el programa se detiene aquí.`;
  }
}

function negativa(suceso: Suceso & { tipo: 'no-procede' }): string {
  switch (suceso.razon) {
    case 'terminado':
      return 'El programa ya ha acabado. Mueve un `free` o vuelve atrás para ejecutarlo otra vez.';
    case 'mismo-camino':
      return 'El programa ya iba por ese camino.';
    case 'un-solo-camino':
      return 'Este programa no tiene ninguna salida a mitad de camino.';
    case 'hueco-desconocido':
      return `Este programa no tiene un hueco ${suceso.hueco}.`;
    case 'aun-no-existe':
      return `En el hueco ${suceso.hueco} no hay ninguna \`${suceso.variable}\` declarada.`;
  }
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'crea':
      return `\`crear\` pide un trozo de memoria, y \`${suceso.variable}\` guarda su dirección.`;
    case 'copia':
      return `\`${suceso.variable}\` guarda la misma dirección que \`${suceso.de}\`. Hay dos variables y un solo trozo.`;
    case 'usa':
      return `\`mirar\` lee ${elTrozo(suceso.trozo, suceso.variable)} y lo deja como estaba.`;
    case 'guarda':
      return `\`guardar\` se queda con ${elTrozo(suceso.trozo, suceso.variable)} y lo libera cuando acaba con él.`;
    case 'libera':
      return `\`free(${suceso.variable})\` libera ${elTrozo(suceso.trozo, suceso.variable)} y la variable sigue guardando la dirección, que ya no sirve para nada.`;
    case 'comprueba':
      return suceso.falla
        ? 'Algo ha fallado, y el programa entra en la salida de en medio.'
        : 'No ha fallado nada, y el programa se salta la salida de en medio.';
    case 'termina':
      return final(suceso.fin);
    case 'pone':
      return `\`free(${suceso.variable})\` está ahora en el hueco ${suceso.hueco}. El programa vuelve a empezar.`;
    case 'quita':
      return `\`free(${suceso.variable})\` ya no está en el hueco ${suceso.hueco}. El programa vuelve a empezar.`;
    case 'cambia-de-camino':
      return suceso.falla
        ? 'Esta vez algo va a fallar a mitad de camino. El programa vuelve a empezar.'
        : 'Esta vez no va a fallar nada. El programa vuelve a empezar.';
    case 'no-procede':
      return negativa(suceso);
  }
}

function piezasDe(suceso: Suceso): readonly IdPieza[] {
  switch (suceso.tipo) {
    case 'crea':
      return [idDeVariable(suceso.variable), idDeTrozo(suceso.variable), PROGRAMA];
    case 'copia':
    case 'guarda':
    case 'libera':
      return [idDeVariable(suceso.variable), idDeTrozo(suceso.trozo), PROGRAMA];
    case 'pone':
    case 'quita':
      return [idDeHueco(suceso.hueco), PROGRAMA];
    case 'termina':
      return [
        PROGRAMA,
        ...(suceso.fin.como === 'fuga' ? suceso.fin.trozos.map(idDeTrozo) : []),
        ...('trozo' in suceso.fin ? [idDeTrozo(suceso.fin.trozo)] : []),
      ];
    // Prestar un trozo no lo cambia, ni a él ni a la variable que lo señala.
    case 'usa':
    case 'comprueba':
    case 'cambia-de-camino':
      return [PROGRAMA];
    case 'no-procede':
      return [];
  }
}

export function narrar(suceso: Suceso): Narracion {
  const narracion = { texto: contar(suceso), piezas: piezasDe(suceso) };
  const indefinido = suceso.tipo === 'termina' && 'trozo' in suceso.fin;
  return indefinido ? { ...narracion, categoria: 'norma' } : narracion;
}

export function describir(accion: Accion, { configuracion, ahora, fin }: Estado): string {
  switch (accion.tipo) {
    case 'seguir': {
      const paso = compilar(configuracion)[ahora];
      return paso === undefined || fin !== null ? 'Acaba el programa' : `Ejecuta \`${enC(paso)}\``;
    }
    case 'poner': {
      const { hueco, variable } = accion;
      const estaba = configuracion.puestos.some((otro) => otro.hueco === hueco && otro.variable === variable);
      return `${estaba ? 'Quita' : 'Pon'} \`free(${variable})\` ${estaba ? 'del' : 'en el'} hueco ${hueco}`;
    }
    case 'camino':
      return accion.falla ? 'Haz que algo falle a mitad de camino' : 'Haz que no falle nada';
  }
}
