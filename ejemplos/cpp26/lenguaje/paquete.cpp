// indexar un paquete|P2662R3|§7.5.5.4|__cpp_pack_indexing
template <class... Ts>
auto primero(Ts... cosas) {
    return cosas...[0];
}

int main() { return primero(0, 'a', 2.5); }
