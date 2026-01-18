# 💳 Configuración de Openpay - MuscleUp Gym Mobile

Este documento te guía paso a paso para configurar la integración de Openpay en modo **Sandbox (pruebas)** para la aplicación móvil de MuscleUp Gym.

---

## 📋 ¿Qué es Openpay?

**Openpay** es una plataforma de procesamiento de pagos mexicana (ahora parte de BBVA) que permite aceptar:
- 💳 Tarjetas de crédito y débito
- 🏦 Transferencias SPEI
- 💵 Pagos en efectivo (OXXO, 7-Eleven, etc.)
- 📱 Pagos en meses sin intereses

---

## 🚀 Paso 1: Crear Cuenta en Openpay Sandbox

### 1.1. Registrarse en Openpay

1. Ve a: [https://sandbox-dashboard.openpay.mx/](https://sandbox-dashboard.openpay.mx/)
2. Haz clic en **"Crear cuenta"** o **"Sign Up"**
3. Completa el formulario de registro:
   - Nombre
   - Email
   - Contraseña
   - Acepta términos y condiciones
4. Verifica tu email (revisa tu bandeja de entrada)
5. Inicia sesión en el Dashboard de Sandbox

### 1.2. Obtener Credenciales

Una vez dentro del Dashboard de Openpay Sandbox:

1. Ve a **Configuración** > **API Keys** (o **"Settings"** > **"API Keys"**)
2. Encontrarás 3 credenciales importantes:

```
┌─────────────────────────────────────────────────────┐
│  🔑 Merchant ID (ID de Comercio)                    │
│  Example: mzdtln0bmtms6o3kck8f                      │
├─────────────────────────────────────────────────────┤
│  🌐 Public Key (Llave Pública)                      │
│  Example: pk_f7e6d6f7e6d6f7e6d6f7e6d6             │
├─────────────────────────────────────────────────────┤
│  🔒 Private Key (Llave Privada) - NO COMPARTIR     │
│  Example: sk_a1b2c3d4e5f6g7h8i9j0                  │
└─────────────────────────────────────────────────────┘
```

**⚠️ IMPORTANTE**:
- ✅ La **Public Key** va en la app móvil
- ❌ La **Private Key** NUNCA debe ir en la app móvil
- 🔐 La **Private Key** solo se usa en el backend

---

## 🛠️ Paso 2: Configurar Variables de Entorno

### 2.1. Abrir el archivo `.env`

En tu proyecto móvil, abre el archivo:
```
C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym-mobile\.env
```

### 2.2. Agregar Credenciales de Openpay

Reemplaza `tu_merchant_id_aqui` y `tu_public_key_aqui` con tus credenciales reales:

```env
# Openpay Sandbox Credentials
EXPO_PUBLIC_OPENPAY_MERCHANT_ID=mzdtln0bmtms6o3kck8f
EXPO_PUBLIC_OPENPAY_PUBLIC_KEY=pk_f7e6d6f7e6d6f7e6d6f7e6d6
EXPO_PUBLIC_OPENPAY_SANDBOX=true
```

**Ejemplo real** (ESTAS SON CREDENCIALES DE EJEMPLO, USA LAS TUYAS):
```env
EXPO_PUBLIC_OPENPAY_MERCHANT_ID=abcdef123456
EXPO_PUBLIC_OPENPAY_PUBLIC_KEY=pk_abc123def456ghi789jkl012
EXPO_PUBLIC_OPENPAY_SANDBOX=true
```

### 2.3. Guardar y Reiniciar

1. Guarda el archivo `.env`
2. **IMPORTANTE**: Reinicia el servidor de desarrollo:
   ```bash
   # Detener el servidor actual (Ctrl+C)
   # Luego reiniciar:
   npm start --clear
   ```

---

## ✅ Paso 3: Probar la Integración

### 3.1. Abrir la App

1. Escanea el QR con Expo Go
2. Inicia sesión como cliente
3. Ve al tab **"Planes"** (ícono de trofeo 🏆)

### 3.2. Seleccionar un Plan

1. Verás los planes de membresía disponibles
2. Haz clic en **"Seleccionar Plan"** en cualquier plan
3. Confirma la selección

### 3.3. Pantalla de Checkout

Ahora estás en la pantalla de pago con:
- ✅ Resumen del plan
- ✅ Formulario de tarjeta
- ✅ Botón "Mostrar Tarjetas de Prueba"

### 3.4. Usar Tarjetas de Prueba

Haz clic en **"Mostrar Tarjetas de Prueba (Sandbox)"** y selecciona:

**Opción 1: Visa (recomendada)**
```
Número: 4111 1111 1111 1111
CVV: 123
Nombre: JUAN PEREZ
Fecha: 12/26 (o cualquier fecha futura)
```

**Opción 2: MasterCard**
```
Número: 5555 5555 5555 4444
CVV: 123
Nombre: JUAN PEREZ
Fecha: 12/26
```

**Opción 3: American Express**
```
Número: 3782 822463 10005
CVV: 1234 (4 dígitos)
Nombre: JUAN PEREZ
Fecha: 12/26
```

### 3.5. Completar el Pago

1. Los datos se llenan automáticamente al seleccionar una tarjeta de prueba
2. Haz clic en **"Pagar Ahora"**
3. Espera 2-3 segundos (simulación de procesamiento)
4. Verás el mensaje: **"¡Pago Exitoso!"**
5. La membresía se activa automáticamente

---

## 🧪 Paso 4: Verificar que Funcionó

### 4.1. Revisar Membresía

1. Ve al tab **"Membresías"**
2. Deberías ver tu nueva membresía **activa**
3. Verifica:
   - ✅ Estado: Activa
   - ✅ Plan correcto
   - ✅ Fecha de inicio y fin
   - ✅ Días restantes

### 4.2. Revisar Pagos

1. Ve al tab **"Pagos"**
2. Deberías ver el pago registrado:
   - ✅ Monto correcto
   - ✅ Método: Tarjeta de Crédito/Débito
   - ✅ Estado: completed
   - ✅ Fecha de hoy

### 4.3. Logs en Consola

En tu terminal de desarrollo, deberías ver logs como:

```
💳 [OPENPAY] Cliente inicializado en modo: SANDBOX (pruebas)
💳 [CHECKOUT] Iniciando proceso de pago...
✅ [CHECKOUT] Token generado: tok_abc123def456
📱 [CHECKOUT] Device Session ID: 12345678-1234-1234-1234-123456789012
🔄 [CHECKOUT] Simulando pago...
✅ [CHECKOUT] Pago registrado: payment-uuid
✅ [CHECKOUT] Membresía creada: membership-uuid
```

---

## 🎯 Funcionalidades Implementadas

### ✅ Lo que YA funciona:

1. **Pantalla de Planes**
   - ✅ Lista de planes disponibles desde la base de datos
   - ✅ Información detallada de cada plan
   - ✅ Precio, duración, beneficios
   - ✅ Botón de selección

2. **Pantalla de Checkout**
   - ✅ Resumen del plan a pagar
   - ✅ Formulario de tarjeta con validación en tiempo real
   - ✅ Tokenización de tarjeta con Openpay
   - ✅ Device Session ID (prevención de fraudes)
   - ✅ Tarjetas de prueba para Sandbox
   - ✅ Indicadores de seguridad SSL

3. **Procesamiento de Pago (Simulado)**
   - ✅ Tokenización con Openpay API
   - ✅ Registro en tabla `payments`
   - ✅ Creación de `user_memberships`
   - ✅ Activación automática de membresía
   - ✅ Feedback visual con loading y alertas

4. **Validaciones**
   - ✅ Número de tarjeta (algoritmo de Luhn)
   - ✅ Fecha de expiración futura
   - ✅ CVV (3-4 dígitos)
   - ✅ Nombre del titular (mínimo 3 caracteres)
   - ✅ Detección de marca de tarjeta

---

## 🚧 Lo que FALTA Implementar (Backend Real)

Actualmente el pago está **simulado** (no se cobra realmente, solo se crea el registro en la base de datos). Para producción necesitarás:

### Paso 5: Crear Edge Function en Supabase

Necesitarás crear una **Edge Function** en Supabase que:

1. ✅ Reciba el token de Openpay desde la app
2. ✅ Use la **Private Key** de Openpay (segura en el servidor)
3. ✅ Cree el cargo real en Openpay API
4. ✅ Maneje errores (tarjeta declinada, fondos insuficientes, etc.)
5. ✅ Actualice la base de datos con el resultado
6. ✅ Envíe notificaciones al usuario

**Ejemplo de Edge Function** (Deno/TypeScript):

```typescript
// supabase/functions/process-payment/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const OPENPAY_MERCHANT_ID = Deno.env.get('OPENPAY_MERCHANT_ID')!;
const OPENPAY_PRIVATE_KEY = Deno.env.get('OPENPAY_PRIVATE_KEY')!;
const OPENPAY_URL = 'https://sandbox-api.openpay.mx/v1';

serve(async (req) => {
  try {
    const { userId, planId, tokenId, deviceSessionId, amount } = await req.json();

    // 1. Crear cargo en Openpay
    const chargeData = {
      source_id: tokenId,
      method: 'card',
      amount: amount,
      currency: 'MXN',
      description: `Membresía MuscleUp Gym`,
      device_session_id: deviceSessionId,
    };

    const authHeader = btoa(`${OPENPAY_PRIVATE_KEY}:`);
    const openpayResponse = await fetch(
      `${OPENPAY_URL}/${OPENPAY_MERCHANT_ID}/charges`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${authHeader}`,
        },
        body: JSON.stringify(chargeData),
      }
    );

    if (!openpayResponse.ok) {
      const error = await openpayResponse.json();
      throw new Error(error.description || 'Error al procesar el pago');
    }

    const charge = await openpayResponse.json();

    // 2. Registrar pago en Supabase
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .insert({
        userid: userId,
        amount: amount,
        payment_method: 'Tarjeta',
        status: 'completed',
        openpay_charge_id: charge.id,
      })
      .select()
      .single();

    if (paymentError) throw paymentError;

    // 3. Activar membresía
    const { data: membership, error: membershipError } = await supabase
      .from('user_memberships')
      .insert({
        userid: userId,
        plan_id: planId,
        status: 'active',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        paid_amount: amount,
        total_amount: amount,
        payment_type: 'Tarjeta',
      })
      .select()
      .single();

    if (membershipError) throw membershipError;

    return new Response(
      JSON.stringify({ success: true, payment, membership }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## 📝 Paso 6: Desplegar Edge Function (Cuando estés listo)

```bash
# 1. Instalar Supabase CLI
npm install -g supabase

# 2. Login en Supabase
supabase login

# 3. Crear Edge Function
supabase functions new process-payment

# 4. Configurar secrets
supabase secrets set OPENPAY_MERCHANT_ID=tu_merchant_id
supabase secrets set OPENPAY_PRIVATE_KEY=tu_private_key

# 5. Desplegar
supabase functions deploy process-payment
```

---

## 🔐 Seguridad y Mejores Prácticas

### ✅ Implementado:

- ✅ Tokenización de tarjetas (no guardamos datos de tarjetas)
- ✅ Public Key en cliente, Private Key en servidor
- ✅ Device Session ID (prevención de fraudes)
- ✅ Validación de tarjetas en tiempo real
- ✅ HTTPS/SSL automático con Expo

### 🚧 Pendiente para Producción:

- [ ] Implementar Edge Function real
- [ ] Configurar webhooks de Openpay
- [ ] Manejo de errores específicos de Openpay
- [ ] Logging y monitoreo de transacciones
- [ ] Retry logic para pagos fallidos
- [ ] Notificaciones push de confirmación
- [ ] Recibos en PDF descargables
- [ ] 3D Secure para tarjetas que lo requieran

---

## 🐛 Troubleshooting

### Error: "Credenciales no configuradas"

**Solución**:
1. Verifica que `.env` tenga las variables correctas
2. Reinicia el servidor: `npm start --clear`
3. Asegúrate de que no haya espacios extras en las credenciales

### Error: "Could not tokenize card"

**Solución**:
1. Verifica que las credenciales sean de **Sandbox**, no de producción
2. Usa las tarjetas de prueba de Openpay
3. Revisa la consola para ver el error específico

### Error: "Network request failed"

**Solución**:
1. Verifica tu conexión a internet
2. Openpay Sandbox a veces tiene mantenimiento
3. Intenta con otra tarjeta de prueba

### El pago se procesa pero la membresía no se activa

**Solución**:
1. Revisa la consola de Expo para ver logs
2. Verifica que `user.id` esté disponible
3. Revisa la tabla `user_memberships` en Supabase

---

## 📚 Recursos Adicionales

- **Dashboard Sandbox**: https://sandbox-dashboard.openpay.mx/
- **Documentación Openpay**: https://www.openpay.mx/docs/
- **Tarjetas de Prueba**: https://www.openpay.mx/docs/tarjetas-de-prueba.html
- **API Reference**: https://www.openpay.mx/docs/api/

---

## 🎓 Próximos Pasos Sugeridos

1. ✅ Configura tus credenciales y prueba el flujo completo
2. 📱 Prueba en Android e iOS (si tienes acceso)
3. 🧪 Experimenta con diferentes tarjetas de prueba
4. 🔐 Implementa la Edge Function cuando estés listo
5. 🚀 Cambia a credenciales de producción cuando lances la app

---

**¿Preguntas?** Revisa los logs en la consola de Expo o contacta al equipo de desarrollo.

**Última actualización**: 2025-10-28
