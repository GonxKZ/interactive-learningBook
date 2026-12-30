int main() {
    double tope = 10, total = 0;
    auto sumar = [tope, &total](double x) {
        if (x > tope) total += x;
        return total;
    };
    auto otra = sumar;
    otra = sumar;
}
