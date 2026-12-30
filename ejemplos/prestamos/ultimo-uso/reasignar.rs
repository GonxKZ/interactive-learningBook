fn main() {
    let mut una = vec![7];
    let otra = vec![8, 9];
    let mut cual = &una;
    println!("{}", cual.len());
    una.push(10);
    cual = &otra;
    println!("{}", cual.len());
}
