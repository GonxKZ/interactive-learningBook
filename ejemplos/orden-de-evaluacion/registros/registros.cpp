int a();
int b();
int c();

int de_un_tiron() {
    return a() + b() * c();
}

int el_producto_antes() {
    const int producto = b() * c();
    return a() + producto;
}
