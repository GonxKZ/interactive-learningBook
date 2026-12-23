struct Nodo<'a> {
    hijo: Option<&'a Nodo<'a>>,
}

fn main() {
    let mut arena = vec![Nodo { hijo: None }];
    let hoja = &arena[0];
    arena.push(Nodo { hijo: Some(hoja) });
    println!("{}", arena[1].hijo.is_some());
}
