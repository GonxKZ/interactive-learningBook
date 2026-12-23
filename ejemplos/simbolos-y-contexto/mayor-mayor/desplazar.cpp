#include <iostream>

template <int N>
struct Caja {
    static const int cuantas = N;
};

int main() {
    std::cout << Caja<40 >> 2>::cuantas << '\n';
}
