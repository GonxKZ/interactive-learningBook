use std::rc::Rc;

fn main() {
    let ada = Rc::new("Ada".to_string());
    println!("al crear {}", Rc::strong_count(&ada));
    {
        let otra = Rc::clone(&ada);
        println!("con otra {}, el mismo sitio: {}", Rc::strong_count(&ada), Rc::ptr_eq(&ada, &otra));
    }
    println!("al salir {}, {} bytes", Rc::strong_count(&ada), size_of::<Rc<String>>());
}
