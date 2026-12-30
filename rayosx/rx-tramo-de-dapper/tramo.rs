use std::cell::Cell;

pub struct Tramo {
    pub traza: u64,
    pub tramo: u64,
    pub padre: u64,
    pub nombre: &'static str,
    pub pide: u64,
    pub recibe: u64,
    pub contesta: u64,
    pub tiene: u64,
}

#[derive(Clone, Copy)]
pub struct Contexto {
    traza: u64,
    tramo: u64,
    se_guarda: bool,
}

thread_local! {
    static AQUI: Cell<Contexto> = const {
        Cell::new(Contexto { traza: 0, tramo: 0, se_guarda: false })
    };
}

/// Ha llegado una petición con esto en la cabecera.
#[unsafe(no_mangle)]
pub fn entra(suyo: &Contexto) {
    AQUI.set(*suyo);
}

/// Una anotación. Si la traza no se guarda, no hay que hacer nada.
#[unsafe(no_mangle)]
pub fn anota(que: u64, guarda: fn(u64, u64, u64)) {
    let suyo = AQUI.get();
    if suyo.se_guarda {
        guarda(que, suyo.traza, suyo.tramo);
    }
}

#[unsafe(no_mangle)]
pub static FOTO: Tramo = Tramo {
    traza: 0xe448_2eff_239f_c724,
    tramo: 5,
    padre: 3,
    nombre: "E.foto",
    pide: 18,
    recibe: 19,
    contesta: 40,
    tiene: 41,
};
