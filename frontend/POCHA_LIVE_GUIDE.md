# 🎴 Guía de Uso: Pantalla de Juego en Vivo (Pocha Live)

## Características Principales

### 1. 📊 Sistema de Rondas Automático
La aplicación calcula automáticamente todas las rondas según las reglas de La Pocha:

#### Para 4-5 jugadores (40 cartas):
- **Fase Ascendente**: 1 carta → 8 cartas
- **Montaña**: 8 cartas × 4 (o 5) rondas
- **Fase Descendente**: 7 cartas → 1 carta
- **Total**: ~25-30 rondas

#### Para 6 jugadores (48 cartas):
- **Fase Ascendente**: 1 carta → 8 cartas
- **Montaña**: 8 cartas × 6 rondas
- **Fase Descendente**: 7 cartas → 1 carta
- **Total**: ~28 rondas

### 2. 🎯 Sistema de Predicciones y Bazas

Para cada jugador en cada ronda:
1. **Predicho** 🎯: Cuántas bazas predice ganar (0 a N cartas de la ronda)
2. **Ganadas** ✅: Cuántas bazas realmente ganó
3. **Puntos** 💰: Se calculan **automáticamente** según:
   - ✅ **Acertó**: 5 + (2 × bazas ganadas)
   - ❌ **Falló**: -1 × diferencia

#### Ejemplos:
```
Predicho 3, Ganó 3 → +11 puntos ✅
Predicho 5, Ganó 5 → +15 puntos ✅
Predicho 2, Ganó 4 → -2 puntos ❌
Predicho 4, Ganó 1 → -3 puntos ❌
```

### 3. 🧭 Navegación de Rondas

#### Navegador de Rondas
- **Botones Anterior/Siguiente**: Muévete entre rondas
- **Barra de Progreso**: Ve el avance de la partida
- **Indicador de Fase**: 
  - ⬆️ Azul: Fase ascendente
  - 🏔️ Morado: Montaña
  - ⬇️ Naranja: Fase descendente

#### Vista de Ronda Actual
- Campo de entrada grande para cada jugador
- Resalta al jugador que va ganando con borde dorado
- Muestra puntuación actual de cada jugador

### 4. 📈 Gráfico de Evolución

#### Características:
- **Líneas de colores**: Una por cada jugador
- **Punto resaltado**: La ronda actual se marca con un círculo grande
- **Grid de referencia**: Líneas horizontales para facilitar lectura
- **Leyenda**: Colores asociados a cada jugador
- **Auto-escalado**: Se ajusta automáticamente al rango de puntos

### 5. 🏆 Clasificación en Tiempo Real

- **Medallas**: 🥇 🥈 🥉 para los primeros 3 lugares
- **Actualización automática**: Se recalcula al cambiar de ronda
- **Destaca al líder**: Fondo y borde especial para el primero

### 6. 📊 Tabla Resumen de Todas las Rondas

#### Características:
- Ver todas las rondas en una tabla compacta
- Indicador visual de la fase de cada ronda
- **Haz clic en cualquier ronda** para saltar a ella
- Ronda actual resaltada en azul
- Fila de **TOTAL** al final con puntos acumulados

### 7. 💾 Sistema de Guardado

- **Auto-guardado**: Cada 3 segundos (activable/desactivable)
- **Guardado manual**: Botón "💾 Save"
- **Indicador visual**: "💾 Saving..." cuando está guardando
- Los datos persisten en la base de datos

### 8. 📋 Referencia de Reglas

Panel lateral con:
- Fórmulas de puntuación
- Ejemplos de cálculo
- Siempre visible para consulta rápida

---

## 🎮 Flujo de Uso Típico

### Durante la Partida:

1. **Inicio de Ronda**:
   - Todos hacen sus predicciones
   - Ingresa cada predicción en el campo "🎯 Predicho"

2. **Jugar la Ronda**:
   - Los jugadores juegan físicamente las cartas

3. **Fin de Ronda**:
   - Cuenta las bazas ganadas por cada uno
   - Ingresa en el campo "✅ Ganadas"
   - Los puntos se calculan automáticamente ✨

4. **Siguiente Ronda**:
   - Haz clic en "Next →"
   - Repite el proceso

5. **Consultar Progreso**:
   - Mira la clasificación en tiempo real
   - Revisa el gráfico de evolución
   - Consulta rondas anteriores en la tabla

### Al Finalizar:

1. Completa la última ronda
2. Guarda con "💾 Save" (o deja que se auto-guarde)
3. El ganador es el de mayor puntuación total 🎉

---

## 🎨 Código de Colores

### Fases:
- **Azul** ⬆️: Subiendo (1 → max cartas)
- **Morado** 🏔️: Montaña (todas las cartas)
- **Naranja** ⬇️: Bajando (max → 1 carta)

### Puntos:
- **Verde** 🟢: Puntos positivos (acertaste)
- **Rojo** 🔴: Puntos negativos (fallaste)
- **Gris** ⚪: Sin puntos (0)

### Clasificación:
- **Dorado** 🥇: Primer lugar
- **Plateado** 🥈: Segundo lugar
- **Bronce** 🥉: Tercer lugar

---

## 💡 Consejos y Trucos

### 1. Navegación Rápida
- Haz clic en cualquier fila de la tabla de resumen para saltar a esa ronda

### 2. Revisión de Errores
- Si cometiste un error, navega a la ronda incorrecta
- Corrige los valores
- El auto-guardado actualizará todo

### 3. Estrategia Visual
- Usa el gráfico para ver quién está remontando
- Las líneas empinadas indican grandes cambios de puntuación

### 4. Montañas
- Las rondas de montaña (🏔️) son clave
- Más cartas = más oportunidades de sumar puntos

---

## 🐛 Solución de Problemas

### "No puedo avanzar a la siguiente ronda"
- Asegúrate de haber completado los datos de la ronda actual
- Verifica que el auto-guardado esté activo o guarda manualmente

### "Los puntos no se calculan"
- Ingresa primero la predicción (🎯)
- Luego ingresa las bazas ganadas (✅)
- Los puntos aparecerán automáticamente

### "El gráfico no se actualiza"
- Espera 3 segundos para el auto-guardado
- O presiona el botón "💾 Save"

---

## 📱 Responsive Design

La interfaz se adapta a diferentes tamaños de pantalla:
- **Desktop**: Vista de 3 columnas con gráfico lateral
- **Tablet/Mobile**: Vista apilada con todos los elementos accesibles

---

**¡Disfruta tu partida de La Pocha!** 🎴🎉

