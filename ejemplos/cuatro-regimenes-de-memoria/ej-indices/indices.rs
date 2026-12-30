// region: arena
struct Nodo {
    izq: u32,
    der: u32,
}

const NADA: u32 = u32::MAX;

fn crea(arena: &mut Vec<Nodo>, altura: u32) -> u32 {
    let (izq, der) = if altura == 0 {
        (NADA, NADA)
    } else {
        (crea(arena, altura - 1), crea(arena, altura - 1))
    };
    arena.push(Nodo { izq, der });
    u32::try_from(arena.len() - 1).unwrap()
}

fn cuenta(arena: &[Nodo], cual: u32) -> u64 {
    let nodo = &arena[cual as usize];
    if nodo.izq == NADA { 1 } else { 1 + cuenta(arena, nodo.izq) + cuenta(arena, nodo.der) }
}
// endregion

// region: programa
fn main() {
    let altura = 18;
    let mut para_el_largo = Vec::with_capacity(2 << altura);
    let mut para_los_cortos = Vec::with_capacity(2 << altura);
    let largo = crea(&mut para_el_largo, altura);
    let mut nodos = 0;
    for a in (4..=altura).step_by(2) {
        for _ in 0..1_u64 << (altura - a + 4) {
            let corto = crea(&mut para_los_cortos, a);
            nodos += cuenta(&para_los_cortos, corto);
            para_los_cortos.clear();
        }
    }
    println!("{} nodos", nodos + cuenta(&para_el_largo, largo));
}
// endregion
