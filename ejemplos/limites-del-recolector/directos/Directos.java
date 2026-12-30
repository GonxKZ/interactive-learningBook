import java.nio.ByteBuffer;

class Directos {
    // region: directos
    public static void main(String[] args) {
        for (int i = 0; i < 1000; i++) ByteBuffer.allocateDirect(1 << 20);
        System.out.println("pedidos 1000 trozos de 1 MiB");
    }
    // endregion
}
