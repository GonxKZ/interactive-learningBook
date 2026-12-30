template <typename T>
void guardar(T x) {
#if sizeof(T) > 100
    x.poner();
#endif
}

int main() { guardar(7); }
