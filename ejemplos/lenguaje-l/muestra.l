sea a = "global";

fn principal() {
    sea muestra = fn() {
        escribe(a);
    };
    muestra();
    sea a = "bloque";
    muestra();
    escribe(a);
}
