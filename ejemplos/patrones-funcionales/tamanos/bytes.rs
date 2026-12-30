fn bytes<T>(x: &T) -> Vec<String> {
    let p = std::ptr::from_ref(x).cast::<u8>();
    // SAFETY: los tipos con los que se llama no tienen relleno.
    let b = unsafe { std::slice::from_raw_parts(p, size_of::<T>()) };
    b.iter().map(|b| format!("{b:02x}")).collect()
}

fn main() {
    // region: anidadas
    let casos: [Option<Option<Option<bool>>>; 5] =
        [Some(Some(Some(false))), Some(Some(Some(true))), Some(Some(None)), Some(None), None];
    // endregion
    for caso in &casos {
        println!("{:<26}{}", format!("{caso:?}"), bytes(caso).join(" "));
    }
}
