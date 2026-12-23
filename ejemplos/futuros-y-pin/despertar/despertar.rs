mod temporizador;

use std::future::Future;
use std::pin::pin;
use std::sync::Arc;
use std::task::{Context, Wake, Waker};
use std::thread;
use temporizador::Temporizador;

struct Despierta(thread::Thread);

impl Wake for Despierta {
    fn wake(self: Arc<Self>) {
        self.0.unpark();
    }
}

/// Sondea hasta que acabe, y cuenta las veces.
fn ejecuta(futuro: impl Future, mientras: fn(), despertador: &Waker) -> u64 {
    let mut futuro = pin!(futuro);
    let mut contexto = Context::from_waker(despertador);
    let mut veces = 1;
    while futuro.as_mut().poll(&mut contexto).is_pending() {
        mientras();
        veces += 1;
    }
    veces
}

fn main() {
    let preguntando = ejecuta(Temporizador::de(200), || {}, Waker::noop());
    println!("¿ha preguntado más de diez mil veces? {}", preguntando > 10_000);

    let despertador = Waker::from(Arc::new(Despierta(thread::current())));
    let durmiendo = ejecuta(Temporizador::de(200), thread::park, &despertador);
    println!("durmiendo ha preguntado {durmiendo} veces");
}
