int main() {
    double tope = 10;
    auto pasa = [](double x) { return x > tope; };
    return pasa(12);
}
