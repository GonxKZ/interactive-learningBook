/** Cómo se cuenta lo que hace la máquina con cada evento. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { nombreDe, transicionDe } from './maquina.ts';
import { idDeEstado } from './piezas.ts';
import { hojaActiva, type Accion, type Estado, type Suceso } from './simulacion.ts';

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'coge':
      return {
        texto: `Sale de la cola «${suceso.evento}». Se le pregunta primero a «${suceso.quien.nombre}», el estado de más adentro.`,
        piezas: ['cola', idDeEstado(suceso.quien.id)],
      };
    case 'sube':
      return {
        texto: `El estado «${suceso.quien.nombre}» no tiene nada escrito para «${suceso.evento}». Se le pregunta a «${suceso.hacia.nombre}», que lo contiene.`,
        piezas: [idDeEstado(suceso.quien.id), idDeEstado(suceso.hacia.id)],
      };
    case 'se-olvida':
      return {
        texto: `El estado «${suceso.quien.nombre}» no tiene nada escrito para «${suceso.evento}» y no lo contiene nadie. El evento se olvida.`,
        piezas: [idDeEstado(suceso.quien.id)],
      };
    case 'trata':
      return {
        texto: `Lo trata «${suceso.quien.nombre}». Con «${suceso.evento}» hay que ir a «${suceso.hacia.nombre}».`,
        piezas: [idDeEstado(suceso.quien.id)],
      };
    case 'sale':
      return {
        texto: `Sale de «${suceso.quien.nombre}».`,
        piezas: ['maquina', idDeEstado(suceso.quien.id)],
      };
    case 'entra':
      return {
        texto: `Entra en «${suceso.quien.nombre}».`,
        piezas: ['maquina', idDeEstado(suceso.quien.id)],
      };
    case 'llega':
      return {
        texto: suceso.espera
          ? `Llega «${suceso.evento}» con otro evento a medias. Se queda en la cola hasta que se acabe con él.`
          : `Llega «${suceso.evento}» y se pone en la cola.`,
        piezas: ['cola'],
      };
    case 'cola-llena':
      return { texto: `La cola está llena, y «${suceso.evento}» se pierde.` };
    case 'no-existe':
      return { texto: `Esta máquina no tiene ninguna transición con «${suceso.evento}».` };
    case 'nada-que-hacer':
      return { texto: 'No queda ningún evento. La máquina se queda como está hasta que llegue otro.' };
  }
}

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'mandar') return `Llega el evento «${accion.evento}»`;
  const { maquina, cola, fase } = estado;
  const llamar = (id: string): string => `«${nombreDe(maquina, id)}»`;
  switch (fase.tipo) {
    case 'quieta': {
      const [evento] = cola;
      return evento === undefined
        ? 'No queda ningún evento'
        : `Se saca «${evento}» de la cola y se le pregunta a ${llamar(hojaActiva(estado))}`;
    }
    case 'pregunta':
      return transicionDe(maquina, fase.quien, fase.evento) === undefined
        ? `El estado ${llamar(fase.quien)} no sabe qué hacer con «${fase.evento}»`
        : `El estado ${llamar(fase.quien)} se hace cargo de «${fase.evento}»`;
    case 'cambia': {
      const [sale] = fase.salen;
      return sale === undefined
        ? `Se entra en ${llamar(fase.entran[0] ?? '')}`
        : `Se sale de ${llamar(sale)}`;
    }
  }
}
