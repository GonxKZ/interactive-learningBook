// region: iso
/// Dos funciones que se deshacen la una a la otra.
struct Iso<Ida, Vuelta> { ida: Ida, vuelta: Vuelta }

type Reloj = (u32, u32, u32);

fn reloj() -> Iso<impl Fn(u32) -> Reloj, impl Fn(Reloj) -> u32> {
    Iso {
        ida: |s| (s / 3600, s / 60 % 60, s % 60),
        vuelta: |(h, m, s)| h * 3600 + m * 60 + s,
    }
}
// endregion

// region: prisma
/// Escribir se puede siempre. Leer, a veces.
struct Prisma<Lee, Escribe> { lee: Lee, escribe: Escribe }

fn texto()
-> Prisma<impl Fn(&str) -> Option<Reloj>, impl Fn(Reloj) -> String> {
    Prisma {
        lee: |t: &str| {
            let mut partes = t.split(':').map(|p| p.parse::<u32>().ok());
            let trio = (partes.next()??, partes.next()??, partes.next()??);
            let vale = trio.1 < 60 && trio.2 < 60;
            (vale && partes.next().is_none()).then_some(trio)
        },
        escribe: |(h, m, s)| format!("{h}:{m:02}:{s:02}"),
    }
}
// endregion

fn main() {
    // region: junta
    let (reloj, texto) = (reloj(), texto());
    let lee = |t: &str| (texto.lee)(t).map(&reloj.vuelta);
    let escribe = |s: u32| (texto.escribe)((reloj.ida)(s));
    // endregion
    println!("{:?} {:?}", lee("3:52:10"), lee("3:72:10"));
    println!("{}", escribe(13_930));

    // region: ley
    let mal = (0..86_400).filter(|&s| lee(&escribe(s)) != Some(s)).count();
    // endregion
    println!("de 86400 marcas, {mal} no vuelven igual");
    println!("ocupan {} y {} bytes", size_of_val(&reloj), size_of_val(&texto));
}
