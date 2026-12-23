use std::future::Future;
use std::mem::size_of_val;
use std::pin::Pin;
use std::task::{Context, Poll};

// region: rust
/// Se para una vez y a la siguiente deja pasar.
struct Pausa(bool);
impl Future for Pausa {
    type Output = ();
    fn poll(mut self: Pin<&mut Self>, _: &mut Context<'_>) -> Poll<()> {
        if self.0 {
            return Poll::Ready(());
        }
        self.0 = true;
        Poll::Pending
    }
}

async fn suma(hasta: u64) -> u64 {
    let mut total = 0;
    for n in 0..hasta {
        Pausa(false).await;
        total += n;
    }
    total
}

fn main() {
    let sin_empezar = suma(10);
    println!("el valor que devuelve ocupa {} bytes", size_of_val(&sin_empezar));
}
// endregion
