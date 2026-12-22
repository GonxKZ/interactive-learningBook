import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'manejador-de-reinicio',
  nombre: 'manejador de reinicio',
  ingles: 'reset handler',
  variantes: ['código de arranque', 'startup code'],
  necesidad:
    'C da por hecho que las variables globales ya tienen su valor cuando empieza `main`, y en un chip recién encendido la SRAM tiene ruido. Falta alguien que se ejecute antes y las prepare.',
  definicion:
    'La primera función del programa que se ejecuta cuando el procesador sale del reinicio. Copia a la SRAM las variables que empiezan con un valor, pone a cero las demás, hace lo que pida el chip y llama a `main`.',
  frontera:
    'La escribe el programa, no el fabricante del procesador, aunque casi siempre se copia de un ejemplo. No la llama ninguna función, así que no tiene adónde volver, y suele acabar en un bucle vacío.',
  falsosAmigos: [
    {
      palabra: 'arranque',
      idioma: 'es',
      aclaracion:
        'En un ordenador, el arranque es el camino de varios programas hasta que Linux está en marcha. Este es solo el del propio programa, y ocupa unas decenas de instrucciones.',
    },
    {
      palabra: 'cargador de arranque',
      idioma: 'es',
      aclaracion:
        'Un *bootloader* es otro programa entero, con su tabla y su manejador de reinicio, que se ejecuta antes y salta al tuyo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-de-vectores',
      vinculo: 'presupone',
      explicacion: 'El procesador lo encuentra porque su dirección está en la segunda palabra.',
    },
    {
      termino: 'guion-de-enlazado',
      vinculo: 'presupone',
      explicacion: 'Las direcciones entre las que copia y borra las calcula el guion.',
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3.2, p. 2-21' },
    { recurso: 'memfault-2019-zero-to-main-1', lugar: 'Writing a Reset_Handler' },
  ],
});
