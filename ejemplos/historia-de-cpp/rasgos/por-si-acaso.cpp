#include <cstdio>

template <class... Cosas>
int la_primera(Cosas... cosas) {
#if defined(__cpp_pack_indexing) && __cpp_pack_indexing >= 202311L
    return cosas...[0];
#else
    int todas[] = {cosas...};
    return todas[0];
#endif
}

int main() {
    std::printf("%d\n", la_primera(7, 8, 9));
}
