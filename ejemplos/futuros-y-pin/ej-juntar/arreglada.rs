mod temporizador;

use std::future::{Future, poll_fn};
use std::pin::pin;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};
use std::thread::{self, Thread};
use std::time::Instant;
use temporizador::Temporizador;

struct Despierta(Thread);

impl Wake for Despierta {
    fn wake(self: Arc<Self>) {
        self.0.unpark();
    }
}

fn ejecuta<F: Future>(futuro: F) -> F::Output {
    let mut futuro = pin!(futuro);
    let despertador = Waker::from(Arc::new(Despierta(thread::current())));
    let mut contexto = Context::from_waker(&despertador);
    loop {
        match futuro.as_mut().poll(&mut contexto) {
            Poll::Ready(valor) => return valor,
            Poll::Pending => thread::park(),
        }
    }
}

// region: juntos
async fn juntos<A: Future, B: Future>(a: A, b: B) -> (A::Output, B::Output) {
    let (mut a, mut b) = (pin!(a), pin!(b));
    let (mut de_a, mut de_b) = (None, None);
    poll_fn(|contexto| {
        if de_a.is_none()
            && let Poll::Ready(valor) = a.as_mut().poll(contexto)
        {
            de_a = Some(valor);
        }
        if de_b.is_none()
            && let Poll::Ready(valor) = b.as_mut().poll(contexto)
        {
            de_b = Some(valor);
        }
        match (de_a.take(), de_b.take()) {
            (Some(a), Some(b)) => Poll::Ready((a, b)),
            (a, b) => {
                (de_a, de_b) = (a, b);
                Poll::Pending
            }
        }
    })
    .await
}
// endregion: juntos

async fn pregunta(a_quien: &str, milisegundos: u64) -> String {
    Temporizador::de(milisegundos).await;
    println!("contesta {a_quien}");
    a_quien.to_uppercase()
}

fn main() {
    let empieza = Instant::now();
    let respuestas = ejecuta(juntos(pregunta("ada", 300), pregunta("grace", 200)));
    println!("{respuestas:?}");
    println!("¿ha tardado menos de 450 ms? {}", empieza.elapsed().as_millis() < 450);
}
