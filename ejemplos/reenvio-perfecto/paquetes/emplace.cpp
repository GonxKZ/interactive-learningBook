#include "maleta.hpp"
#include <print>
#include <vector>

struct Bulto {
    Maleta maleta;
    int kilos;
    explicit Bulto(int k) : kilos(k) {}
};

int main() {
    std::vector<Bulto> bodega;
    bodega.reserve(4);
    std::print("push_back:    ");
    bodega.push_back(Bulto{20});
    std::print("\nemplace_back: ");
    bodega.emplace_back(20);
    Bulto mio{20};
    std::print("\npush_back:    ");
    bodega.push_back(mio);
    std::print("\nemplace_back: ");
    bodega.emplace_back(mio);
    std::println("");
}
