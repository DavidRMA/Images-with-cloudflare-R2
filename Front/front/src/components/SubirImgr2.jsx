import { useState, useEffect } from "react";

function FormProducto() {
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [imagen, setImagen] = useState(null);
  const [archivo, setArchivo] = useState(null);
  const [productos, setProductos] = useState([]);  

  const handleSubmit = async (e) => {
    e.preventDefault();

    let file_path_imagen = null;
    let file_path_documento = null;

    //if (!imagen) return alert("Selecciona una imagen");
    //if (!archivo) return alert("Selecciona un archivo");

    // 1 Pedir URL prefirmada al backend para imagen
    const ext = imagen.name.split(".").pop();
    let  content_type = imagen.type;
    const res = await fetch("http://localhost:8000/api/urlfirmada/generar-url/", {
      method: "POST",
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ extension: ext, content_type })
    });
    const data = await res.json();

    // 1.2️ Subir imagen directo a R2
    await fetch(data.upload_url, {
      method: "PUT",
      body: imagen,
      headers: { "Content-Type": imagen.type }
    });

    file_path_imagen = data.file_path;

    // 1.3 Pedir URL prefirmada al backend para archivo
    const extArc = archivo.name.split(".").pop();
    content_type = archivo.type;
    const resFile = await fetch("http://localhost:8000/api/urlfirmada/generar-url-files/", {
      method: "POST",
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ extension: extArc, content_type })
    });
    const dataArc = await resFile.json();
    
    // subir archivo a R2
      await fetch(dataArc.upload_url, {
        method: "PUT",
        body: archivo,
        headers: { "Content-Type": archivo.type }
      });

    file_path_documento = dataArc.file_path;
    
    

    // 3 Guardar producto en backend con referencia a la imagen y archivo
    await fetch("http://localhost:8000/api/productos/crear-producto/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre,
        descripcion,
        image_path: file_path_imagen, // Esto se guarda en el campo image_r2 en el backend
        archivo_path: file_path_documento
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
          image_r2: producto.image_r2, //url de la imagen
          file_r2: producto.file_r2
        }));
        setProductos(productosConId);
      } catch (err) {
        console.error(err);
      }
    }


  
    const handleEliminar = async (id) => {
      if (!confirm("¿Eliminar imagen de este producto?")) return;
      try {
        const res = await fetch(`http://localhost:8000/api/productos/${id}/imagen/`, {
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
    
    const handleEliminarArchivo = async (id) => {
      if (!confirm("¿Eliminar archivo de este producto?")) return;
      try {
        const res = await fetch(`http://localhost:8000/api/productos/${id}/archivo/`, {
          method: "DELETE"
        });
        
        // Validar respuesta ANTES de actualizar estado
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Error al eliminar archivo");
        }

        // Actualizar estado local solo si la eliminación fue exitosa
        setProductos(prev => prev.filter(p => p.id !== id));
        alert("Archivo eliminada correctamente");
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
        <label>Selecciona una imagen:</label>
        <input type="file" onChange={(e) => setImagen(e.target.files[0])} />

        <label>Selecciona un archivo:</label>
        <input type="file" accept=".pdf,.docx,.xlsx" onChange={(e) => setArchivo(e.target.files[0])} />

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

            {/* ARCHIVO */}
            <div style={{ marginTop: 8 }}>
              {p.file_r2 ? (
              <a 
                href={p.file_r2}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 12 }}
                >
                📄 Ver archivo
              </a>
              ) : (
              <div style={{ fontSize: 12, color: "#666" }}>Sin archivo</div>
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
                Eliminar Imagen
              </button>
              <button
                onClick={() => handleEliminarArchivo(p.id)}
                style={{ marginTop: 8 }}
              >
                Eliminar Archivo
              </button>
            </div>
          </div>
        ))}
      </div>
  </div>

  );
}

export default FormProducto;
