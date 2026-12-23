#include <algorithm>
#include <print>
#include <vector>

void quitar_a_mano(std::vector<int>& v) {
    for (std::size_t i = 0; i < v.size(); ++i)
        if (v[i] < 0) v.erase(v.begin() + i);
}

int main() {
    std::vector v{3, -1, -2, 8, -5, 4};
    std::vector w = v;
    quitar_a_mano(v);
    std::println("{}", v);
    std::erase_if(w, [](int n) { return n < 0; });
    std::println("{}", w);
}
