// region: carrera
pub struct Corredor { pub club: Option<u32> }
pub struct Club { pub entrenador: Option<u32> }
pub struct Entrenador { pub telefono: Option<u64> }

pub struct Carrera<'a> {
    pub dorsales: &'a [Option<u32>],
    pub corredores: &'a [Corredor],
    pub clubes: &'a [Club],
    pub entrenadores: &'a [Entrenador],
}
// endregion

// region: con-match
#[unsafe(no_mangle)]
pub fn con_match(c: &Carrera, dorsal: usize) -> Option<u64> {
    let corredor = match c.dorsales.get(dorsal) {
        Some(Some(quien)) => c.corredores.get(*quien as usize),
        _ => return None,
    };
    let club = match corredor {
        Some(Corredor { club: Some(cual) }) => c.clubes.get(*cual as usize),
        _ => return None,
    };
    let entrenador = match club {
        Some(Club { entrenador: Some(quien) }) => {
            c.entrenadores.get(*quien as usize)
        }
        _ => return None,
    };
    match entrenador {
        Some(quien) => quien.telefono,
        None => None,
    }
}
// endregion

// region: pregunta
#[unsafe(no_mangle)]
pub fn con_pregunta(c: &Carrera, dorsal: usize) -> Option<u64> {
    let corredor = (*c.dorsales.get(dorsal)?)?;
    let club = c.corredores.get(corredor as usize)?.club?;
    let entrenador = c.clubes.get(club as usize)?.entrenador?;
    c.entrenadores.get(entrenador as usize)?.telefono
}
// endregion

// region: encadenada
#[unsafe(no_mangle)]
pub fn encadenada(c: &Carrera, dorsal: usize) -> Option<u64> {
    c.dorsales
        .get(dorsal)
        .and_then(|corredor| c.corredores.get((*corredor)? as usize))
        .and_then(|corredor| c.clubes.get(corredor.club? as usize))
        .and_then(|club| c.entrenadores.get(club.entrenador? as usize))
        .and_then(|quien| quien.telefono)
}
// endregion
