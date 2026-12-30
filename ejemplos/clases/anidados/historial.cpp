#include <print>
#include <vector>

// region: historial
class Historial {
public:
    using value_type = double;
    using const_iterator = const double*;

    void apuntar(double x) {
        if (cuantas_ < 8) xs_[cuantas_++] = x;
    }
    const_iterator begin() const { return xs_; }
    const_iterator end() const { return xs_ + cuantas_; }

private:
    double xs_[8] = {};
    int cuantas_ = 0;
};
// endregion

// region: sumar
template <class Coleccion>
typename Coleccion::value_type sumar(const Coleccion& c) {
    typename Coleccion::value_type total = 0;
    for (auto x : c) total += x;
    return total;
}

int main() {
    Historial h;
    h.apuntar(0.5);
    h.apuntar(0.25);
    std::vector<int> v{1, 2, 3};
    std::println("{} y {}", sumar(h), sumar(v));
}
// endregion
