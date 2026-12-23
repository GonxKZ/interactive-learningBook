use std::marker::PhantomData;

struct Cerrado;
struct Abierto;

struct Archivo<Estado> {
    ruta: String,
    estado: PhantomData<Estado>,
}

impl Archivo<Cerrado> {
    fn nuevo(ruta: &str) -> Self {
        Archivo { ruta: ruta.to_string(), estado: PhantomData }
    }

    fn abrir(self) -> Archivo<Abierto> {
        println!("abre {}", self.ruta);
        Archivo { ruta: self.ruta, estado: PhantomData }
    }
}

impl Archivo<Abierto> {
    fn leer(&self) -> String {
        format!("lo que hay en {}", self.ruta)
    }

    fn cerrar(self) -> Archivo<Cerrado> {
        println!("cierra {}", self.ruta);
        Archivo { ruta: self.ruta, estado: PhantomData }
    }
}

// region: uso
fn main() {
    let archivo = Archivo::nuevo("notas.txt").abrir();
    println!("{}", archivo.leer());
    println!("{} bytes", size_of_val(&archivo));
    archivo.cerrar();
}
// endregion: uso
