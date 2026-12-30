#include <print>

#define EN_BINARIO(cuenta) std::println("{} da {}, {:08b}", #cuenta, cuenta, (cuenta) & 0xff)

int main() {
    EN_BINARIO(25);
    EN_BINARIO(25 >> 1);
    EN_BINARIO(-25);
    EN_BINARIO(-25 >> 1);
    EN_BINARIO(-25 + 1);
    EN_BINARIO((-25 + 1) >> 1);
    EN_BINARIO(-25 / 2);
}
