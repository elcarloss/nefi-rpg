import javax.inject.Inject
import java.util.Properties
import org.gradle.api.DefaultTask
import org.gradle.api.file.ConfigurableFileCollection
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.file.FileSystemOperations
import org.gradle.api.tasks.InputFiles
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction

plugins {
    id("com.android.application")
}

/**
 * Copia los archivos del juego (la raíz del repositorio) dentro del APK, en
 * assets/www. Se ejecuta en cada compilación, así que no hay una copia de los
 * archivos en el repositorio y el APK siempre lleva la última versión.
 */
abstract class SincronizarJuego : DefaultTask() {

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val archivos: ConfigurableFileCollection

    @get:OutputDirectory
    abstract val destino: DirectoryProperty

    @get:Inject
    abstract val sistemaDeArchivos: FileSystemOperations

    @TaskAction
    fun sincronizar() {
        val salida = destino.get().asFile
        sistemaDeArchivos.delete { delete(salida) }
        sistemaDeArchivos.copy {
            from(archivos)
            into(salida.resolve("www"))
        }
    }
}

val sincronizarJuego = tasks.register<SincronizarJuego>("sincronizarJuego") {
    val raiz = rootProject.layout.projectDirectory.dir("../").asFile
    archivos.from(
        rootProject.fileTree(raiz) {
            include("index.html", "estilos.css")
            include("favicon.svg", "favicon.ico")
            include("src/**")
            include("vendor/**")
            include("modelos/**")
        }
    )
    destino.set(layout.buildDirectory.dir("juego"))
}

android {
    namespace = "com.comoasiapps.viajedenefi"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.comoasiapps.viajedenefi"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Firma con la clave de release. Las credenciales viven en
            // android/keystore.properties, que no se versiona; si el archivo
            // no existe, el APK sale sin firmar (util para probar).
            val props = Properties().apply {
                val f = rootProject.file("keystore.properties")
                if (f.exists()) f.inputStream().use { load(it) }
            }
            if (props.containsKey("storeFile")) {
                signingConfig = signingConfigs.create("release") {
                    storeFile = file(props.getProperty("storeFile"))
                    storePassword = props.getProperty("storePassword")
                    keyAlias = props.getProperty("keyAlias")
                    keyPassword = props.getProperty("keyPassword")
                }
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

androidComponents {
    onVariants { variante ->
        variante.sources.assets?.addGeneratedSourceDirectory(sincronizarJuego, SincronizarJuego::destino)
    }
}
