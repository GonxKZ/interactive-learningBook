use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Waker};

async fn espera() -> u8 {
    7
}

fn main() {
    let mut futuro = espera();
    let mut contexto = Context::from_waker(Waker::noop());
    let _ = Pin::new(&mut futuro).poll(&mut contexto);
}
