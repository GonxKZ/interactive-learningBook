#include <algorithm>
#include <print>
#include <vector>

int main() {
    std::vector v{7, 2, 9, 4, 1, 8};
    auto mitad = v.begin() + 3;

    std::println("{} = {} + {}", v.end() - v.begin(), mitad - v.begin(),
                 v.end() - mitad);
    std::sort(v.begin(), mitad);
    std::sort(mitad, v.end());
    std::println("{}", v);

    std::vector<int> vacio;
    std::println("{}", vacio.begin() == vacio.end());
    std::println("{}", std::find(v.begin(), v.end(), 5) == v.end());
}
