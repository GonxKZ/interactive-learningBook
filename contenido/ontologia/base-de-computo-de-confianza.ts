import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'base-de-computo-de-confianza',
  nombre: 'base de cómputo de confianza',
  ingles: 'trusted computing base',
  variantes: ['TCB', 'base de confianza'],
  necesidad:
    'Para asegurar que nadie ve la dirección de otro hay que leerse todo el código que podría enseñarla.',
  definicion:
    'Las partes de un sistema que tienen que funcionar bien para que se cumpla una regla de seguridad. Un fallo en cualquiera de ellas la puede romper, y uno en las demás, no.',
  frontera:
    'Cada regla tiene la suya. Confianza no quiere decir que sean de fiar, sino que no queda más remedio que fiarse.',
  falsosAmigos: [
    { palabra: 'confianza', idioma: 'es', aclaracion: 'Cuanto más pequeña es, menos hay que revisar.' },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    { recurso: '16_lib_2020_google_bsrs_06_design_understandability', lugar: '«Security Boundaries»' },
    {
      recurso: '16_lib_2020_google_bsrs_06_design_understandability',
      lugar: '«Small TCBs and strong security boundaries»',
    },
  ],
});
