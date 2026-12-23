pub fn de_bytes() -> usize {
    let mut v = Vec::new();
    v.push(1u8);
    v.capacity()
}

pub fn de_reales() -> usize {
    let mut v = Vec::new();
    v.push(1.0);
    v.capacity()
}
