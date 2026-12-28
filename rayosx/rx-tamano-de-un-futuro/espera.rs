use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll};

pub struct Parada(bool);

impl Future for Parada {
    type Output = ();

    fn poll(mut self: Pin<&mut Self>, _: &mut Context) -> Poll<()> {
        if std::mem::replace(&mut self.0, true) { Poll::Ready(()) } else { Poll::Pending }
    }
}

pub async fn espera() -> u8 {
    let datos = [7; 100];
    let trozo = &datos[10..20];
    Parada(false).await;
    trozo[0]
}

/// Obliga al compilador a escribir su `poll`.
pub fn en_una_caja() -> Pin<Box<dyn Future<Output = u8>>> {
    Box::pin(espera())
}
