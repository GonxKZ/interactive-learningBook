#[unsafe(no_mangle)]
pub fn club_de(
    dorsales: &[u32],
    clubes: &[Option<u32>],
    dorsal: usize,
) -> Option<u32> {
    dorsales
        .get(dorsal)
        .and_then(|&corredor| clubes.get(corredor as usize))
        .and_then(|&club| club)
}
