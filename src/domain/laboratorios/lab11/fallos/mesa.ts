/** Fallos en cadena: qué pasa cuando una compra depende de cuatro servicios y uno falla. */
import type { Mesa } from '../../nucleo/motor.ts';
import { registrar } from '../../nucleo/motor.ts';
import { ESCENAS } from './escenas.ts';
import { motorDeFallos } from './motor.ts';
import type { AccionDeFallos, ConfiguracionDeFallos, EstadoDeFallos, SucesoDeFallos } from './tipos.ts';

export const mesaDeFallos: Mesa<ConfiguracionDeFallos, EstadoDeFallos, AccionDeFallos, SucesoDeFallos> = {
  ficha: {
    id: 'lab11/fallos',
    titulo: 'Una compra que pasa por cuatro servicios',
    resumen:
      'Cuando un servicio falla, lo que hacen los demás para arreglarlo puede ser peor que el fallo. Aquí se compensan compras, se repiten peticiones y se atascan colas para ver qué protege de qué.',
    representa: [
      'La saga con sus compensaciones, del último paso al primero, con un coordinador o sin él.',
      'Mensajes que se pierden, se repiten y se adelantan. El lector elige cuál llega antes, y el libro recorre todas las historias posibles.',
      'La clave que hace que repetir una petición no repita su efecto, y el apunte que impide atender una petición ya anulada.',
      'Colas con puestos, plazo y límite. Con llegadas y servicios al azar dan la misma longitud media que predice la teoría de colas. La ley de Little se comprueba a cada paso, y sirve para saber que no se pierde ningún cliente.',
      'Reintentos en el acto o con espera creciente y al azar, y el trabajo que se hace para llamadas que ya no espera nadie.',
      'El cortacircuitos con sus tres estados y los compartimentos de hilos.',
    ],
    omite: [
      'Los tiempos son redondos y están elegidos para que se vea el fenómeno en un segundo: 40 ms por cobro, 200 ms de plazo. No son medidas de ningún sistema.',
      'En la compra suelta, cada mensaje tarda lo mismo y las esperas se suman una detrás de otra. El tiempo solo sirve para comparar dos historias entre sí.',
      'En la compra, un mensaje a un servicio apagado espera a que vuelva, como si lo guardara una cola. Por una red sin nada en medio se perdería, y así pasa en la mesa de Raft.',
      'El coordinador nunca se cae. En un sistema real también puede hacerlo, y por eso escribe en disco cada paso antes de darlo.',
      'Las claves se recuerdan para siempre. Un servicio real las borra al cabo de un tiempo, y después de eso vuelve a ser posible cobrar dos veces.',
      'En la tienda, pagos no guarda la clave que evita cobrar dos veces: cada copia de una compra que termina es otro cobro.',
      'En la tienda, dejar de esperar es gratis y las llamadas llegan al instante. En una red de verdad, colgar y volver a llamar también cuesta trabajo.',
      'Con otros números cambia quién gana. Los reintentos en el acto hunden la tienda cuando le queda poco margen; con pagos medio vacío, apenas se notan.',
    ],
    fuentes: [
      { recurso: '16_pap_1987_garcia_molina_salem_sagas_sigmod', lugar: '§1 y §4, p. 1, 2, 5 y 8' },
      { recurso: '16_gui_2026_microsoft_cloud_pattern_saga', lugar: '§ Solution' },
      {
        recurso: '16_gui_2020_aws_builders_library_making_retries_safe_idempotent_apis',
        lugar: 'p. 4, 7 y 8',
      },
      {
        recurso: '16_gui_2019_aws_builders_library_timeouts_retries_backoff_jitter',
        lugar: 'p. 3 a 5',
      },
      {
        recurso: '16_lib_2016_google_sre_22_addressing_cascading_failures',
        lugar: '§ Queue Management, § Retries y § Latency and Deadlines',
      },
      { recurso: '16_gui_2014_fowler_circuit_breaker', lugar: '§ Circuit Breaker' },
      { recurso: '16_gui_2026_microsoft_cloud_pattern_bulkhead', lugar: '§ Solution' },
      { recurso: 'gunther-2008-usl', lugar: '§3.1, p. 4' },
    ],
  },
  motor: motorDeFallos,
  escenarios: ESCENAS,
};

export default registrar(mesaDeFallos);
