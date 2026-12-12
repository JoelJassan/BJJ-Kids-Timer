# Temporizador de rutinas

Aplicación web para crear y ejecutar rutinas completamente personalizables. Organiza cada rutina en **bloques**, **subbloques** y **ejercicios individuales**, con tiempos y opciones de avance ajustables.

## Inicio rápido

Abre `bjj-kids.html` en un navegador moderno. No requiere instalación.

También puedes iniciar un servidor local desde la carpeta del proyecto:

```powershell
python -m http.server 8000
```

Luego visita `http://localhost:8000/bjj-kids.html`.

## Qué puedes hacer

- Estructurar y editar bloques, subbloques y ejercicios.
- Definir qué ejercicios cuentan para la duración de cada subbloque.
- Consultar el tiempo restante del subbloque, bloque y clase.
- Ajustar duraciones y añadir imágenes o vídeos de referencia a los ejercicios.
- Guardar e intercambiar rutinas mediante archivos TXT.

## Controles

| Control | Función |
| --- | --- |
| **INICIO / CONTINUAR** | Inicia o reanuda el temporizador. |
| **PAUSA** | Detiene temporalmente el temporizador. |
| **REINICIAR** | Reinicia la rutina tras confirmar la acción. |
| **ANTERIOR / SIGUIENTE** | Cambia de bloque o subbloque, según el grupo de botones. |
| **Tema** | Alterna entre el tema claro y el tema oscuro; la selección se guarda en este navegador. |

### Automatización

Las opciones son independientes entre sí:

- **BLOQUE AUTOMÁTICO:** al terminar un bloque, inicia el siguiente.
- **SUBBLOQUE AUTOMÁTICO:** al terminar un subbloque, inicia el siguiente.
- **PITIDO POR EJERCICIO:** activa una señal sonora al terminar cada ejercicio cronometrado.

## Editar la rutina

En el panel de edición puedes:

- Añadir, eliminar, renombrar y reordenar bloques y subbloques.
- Añadir, eliminar, renombrar y reordenar ejercicios.
- Incluir o excluir ejercicios del cálculo de tiempo.
- Ajustar subbloques y ejercicios en formato `MM:SS min` (de `00:00` a `99:59`). Tras introducir los dos dígitos de los minutos, el cursor pasa automáticamente a los segundos.
- Asociar una imagen o un vídeo a un ejercicio.

## Importar y exportar

Usa los botones de cargar y descargar junto a **REINICIAR**. La carga reemplaza la rutina actual y solicita confirmación. La descarga genera `rutina-bjj-kids.txt`.

El proyecto incluye una rutina de ejemplo en `rutina-bjj-kids.txt`. El formato TXT representa bloques, subbloques, ejercicios, duraciones y descripciones. Las duraciones se expresan como `MM:SS`; los ejercicios se marcan con `[x]` (incluido en el tiempo) o `[ ]` (excluido).

Las imágenes y los vídeos no se incluyen en el archivo TXT.

## Archivos principales

| Ruta | Contenido |
| --- | --- |
| `bjj-kids.html` | Estructura de la aplicación y sus controles. |
| `js/routine.js` | Rutina inicial. |
| `js/state.js` | Estado y cálculos de tiempo. |
| `js/timer.js` | Temporizador y navegación. |
| `js/editor.js` | Edición e intercambio de rutinas TXT. |
| `js/media.js` | Gestión de imágenes y vídeos de ejercicios. |
| `js/audio.js` | Señales sonoras. |
| `styles/` | Estilos de la aplicación. |
