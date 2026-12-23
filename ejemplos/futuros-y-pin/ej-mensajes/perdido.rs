use std::collections::VecDeque;
use std::future::{Future, poll_fn};
use std::pin::pin;
use std::task::{Context, Poll, Waker};

/// Lo que va llegando por la red. `None` es que de momento no hay nada.
struct Conexion(VecDeque<Option<char>>);

impl Conexion {
    async fn letra(&mut self) -> char {
        poll_fn(|_| match self.0.pop_front().flatten() {
            Some(letra) => Poll::Ready(letra),
            None => Poll::Pending,
        })
        .await
    }

    // region: lee
    /// Lee un mensaje, que son cuatro letras.
    async fn mensaje(&mut self) -> String {
        let mut texto = String::new();
        while texto.len() < 4 {
            texto.push(self.letra().await);
        }
        texto
    }
    // endregion: lee
}

/// Sondea una vez, y si no ha acabado lo suelta.
fn una_vez<F: Future>(futuro: F) -> Option<F::Output> {
    match pin!(futuro).poll(&mut Context::from_waker(Waker::noop())) {
        Poll::Ready(valor) => Some(valor),
        Poll::Pending => None,
    }
}

fn main() {
    let red = "ho_lalu_namesa".chars().map(|letra| (letra != '_').then_some(letra));
    let mut conexion = Conexion(red.collect());
    for _ in 0..5 {
        println!("{:?}", una_vez(conexion.mensaje()));
    }
}
