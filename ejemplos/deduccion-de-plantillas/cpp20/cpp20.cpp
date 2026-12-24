#include <vector>

template <typename T>
struct Par {
    T uno, otro;
};

template <typename T>
using Lista = std::vector<T>;

int main() {
    Par par{1, 2};
    Lista lista{7, 9, 4};
    return par.uno + lista[0] == 8 ? 0 : 1;
}
