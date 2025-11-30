import { useState, useEffect } from "react";

function FormProducto() {
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [productos, setProductos] = useState([]);  

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!archivo) return alert("Selecciona una imagen");

    // 1 Pedir URL prefirmada al backend
    const ext = archivo.name.split(".").pop();
    const content_type = archivo.type;
    const res = await fetch("http://localhost:8000/api/urlfirmada/generar-url/", {
      method: "POST",
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ extension: ext, content_type })
    });
    const data = await res.json();

    // 2️ Subir imagen directo a R2
    await fetch(data.upload_url, {
      method: "PUT",
      body: archivo,
      headers: { "Content-Type": archivo.type }
    });

    // 3 Guardar producto en backend con referencia a la imagen
    await fetch("http://localhost:8000/api/productos/crear-producto/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre,
        descripcion,
        file_path: data.file_path  // Esto se guarda en el campo image_r2 en el backend
      })
    });

    alert("Producto creado!");
  };

    useEffect(() => {
      fetchProductosBackend();
    }, []);
    //listar productos desde el backend
    const fetchProductosBackend = async () => {
      try {
        const res = await fetch("http://localhost:8000/api/productos/");
        if (!res.ok) throw new Error("Error al obtener productos desde el backend");
        const data = await res.json();
        const productosConId = data.map((producto) => ({
          id: producto.id,
          nombre: producto.nombre,
          descripcion: producto.descripcion,
          image_r2: producto.image_r2 //url de la imagen
        }));
        setProductos(productosConId);
      } catch (err) {
        console.error(err);
      }
    }


  
    const handleEliminar = async (id) => {
      if (!confirm("¿Eliminar imagen de este producto?")) return;
      try {
        const res = await fetch(`http://localhost:8000/api/productos/${id}/eliminar-imagen/`, {
          method: "DELETE"
        });
        
        // Validar respuesta ANTES de actualizar estado
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Error al eliminar imagen");
        }

        // Actualizar estado local solo si la eliminación fue exitosa
        setProductos(prev => prev.filter(p => p.id !== id));
        alert("Imagen eliminada correctamente");
      } catch (err) {
        console.error(err);
        alert(err.message);
      }  
    };
    
    
    // Helper para obtener URL pública de la imagen. Si file_path ya es una URL completa, úsala tal cual.
  

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <input
          type="text"
          placeholder="Descripción"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
        <input type="file" onChange={(e) => setArchivo(e.target.files[0])} />

        <button type="submit">Crear Producto</button>
      </form>

      <hr />

      <h3>Imágenes / Productos</h3>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {productos.length === 0 && <p>No hay productos</p>}

        {productos.map((p) => (
          <div
            key={p.id}
            style={{
              border: "1px solid #ddd",
              padding: 8,
              width: 180,
            }}
          >
            {/* CONTENEDOR IMAGEN */}
            <div
              style={{
                height: 100,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              {p.image_r2 ? (
                <img
                  src={p.image_r2}
                  alt={p.nombre}
                  style={{ maxWidth: "100%", maxHeight: "100%" }}
                />
              ) : (
                <div style={{ fontSize: 12, color: "#666" }}>Sin imagen</div>
              )}
            </div>

            {/* TEXTO */}
            <div style={{ marginTop: 8 }}>
              <strong style={{ fontSize: 14 }}>{p.nombre}</strong>
              <div style={{ fontSize: 12, color: "#555" }}>{p.descripcion}</div>
              <button
                onClick={() => handleEliminar(p.id)}
                style={{ marginTop: 8 }}
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
  </div>

  );
}

export default FormProducto;
