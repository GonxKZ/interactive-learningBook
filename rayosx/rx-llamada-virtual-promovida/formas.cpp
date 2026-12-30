struct Forma {
    virtual double area() const = 0;
};

struct Circulo : Forma {
    double radio;
    double area() const override { return 3.14 * radio * radio; }
};

struct Rectangulo final : Forma {
    double base, altura;
    double area() const override { return base * altura; }
};

double de_una_forma(const Forma& f) { return f.area(); }
double de_un_circulo(const Circulo& c) { return c.area(); }
double de_un_rectangulo(const Rectangulo& r) { return r.area(); }
