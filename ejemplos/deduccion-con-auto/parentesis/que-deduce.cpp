#include <iostream>
#include "tipo.hpp"

decltype(auto) sin(int x) { return x; }
decltype(auto) con(int x) { return (x); }

int main() {
    std::cout << tipo<decltype(sin(1))>() << ", " << tipo<decltype(con(1))>() << '\n';
}
