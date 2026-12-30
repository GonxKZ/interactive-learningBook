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
}

// region: lee
struct Lector {
    conexion: Conexion,
    /// Lo que ha llegado del mensaje que se está leyendo.
    a_medias: String,
}

impl Lector {
    /// Lee un mensaje, que son cuatro letras. Si se suelta a la mitad, lo leído se queda para la próxima vez.
    async fn mensaje(&mut self) -> String {
        while self.a_medias.len() < 4 {
            let letra = self.conexion.letra().await;
            self.a_medias.push(letra);
        }
        std::mem::take(&mut self.a_medias)
    }
}
// endregion: lee

/// Sondea una vez, y si no ha acabado lo suelta.
fn una_vez<F: Future>(futuro: F) -> Option<F::Output> {
    match pin!(futuro).poll(&mut Context::from_waker(Waker::noop())) {
        Poll::Ready(valor) => Some(valor),
        Poll::Pending => None,
    }
}

fn main() {
    let red = "ho_lalu_namesa".chars().map(|letra| (letra != '_').then_some(letra));
    let mut lector = Lector { conexion: Conexion(red.collect()), a_medias: String::new() };
    for _ in 0..5 {
        println!("{:?}", una_vez(lector.mensaje()));
    }
}
