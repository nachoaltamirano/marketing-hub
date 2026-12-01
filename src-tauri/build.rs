fn main() {
    // Recompilar si cambian las migraciones (se embeben en el binario con refinery).
    println!("cargo:rerun-if-changed=migrations");
    tauri_build::build()
}
