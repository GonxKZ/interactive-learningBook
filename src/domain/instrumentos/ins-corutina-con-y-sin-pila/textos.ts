/** Lo que se cuenta en cada paso, en las dos máquinas, y lo que dice cada botón. */
import { CONSUMIDOR, PRODUCTOR, cadenaDe, hitoQueToca, sabeParar, valorDe } from './corutina.ts';
import type { Accion, Estado, Hito, Maquina } from './corutina.ts';

const enCodigo = (funcion: string): string => `\`${funcion}\``;

function contarLaBajada(antes: Estado, { fallo }: Maquina): string {
  const [, primera = '', ...demas] = cadenaDe(antes);
  const cede = demas.at(-1);
  const llama =
    cede === undefined
      ? `${enCodigo(PRODUCTOR)} llama a ${enCodigo(primera)}. Con pila, su marco va encima del anterior.`
      : `${enCodigo(PRODUCTOR)} llama a ${enCodigo(primera)}, y así hasta ${enCodigo(cede)}. Con pila, cada marco va encima del anterior.`;
  if (fallo !== null)
    return `${llama} Sin pila hay un error en ${enCodigo(fallo.en)}. Para esperar a una función que se para, tendría que poder pararse ella.`;
  const todas = cadenaDe(antes).every((funcion) => sabeParar(antes, funcion));
  if (!todas) return `${llama} Sin pila también, pero esa pila es del consumidor.`;
  return cede === undefined
    ? `${llama} Sin pila, ${enCodigo(primera)} tiene su propio objeto, y ${enCodigo(PRODUCTOR)} la espera.`
    : `${llama} Sin pila, cada función tiene su propio objeto, y la que llama espera a la llamada.`;
}

const lasQueVuelven = (cuantas: number): string =>
  cuantas === 1
    ? 'Sin pila vuelve la función, y lo suyo se queda en su objeto.'
    : `Sin pila vuelven ${cuantas} funciones, una detrás de otra, y lo suyo se queda en sus objetos.`;

function contarQueCede(antes: Estado, { fallo, vueltas }: Maquina): string {
  const cede = cadenaDe(antes).at(-1) ?? PRODUCTOR;
  const { length } = antes.con.marcos;
  const guarda =
    length === 1 ? 'y el marco se queda donde estaba' : `y los ${length} marcos se quedan donde estaban`;
  const empieza = `${enCodigo(cede)} cede «${valorDe(antes)}». Con pila se cambia de pila, ${guarda}.`;
  if (antes.sin.fallo !== null) return empieza;
  return fallo === null
    ? `${empieza} ${lasQueVuelven(vueltas)}`
    : `${empieza} Sin pila no puede parar. Su marco está en la pila del consumidor, que la necesita para seguir.`;
}

function contarQueSigue(antes: Estado): string {
  if (antes.con.marcos.length === 0)
    return `El consumidor la hace seguir. Con pila, se cambia a la suya. Sin pila, ${enCodigo(PRODUCTOR)} se ejecuta en la del consumidor.`;
  const cadena = cadenaDe(antes);
  const cede = cadena.at(-1) ?? PRODUCTOR;
  return cadena.length === 1
    ? `El consumidor la hace seguir y continúa detrás del \`ceder\`, con sus variables como estaban.`
    : `El consumidor la hace seguir y continúa en ${enCodigo(cede)}, que acaba. El productor da otra vuelta y ${cadena.length === 2 ? 'la llama otra vez' : 'baja otra vez hasta ella'}.`;
}

export function contar(antes: Estado, hito: Hito, despues: Estado): string {
  switch (hito) {
    case 'crear':
      return `Se crea la corutina. Con pila, reserva una entera para ella. Sin pila, pide un objeto en el montón donde cabe lo de ${enCodigo(PRODUCTOR)}.`;
    case 'seguir':
      return contarQueSigue(antes);
    case 'bajar':
      return contarLaBajada(antes, despues.sin);
    case 'ceder':
      return contarQueCede(antes, despues.sin);
    case 'usar': {
      const usa = `El consumidor usa «${valorDe(antes)}».`;
      const noLlega = antes.sin.fallo !== null && antes.con.recibido.length === 0;
      return noLlega ? `${usa} En la máquina sin pila no ha llegado nada.` : usa;
    }
    case 'acabar':
      return 'El consumidor la hace seguir por última vez. El productor acaba, y se libera lo que se había guardado.';
  }
}

/** Lo que se dice al cambiar una función, con el programa ya cambiado. */
export const contarElCambio = (despues: Estado, funcion: string): string =>
  sabeParar(despues, funcion)
    ? `${enCodigo(funcion)} pasa a ser una corutina, y quien la llama espera a que acabe. El programa empieza otra vez.`
    : `${enCodigo(funcion)} vuelve a ser una función corriente. El programa empieza otra vez.`;

export function loQueToca(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'convertir')
    return sabeParar(estado, accion.funcion)
      ? `Dejar ${enCodigo(accion.funcion)} como función corriente`
      : `Convertir ${enCodigo(accion.funcion)} en corutina`;
  const hito = hitoQueToca(estado);
  const cede = cadenaDe(estado).at(-1) ?? PRODUCTOR;
  switch (hito) {
    case null:
      return 'Seguir';
    case 'crear':
      return 'Crear la corutina';
    case 'seguir':
    case 'acabar':
      return 'Hacerla seguir';
    case 'bajar':
      return `Bajar hasta ${enCodigo(cede)}`;
    case 'ceder':
      return `Ceder «${valorDe(estado)}»`;
    case 'usar':
      return `Usarlo en el ${CONSUMIDOR}`;
  }
}
