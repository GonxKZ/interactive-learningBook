#include <print>

class Motor {
public:
    int girar(double vueltas) const & noexcept {
        return static_cast<int>(vueltas * par_);
    }
    int frenar(double vueltas) const & noexcept {
        return static_cast<int>(-vueltas * par_);
    }

private:
    double par_ = 2.0;
};

int main() {
    int (Motor::*metodo)(double) const & noexcept = &Motor::girar;
    Motor motor;
    const Motor* puntero = &motor;
    std::println("{}", (motor.*metodo)(3.5));
    metodo = &Motor::frenar;
    std::println("{}", (puntero->*metodo)(3.5));
    std::println("{} {}", sizeof puntero, sizeof metodo);
}
