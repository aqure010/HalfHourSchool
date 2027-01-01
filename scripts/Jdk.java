import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import javax.tools.*;

/** Compiles and runs every folder it is given with the real Java, so that the page's own runner can be compared with it. */
public class Jdk {
    public static void main(String[] args) throws Exception {
        Path root = Path.of(args[0]); JavaCompiler jc = ToolProvider.getSystemJavaCompiler(); InputStream in = System.in;
        StandardJavaFileManager fm = jc.getStandardFileManager(null, null, null);
        for (int i = 0; Files.exists(root.resolve("" + i)); i++) {
            try (var old = Files.walk(Path.of("").toAbsolutePath())) { old.sorted(Comparator.reverseOrder()).limit(Integer.MAX_VALUE).filter(x -> !x.equals(Path.of("").toAbsolutePath())).forEach(x -> x.toFile().delete()); } // files that the last program wrote
            Path d = root.resolve("" + i), out = Files.createDirectories(d.resolve("o")); DiagnosticCollector<JavaFileObject> ds = new DiagnosticCollector<>();
            boolean ok = jc.getTask(null, fm, ds, List.of("-d", out.toString(), "-nowarn", "-g"), null, fm.getJavaFileObjects(d.resolve("Main.java"))).call();
            if (!ok) { var e = ds.getDiagnostics().stream().filter(x -> x.getKind() == Diagnostic.Kind.ERROR).findFirst().get(); Files.writeString(d.resolve("res"), "E" + e.getLineNumber() + ": " + e.getMessage(null)); continue; }
            ByteArrayOutputStream b = new ByteArrayOutputStream(); PrintStream ps = new PrintStream(b, true, StandardCharsets.UTF_8); System.setOut(ps); System.setErr(ps); System.setIn(new ByteArrayInputStream(Files.readAllBytes(d.resolve("in")))); String[] err = {""};
            try (URLClassLoader cl = new URLClassLoader(new URL[]{out.toUri().toURL()}, ClassLoader.getPlatformClassLoader())) {
                Class<?> c; try { c = cl.loadClass("Main"); } catch (ClassNotFoundException e) { Files.writeString(d.resolve("res"), "N"); continue; }
                Thread t = new Thread(() -> { try { var m = c.getMethod("main", String[].class); m.setAccessible(true); m.invoke(null, (Object) new String[0]); } catch (java.lang.reflect.InvocationTargetException e) { err[0] = e.getCause().toString(); } catch (NoSuchMethodException e) { err[0] = "no main"; } catch (Throwable e) { err[0] = e.toString(); } }); t.setDaemon(true); t.start(); t.join(8000); if (t.isAlive()) err[0] = "too long"; // it may go on printing, but into a stream nobody reads
            }
            PrintStream none = new PrintStream(OutputStream.nullOutputStream()); System.setOut(none); System.setErr(none); System.setIn(in); Files.writeString(d.resolve("res"), "R" + err[0] + "\0" + b.toString(StandardCharsets.UTF_8));
        }
        System.exit(0);
    }
}
