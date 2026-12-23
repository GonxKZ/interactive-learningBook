#include <utility>

int main() {
    std::pair<int, double> par{1, 2.5};
    auto [a] = par;
}
