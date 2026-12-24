/// Un sitio de la tabla. Con la 5-tupla entera serían trece bytes más.
#[derive(Clone, Copy)]
#[repr(C)]
pub struct Entrada {
    pub huella: u64,
    pub servidor: u32,
    pub ultima: u32,
}

/// Dieciséis mil sitios en grupos de cuatro, uno por línea de caché.
#[repr(C, align(64))]
pub struct Tabla {
    grupos: [[Entrada; 4]; 4096],
}

/// A qué servidor fue el último paquete de esta conexión.
#[unsafe(no_mangle)]
pub fn busca(tabla: &Tabla, huella: u64) -> Option<u32> {
    let grupo = &tabla.grupos[huella as usize % 4096];
    grupo
        .iter()
        .find(|una| una.huella == huella)
        .map(|una| una.servidor)
}

#[unsafe(no_mangle)]
pub static UN_GRUPO: [Entrada; 4] = [
    Entrada {
        huella: 0x9c1f_44d0_7b32_a007,
        servidor: 21,
        ultima: 1200,
    },
    Entrada {
        huella: 0x03e8_5a19_c44d_1007,
        servidor: 7,
        ultima: 1187,
    },
    Entrada {
        huella: 0,
        servidor: 0,
        ultima: 0,
    },
    Entrada {
        huella: 0,
        servidor: 0,
        ultima: 0,
    },
];
