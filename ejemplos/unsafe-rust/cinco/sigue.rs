fn main() {
    let mut saldo = 100;
    unsafe {
        let una = &mut saldo;
        let otra = &mut saldo;
        *una += 1;
        *otra += 1;
    }
}
