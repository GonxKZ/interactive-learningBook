struct Anonima;
struct Identificada {
    usuario: String,
}

struct Conexion<Estado> {
    servidor: String,
    estado: Estado,
}

impl Conexion<Anonima> {
    fn nueva(servidor: &str) -> Self {
        Conexion { servidor: servidor.to_string(), estado: Anonima }
    }

    /// Si la clave no vale, devuelve la conexión como estaba.
    fn identificar(self, usuario: &str, clave: &str) -> Result<Conexion<Identificada>, Self> {
        if clave != "abracadabra" {
            return Err(self);
        }
        let estado = Identificada { usuario: usuario.to_string() };
        Ok(Conexion { servidor: self.servidor, estado })
    }
}

impl Conexion<Identificada> {
    fn enviar(&self, texto: &str) {
        println!("{} envía «{texto}» a {}", self.estado.usuario, self.servidor);
    }
}

fn main() {
    let conexion = Conexion::nueva("correo");
    let conexion = match conexion.identificar("ada", "1234") {
        Ok(lista) => lista,
        Err(anonima) => {
            println!("clave mala, otra vez");
            anonima.identificar("ada", "abracadabra").unwrap_or_else(|_| panic!("sin clave"))
        }
    };
    conexion.enviar("hola");
}
