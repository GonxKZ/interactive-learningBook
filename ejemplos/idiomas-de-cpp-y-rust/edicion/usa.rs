mod escena;
use escena::{Edicion, Escena};

fn main() {
    let mut escena = Escena::default();
    // region: usa
    {
        let mut e = escena.edita();
        e.chispas().push(3.0);
        e.chispas().push(-1.0);
    }
    println!("la caja va de {:?}", escena.caja());
    // endregion

    #[cfg(dentro)]
    {
        // region: dentro
        let mut e = escena.edita();
        e.chispas().push(9.0);
        println!("la caja va de {:?}", escena.caja());
        // endregion
    }

    #[cfg(escapa)]
    {
        // region: escapa
        let mut e = escena.edita();
        let chispas = e.chispas();
        drop(e);
        chispas.push(9.0);
        // endregion
    }

    // region: olvida
    let mut e = escena.edita();
    e.chispas().push(50.0);
    std::mem::forget(e);
    println!("y ahora, de {:?}", escena.caja());
    // endregion
    println!("una edición ocupa {} bytes", size_of::<Edicion>());
}
