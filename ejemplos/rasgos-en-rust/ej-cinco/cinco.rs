trait Sonar {
    fn sonar(&self);
}

trait Copiar {
    fn copiar(&self) -> Self;
}

trait Etiqueta {
    const LETRA: char;
    fn etiqueta(&self) -> String;
}

trait Comparar {
    fn igual_que(&self, otro: &Self) -> bool;
}

trait Gastar {
    fn nuevo() -> Self
    where
        Self: Sized;
    fn gastar(self: Box<Self>);
}

fn uno(_: &dyn Sonar) {}
fn dos(_: &dyn Copiar) {}
fn tres(_: &dyn Etiqueta) {}
fn cuatro(_: &dyn Comparar) {}
fn cinco(_: &dyn Gastar) {}

fn main() {}
