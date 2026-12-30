// region: partida
mod partida {
    mod compresor {
        pub fn comprime(datos: &[u8]) -> Vec<(u8, u8)> {
            let mut tramos: Vec<(u8, u8)> = Vec::new();
            for &d in datos {
                match tramos.last_mut() {
                    Some((byte, veces)) if *byte == d && *veces < 255 => {
                        *veces += 1
                    }
                    _ => tramos.push((d, 1)),
                }
            }
            tramos
        }
    }
    mod sello {
        pub fn suma(datos: &[u8]) -> u32 {
            datos
                .iter()
                .fold(0, |s, &d| s.wrapping_mul(31).wrapping_add(d.into()))
        }
    }

    /// Lo único que se ve desde fuera.
    pub fn guarda(mapa: &[u8]) -> Vec<u8> {
        let mut salida = sello::suma(mapa).to_le_bytes().to_vec();
        salida.extend(
            compresor::comprime(mapa).iter().flat_map(|&(b, n)| [b, n]),
        );
        salida
    }
}
// endregion

fn main() {
    let mapa = [[0; 200], [2; 200], [0; 200]].concat();
    // region: usa
    let archivo = partida::guarda(&mapa);
    // endregion
    println!("{} casillas en {} bytes", mapa.len(), archivo.len());
    #[cfg(saltarse)]
    // region: saltarse
    let archivo = partida::compresor::comprime(&mapa);
    // endregion
    #[cfg(saltarse)]
    println!("{}", archivo.len());
}
