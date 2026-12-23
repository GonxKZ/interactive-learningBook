#include <iostream>

int siguiente() {
    static int van = 0;
    return ++van;
}

int main() {
    std::cout << siguiente() << ' ' << siguiente() << '\n';
    operator<<(std::cout << siguiente(), " y ") << siguiente() << '\n';
}
