sea a = "la de fuera";

fn principal() {
    sea muestra = fn() { escribe(a); };
    muestra();
    sea a = "la de dentro";
    muestra();
    escribe(a);
}
