#include <print>

class Particula {
public:
    Particula(int x) : x_{x} { ++creadas_; }
    int x() const { return x_; }
    static int creadas() { return creadas_; }

private:
    int x_;
    inline static int creadas_ = 0;
};

int main() {
    std::println("creadas: {}", Particula::creadas());
    Particula a{10};
    Particula b{20};
    std::println("creadas: {}", Particula::creadas());
    std::println("cada una mide {} bytes", sizeof(Particula));
}
