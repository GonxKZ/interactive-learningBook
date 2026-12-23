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

// region: espera
async fn espera() -> u8 {
    let datos = [7; 100];
    let trozo = &datos[10..20];
    Parada(false).await;
    trozo[0]
}
// endregion: espera

fn main() {
    println!("ocupa {} bytes", size_of_val(&espera()));
}
