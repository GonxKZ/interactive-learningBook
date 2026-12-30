#include <algorithm>
#include <cstdint>
#include <functional>

void sacar(std::uint32_t* primero, std::uint32_t* ultimo) {
    std::pop_heap(primero, ultimo, std::greater<>{});
}
