pub fn signo(n: i32) -> &'static str {
    if n > 0 { return "positivo"; }
    if n < 0 { return "negativo"; }
    if n == 0 { return "cero"; }
}
