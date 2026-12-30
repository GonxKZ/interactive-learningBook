#include <print>

struct Atada {
    int& nota;
};

int main() {
    int n = 1;
    Atada const atada{n};
    atada.nota = 5;
    std::println("{}", n);
}
