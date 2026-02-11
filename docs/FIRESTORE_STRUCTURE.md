# Estructura de Datos - Firestore

Este documento describe la estructura de la base de datos Firestore para el juego.

## Principio de Diseño

> **Solo referencias, no datos completos.**  
> Firebase almacena IDs que se cruzan con los JSON locales.

---

## Colecciones

### `users/{userId}`

Documento principal del usuario.

```javascript
{
  email: "user@example.com",
  displayName: "PlayerOne",
  createdAt: Timestamp,
  lastLogin: Timestamp
}
```

### `users/{userId}/characters/{characterId}`

Datos del personaje (solo referencias e IDs).

```javascript
{
  // Identificación
  name: "Kael",
  class: "warrior",       // ID de clase
  level: 12,
  xp: 4500,
  
  // Moneda
  kamas: 1500,
  
  // Stats base (puntos distribuidos por el jugador)
  stats: {
    vit: 100,
    str: 50,
    int: 10,
    agi: 30,
    cha: 20,
    wis: 15,
    availablePoints: 5    // Puntos por distribuir
  },
  
  // Inventario - SOLO referencias de IDs + cantidad
  inventory: [
    { itemId: "sword_01", quantity: 1 },
    { itemId: "potion_hp", quantity: 5 },
    { itemId: "bread", quantity: 10 }
  ],
  
  // Equipamiento - SOLO IDs
  equipment: {
    weapon: "sword_02",
    helmet: "helmet_01",
    armor: "armor_01",
    boots: "boots_01",
    ring: null,
    amulet: null
  },
  
  // Spells desbloqueados - SOLO IDs
  unlockedSpells: [
    "slash",
    "shieldBash",
    "charge"
  ],
  
  // Spells en quickbar (hasta 4) - SOLO IDs
  equippedSpells: [
    "slash",
    "shieldBash",
    null,
    null
  ],
  
  // Posición en el mundo
  currentMap: { x: 1, y: 1 },
  position: { gridX: 4, gridY: 4 },
  
  // Metadatos
  createdAt: Timestamp,
  lastPlayed: Timestamp,
  playTime: 3600      // Segundos jugados
}
```

---

## Ejemplo de Flujo

### Al iniciar sesión:

1. Usuario se autentica
2. `DataManager.loadStaticData()` - Carga `items.json` y `spells.json`
3. `DataManager.loadUserData(characterId)` - Obtiene datos de Firebase
4. DataManager cruza las referencias con los datos estáticos

### Al obtener inventario:

```javascript
// Firebase guarda:
inventory: [{ itemId: "sword_01", quantity: 1 }]

// DataManager devuelve (cruzado con items.json):
[{
  id: "sword_01",
  name: "Espada de Madera",
  description: "Una espada básica...",
  type: "weapon",
  sprite: "sword_wood.png",
  stats: { damage: 5, str: 2 },
  quantity: 1  // <-- del usuario
}]
```

### Al añadir item:

```javascript
// Solo se guarda la referencia en Firebase
DataManager.addItem("potion_hp", 3);
// Firebase: inventory.push({ itemId: "potion_hp", quantity: 3 })
```

---

## Ventajas

1. **Menor tamaño** - Solo IDs, no datos duplicados
2. **Actualizable** - Cambiar stats de items no requiere migración
3. **Escalable** - Fácil agregar nuevos items/spells
4. **Económico** - Menos lecturas/escrituras en Firebase
