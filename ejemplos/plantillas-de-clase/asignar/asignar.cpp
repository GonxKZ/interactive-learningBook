#include <vector>

int main() {
    int uno = 7;
    long otro = uno;

    std::vector<int> pocos{7, 9, 4};
    std::vector<long> muchos;
    muchos = pocos;
    return static_cast<int>(otro);
}
