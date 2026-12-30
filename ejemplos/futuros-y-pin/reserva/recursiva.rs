async fn cuenta_atras(desde: u32) {
    if desde > 0 {
        cuenta_atras(desde - 1).await;
    }
}

fn main() {
    let _futuro = cuenta_atras(3);
}
