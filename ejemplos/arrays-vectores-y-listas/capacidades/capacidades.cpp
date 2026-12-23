#include <print>
#include <vector>

int main() {
    std::vector<long> v;
    std::size_t capacidad = v.capacity();
    std::print("{}", capacidad);
    for (long i = 0; i < 1000; ++i) {
        v.push_back(i);
        if (v.capacity() != capacidad) {
            capacidad = v.capacity();
            std::print(" {}", capacidad);
        }
    }
    std::println("");

    for (int i = 0; i < 990; ++i) v.pop_back();
    std::println("quedan {} y caben {}", v.size(), v.capacity());
    v.shrink_to_fit();
    std::println("tras shrink_to_fit caben {}", v.capacity());
}
