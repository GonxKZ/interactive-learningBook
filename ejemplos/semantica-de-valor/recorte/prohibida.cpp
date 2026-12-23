// region: prohibir
struct Figura {
    Figura() = default;
    Figura(const Figura&) = delete;
    Figura& operator=(const Figura&) = delete;
    virtual double area() const { return 0; }
    virtual ~Figura() = default;
};
// endregion

struct Circulo : Figura {
    double radio = 10;
    double area() const override { return 3.14 * radio * radio; }
};

void por_valor(Figura) {}

int main() {
    Circulo c;
    por_valor(c);
}
