use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll, Waker};
use std::thread;
use std::time::Duration;

/// Lo que comparten el futuro y el hilo que lleva la cuenta del tiempo.
#[derive(Default)]
struct Estado {
    hecho: bool,
    avisa_a: Option<Waker>,
}

pub struct Temporizador(Arc<Mutex<Estado>>);

impl Temporizador {
    pub fn de(milisegundos: u64) -> Self {
        let estado = Arc::new(Mutex::new(Estado::default()));
        let suyo = Arc::clone(&estado);
        thread::spawn(move || {
            thread::sleep(Duration::from_millis(milisegundos));
            let mut dentro = suyo.lock().unwrap();
            dentro.hecho = true;
            if let Some(despertador) = dentro.avisa_a.take() {
                despertador.wake();
            }
        });
        Temporizador(estado)
    }
}

impl Future for Temporizador {
    type Output = ();

    fn poll(self: Pin<&mut Self>, contexto: &mut Context) -> Poll<()> {
        let mut dentro = self.0.lock().unwrap();
        if dentro.hecho {
            return Poll::Ready(());
        }
        dentro.avisa_a = Some(contexto.waker().clone());
        Poll::Pending
    }
}
