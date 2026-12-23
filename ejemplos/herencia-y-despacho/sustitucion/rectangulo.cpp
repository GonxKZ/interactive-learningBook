#include <cstdio>

// region: clases
class Rectangulo {
public:
    Rectangulo(double ancho, double alto) : ancho_(ancho), alto_(alto) {}
    virtual ~Rectangulo() = default;
    // Cada una cambia un lado y deja el otro como estaba.
    virtual void fijar_ancho(double ancho) { ancho_ = ancho; }
    virtual void fijar_alto(double alto) { alto_ = alto; }
    double ancho() const { return ancho_; }
    double area() const { return ancho_ * alto_; }

protected:
    double ancho_, alto_;
};

class Cuadrado : public Rectangulo {
public:
    explicit Cuadrado(double lado) : Rectangulo(lado, lado) {}
    void fijar_ancho(double lado) override { ancho_ = alto_ = lado; }
    void fijar_alto(double lado) override { ancho_ = alto_ = lado; }
};
// endregion

// region: usar
void ensanchar(Rectangulo& r) {
    double antes = r.area();
    r.fijar_ancho(2 * r.ancho());
    std::printf("el área pasa de %g a %g\n", antes, r.area());
}

int main() {
    Rectangulo cartel(3, 3);
    Cuadrado baldosa(3);
    ensanchar(cartel);
    ensanchar(baldosa);
}
// endregion
