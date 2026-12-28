#include <array>
#include <print>

template <typename T, int N>
class Ultimos {
public:
    void apuntar(T x) {
        datos_[escritos_ % N] = x;
        ++escritos_;
    }
    T hace(int pasos) const;

private:
    std::array<T, N> datos_{};
    unsigned escritos_ = 0;
};

template <typename T, int N>
T Ultimos<T, N>::hace(int pasos) const {
    return datos_[(escritos_ - 1 - pasos) % N];
}

int main() {
    Ultimos<int, 4> notas;
    for (int nota : {5, 3, 9, 1, 7, 2}) notas.apuntar(nota);
    std::println("{} {} {}", notas.hace(0), notas.hace(1), notas.hace(3));
}
