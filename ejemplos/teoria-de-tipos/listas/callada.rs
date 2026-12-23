fn callada<T>(mut v: Vec<T>) -> Vec<T> {
    if std::mem::size_of::<T>() == 1 {
        v.reverse();
    }
    v
}

fn main() {
    let v: Vec<u8> = vec![1, 2, 3];
    let antes: Vec<i32> = v.iter().map(|&x| i32::from(x)).collect();

    println!("{:?}", callada(antes));
    let despues: Vec<i32> = callada(v).into_iter().map(i32::from).collect();
    println!("{despues:?}");
}
