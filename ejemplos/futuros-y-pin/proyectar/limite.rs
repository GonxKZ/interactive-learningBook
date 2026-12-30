use std::future::{Future, pending, ready};
use std::pin::{Pin, pin};
use std::task::{Context, Poll, Waker};

/// Sondea otro futuro, y se rinde si no ha acabado en unas cuantas veces.
struct ConLimite<F> {
    futuro: F,
    quedan: u32,
}

// region: poll
impl<F: Future> Future for ConLimite<F> {
    type Output = Option<F::Output>;

    fn poll(self: Pin<&mut Self>, contexto: &mut Context) -> Poll<Self::Output> {
        // SAFETY: por aquí no se mueve `futuro`. Se vuelve a clavar enseguida, y `quedan` no importa dónde esté.
        let Self { futuro, quedan } = unsafe { self.get_unchecked_mut() };
        // SAFETY: está dentro de algo clavado, y ningún otro sitio de este archivo lo saca ni da una `&mut` a él.
        let futuro = unsafe { Pin::new_unchecked(futuro) };
        if let Poll::Ready(valor) = futuro.poll(contexto) {
            return Poll::Ready(Some(valor));
        }
        if *quedan == 0 {
            return Poll::Ready(None);
        }
        *quedan -= 1;
        Poll::Pending
    }
}
// endregion: poll

fn ejecuta<F: Future>(futuro: F) -> F::Output {
    let mut futuro = pin!(futuro);
    let mut contexto = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(valor) = futuro.as_mut().poll(&mut contexto) {
            return valor;
        }
    }
}

fn main() {
    println!("{:?}", ejecuta(ConLimite { futuro: ready("hecho"), quedan: 3 }));
    println!("{:?}", ejecuta(ConLimite { futuro: pending::<&str>(), quedan: 3 }));
}
