#include <algorithm>
#include <cstddef>
#include <iterator>
#include <numeric>
#include <print>
#include <vector>

struct Cuadrados {
    using value_type = int;
    using difference_type = std::ptrdiff_t;

    int n = 0;

    int operator*() const { return n * n; }
    Cuadrados& operator++() {
        ++n;
        return *this;
    }
    Cuadrados operator++(int) {
        Cuadrados antes = *this;
        ++n;
        return antes;
    }
    bool operator==(Cuadrados const&) const = default;
};
static_assert(std::forward_iterator<Cuadrados>);

int main() {
    Cuadrados desde{1}, hasta{8};
    std::println("{}", std::vector<int>(desde, hasta));
    std::println("{}", std::accumulate(desde, hasta, 0));
    std::println("{}", std::find(desde, hasta, 25).n);
}
