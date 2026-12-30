use std::future::Future;
use std::pin::pin;
use std::task::{Context, Poll, Waker};

// region: para
struct Para(bool);

impl Future for Para {
    type Output = ();
    fn poll(mut self: std::pin::Pin<&mut Self>, _: &mut Context<'_>) -> Poll<()> {
        if self.0 { return Poll::Ready(()); }
        self.0 = true;
        Poll::Pending
    }
}
// endregion

// region: funciones
async fn suelta() -> usize {
    let suma = {
        let datos = [7u8; 1000];
        datos.iter().map(|d| *d as usize).sum()
    };                          // aquí se acaba `datos`
    Para(false).await;
    suma
}

async fn sin_soltar() -> usize {
    let datos = [7u8; 1000];
    let suma = datos.iter().map(|d| *d as usize).sum();
    Para(false).await;          // `datos` no se usa más, y sigue en su ámbito
    suma
}

async fn usa_despues() -> usize {
    let datos = [7u8; 1000];
    Para(false).await;
    datos.iter().map(|d| *d as usize).sum()
}
// endregion

fn main() {
    println!("suelta los datos antes de parar: {} bytes", size_of_val(&suelta()));
    println!("no los suelta:                   {} bytes", size_of_val(&sin_soltar()));
    println!("los usa después:                 {} bytes", size_of_val(&usa_despues()));

    let mut f = pin!(suelta());
    let mut contexto = Context::from_waker(Waker::noop());
    println!("primera vez: {:?}", f.as_mut().poll(&mut contexto));
    println!("segunda vez: {:?}", f.as_mut().poll(&mut contexto));
}
