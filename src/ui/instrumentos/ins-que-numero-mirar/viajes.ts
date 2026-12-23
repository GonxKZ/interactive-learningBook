/** Lo que se mueve en cada paso: memoria que pasa de la máquina a una copia, y al revés. */
import type { mesaDeQueNumeroMirar } from '#dominio/instrumentos/ins-que-numero-mirar/instrumento.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { enMib } from './geometria.ts';

interface Paso {
  readonly sucesos: PropsDeVista<typeof mesaDeQueNumeroMirar>['sucesos'];
  readonly anterior: Estado;
  readonly estado: Estado;
}

/** Los trozos que ve una copia y que un paso antes no existían, con el que había en su sitio. */
function estrenados({ anterior, estado }: Paso, proceso: number): readonly (readonly [number, number])[] {
  const [antes, ahora] = [anterior, estado].map(
    ({ procesos }) => procesos.find(({ n }) => n === proceso)?.trozos,
  );
  return (ahora ?? []).flatMap((trozo, parte) => {
    const viejo = antes?.[parte];
    return viejo === undefined || viejo === trozo ? [] : [[viejo, trozo] as const];
  });
}

const olvidar = (mib: number): readonly Omit<Viaje, 'tramo'>[] =>
  mib === 0 ? [] : [{ desde: 'archivos', hacia: 'maquina', que: enMib(mib) }];

function delSuceso(suceso: Suceso, paso: Paso): readonly Omit<Viaje, 'tramo'>[] {
  switch (suceso.tipo) {
    case 'abre':
      return [
        ...olvidar(suceso.expulsados),
        { desde: 'maquina', hacia: `proceso-${suceso.proceso}`, que: enMib(suceso.gastada) },
      ];
    case 'cierra':
    case 'mata':
      return [{ desde: `proceso-${suceso.proceso}`, hacia: 'maquina', que: enMib(suceso.liberada) }];
    case 'escribe':
      return [
        ...olvidar(suceso.expulsados),
        ...estrenados(paso, suceso.proceso).map(([viejo, nuevo]) => ({
          desde: `trozo-${viejo}`,
          hacia: `trozo-${nuevo}`,
          que: enMib(10),
        })),
      ];
    case 'lee':
      return [
        ...olvidar(paso.anterior.cache === 0 ? 0 : suceso.expulsados),
        { desde: 'maquina', hacia: 'archivos', que: enMib(suceso.mib) },
      ];
    case 'nuevo-maximo':
      return olvidar(suceso.expulsados);
    case 'no-cabe':
    case 'no-esta':
    case 'escribe-en-lo-suyo':
    case 'sin-trozo':
    case 'sin-leer':
    case 'mismo-maximo':
      return [];
  }
}

/** En un paso puede haber varios, y van uno detrás de otro. */
export function viajes(paso: Paso): readonly Viaje[] {
  const todos = paso.sucesos.flatMap((suceso) => delSuceso(suceso, paso));
  return todos.map((viaje, turno) => ({
    ...viaje,
    tramo: [turno / todos.length, (turno + 1) / todos.length],
  }));
}
