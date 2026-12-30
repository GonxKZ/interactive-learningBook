#![crate_type = "lib"]
// La suma de los cuadrados de los números pares, de tres maneras.

// region: indice
#[unsafe(no_mangle)]
pub fn con_indice(v: &[u32]) -> u64 {
    let mut suma = 0;
    for i in 0..v.len() {
        if v[i] % 2 == 0 {
            suma += u64::from(v[i]) * u64::from(v[i]);
        }
    }
    suma
}
// endregion

// region: cadena
#[unsafe(no_mangle)]
pub fn con_cadena(v: &[u32]) -> u64 {
    v.iter()
        .filter(|&&x| x % 2 == 0)
        .map(|&x| u64::from(x) * u64::from(x))
        .sum()
}
// endregion

// region: vectores
#[unsafe(no_mangle)]
pub fn con_vectores(v: &[u32]) -> u64 {
    let pares: Vec<u32> = v.iter().copied().filter(|x| x % 2 == 0).collect();
    let cuadrados: Vec<u64> =
        pares.iter().map(|&x| u64::from(x) * u64::from(x)).collect();
    cuadrados.iter().sum()
}
// endregion

// region: dos-indices
#[unsafe(no_mangle)]
pub fn dos_indice(ritmos: &[u32], kilometros: &[u32]) -> u32 {
    let mut suma = 0u32;
    for i in 0..ritmos.len() {
        suma = suma.wrapping_add(ritmos[i].wrapping_mul(kilometros[i]));
    }
    suma
}
// endregion

// region: dos-cadena
#[unsafe(no_mangle)]
pub fn dos_cadena(ritmos: &[u32], kilometros: &[u32]) -> u32 {
    ritmos
        .iter()
        .zip(kilometros)
        .map(|(r, k)| r.wrapping_mul(*k))
        .fold(0, u32::wrapping_add)
}
// endregion

// region: vecinos
#[unsafe(no_mangle)]
pub fn vecinos_indice(marcas: &[u32]) -> usize {
    let mut suben = 0;
    for i in 1..marcas.len() {
        suben += usize::from(marcas[i] > marcas[i - 1]);
    }
    suben
}
#[unsafe(no_mangle)]
pub fn vecinos_cadena(marcas: &[u32]) -> usize {
    marcas.windows(2).filter(|p| p[1] > p[0]).count()
}
// endregion
