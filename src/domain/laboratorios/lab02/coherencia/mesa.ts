import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeCoherencia } from './escenarios.ts';
import { motorDeCoherencia } from './motor.ts';
import type {
  AccionDeCoherencia,
  ConfiguracionDeCoherencia,
  EstadoDeCoherencia,
  SucesoDeCoherencia,
} from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab02/coherencia',
  titulo: 'Coherencia de caché entre varios núcleos',
  resumen:
    'Enseña cómo MSI, MESI, MOESI y un directorio mantienen una vista coherente de cada línea de 64 bytes entre dos y cuatro núcleos, y por qué la compartición falsa multiplica las invalidaciones.',
  representa: [
    'Las transiciones de estado estables de MSI, MESI, MOESI sobre bus y MESI sobre directorio dirigidas por la misma tabla que se enseña en pantalla.',
    'El contenido de dos campos independientes dentro de cada línea de 64 bytes para ver el efecto del relleno sobre la compartición falsa.',
    'Los invariantes de un solo escritor o muchos lectores (SWMR) y de valor de los datos en cada paso.',
  ],
  omite: [
    'Los estados transitorios de buses divididos y carreras simultáneas en vuelo (por ejemplo ISAD, IMAD o SMAD en las tablas 7.11 y 8.1 de Nagarajan y otros): aquí cada transacción se ordena y concluye atómicamente en un paso.',
    'Los tiempos reales dependen de la topología del chip (anillo, malla o enlace entre complejos): las latencias del reloj (4, 40 y 100 ciclos) son ilustrativas.',
  ],
  fuentes: [
    {
      recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed',
      lugar: '§2.3, cap. 7 (tablas 7.5, 7.11 y 7.14) y cap. 8 (fig. 8.3)',
    },
    { recurso: 'ref-papamarcos-patel-1984-illinois-mesi', lugar: 'protocolo MESI de Illinois' },
    { recurso: 'ostrovsky-2010-gallery-cache-effects', lugar: 'ejemplo 6 (compartición falsa)' },
  ],
};

export const mesaDeCoherencia: Mesa<
  ConfiguracionDeCoherencia,
  EstadoDeCoherencia,
  AccionDeCoherencia,
  SucesoDeCoherencia
> = {
  ficha,
  motor: motorDeCoherencia,
  escenarios: escenariosDeCoherencia,
};

export default registrar(mesaDeCoherencia);
