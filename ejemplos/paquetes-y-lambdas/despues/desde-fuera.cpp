int main() {
    double tope = 10;
    auto pasa = [tope](double x) { return x > tope; };
    return pasa.tope > 5;
}
