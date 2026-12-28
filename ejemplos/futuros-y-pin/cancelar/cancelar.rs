use std::cell::Cell;
use std::future::{Future, pending};
use std::pin::pin;
use std::task::{Context, Waker};

struct Recibo(&'static str);

impl Drop for Recibo {
    fn drop(&mut self) {
        println!("se rompe el recibo de {}", self.0);
    }
}

async fn traspasa(de: &Cell<i32>, a: &Cell<i32>) {
    let _recibo = Recibo("cien euros");
    de.set(de.get() - 100);
    pide_confirmacion().await;
    a.set(a.get() + 100);
    println!("hecho");
}

/// La respuesta del banco, que hoy no llega.
async fn pide_confirmacion() {
    pending().await
}

fn main() {
    let (ada, grace) = (Cell::new(100), Cell::new(0));
    {
        let mut traspaso = pin!(traspasa(&ada, &grace));
        let mut contexto = Context::from_waker(Waker::noop());
        let _ = traspaso.as_mut().poll(&mut contexto);
        println!("me canso de esperar");
    }
    println!("Ada tiene {} y Grace {}", ada.get(), grace.get());
}
