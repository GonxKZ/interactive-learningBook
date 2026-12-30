#include <print>

struct Motor;
void tirar(Motor* motor) { delete motor; }

struct Motor {
    ~Motor() { std::println("motor parado"); }
};

int main() {
    tirar(new Motor);
    std::println("fin");
}
