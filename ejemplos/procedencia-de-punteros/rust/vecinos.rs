fn main() {
    let mut a = [1u8; 1];
    let mut b = [42u8; 1];
    let final_de_a = a.as_mut_ptr().wrapping_add(1);
    let principio_de_b = b.as_mut_ptr();
    if final_de_a == principio_de_b {
        unsafe { *final_de_a = 10 };
        println!("{}", b[0]);
    } else {
        let distancia = final_de_a.addr().wrapping_sub(principio_de_b.addr()) as isize;
        println!("no son vecinos, están a {distancia} bytes");
    }
}
