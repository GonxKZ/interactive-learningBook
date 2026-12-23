mod temporizador;

use std::future::Future;
use std::pin::Pin;
use std::sync::mpsc::{Sender, channel};
use std::sync::{Arc, Mutex};
use std::task::{Context, Wake, Waker};
use temporizador::Temporizador;

type Encargo = Pin<Box<dyn Future<Output = ()> + Send>>;

/// Un futuro que se ejecuta por su cuenta, y la cola a la que vuelve cuando lo despiertan.
struct Tarea {
    futuro: Mutex<Option<Encargo>>,
    cola: Sender<Arc<Tarea>>,
}

impl Wake for Tarea {
    fn wake(self: Arc<Self>) {
        let cola = self.cola.clone();
        // Si falla es que el ejecutor ya no está, y no hay nada que hacer.
        let _ = cola.send(self);
    }
}

fn ejecuta(encargos: Vec<Encargo>) {
    let (cola, pendientes) = channel::<Arc<Tarea>>();
    for futuro in encargos {
        let futuro = Mutex::new(Some(futuro));
        cola.send(Arc::new(Tarea { futuro, cola: cola.clone() })).unwrap();
    }
    drop(cola);
    // Se acaba cuando no queda ninguna tarea ni ningún despertador, que son quienes tienen la cola.
    while let Ok(tarea) = pendientes.recv() {
        let mut dentro = tarea.futuro.lock().unwrap();
        let Some(mut futuro) = dentro.take() else { continue };
        let despertador = Waker::from(Arc::clone(&tarea));
        let mut contexto = Context::from_waker(&despertador);
        if futuro.as_mut().poll(&mut contexto).is_pending() {
            *dentro = Some(futuro);
        }
    }
}

async fn cuece(que: &'static str, milisegundos: u64) {
    println!("{que}: al fuego");
    Temporizador::de(milisegundos).await;
    println!("{que}: listo");
}

fn main() {
    ejecuta(vec![
        Box::pin(cuece("las patatas", 300)),
        Box::pin(cuece("el huevo", 100)),
        Box::pin(async {
            cuece("la salsa", 200).await;
            println!("y a la mesa");
        }),
    ]);
    println!("no queda nada por hacer");
}
