#include <array>
#include <cstddef>
#include <memory_resource>
#include <print>
#include <vector>

long sumar(std::pmr::vector<int> const& v) {
    long total = 0;
    for (int n : v) total += n;
    return total;
}

int main() {
    std::array<std::byte, 1024> sitio;
    std::pmr::monotonic_buffer_resource recurso(sitio.data(), sitio.size());

    std::pmr::vector<int> cerca({1, 2, 3}, &recurso);
    std::pmr::vector<int> lejos{4, 5, 6};
    std::println("{} {}", sumar(cerca), sumar(lejos));

    auto* p = reinterpret_cast<std::byte*>(cerca.data());
    std::println("{}", sitio.data() <= p && p < sitio.data() + sitio.size());
    std::println("{} {}", sizeof(std::vector<int>), sizeof cerca);
}
