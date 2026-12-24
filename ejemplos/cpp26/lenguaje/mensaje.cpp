// un mensaje hecho en static_assert|P2741R3|§9.1|__cpp_static_assert
#include <string>

constexpr std::string aviso(char cuantos) { return std::string("sobran ") + cuantos; }
static_assert(sizeof(int) == 4, aviso('3'));

int main() {}
