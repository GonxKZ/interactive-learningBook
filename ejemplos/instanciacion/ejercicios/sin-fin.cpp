template <typename T>
void bajar(T) {
    T* mas = nullptr;
    bajar(mas);
}

int main() { bajar(7); }
