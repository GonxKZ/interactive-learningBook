/** Lo que se cuenta de cada suceso, para quien no está mirando el dibujo. */
import type { Narracion } from '../../nucleo/motor.ts';
import { enumerar } from '../comun/frases.ts';
import type { Suceso } from './sucesos.ts';

type De<Tipo extends Suceso['tipo']> = Extract<Suceso, { tipo: Tipo }>;

const narrarBorrado = ({ clase, antes, despues, porque }: De<'borra'>): string =>
  porque === null
    ? `En \`${clase}\`, \`${antes}\` no tiene nada que borrar y se queda igual.`
    : `En \`${clase}\`, \`${antes}\` se queda en \`${despues}\`. ${porque}`;

function narrarPuente({ clase, por, pedido, escrito, conversiones }: De<'puente'>): string {
  const convierte =
    conversiones.length === 0
      ? 'no hace más que llamar al otro'
      : `comprueba que le llega algo de la clase \`${enumerar(conversiones)}\` y llama al otro`;
  return `\`${por}\` tiene \`${pedido}\` y en \`${clase}\` ha quedado \`${escrito}\`. Para la máquina virtual son dos métodos distintos. \`javac\` añade a \`${clase}\` un puente, \`${pedido}\`, que ${convierte}.`;
}

function narrarLinea({ variable, escrita, instruccion, alVolver, sinComprobar }: De<'compila'>): string {
  const partes = [`Con \`${variable}\`, la línea \`${escrita}\` se compila como \`${instruccion}\`.`];
  if (alVolver !== null) {
    partes.push(
      `Detrás va un \`checkcast ${alVolver}\`: el descriptor ya no dice de qué clase es lo que vuelve, y hay que mirarlo.`,
    );
  }
  if (sinComprobar) {
    partes.push(
      'La variable no dice de qué es, y `javac` no puede comprobar el argumento. Avisa de que en el archivo hay algo así, y con `-Xlint:unchecked` dice que es esta línea.',
    );
  }
  return partes.join(' ');
}

function narrarBusqueda({ objeto, metodo, clase, esPuente }: De<'encuentra'>): string {
  if (esPuente) return `El objeto es de la clase \`${objeto}\`. Se busca ahí \`${metodo}\` y sale el puente.`;
  return clase === objeto
    ? `El objeto es de la clase \`${objeto}\`. Se busca ahí \`${metodo}\` y se encuentra.`
    : `El objeto es de la clase \`${objeto}\` y no tiene ningún \`${metodo}\`. Se sube a \`${clase}\`, que sí lo tiene.`;
}

function narrarGuardado({ clase, metodo, valor, cuenta, prometia }: De<'guarda'>): string {
  const partes = [`\`${metodo}\`, el de \`${clase}\`, guarda \`${valor}\`.`];
  if (cuenta !== null) {
    partes.push(
      cuenta.sube
        ? `\`${cuenta.nombre}\` pasa a valer ${cuenta.vale}.`
        : `El que se escribió en la clase hija no se ha enterado: \`${cuenta.nombre}\` sigue valiendo ${cuenta.vale}.`,
    );
  }
  if (prometia !== null) {
    partes.push(`Aquí tenía que haber un \`${prometia}\`, y no ha saltado ningún error.`);
  }
  return partes.join(' ');
}

function narrarComprobacion({ espera, llega, valor, sirve }: De<'comprueba'>): string {
  if (llega === null) return 'Ha vuelto un `null`, que vale para cualquier tipo.';
  return sirve
    ? `De vuelta en la línea, se comprueba que \`${valor}\` es de la clase \`${espera}\`. Lo es, y la variable lo recibe.`
    : `De vuelta en la línea, hacía falta algo de la clase \`${espera}\`, y lo que vuelve es de la clase \`${llega}\`. Salta una \`ClassCastException\` aquí, aunque esta línea no ha hecho nada malo.`;
}

const narrarConversion = ({ espera, llega, sirve, metodo }: De<'convierte'>): string =>
  sirve
    ? `El puente comprueba que lo que llega es de la clase \`${espera}\`. Lo es, y llama a \`${metodo}\`.`
    : `El puente espera algo de la clase \`${espera}\`, y lo que llega es de la clase \`${llega}\`. Salta una \`ClassCastException\` antes de tocar nada.`;

function contar(suceso: Exclude<Suceso, { tipo: 'sin-variable' | 'lleno' | 'acabado' }>): string {
  switch (suceso.tipo) {
    case 'borra':
      return narrarBorrado(suceso);
    case 'puente':
      return narrarPuente(suceso);
    case 'compila':
      return narrarLinea(suceso);
    case 'no-compila':
      return `Con \`${suceso.variable}\`, la línea \`${suceso.escrita}\` no compila. \`javac\` dice \`${suceso.error}\`.`;
    case 'encuentra':
      return narrarBusqueda(suceso);
    case 'no-encuentra':
      return `El objeto es de la clase \`${suceso.objeto}\`. Ni ella ni las clases de las que hereda tienen \`${suceso.metodo}\`, y salta un \`AbstractMethodError\`.`;
    case 'convierte':
      return narrarConversion(suceso);
    case 'guarda':
      return narrarGuardado(suceso);
    case 'devuelve':
      return `\`${suceso.metodo}\` devuelve \`${suceso.valor}\`.${suceso.compara ? ' Las dos cajas llevan un 42: son iguales.' : ''}${suceso.queda ? ' Falta mirar de qué clase es.' : ''}`;
    case 'comprueba':
      return narrarComprobacion(suceso);
    case 'escribe':
      return `Queda escrita la línea \`${suceso.escrita}\`.`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'sin-variable':
      return { texto: 'En este programa no hay ninguna variable así.', piezas: [] };
    case 'lleno':
      return { texto: `No caben más de ${suceso.maximo} líneas.`, piezas: [] };
    case 'acabado':
      return { texto: 'Ya se ha compilado y ejecutado todo.', piezas: [] };
    case 'guarda':
    case 'borra':
    case 'compila':
    case 'no-compila':
    case 'puente':
    case 'convierte':
    case 'encuentra':
    case 'no-encuentra':
    case 'devuelve':
    case 'comprueba':
    case 'escribe':
      return { texto: contar(suceso), piezas: suceso.piezas };
  }
}
