int main() {
    const char c = 'c';
    char* pc;
    const char** pcc = &pc;
    *pcc = &c;
    *pc = 'C';
}
