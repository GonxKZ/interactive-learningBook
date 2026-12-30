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
    let una = Conexion::nueva("correo");
    let Ok(otra) = Conexion::nueva("fotos").identificar("ada", "abracadabra") else { return };
    otra.enviar("hola");
    let abiertas = vec![una, otra];
    println!("{}", abiertas.len());
}
