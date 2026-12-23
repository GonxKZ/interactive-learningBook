use std::sync::Mutex;
use std::thread;

struct Cuentas {
    ada: i32,
    grace: i32,
}

fn main() {
    let cuentas = Mutex::new(Cuentas { ada: 100, grace: 0 });

    let traspaso = thread::scope(|ambito| {
        ambito
            .spawn(|| {
                let mut dentro = cuentas.lock().unwrap();
                dentro.ada -= 100;
                if dentro.grace == 0 {
                    panic!("Grace no tiene cuenta");
                }
                dentro.grace += 100;
            })
            .join()
    });
    println!("¿acabó bien? {}", traspaso.is_ok());

    match cuentas.lock() {
        Ok(dentro) => println!("hay {}", dentro.ada + dentro.grace),
        Err(error) => {
            println!("{error}");
            let dentro = error.into_inner();
            println!("Ada {} y Grace {}", dentro.ada, dentro.grace);
        }
    }
}
