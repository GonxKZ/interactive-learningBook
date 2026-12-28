// region: suma
#[unsafe(no_mangle)]
#[inline(never)]
pub fn con_chaleco(masas: &[i32], cuales: &[usize]) -> i32 {
    let mut suma = 0i32;
    for &i in cuales {
        suma = suma.wrapping_add(masas[i]);
    }
    suma
}

#[unsafe(no_mangle)]
#[inline(never)]
pub fn sin_chaleco(masas: &[i32], cuales: &[usize]) -> i32 {
    let mut suma = 0i32;
    for &i in cuales {
        suma = suma.wrapping_add(unsafe { *masas.get_unchecked(i) });
    }
    suma
}
// endregion

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let n: usize = args[2].parse().unwrap();
    let masas: Vec<i32> = (0..n as i32).collect();
    let cuales: Vec<usize> = (0..n).map(|i| i * 7919 % n).collect();
    let mut total = 0i32;
    for _ in 0..100 {
        total = total.wrapping_add(match args[1].as_str() {
            "con" => con_chaleco(&masas, &cuales),
            "sin" => sin_chaleco(&masas, &cuales),
            _ => 0,
        });
    }
    println!("{total}");
}
