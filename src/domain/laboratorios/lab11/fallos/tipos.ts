/**
 * La mesa mira los fallos a dos escalas. En la primera se sigue una sola compra, mensaje a mensaje; en la
 * segunda, una tienda con muchos clientes a la vez. Cada escena usa una de las dos.
 */
import type { AccionDeCarga, ConfiguracionDeCarga, EstadoDeCarga, SucesoDeCarga } from './carga/tipos.ts';
import type {
  AccionDeCompra,
  ConfiguracionDeCompra,
  EstadoDeCompra,
  SucesoDeCompra,
} from './compra/tipos.ts';

export type ConfiguracionDeFallos = ConfiguracionDeCompra | ConfiguracionDeCarga;
export type EstadoDeFallos = EstadoDeCompra | EstadoDeCarga;
export type AccionDeFallos = AccionDeCompra | AccionDeCarga;
export type SucesoDeFallos = SucesoDeCompra | SucesoDeCarga;
