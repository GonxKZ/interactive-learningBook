import java.io.BufferedWriter;
import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

class Agenda {
    // region: agenda
    static BufferedWriter guarda(String nombre) throws IOException {
        var sale = new BufferedWriter(new FileWriter(nombre));
        for (int i = 0; i < 2000; i++) sale.write("cita %04d\n".formatted(i));
        return sale;
    }

    public static void main(String[] args) throws IOException, InterruptedException {
        guarda("olvidada.txt");
        guarda("cerrada.txt").close();
        System.gc();
        Thread.sleep(200);
        mira("olvidada.txt");
        mira("cerrada.txt");
    }
    // endregion

    static void mira(String nombre) throws IOException {
        String todo = Files.readString(Path.of(nombre));
        String ultima = todo.substring(todo.lastIndexOf('\n', todo.length() - 2) + 1).strip();
        System.out.printf("%-12s  %5d bytes, y acaba en «%s». ¿Sigue abierta? %s%n",
            nombre, todo.length(), ultima, abierta(nombre) ? "Sí" : "No");
    }

    static boolean abierta(String nombre) throws IOException {
        for (File numero : new File("/proc/self/fd").listFiles()) {
            Path enlace = numero.toPath();
            if (Files.isSymbolicLink(enlace) && Files.readSymbolicLink(enlace).endsWith(nombre)) return true;
        }
        return false;
    }
}
