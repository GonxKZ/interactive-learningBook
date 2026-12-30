#include <string>

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int main() {
    std::string quien = maximo(3, 7);
}
