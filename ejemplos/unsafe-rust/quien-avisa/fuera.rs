#[repr(C)]
struct Ficha {
    nombre: [u8; 4],
    clave: [u8; 4],
}

fn main() {
    let ficha = std::hint::black_box(Ficha { nombre: *b"Rosa", clave: *b"7319" });
    let i = std::hint::black_box(4);
    std::hint::black_box(unsafe { *ficha.nombre.as_ptr().add(i) });
    std::hint::black_box(ficha.clave);
}
