#include <print>
#include <vector>

// Mete diez mil números, pidiendo sitio antes de cada uno si se le dice.
long mudanzas(bool reservando) {
    std::vector<long> v;
    long cuenta = 0;
    for (long i = 0; i < 10'000; ++i) {
        const std::size_t cabian = v.capacity();
        // region: reservar
        if (reservando) v.reserve(v.size() + 1);
        v.push_back(i);
        // endregion
        cuenta += v.capacity() != cabian;
    }
    return cuenta;
}

int main() {
    std::println("solo push_back: {} mudanzas", mudanzas(false));
    std::println("con reserve en cada vuelta: {}", mudanzas(true));
}
