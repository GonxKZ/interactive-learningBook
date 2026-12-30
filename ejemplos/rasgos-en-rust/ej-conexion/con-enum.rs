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

// region: cualquiera
enum Cualquiera {
    Anonima(Conexion<Anonima>),
    Identificada(Conexion<Identificada>),
}

fn main() {
    let una = Conexion::nueva("correo");
    let Ok(otra) = Conexion::nueva("fotos").identificar("ada", "abracadabra") else { return };
    let abiertas = vec![Cualquiera::Anonima(una), Cualquiera::Identificada(otra)];
    for conexion in &abiertas {
        match conexion {
            Cualquiera::Anonima(una) => println!("{}: falta identificarse", una.servidor),
            Cualquiera::Identificada(una) => una.enviar("hola"),
        }
    }
}
// endregion: cualquiera
