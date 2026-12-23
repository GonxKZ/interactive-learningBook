// region: bloque
fn busca(a: &mut Vec<i32>, b: &mut Vec<u32>, x: i32) {
    let i = 'encontrado: {
        for i in 0..a.len() {
            if a[i] == x {
                break 'encontrado i;
            }
        }
        a.push(x);
        b.push(0);
        a.len() - 1
    };
    b[i] += 1;
}
// endregion

fn main() {
    let (mut a, mut b) = (vec![30, 10, 20], vec![0, 0, 0]);
    busca(&mut a, &mut b, 10);
    busca(&mut a, &mut b, 50);
    busca(&mut a, &mut b, 10);
    for (x, veces) in a.iter().zip(&b) {
        println!("{x} buscado {veces} veces");
    }
}
