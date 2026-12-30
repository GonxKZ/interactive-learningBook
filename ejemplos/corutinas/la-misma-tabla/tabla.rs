use std::future::Future;
use std::pin::{Pin, pin};
use std::task::{Context, Poll, Waker};

struct Para(bool);

impl Future for Para {
    type Output = ();
    fn poll(mut self: Pin<&mut Self>, _: &mut Context<'_>) -> Poll<()> {
        if self.0 { return Poll::Ready(()); }
        self.0 = true;
        Poll::Pending
    }
}

async fn cuenta() {
    for _i in 0..3 { Para(false).await; }
}

async fn tabla() {
    for _fila in 0..2 { cuenta().await; }
}

fn main() {
    println!("cuenta ocupa {} bytes, y tabla, que la lleva dentro, {}", size_of_val(&cuenta()), size_of_val(&tabla()));
    let mut t = pin!(tabla());
    let mut contexto = Context::from_waker(Waker::noop());
    let mut paradas = 0;
    while t.as_mut().poll(&mut contexto).is_pending() { paradas += 1; }
    println!("ha parado {paradas} veces");
}
