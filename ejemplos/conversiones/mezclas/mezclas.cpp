#include "tipo.hpp"

int main() {
    int i = -2;
    unsigned u = 1;
    long l = -2;
    unsigned long ul = 1;
    int grande = 16777217;
    float f = 0;
    VER(i + u);
    VER(l + u);
    VER(l + ul);
    VER(grande + f);
    VER(grande + 0.0);
    VER(true ? 'a' : 0);
}
