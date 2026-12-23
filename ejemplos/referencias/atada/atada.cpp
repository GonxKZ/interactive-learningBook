struct Atada {
    int& nota;
};

void probar(int una, int otra) {
    Atada a{una}, b{otra};
    Atada copia = a;
    copia.nota = 5;
    a = b;
}
