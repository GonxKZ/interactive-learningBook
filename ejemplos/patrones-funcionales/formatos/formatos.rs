mod contar;
use contar::mide;

// region: formato
/// Un sitio donde se escriben datos sueltos. No sabe de quién son.
pub trait Formato {
    fn numero(&mut self, campo: &str, n: u32);
    fn texto(&mut self, campo: &str, t: &str);
}
/// Algo que sabe decir qué lleva dentro. No sabe cómo se escribe.
pub trait Dato {
    fn escribe(&self, f: &mut impl Formato);
}
// endregion

// region: tipo
struct Inscripcion {
    dorsal: u32,
    nombre: String,
    club: Option<String>,
}

impl Dato for Inscripcion {
    fn escribe(&self, f: &mut impl Formato) {
        f.numero("dorsal", self.dorsal);
        f.texto("nombre", &self.nombre);
        if let Some(club) = &self.club {
            f.texto("club", club);
        }
    }
}
// endregion

// region: dos-formatos
struct Lineas(String);
impl Formato for Lineas {
    fn numero(&mut self, campo: &str, n: u32) {
        self.0 += &format!("{campo}={n}\n");
    }
    fn texto(&mut self, campo: &str, t: &str) {
        self.0 += &format!("{campo}={t}\n");
    }
}

struct Bytes(Vec<u8>);
impl Formato for Bytes {
    fn numero(&mut self, _: &str, n: u32) {
        self.0.extend(n.to_le_bytes());
    }
    fn texto(&mut self, _: &str, t: &str) {
        self.0.push(u8::try_from(t.len()).expect("hasta 255"));
        self.0.extend(t.bytes());
    }
}
// endregion

// region: arbol
enum Nodo { Numero(u32), Texto(String) }

/// El camino largo: primero un árbol con todo, y luego se escribe el árbol.
struct Arbol(Vec<(String, Nodo)>);
impl Formato for Arbol {
    fn numero(&mut self, campo: &str, n: u32) {
        self.0.push((campo.to_string(), Nodo::Numero(n)));
    }
    fn texto(&mut self, campo: &str, t: &str) {
        self.0.push((campo.to_string(), Nodo::Texto(t.to_string())));
    }
}
impl Dato for Arbol {
    fn escribe(&self, f: &mut impl Formato) {
        for (campo, nodo) in &self.0 {
            match nodo {
                Nodo::Numero(n) => f.numero(campo, *n),
                Nodo::Texto(t) => f.texto(campo, t),
            }
        }
    }
}
// endregion

fn main() {
    let ana = Inscripcion {
        dorsal: 117,
        nombre: "Ana".into(),
        club: Some("Las Liebres".into()),
    };
    let mut lineas = Lineas(String::new());
    ana.escribe(&mut lineas);
    print!("{}", lineas.0);
    let mut bytes = Bytes(Vec::new());
    ana.escribe(&mut bytes);
    println!("{} bytes: {:02x?}", bytes.0.len(), &bytes.0[..8]);

    // region: cuenta
    let mut directa = Bytes(Vec::with_capacity(64));
    let (sin_arbol, ()) = mide(|| ana.escribe(&mut directa));
    let mut dando_vuelta = Bytes(Vec::with_capacity(64));
    let (con_arbol, ()) = mide(|| {
        let mut arbol = Arbol(Vec::new());
        ana.escribe(&mut arbol);
        arbol.escribe(&mut dando_vuelta);
    });
    // endregion
    assert_eq!(directa.0, dando_vuelta.0);
    println!("directa: {sin_arbol} peticiones, con árbol: {con_arbol}");
}
