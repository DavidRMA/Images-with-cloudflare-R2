import sqlite3

# Conectar a la base de datos
conn = sqlite3.connect("db.sqlite3")
cursor = conn.cursor()

# Listar todas las tablas
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
print(cursor.fetchall())

# Consultar registros de una tabla
cursor.execute("SELECT * FROM api_producto;")
for row in cursor.fetchall():
    print(row)
"""    
#eliminar los registros
cursor.execute("DELETE FROM api_producto;")"""
conn.close()
