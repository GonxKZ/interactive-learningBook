mod puerto;
use puerto::IDR;

pub fn encender() {
    IDR.escribir(1 << 8);
}
