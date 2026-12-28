use std::future::{Future, ready};
use std::task::{Context, Waker};

async fn espera() -> u8 {
    let datos = [7; 100];
    let trozo = &datos[10..20];
    ready(()).await;
    trozo[0]
}

fn main() {
    let mut contexto = Context::from_waker(Waker::noop());
    let mut futuro = Box::pin(espera());
    let _ = futuro.as_mut().poll(&mut contexto);
    let fuera = *futuro;
}
