import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acceso-de-emergencia',
  nombre: 'acceso de emergencia',
  ingles: 'breakglass',
  variantes: ['breakglass', 'romper el cristal'],
  necesidad: 'Los permisos están tan medidos que el día que falla algo nadie puede entrar a arreglarlo.',
  definicion:
    'Una manera prevista de saltarse los permisos cuando no queda otra. Queda apuntado quién la ha usado, y después alguien mira para qué.',
  frontera:
    'Si se usa todas las semanas ha dejado de ser de emergencia, y lo que falta es una operación pequeña que haga eso.',
  falsosAmigos: [
    {
      palabra: 'breakglass',
      idioma: 'en',
      aclaracion: 'Viene de las alarmas de incendios, las de «rompa el cristal en caso de emergencia».',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'minimo-privilegio',
      vinculo: 'presupone',
      explicacion: 'Tiene sentido cuando lo normal es no poder.',
    },
  ],
  citas: [
    { recurso: '16_lib_2020_google_bsrs_05_design_least_privilege', lugar: '«Breakglass»' },
    { recurso: '16_lib_2020_google_bsrs_05_design_least_privilege', lugar: '«Choosing an auditor»' },
  ],
});
