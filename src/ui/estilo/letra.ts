/** Generado por `pnpm fuentes` (herramientas/fuentes/preparar.ts). No se edita a mano. */

/** Archivos de letra que la página de lectura pide antes de pintar, para precargarlos. */
export const LETRA_ESENCIAL = [
  '/fuentes/estratos-texto-400-nucleo.4e67e0f729.woff2',
  '/fuentes/estratos-texto-400-cursiva-nucleo.3e8ac37eb0.woff2',
  '/fuentes/estratos-texto-600-nucleo.bd7aeb5a0a.woff2',
  '/fuentes/estratos-interfaz-400-700-nucleo.de88e93372.woff2',
  '/fuentes/estratos-codigo-400-nucleo.2475661919.woff2',
] as const;

/**
 * Todos los archivos, con los caracteres que trae cada uno. Con `font-display: optional`, un archivo
 * que no llega a tiempo no se usa en toda la visita: la página que lleve caracteres de una parte que
 * no es esencial (una «ł», una flecha rara) precarga también ese archivo.
 */
export const ARCHIVOS_DE_LETRA = [
  {
    familia: 'texto',
    peso: 400,
    estilo: 'normal',
    parte: 'nucleo',
    ruta: '/fuentes/estratos-texto-400-nucleo.4e67e0f729.woff2',
    rango:
      'U+20-7E, U+A0-FF, U+2002-200B, U+2010-2015, U+2018-2022, U+2026, U+202F-2030, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2190-2193, U+2212, U+2248, U+2260, U+2264-2265',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'normal',
    parte: 'europeo',
    ruta: '/fuentes/estratos-texto-400-europeo.39a40f188d.woff2',
    rango: 'U+100-148, U+14A-17F, U+2B0-2FF',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'normal',
    parte: 'latin',
    ruta: '/fuentes/estratos-texto-400-latin.001c4350bd.woff2',
    rango: 'U+180-24F, U+300-33F, U+346-36F, U+1E00-1EFF',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'normal',
    parte: 'signos',
    ruta: '/fuentes/estratos-texto-400-signos.8df3e866f0.woff2',
    rango:
      'U+2000-2001, U+200C-200F, U+2016-2017, U+2023-2025, U+2027-202E, U+2031, U+2034-2038, U+203B-2042, U+204A, U+2053, U+2057, U+2060-2063, U+206A-2071, U+2074-208E, U+2090-209C, U+20A0-20AB, U+20AD-20C0, U+210C, U+2113, U+2116-2117, U+211F, U+2122-2123, U+2126, U+212D, U+2135, U+214F-218B, U+2194-219B, U+21A8, U+21AE, U+21B6-21B7, U+21BA-21BB, U+21D0-21D5, U+2202-2206, U+220F, U+2211, U+2213, U+2215, U+2219-221A, U+221E, U+2221, U+2225-2228, U+222B, U+2234-2235, U+223C, U+225F, U+2261-2262, U+226E-226F, U+2282-2287, U+22BB-22BD, U+2308-230B, U+2318, U+231C-231F, U+2329-232A, U+239B-23AD, U+23D1-23D6, U+2713, U+2717, U+27C2, U+27E6-27EB, U+2980, U+2AFD',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'normal',
    parte: 'cajas',
    ruta: '/fuentes/estratos-texto-400-cajas.aa41243ca1.woff2',
    rango: 'U+2423, U+25C9-25CC',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'italic',
    parte: 'nucleo',
    ruta: '/fuentes/estratos-texto-400-cursiva-nucleo.3e8ac37eb0.woff2',
    rango:
      'U+20-7E, U+A0-FF, U+2002-200B, U+2010-2015, U+2018-2022, U+2026, U+202F-2030, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2190-2193, U+2212, U+2248, U+2260, U+2264-2265',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'italic',
    parte: 'europeo',
    ruta: '/fuentes/estratos-texto-400-cursiva-europeo.261724d62a.woff2',
    rango: 'U+100-148, U+14A-17F, U+2B0-2FF',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'italic',
    parte: 'latin',
    ruta: '/fuentes/estratos-texto-400-cursiva-latin.d8a2bfc186.woff2',
    rango: 'U+180-24F, U+300-33F, U+346-36F, U+1E00-1EFF',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'italic',
    parte: 'signos',
    ruta: '/fuentes/estratos-texto-400-cursiva-signos.cf0625d2c3.woff2',
    rango:
      'U+2000-2001, U+200C-200F, U+2016-2017, U+2023-2025, U+2027-202E, U+2031, U+2034-2038, U+203B-2042, U+204A, U+2053, U+2057, U+2060-2063, U+206A-2071, U+2074-208E, U+2090-209C, U+20A0-20AB, U+20AD-20C0, U+210C, U+2113, U+2116-2117, U+211F, U+2122-2123, U+2126, U+212D, U+2135, U+214F-218B, U+2194-219B, U+21A8, U+21AE, U+21B6-21B7, U+21BA-21BB, U+21D0-21D5, U+2202-2206, U+220F, U+2211, U+2213, U+2215, U+2219-221A, U+221E, U+2221, U+2225-2228, U+222B, U+2234-2235, U+223C, U+225F, U+2261-2262, U+226E-226F, U+2282-2287, U+22BB-22BD, U+2308-230B, U+2318, U+231C-231F, U+2329-232A, U+239B-23AD, U+23D1-23D6, U+2713, U+2717, U+27C2, U+27E6-27EB, U+2980, U+2AFD',
  },
  {
    familia: 'texto',
    peso: 400,
    estilo: 'italic',
    parte: 'cajas',
    ruta: '/fuentes/estratos-texto-400-cursiva-cajas.79b4d80696.woff2',
    rango: 'U+2423, U+25C9-25CC',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'normal',
    parte: 'nucleo',
    ruta: '/fuentes/estratos-texto-600-nucleo.bd7aeb5a0a.woff2',
    rango:
      'U+20-7E, U+A0-FF, U+2002-200B, U+2010-2015, U+2018-2022, U+2026, U+202F-2030, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2190-2193, U+2212, U+2248, U+2260, U+2264-2265',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'normal',
    parte: 'europeo',
    ruta: '/fuentes/estratos-texto-600-europeo.3198c1d05e.woff2',
    rango: 'U+100-148, U+14A-17F, U+2B0-2FF',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'normal',
    parte: 'latin',
    ruta: '/fuentes/estratos-texto-600-latin.fad19e2d63.woff2',
    rango: 'U+180-24F, U+300-33F, U+346-36F, U+1E00-1EFF',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'normal',
    parte: 'signos',
    ruta: '/fuentes/estratos-texto-600-signos.ac1b714a43.woff2',
    rango:
      'U+2000-2001, U+200C-200F, U+2016-2017, U+2023-2025, U+2027-202E, U+2031, U+2034-2038, U+203B-2042, U+204A, U+2053, U+2057, U+2060-2063, U+206A-2071, U+2074-208E, U+2090-209C, U+20A0-20AB, U+20AD-20C0, U+210C, U+2113, U+2116-2117, U+211F, U+2122-2123, U+2126, U+212D, U+2135, U+214F-218B, U+2194-219B, U+21A8, U+21AE, U+21B6-21B7, U+21BA-21BB, U+21D0-21D5, U+2202-2206, U+220F, U+2211, U+2213, U+2215, U+2219-221A, U+221E, U+2221, U+2225-2228, U+222B, U+2234-2235, U+223C, U+225F, U+2261-2262, U+226E-226F, U+2282-2287, U+22BB-22BD, U+2308-230B, U+2318, U+231C-231F, U+2329-232A, U+239B-23AD, U+23D1-23D6, U+2713, U+2717, U+27C2, U+27E6-27EB, U+2980, U+2AFD',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'normal',
    parte: 'cajas',
    ruta: '/fuentes/estratos-texto-600-cajas.6fa41378ef.woff2',
    rango: 'U+2423, U+25C9-25CC',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'italic',
    parte: 'nucleo',
    ruta: '/fuentes/estratos-texto-600-cursiva-nucleo.cc499e2771.woff2',
    rango:
      'U+20-7E, U+A0-FF, U+2002-200B, U+2010-2015, U+2018-2022, U+2026, U+202F-2030, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2190-2193, U+2212, U+2248, U+2260, U+2264-2265',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'italic',
    parte: 'europeo',
    ruta: '/fuentes/estratos-texto-600-cursiva-europeo.d48703e9e8.woff2',
    rango: 'U+100-148, U+14A-17F, U+2B0-2FF',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'italic',
    parte: 'latin',
    ruta: '/fuentes/estratos-texto-600-cursiva-latin.36f4fb2125.woff2',
    rango: 'U+180-24F, U+300-33F, U+346-36F, U+1E00-1EFF',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'italic',
    parte: 'signos',
    ruta: '/fuentes/estratos-texto-600-cursiva-signos.6cc0f45d7b.woff2',
    rango:
      'U+2000-2001, U+200C-200F, U+2016-2017, U+2023-2025, U+2027-202E, U+2031, U+2034-2038, U+203B-2042, U+204A, U+2053, U+2057, U+2060-2063, U+206A-2071, U+2074-208E, U+2090-209C, U+20A0-20AB, U+20AD-20C0, U+210C, U+2113, U+2116-2117, U+211F, U+2122-2123, U+2126, U+212D, U+2135, U+214F-218B, U+2194-219B, U+21A8, U+21AE, U+21B6-21B7, U+21BA-21BB, U+21D0-21D5, U+2202-2206, U+220F, U+2211, U+2213, U+2215, U+2219-221A, U+221E, U+2221, U+2225-2228, U+222B, U+2234-2235, U+223C, U+225F, U+2261-2262, U+226E-226F, U+2282-2287, U+22BB-22BD, U+2308-230B, U+2318, U+231C-231F, U+2329-232A, U+239B-23AD, U+23D1-23D6, U+2713, U+2717, U+27C2, U+27E6-27EB, U+2980, U+2AFD',
  },
  {
    familia: 'texto',
    peso: 600,
    estilo: 'italic',
    parte: 'cajas',
    ruta: '/fuentes/estratos-texto-600-cursiva-cajas.148698d39b.woff2',
    rango: 'U+2423, U+25C9-25CC',
  },
  {
    familia: 'interfaz',
    peso: [400, 700],
    estilo: 'normal',
    parte: 'nucleo',
    ruta: '/fuentes/estratos-interfaz-400-700-nucleo.de88e93372.woff2',
    rango:
      'U+20-7E, U+A0-FF, U+2009, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2191, U+2193, U+2212',
  },
  {
    familia: 'interfaz',
    peso: [400, 700],
    estilo: 'normal',
    parte: 'europeo',
    ruta: '/fuentes/estratos-interfaz-400-700-europeo.a8c01e5148.woff2',
    rango: 'U+100-130, U+132-151, U+154-17F, U+2B9-2BA, U+2BC, U+2C7, U+2C9, U+2DD',
  },
  {
    familia: 'interfaz',
    peso: [400, 700],
    estilo: 'normal',
    parte: 'latin',
    ruta: '/fuentes/estratos-interfaz-400-700-latin.250c4f6659.woff2',
    rango:
      'U+18F, U+192, U+19D, U+1A0-1A1, U+1AF-1B0, U+1C4-1DC, U+1E6-1E7, U+1EA-1EB, U+1FA-21B, U+22A-22D, U+230-233, U+237, U+300-301, U+303-304, U+308-309, U+323, U+1E24-1E25, U+1E62-1E63, U+1E6C-1E6D, U+1E80-1E85, U+1E9E, U+1EF2-1EF9',
  },
  {
    familia: 'interfaz',
    peso: [400, 700],
    estilo: 'normal',
    parte: 'signos',
    ruta: '/fuentes/estratos-interfaz-400-700-signos.551ce6a07f.woff2',
    rango:
      'U+20A1, U+20A3-20A4, U+20A6-20A7, U+20A9, U+20AB, U+20AD, U+20B1-20B2, U+20B5, U+20B9-20BA, U+20BC-20BD, U+2113',
  },
  {
    familia: 'codigo',
    peso: 400,
    estilo: 'normal',
    parte: 'nucleo',
    ruta: '/fuentes/estratos-codigo-400-nucleo.2475661919.woff2',
    rango:
      'U+20-7E, U+A0-FF, U+2002-200B, U+2010-2015, U+2018-2022, U+2026, U+202F-2030, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2190-2193, U+2212, U+2248, U+2260, U+2264-2265',
  },
  {
    familia: 'codigo',
    peso: 400,
    estilo: 'normal',
    parte: 'europeo',
    ruta: '/fuentes/estratos-codigo-400-europeo.bd2e5de6e9.woff2',
    rango: 'U+100-17F, U+2B0-2FF',
  },
  {
    familia: 'codigo',
    peso: 400,
    estilo: 'normal',
    parte: 'latin',
    ruta: '/fuentes/estratos-codigo-400-latin.7bc76c0b77.woff2',
    rango: 'U+180-24F, U+300-36F, U+1E00-1EFF',
  },
  {
    familia: 'codigo',
    peso: 400,
    estilo: 'normal',
    parte: 'griego',
    ruta: '/fuentes/estratos-codigo-400-griego.720a7cbf69.woff2',
    rango: 'U+370-377, U+37A-37F, U+384-38A, U+38C, U+38E-3A1, U+3A3-3E1, U+3F0-3FF',
  },
  {
    familia: 'codigo',
    peso: 400,
    estilo: 'normal',
    parte: 'signos',
    ruta: '/fuentes/estratos-codigo-400-signos.1065c82805.woff2',
    rango:
      'U+2000-2001, U+200C-200D, U+2016-2017, U+2023-2025, U+2027, U+2031, U+2034-2038, U+203B-2043, U+2045-2064, U+2070-2071, U+2074-208E, U+2090-209C, U+20A1, U+20A3-20A9, U+20AB, U+20AD-20AF, U+20B1-20B5, U+20B8-20B9, U+20BD, U+20BF-20C0, U+2100-2103, U+2105-2109, U+210D-210F, U+2113, U+2115-211A, U+211D, U+2120-2122, U+2124, U+2126-2127, U+2129-212B, U+212E, U+2132, U+2135-2149, U+214B, U+214D-214E, U+2150-215E, U+2160-218B, U+2194-21E9, U+21F1-21F3, U+21F5-21FC, U+2200-2211, U+2213-2247, U+2249-225F, U+2261-2263, U+2266-22D7, U+22DA-22FF, U+2302, U+2305-2306, U+2308-230B, U+2310-2311, U+2319, U+231C-2321, U+2329-232A, U+2336-237A, U+237D, U+2388-238A, U+2394-2395, U+239B-23AE, U+23B0-23B3, U+23CF, U+23E8-23EF, U+23F4-23FE, U+2713-2718, U+27C2, U+27DC, U+27E6-27EB, U+27EE-27EF, U+27F5-27F6, U+27FB-27FC, U+2908-290B, U+2912-2913, U+2921-2926, U+294A-294D, U+2982-2984, U+2987-2988, U+29A2, U+29D1-29D7, U+29E8-29E9, U+29EB, U+29F4, U+2A00-2A02, U+2A11-2A16, U+2A1F, U+2A25, U+2A2A, U+2A2F-2A30, U+2A3E-2A40, U+2A53-2A54, U+2A66-2A67, U+2A6A, U+2A6D-2A6E, U+2A7D-2A7E, U+2A85-2A8A, U+2AAF-2ABA, U+2AFD',
  },
  {
    familia: 'codigo',
    peso: 400,
    estilo: 'normal',
    parte: 'cajas',
    ruta: '/fuentes/estratos-codigo-400-cajas.f1f1699d65.woff2',
    rango: 'U+2400-2426, U+2500-25FF',
  },
] as const;
