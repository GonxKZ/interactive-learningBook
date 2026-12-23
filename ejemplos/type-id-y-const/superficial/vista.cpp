#include <print>

struct Vista {
    int* dato;
    void tocar() const { *dato = 100; }
};

int main() {
    int n = 1;
    const Vista vista{&n};
    vista.tocar();
    *vista.dato = *vista.dato + 1;
    std::println("{}", n);
}
