#include <print>
#include <string>

class Particula {
public:
    Particula(std::string nombre, int v) : nombre_{nombre}, v_{v} {
        std::println("nace {}", nombre_);
    }

    ~Particula() {
        std::println("muere {}", nombre_);
    }

    void mover() { x_ = x_ + v_; }
    int x() const { return x_; }

private:
    std::string nombre_;
    int x_ = 0;
    int v_;
};

int main() {
    {
        Particula p1{"p1", 3};
        p1.mover();
        std::println("x = {}", p1.x());
    }
    std::println("fin");
}
