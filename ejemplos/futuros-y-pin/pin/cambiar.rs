async fn espera(datos: [u8; 100]) -> u8 {
    datos[0]
}

fn main() {
    let mut uno = Box::pin(espera([1; 100]));
    let mut otro = Box::pin(espera([2; 100]));
    std::mem::swap(&mut *uno, &mut *otro);
}
