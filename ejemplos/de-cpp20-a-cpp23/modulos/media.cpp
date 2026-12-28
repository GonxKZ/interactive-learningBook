// region: cuerpo
module notas;

static double suma(const Notas &unas) {
    double total = 0;
    for (int i = 0; i < unas.cuantas; i++) total += unas.valores[i];
    return total;
}

double media(const Notas &unas) { return suma(unas) / unas.cuantas; }
// endregion
