/** El byte va de la cola a las dos versiones a la vez, y el mensaje, de `texto` a los entregados. */
import type { Suceso } from '#dominio/instrumentos/ins-maquina-de-estados-o-hilo/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] => {
  // Un mensaje sale de `texto` cuando ya ha entrado su última letra.
  const conEntrega = sucesos.some(({ tipo }) => tipo === 'entrega');
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    const conversacion = `conversacion-${suceso.tipo === 'no-admite' ? 0 : suceso.conversacion}`;
    const tramo = conEntrega ? ([0, 0.5] as const) : ([0, 1] as const);
    switch (suceso.tipo) {
      case 'lee-cifra': {
        const donde = suceso.quien === 'maquina' ? 'faltan' : 'cifra';
        return [
          { desde: conversacion, hacia: `${conversacion}/${suceso.quien}/${donde}`, que: suceso.byte, tramo },
        ];
      }
      case 'guarda-letra':
      case 'fuera-de-texto':
        return [
          { desde: conversacion, hacia: `${conversacion}/${suceso.quien}/texto`, que: suceso.byte, tramo },
        ];
      case 'entrega':
        return [
          {
            desde: `${conversacion}/${suceso.quien}/texto`,
            hacia: `${conversacion}/${suceso.quien}/entregados`,
            que: suceso.texto === '' ? 'vacío' : suceso.texto,
            tramo: [0.5, 1],
          },
        ];
      case 'nada-por-llegar':
      case 'no-admite':
      case 'no-existe':
      case 'ya-rota':
        return [];
    }
  });
};
