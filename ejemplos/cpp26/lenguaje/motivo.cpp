// el motivo de un = delete|P2573R2|§9.6.3|__cpp_deleted_function
void abrir(int) {}
void abrir(const char*) = delete("se abre por su número");

int main() { abrir(0); }
