use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll};

struct Parada(bool);

impl Future for Parada {
    type Output = ();

    fn poll(mut self: Pin<&mut Self>, _: &mut Context) -> Poll<()> {
        if std::mem::replace(&mut self.0, true) { Poll::Ready(()) } else { Poll::Pending }
    }
}

fn suma(numeros: &[u8]) -> u32 {
    numeros.iter().map(|&numero| u32::from(numero)).sum()
}

// region: larga
async fn larga(veces: u32) -> u32 {
    let pagina = [1u8; 4096];
    let total = suma(&pagina) * veces;
    Parada(false).await;
    let recibo = [2u8; 64];
    Parada(false).await;
    total + u32::from(recibo[0])
}
// endregion: larga

// region: corta
async fn corta(veces: u32) -> u32 {
    let total = {
        let pagina = [1u8; 4096];
        suma(&pagina) * veces
    };
    Parada(false).await;
    let recibo = [2u8; 64];
    Parada(false).await;
    total + u32::from(recibo[0])
}
// endregion: corta

fn main() {
    println!("larga ocupa {} bytes", size_of_val(&larga(3)));
    println!("corta ocupa {} bytes", size_of_val(&corta(3)));
}
