#include <print>

class Particula {
public:
    int numero() const { return numero_; }

private:
    friend class Caja;
    explicit Particula(int numero) : numero_{numero} {}
    int numero_;
};

class Caja {
public:
    Particula nueva() { return Particula{siguiente_++}; }

private:
    int siguiente_ = 0;
};

int main() {
    Caja caja;
    Particula a = caja.nueva();
    Particula b = caja.nueva();
    std::println("{} y {}", a.numero(), b.numero());
#ifdef POR_MI_CUENTA
    Particula c{0};
#endif
}
