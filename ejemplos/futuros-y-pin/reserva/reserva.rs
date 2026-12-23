use std::alloc::{GlobalAlloc, Layout, System};
use std::future::Future;
use std::pin::{Pin, pin};
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};
use std::task::{Context, Poll, Waker};

static PEDIDAS: AtomicUsize = AtomicUsize::new(0);

struct Cuenta;

// SAFETY: pasa cada petición al asignador del sistema sin cambiarla. Además solo suma uno.
unsafe impl GlobalAlloc for Cuenta {
    unsafe fn alloc(&self, forma: Layout) -> *mut u8 {
        PEDIDAS.fetch_add(1, Relaxed);
        unsafe { System.alloc(forma) }
    }
    unsafe fn dealloc(&self, donde: *mut u8, forma: Layout) {
        unsafe { System.dealloc(donde, forma) }
    }
}

#[global_allocator]
static CUENTA: Cuenta = Cuenta;

struct Parada(bool);

impl Future for Parada {
    type Output = ();

    fn poll(mut self: Pin<&mut Self>, _: &mut Context) -> Poll<()> {
        if std::mem::replace(&mut self.0, true) { Poll::Ready(()) } else { Poll::Pending }
    }
}

async fn lee() -> u8 {
    let trozo = [7; 1000];
    Parada(false).await;
    trozo[999]
}

async fn suma() -> u8 {
    lee().await + lee().await
}

async fn en_cajas() -> u8 {
    Box::pin(lee()).await + Box::pin(lee()).await
}

async fn envuelve(otro: impl Future<Output = u8>) -> u8 {
    otro.await
}

fn ejecuta<T>(nombre: &str, futuro: impl Future<Output = T>) {
    let mide = size_of_val(&futuro);
    let antes = PEDIDAS.load(Relaxed);
    let mut futuro = pin!(futuro);
    let mut contexto = Context::from_waker(Waker::noop());
    while futuro.as_mut().poll(&mut contexto).is_pending() {}
    println!("{nombre}: {mide} bytes, y pide memoria {} veces", PEDIDAS.load(Relaxed) - antes);
}

fn main() {
    ejecuta("lee", lee());
    ejecuta("suma", suma());
    ejecuta("en_cajas", en_cajas());
    ejecuta("envuelve", envuelve(lee()));
}
