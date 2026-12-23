// region: suponer
int mitad(int n) { return n / 2; }

int mitad_de_positivo(int n) {
    [[assume(n >= 0)]];
    return n / 2;
}
// endregion
