# 💰 Sistema de Comisiones de Pago - MuscleUp Gym Mobile

Este documento explica cómo funciona el sistema de comisiones para pagos con tarjeta en la aplicación móvil.

---

## 📊 Estructura de Comisiones

Las comisiones se almacenan en la tabla `payment_commissions` de la base de datos:

| Método de Pago | Tipo de Comisión | Valor | Estado |
|----------------|------------------|-------|--------|
| **credito** | percentage | 3.5% | activo |
| **debito** | percentage | 3.0% | activo |
| **efectivo** | percentage | 0% | activo |
| **transferencia** | percentage | 0% | activo |
| **mixto** | percentage | 0% | activo |

### ⚠️ Importante

- Las **tarjetas de crédito** tienen una comisión del **3.5%**
- Las **tarjetas de débito** tienen una comisión del **3.0%**
- Los demás métodos (efectivo, transferencia, mixto) no tienen comisión

---

## 🔄 Flujo de Procesamiento

### 1. Tokenización de Tarjeta

Cuando el usuario ingresa los datos de su tarjeta:

```typescript
const tokenResponse = await tokenizeCard(cardData);
```

Openpay retorna un objeto con información de la tarjeta:

```json
{
  "id": "tok_abc123def456",
  "card": {
    "card_number": "411111XXXXXX1111",
    "holder_name": "JUAN PEREZ",
    "expiration_year": "26",
    "expiration_month": "12",
    "brand": "visa",
    "type": "credit",  // ← CRÍTICO: "credit" o "debit"
    "bank_name": "BANCO EJEMPLO"
  }
}
```

### 2. Detección del Tipo de Tarjeta

El código detecta automáticamente si es crédito o débito:

```typescript
const cardType = tokenResponse.card.type.toLowerCase();
let paymentMethodKey = 'credito'; // default

if (cardType === 'credit') {
  paymentMethodKey = 'credito';
} else if (cardType === 'debit') {
  paymentMethodKey = 'debito';
}
```

### 3. Consulta de Comisión en Base de Datos

Se consulta la comisión correspondiente:

```typescript
const { data: commissionData } = await supabase
  .from('payment_commissions')
  .select('commission_value')
  .eq('payment_method', paymentMethodKey)
  .eq('is_active', true)
  .single();

let commissionRate = parseFloat(commissionData.commission_value);
```

### 4. Cálculo de Comisión

```typescript
const commissionAmount = (planPrice * commissionRate) / 100;
```

**Ejemplo con plan de $550 MXN (tarjeta de crédito)**:
```
$550 × 3.5% = $19.25 MXN de comisión
```

**Ejemplo con plan de $550 MXN (tarjeta de débito)**:
```
$550 × 3.0% = $16.50 MXN de comisión
```

### 5. Registro en Base de Datos

El detalle de pago se registra con toda la información:

```typescript
await supabase
  .from('membership_payment_details')
  .insert({
    membership_id: membershipData.id,
    payment_method: cardType === 'debit' ? 'Tarjeta de Débito' : 'Tarjeta de Crédito',
    amount: planPrice,
    commission_rate: commissionRate.toString(), // "3.5" o "3.0"
    commission_amount: commissionAmount.toFixed(2), // "19.25" o "16.50"
    payment_reference: `Openpay - ${tokenResponse.id}`,
    sequence_order: 1,
  });
```

---

## 📝 Ejemplo Completo de Logs

Cuando un usuario paga con **tarjeta de crédito** un plan de **$550 MXN**:

```
💳 [OPENPAY] Tokenizando tarjeta...
✅ [OPENPAY] Token creado: tok_xyz789abc123
📱 [OPENPAY] Device Session ID: 1730073600000-abc123def456
🔄 [CHECKOUT] Simulando pago...
💳 [CHECKOUT] Token de Openpay recibido - pago validado
💳 [CHECKOUT] Tipo de tarjeta: credit
💳 [CHECKOUT] Marca: visa
✅ [CHECKOUT] Membresía creada: mem_uuid_123
💰 [CHECKOUT] Método de pago: credito
💰 [CHECKOUT] Comisión calculada: 3.5% = $19.25 MXN
✅ [CHECKOUT] Detalle de pago registrado: pay_uuid_456
```

---

## 🧪 Casos de Prueba

### Caso 1: Tarjeta de Crédito Visa (4111 1111 1111 1111)

**Entrada:**
- Plan: Mensualidad normal
- Precio: $550 MXN
- Tarjeta: Visa (crédito)

**Resultado Esperado:**
```json
{
  "payment_method": "Tarjeta de Crédito",
  "amount": "550",
  "commission_rate": "3.5",
  "commission_amount": "19.25"
}
```

### Caso 2: Tarjeta de Débito (si Openpay detecta débito)

**Entrada:**
- Plan: Mensualidad estudiantes
- Precio: $150 MXN
- Tarjeta: Débito

**Resultado Esperado:**
```json
{
  "payment_method": "Tarjeta de Débito",
  "amount": "150",
  "commission_rate": "3.0",
  "commission_amount": "4.50"
}
```

---

## 🔧 Configuración

### Variables de Entorno

Asegúrate de tener configuradas las credenciales de Openpay:

```env
EXPO_PUBLIC_OPENPAY_MERCHANT_ID=mwzjkx5mnqll69p2ueyf
EXPO_PUBLIC_OPENPAY_PUBLIC_KEY=pk_af9ac079081e4bb8b2aa8ab0c885d068
EXPO_PUBLIC_OPENPAY_SANDBOX=true
```

### Base de Datos

La tabla `payment_commissions` debe tener los registros activos:

```sql
SELECT * FROM payment_commissions WHERE is_active = true;
```

---

## 📊 Tabla `membership_payment_details`

### Estructura de Campos

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | uuid | ID único del registro |
| `membership_id` | uuid | FK a `user_memberships` |
| `payment_method` | string | "Tarjeta de Crédito" o "Tarjeta de Débito" |
| `amount` | numeric | Monto pagado |
| `commission_rate` | string | Porcentaje de comisión (ej: "3.5") |
| `commission_amount` | string | Monto de comisión (ej: "19.25") |
| `payment_reference` | string | Referencia de Openpay (ej: "Openpay - tok_abc123") |
| `sequence_order` | integer | Orden de secuencia del pago |
| `created_at` | timestamp | Fecha de creación |

### Ejemplo de Registro

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "membership_id": "660e8400-e29b-41d4-a716-446655440000",
  "payment_method": "Tarjeta de Crédito",
  "amount": "550.00",
  "commission_rate": "3.5",
  "commission_amount": "19.25",
  "payment_reference": "Openpay - tok_abc123def456",
  "sequence_order": 1,
  "created_at": "2025-10-28T12:30:45.123Z"
}
```

---

## 🚀 Mejoras Futuras (Producción)

### 1. Edge Function Real

En producción, deberás crear una Edge Function que:

- Procese el cargo real con Openpay Private Key
- Calcule comisiones dinámicamente
- Maneje errores de pago
- Actualice el estado de la membresía según el resultado

### 2. Detección Automática de Tipo de Tarjeta

Openpay puede no detectar siempre el tipo correctamente en Sandbox. En producción:

- Verificar que Openpay retorne `card.type` correctamente
- Implementar fallback si no está disponible
- Permitir al usuario seleccionar el tipo si es ambiguo

### 3. Comisiones Dinámicas

Actualmente las comisiones están hardcoded en la BD. Puedes:

- Agregar UI para modificar comisiones
- Implementar comisiones escalonadas por monto
- Agregar comisiones fijas además de porcentajes
- Historico de cambios de comisiones

### 4. Reportes de Comisiones

Crear pantallas de reportes que muestren:

- Total de comisiones pagadas por periodo
- Desglose por método de pago
- Comparación crédito vs débito
- Proyecciones de costos

---

## ⚠️ Consideraciones Importantes

### Sandbox vs Producción

**En Sandbox (actual)**:
- No se cobra dinero real
- Algunas tarjetas de prueba pueden no retornar `type` correctamente
- Los bancos no están verificados

**En Producción**:
- Se cobran comisiones reales
- Openpay cobra sus propias comisiones adicionales
- Debe implementarse Edge Function para seguridad

### Seguridad

- ✅ Nunca almacenamos datos completos de tarjetas
- ✅ Solo usamos tokens de Openpay
- ✅ Las comisiones se calculan en el cliente (sandbox) pero deben moverse al servidor (producción)
- ⚠️ En producción, NUNCA calcular comisiones en cliente (puede manipularse)

### Comisiones de Openpay

**IMPORTANTE**: Las comisiones que registramos (3.5%, 3.0%) son las que cobramos al cliente o las que nos cobra Openpay, según tu modelo de negocio.

**Openpay cobra sus propias comisiones**:
- Tarjetas nacionales: ~2.9% + IVA
- Tarjetas internacionales: ~3.9% + IVA
- Revisa tu contrato con Openpay

### Modelo de Negocio

Hay dos enfoques:

**Opción 1: Absorber la comisión** (tú pagas):
```
Cliente paga: $550 MXN
Tú recibes: $550 - (comisión Openpay)
Registras: commission_rate = 0, commission_amount = 0
```

**Opción 2: Trasladar la comisión** (cliente paga):
```
Cliente paga: $550 MXN
Comisión: $19.25 (3.5%)
Tú recibes: $550 MXN
Cliente pagó en total: $569.25 MXN
Registras: commission_rate = 3.5, commission_amount = 19.25
```

Actualmente estamos usando **Opción 2** (trasladar al cliente).

---

## 🔍 Troubleshooting

### Problema: Comisión siempre es 3.5% aunque sea débito

**Causa**: Openpay en Sandbox puede no retornar `card.type` correctamente.

**Solución**: Verificar logs:
```
💳 [CHECKOUT] Tipo de tarjeta: undefined
```

Si es `undefined`, agregar lógica de fallback.

### Problema: Error al insertar en `membership_payment_details`

**Causa**: Campos `commission_rate` o `commission_amount` pueden tener restricciones.

**Solución**: Verificar constraints:
```sql
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'membership_payment_details';
```

### Problema: Comisión calculada incorrectamente

**Causa**: Tipo de dato incorrecto (string vs numeric).

**Solución**: Asegurarse de convertir correctamente:
```typescript
commission_rate: commissionRate.toString(), // "3.5"
commission_amount: commissionAmount.toFixed(2), // "19.25"
```

---

## 📚 Referencias

- [Openpay API Docs](https://www.openpay.mx/docs/api/)
- [Tarjetas de Prueba](https://www.openpay.mx/docs/tarjetas-de-prueba.html)
- [OPENPAY_SETUP.md](./OPENPAY_SETUP.md) - Guía de configuración

---

**Última actualización**: 2025-10-28
**Versión**: 1.0.0
**Estado**: Sandbox (pruebas)
