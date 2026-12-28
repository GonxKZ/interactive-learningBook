import java.util.Comparator;

// region: clase
class PorLargo implements Comparator<String> {
    public int compare(String una, String otra) {
        return una.length() - otra.length();
    }
}
// endregion
