#include <vector>

template <typename Lista>
void recorrer(Lista const&) {
    Lista::value_type * p = nullptr;
}

int main() {
    std::vector<int>::value_type * q = nullptr;
    return q == nullptr ? 0 : 1;
}
