use std::future::Future;
use std::pin::{Pin, pin};
use std::task::{Context, Poll, Waker};

/// Dice que no la primera vez y que sí la segunda.
struct Parada {
    ya: bool,
}

impl Future for Parada {
    type Output = ();

    fn poll(mut self: Pin<&mut Self>, _: &mut Context) -> Poll<()> {
        if self.ya {
            return Poll::Ready(());
        }
        self.ya = true;
        Poll::Pending
    }
}

async fn saluda() -> i32 {
    println!("  empieza");
    Parada { ya: false }.await;
    println!("  sigue");
    42
}

fn main() {
    let mut futuro = pin!(saluda());
    let mut contexto = Context::from_waker(Waker::noop());
    println!("el futuro está hecho");
    println!("{:?}", futuro.as_mut().poll(&mut contexto));
    println!("aquí main hace otra cosa");
    println!("{:?}", futuro.as_mut().poll(&mut contexto));
}
